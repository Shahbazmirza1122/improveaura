import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { languageForCountryCode } from '../data/countryLanguageMap';

const STORAGE_KEY = 'jkk_language_pref';
const SESSION_NOTICE_KEY = 'jkk_language_notice_shown';

type LanguageSource = 'auto' | 'manual';

interface StoredLanguagePref {
  code: string;
  source: LanguageSource;
  /** Country the pref was auto-detected from, if any — kept so a returning visitor's flag matches their original detection (e.g. UAE visitor stays 'AE', not the Arabic language's generic 'SA'). */
  countryCode?: string | null;
}

interface LanguageContextValue {
  /** Current Google Translate language code applied to the page ('en' = original). */
  language: string;
  /** Switch the site language. Persists the choice so it survives reloads/navigation. */
  setLanguage: (code: string, source?: LanguageSource) => void;
  /** Country name resolved from the visitor's IP, when auto-detection ran. */
  autoDetectedCountry: string | null;
  /** ISO2 country code resolved from the visitor's IP, when auto-detection ran — used to show their actual flag rather than just the language's representative one. */
  autoDetectedCountryCode: string | null;
  /** Whether the "we translated this for you" banner should be shown. */
  noticeVisible: boolean;
  dismissNotice: () => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

// Google Translate exposes a <select class="goog-te-combo"> once its widget
// script (loaded in index.html) finishes initializing — there's no load
// event to hook, so we poll briefly for it to appear.
function waitForTranslateCombo(timeoutMs = 8000): Promise<HTMLSelectElement | null> {
  return new Promise((resolve) => {
    const existing = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
    if (existing) {
      resolve(existing);
      return;
    }
    const start = Date.now();
    const interval = setInterval(() => {
      const el = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
      if (el) {
        clearInterval(interval);
        resolve(el);
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(interval);
        resolve(null);
      }
    }, 250);
  });
}

// A few browser language tags use codes Google Translate doesn't recognize
// directly (legacy ISO codes, or a bare macrolanguage that needs a script
// variant) — remap those before handing them to the widget.
const BROWSER_LANG_OVERRIDES: Record<string, string> = {
  zh: 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-hans-cn': 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh-sg': 'zh-CN',
  'zh-hant': 'zh-TW',
  'zh-hant-tw': 'zh-TW',
  'zh-tw': 'zh-TW',
  'zh-hk': 'zh-TW',
  'zh-mo': 'zh-TW',
  iw: 'he', // old Hebrew code some browsers still send
  in: 'id', // old Indonesian code
};

// Fallback for when IP geolocation can't resolve a country (local/dev,
// lookup failure, request blocked, etc.) — use the visitor's own browser
// language preference instead of defaulting straight to English.
function languageFromBrowser(): string | null {
  if (typeof navigator === 'undefined') return null;
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of candidates) {
    if (!raw) continue;
    const lower = raw.toLowerCase();
    if (BROWSER_LANG_OVERRIDES[lower]) return BROWSER_LANG_OVERRIDES[lower];
    const primary = lower.split('-')[0];
    if (BROWSER_LANG_OVERRIDES[primary]) return BROWSER_LANG_OVERRIDES[primary];
    if (primary && primary !== 'en') return primary;
  }
  return null;
}

// Selecting 'en' in Google's combo (pageLanguage is 'en') restores the
// original, untranslated content.
async function applyGoogleTranslate(code: string): Promise<void> {
  const select = await waitForTranslateCombo();
  if (!select || select.value === code) return;
  select.value = code;
  select.dispatchEvent(new Event('change'));
}

// server.ts sets `googtrans` pre-paint (before React mounts) so the Google
// Translate widget script can apply it on its own first init, avoiding a
// flash of English. Reading it back here lets our own React state (banner,
// switcher) agree with whatever the widget already rendered, without a
// second geo lookup.
function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function readGoogTransCookie(): string | null {
  const raw = readCookie('googtrans');
  if (!raw) return null;
  const parts = raw.split('/').filter(Boolean); // "/en/ur" -> ["en", "ur"]
  return parts[1] || parts[0] || null;
}

// Keeps the cookie in sync with every language change (manual or auto) so a
// fresh full-page load — or server.ts's own pre-paint check — always agrees
// with the last choice made in this browser.
function writeGoogTransCookie(code: string): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `googtrans=${encodeURIComponent(`/en/${code}`)}; path=/; max-age=${365 * 24 * 60 * 60}; samesite=lax`;
  } catch {
    // ignore
  }
}

