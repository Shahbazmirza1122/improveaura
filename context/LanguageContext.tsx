import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'jkk_language_pref';

interface LanguageContextValue {
  /** Current Google Translate language code applied to the page ('en' = original). */
  language: string;
  /** Switch the site language. Persists the choice so it survives reloads/navigation. */
  setLanguage: (code: string) => void;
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

// Selecting 'en' in Google's combo (pageLanguage is 'en') restores the
// original, untranslated content.
async function applyGoogleTranslate(code: string): Promise<void> {
  const select = await waitForTranslateCombo();
  if (!select || select.value === code) return;
  select.value = code;
  select.dispatchEvent(new Event('change'));
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState('en');
  const initialized = useRef(false);

  const setLanguage = useCallback((code: string) => {
    setLanguageState(code);
    void applyGoogleTranslate(code);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ code }));
    } catch {
      // localStorage unavailable (private browsing, etc.) — language choice
      // just won't persist across reloads.
    }
  }, []);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    let stored: { code?: string } | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) stored = JSON.parse(raw);
    } catch {
      // ignore malformed/unavailable storage
    }

    if (stored?.code && stored.code !== 'en') {
      setLanguageState(stored.code);
      void applyGoogleTranslate(stored.code);
    }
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
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
