// First-party, self-hosted traffic tracking — no external analytics service
// required. Every real pageview is classified (source, device, bot-or-human)
// client-side and written straight to Supabase's `analytics_events` table,
// which the admin's Traffic Analytics tab reads back and aggregates.

import { supabase } from "./supabase";

const VISITOR_ID_KEY = "jkk_visitor_id";
const SESSION_ID_KEY = "jkk_session_id";

function randomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getOrCreateVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_ID_KEY);
    if (!id) {
      id = randomId();
      localStorage.setItem(VISITOR_ID_KEY, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

function getOrCreateSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_ID_KEY);
    if (!id) {
      id = randomId();
      sessionStorage.setItem(SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

const GEO_CACHE_KEY = "jkk_visitor_geo";

interface VisitorGeo {
  ip: string | null;
  country: string | null;
  countryCode: string | null;
}

// Looked up once per browser session (cached in sessionStorage, including a
// failed/empty lookup) rather than on every pageview — keeps this to at most
// one request per visit instead of one per page. Resolved via our own
// /api/visitor-geo endpoint (server does the IP->country lookup) rather than
// calling a third-party geo-IP API directly from the browser: ad blockers
// and privacy extensions routinely block known tracker/geo-IP domains
// (geojs.io, ipapi.co, etc.) outright, which was showing up as "Unknown" in
// Traffic Analytics for a large share of real visitors. A same-origin
// request isn't recognized as a tracker and isn't blocked.
async function getVisitorGeo(): Promise<VisitorGeo> {
  try {
    const cached = sessionStorage.getItem(GEO_CACHE_KEY);
    if (cached) return JSON.parse(cached);
  } catch {}

  const empty: VisitorGeo = { ip: null, country: null, countryCode: null };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch("/api/visitor-geo", { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`geo lookup HTTP ${res.status}`);
    const data = await res.json();
    const geo: VisitorGeo = {
      ip: data.ip || null,
      country: data.country || null,
      countryCode: data.countryCode || null,
    };
    try {
      sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(geo));
    } catch {}
    return geo;
  } catch (e) {
    console.debug("Visitor geo lookup skipped:", e);
    // Cache the miss too, so a blocked/unreachable geo API doesn't retry
    // (and stall) on every single pageview within this same session.
    try {
      sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(empty));
    } catch {}
    return empty;
  }
}

// Known crawler / bot / automation-tool user-agent signatures. Not
// exhaustive (no UA sniffing is), but it catches search engine crawlers,
// social-share link-preview bots, SEO tools, and headless browsers — which
// covers the overwhelming majority of non-human hits a small site sees.
const BOT_UA_PATTERN =
  /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|slackbot|discordbot|embedly|quora link preview|w3c_validator|pingdom|uptimerobot|headless|phantomjs|selenium|puppeteer|playwright|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|bytespider|gptbot|ccbot|claudebot|perplexitybot|curl|wget|python-requests|scrapy|go-http-client/i;

export function isLikelyBot(userAgent: string): boolean {
  if (BOT_UA_PATTERN.test(userAgent)) return true;
  if (typeof navigator !== "undefined" && (navigator as any).webdriver) return true;
  return false;
}

export type SourceCategory = "search" | "social" | "direct" | "internal" | "other";

interface SourceInfo {
  source: string;
  category: SourceCategory;
}

// hostname fragment -> display name, longest/most-specific fragments first
// within each category so e.g. "m.facebook.com" still matches "facebook".
const SEARCH_ENGINES: [string, string][] = [
  ["google.", "Google"],
  ["bing.", "Bing"],
  ["yahoo.", "Yahoo"],
  ["duckduckgo.", "DuckDuckGo"],
  ["baidu.", "Baidu"],
  ["yandex.", "Yandex"],
];

const SOCIAL_NETWORKS: [string, string][] = [
  ["facebook.", "Facebook"],
  ["fb.com", "Facebook"],
  ["instagram.", "Instagram"],
  ["l.instagram.com", "Instagram"],
  ["twitter.", "X (Twitter)"],
  ["t.co", "X (Twitter)"],
  ["x.com", "X (Twitter)"],
  ["youtube.", "YouTube"],
  ["youtu.be", "YouTube"],
  ["tiktok.", "TikTok"],
  ["pinterest.", "Pinterest"],
  ["linkedin.", "LinkedIn"],
  ["reddit.", "Reddit"],
  ["whatsapp.", "WhatsApp"],
  ["wa.me", "WhatsApp"],
  ["telegram.", "Telegram"],
  ["t.me", "Telegram"],
  ["snapchat.", "Snapchat"],
];

export function classifySource(referrer: string, currentHost: string): SourceInfo {
  if (!referrer) return { source: "Direct", category: "direct" };

  let hostname = "";
  try {
    hostname = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return { source: "Direct", category: "direct" };
  }

  if (!hostname) return { source: "Direct", category: "direct" };
  if (hostname === currentHost.replace(/^www\./, "").toLowerCase()) {
    return { source: "Internal", category: "internal" };
  }

  for (const [fragment, name] of SEARCH_ENGINES) {
    if (hostname.includes(fragment)) return { source: name, category: "search" };
  }
  for (const [fragment, name] of SOCIAL_NETWORKS) {
    if (hostname.includes(fragment)) return { source: name, category: "social" };
  }

  return { source: hostname, category: "other" };
}

export function detectDevice(userAgent: string): "Mobile" | "Tablet" | "Desktop" {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(userAgent)) return "Tablet";
  if (/mobile|iphone|ipod|android|blackberry|windows phone/i.test(userAgent)) return "Mobile";
  return "Desktop";
}