// Tells server.ts's pre-paint middleware to stop resolving a language from
// IP entirely for this browser — a manual choice is permanent. Auto-
// detected results deliberately do NOT set this, so a once-off failure
// (geo API down, briefly unreachable, etc.) that defaulted to English isn't
// locked in forever: server.ts keeps re-resolving on every visit until it
// succeeds, instead of freezing on whatever the first attempt produced.
function markManualChoice(): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `jkk_manual=1; path=/; max-age=${365 * 24 * 60 * 60}; samesite=lax`;
  } catch {
    // ignore
  }
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState('en');
  const [autoDetectedCountry, setAutoDetectedCountry] = useState<string | null>(null);
  const [autoDetectedCountryCode, setAutoDetectedCountryCode] = useState<string | null>(null);
  const [noticeVisible, setNoticeVisible] = useState(false);
  const initialized = useRef(false);

  const setLanguage = useCallback((code: string, source: LanguageSource = 'manual') => {
    setLanguageState(code);
    void applyGoogleTranslate(code);
    writeGoogTransCookie(code);
    try {
      const pref: StoredLanguagePref = { code, source };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pref));
    } catch {
      // localStorage unavailable (private browsing, etc.) — language choice
      // just won't persist across reloads.
    }
    if (source === 'manual') {
      markManualChoice();
      setNoticeVisible(false);
      setAutoDetectedCountryCode(null);
    }
  }, []);

  const dismissNotice = useCallback(() => {
    setNoticeVisible(false);
    try {
      sessionStorage.setItem(SESSION_NOTICE_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    (async () => {
      let stored: StoredLanguagePref | null = null;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) stored = JSON.parse(raw);
      } catch {
        // ignore malformed/unavailable storage
      }

      // Returning visitor who manually picked a language this browser:
      // that choice is permanent, skip all detection.
      if (stored?.code && stored.source === 'manual') {
        setLanguageState(stored.code);
        setAutoDetectedCountryCode(null);
        writeGoogTransCookie(stored.code);
        if (stored.code !== 'en') void applyGoogleTranslate(stored.code);
        return;
      }

      // No manual override. server.ts's pre-paint middleware re-resolves a
      // language from this exact request's IP on every single full page
      // load (unless jkk_manual is set) and sets the googtrans cookie
      // before index.html is even sent — so the widget already applied it
      // with no flash of English, and it self-heals on its own if an
      // earlier visit's detection failed or defaulted to English. Trust
      // whatever it just resolved rather than an old cached 'auto' value.
      const cookieLang = readGoogTransCookie();
      if (cookieLang) {
        const cookieCountry = readCookie('jkk_country');
        setLanguageState(cookieLang);
        setAutoDetectedCountryCode(cookieCountry);
        try {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ code: cookieLang, source: 'auto', countryCode: cookieCountry } as StoredLanguagePref)
          );
        } catch {
          // ignore
        }
        if (cookieLang !== 'en') {
          await applyGoogleTranslate(cookieLang); // usually a no-op; the widget likely already applied it from the cookie on init
          let alreadyShown = false;
          try {
            alreadyShown = sessionStorage.getItem(SESSION_NOTICE_KEY) === '1';
          } catch {
            // ignore
          }
          if (!alreadyShown) setNoticeVisible(true);
        }
        return;
      }

      // Cookie route came up empty too (private/dev IP, geo lookup failed
      // server-side, or cookies blocked) — fall back to the client-side geo
      // lookup, then browser language if that also fails.
      let countryCode: string | null = null;
      let countryName: string | null = null;
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch('/api/visitor-geo', { signal: controller.signal });
        clearTimeout(timeout);
        if (res.ok) {
          const data = await res.json();
          countryCode = data?.countryCode || null;
          countryName = data?.country || null;
        }
      } catch {
        // Geo lookup failed or timed out — countryCode stays null and we
        // fall through to the browser-language fallback below.
      }

      const browserLang = languageFromBrowser();
      const resolved = countryCode ? languageForCountryCode(countryCode) : (browserLang || 'en');

      setAutoDetectedCountry(countryName || countryCode || null);
      setAutoDetectedCountryCode(countryCode);
      setLanguageState(resolved);
      // Only persist when something actually resolved (an IP country or a
      // non-English browser language) — not the bare "nothing worked"
      // default, so a cookie never locks a visitor into English just
      // because every detection method happened to fail this one time.
      if (countryCode || browserLang) {
        writeGoogTransCookie(resolved);
        try {
          const pref: StoredLanguagePref = { code: resolved, source: 'auto', countryCode };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(pref));
        } catch {
          // ignore
        }
      }

      if (resolved !== 'en') {
        await applyGoogleTranslate(resolved);
        let alreadyShown = false;
        try {
          alreadyShown = sessionStorage.getItem(SESSION_NOTICE_KEY) === '1';
        } catch {
          // ignore
        }
        if (!alreadyShown) setNoticeVisible(true);
      }
    })();
  }, []);

  // Applies the Noori Nastaliq (JameelNooriNastaliq) webfont — see index.html
  // — across the whole page whenever it's showing Urdu, whether that's from
  // auto-detection or a manual pick. Scoped to this class (not the existing
  // `font-urdu` Tailwind stack, which is Naskh-first for Quran/Hadith Arabic
  // text and would look wrong in Nastaliq) and driven by our own `language`
  // state rather than Google Translate's `lang`/`translated-*` markup, since
  // Google never actually changes the page's `lang` attribute (pageLanguage
  // stays 'en' — see index.html) and `translated-rtl` also covers Arabic,
  // which should keep its own font.
  useEffect(() => {
    document.documentElement.classList.toggle('lang-ur', language === 'ur');
  }, [language]);

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, autoDetectedCountry, autoDetectedCountryCode, noticeVisible, dismissNotice }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