export function detectBrowser(userAgent: string): string {
  if (/edg\//i.test(userAgent)) return "Edge";
  if (/opr\/|opera/i.test(userAgent)) return "Opera";
  if (/chrome\//i.test(userAgent) && !/edg\//i.test(userAgent)) return "Chrome";
  if (/safari\//i.test(userAgent) && !/chrome\//i.test(userAgent)) return "Safari";
  if (/firefox\//i.test(userAgent)) return "Firefox";
  return "Other";
}

export function detectOs(userAgent: string): string {
  if (/windows/i.test(userAgent)) return "Windows";
  if (/android/i.test(userAgent)) return "Android";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "iOS";
  if (/mac os/i.test(userAgent)) return "macOS";
  if (/linux/i.test(userAgent)) return "Linux";
  return "Other";
}

// Paths that should never show up in traffic analytics — admin's own
// browsing and internal/API-ish routes aren't "real visitor" pageviews.
const EXCLUDED_PATH_PREFIXES = ["/admin"];

// Reports how long the visitor stayed on this pageview's row, via our own
// same-origin endpoint (so it can use the service-role key server-side —
// see server.ts's /api/track-duration). sendBeacon is preferred because
// it's designed specifically to survive the page unloading, which a normal
// fetch frequently doesn't; keepalive fetch is the fallback for the rare
// environment without sendBeacon.
function sendDuration(id: string, durationSeconds: number): void {
  if (durationSeconds <= 0) return;
  const payload = JSON.stringify({ id, duration: durationSeconds });
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/track-duration", blob)) return;
    }
  } catch {}
  try {
    fetch("/api/track-duration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

// Returns a `flush` function the caller should invoke whenever the visitor
// might be leaving this page (route change, tab hidden, page unload) — it
// reports however much time has elapsed since this pageview started. Safe
// to call more than once: it only ever sends a larger duration than the
// last one it sent, so an earlier tab-switch-away flush followed by a
// later, more-complete one just overwrites the row with the bigger number.
export async function trackPageview(path: string): Promise<() => void> {
  const noop = () => {};
  if (typeof window === "undefined") return noop;
  if (EXCLUDED_PATH_PREFIXES.some((p) => path.startsWith(p))) return noop;

  const userAgent = navigator.userAgent || "";
  const referrer = document.referrer || "";
  const { source, category } = classifySource(referrer, window.location.hostname);
  const geo = await getVisitorGeo();

  // Generated here (rather than reading back the inserted row's id via
  // `.select()`) because analytics_events intentionally has no public SELECT
  // policy — only INSERT is open to the anon key, with admin reads going
  // through the service-role-backed /api/admin/db proxy. `.select()` after
  // insert would depend on a SELECT policy to return anything, which would
  // make duration tracking silently stop working again the moment that
  // policy is (correctly) kept locked down.
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : null;

  const baseEvent = {
    ...(id ? { id } : {}),
    path,
    referrer: referrer || null,
    source,
    source_category: category,
    device: detectDevice(userAgent),
    browser: detectBrowser(userAgent),
    os: detectOs(userAgent),
    is_bot: isLikelyBot(userAgent),
    visitor_id: getOrCreateVisitorId(),
    session_id: getOrCreateSessionId(),
    user_agent: userAgent.slice(0, 500),
  };

  const eventWithGeo = {
    ...baseEvent,
    ip_address: geo.ip,
    country: geo.country,
    country_code: geo.countryCode,
  };

  let inserted = false;

  const { error } = await supabase.from("analytics_events").insert([eventWithGeo]);
  if (!error) {
    inserted = true;
  } else {
    // The ip_address/country/country_code columns are new — a site that set up
    // analytics_events before this update won't have them yet. Rather than let
    // every pageview silently fail to record anything until that migration
    // runs, fall back to the original field set so tracking keeps working.
    // PGRST204 ("Could not find the 'x' column ... in the schema cache") is
    // PostgREST's own error for exactly this — a raw Postgres "column ...
    // does not exist" is also matched in case of a direct (non-PostgREST)
    // connection.
    const msg = error.message || "";
    const missingGeoColumns =
      (error as any).code === "PGRST204" ||
      (/column/i.test(msg) && /\b(ip_address|country_code|country)\b/i.test(msg));
    if (missingGeoColumns) {
      const { error: fallbackError } = await supabase.from("analytics_events").insert([baseEvent]);
      if (fallbackError) console.debug("Analytics tracking skipped:", fallbackError.message);
      else inserted = true;
    } else {
      console.debug("Analytics tracking skipped:", error.message);
    }
  }

  if (!id || !inserted) return noop;
  const rowId = id;

  const startTime = Date.now();
  let lastSentSeconds = 0;
  return () => {
    const seconds = Math.round((Date.now() - startTime) / 1000);
    if (seconds <= lastSentSeconds) return;
    lastSentSeconds = seconds;
    sendDuration(rowId as string, seconds);
  };
}
