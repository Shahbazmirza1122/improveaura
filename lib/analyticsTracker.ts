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
// one external request per visit instead of one per page. geojs.io is used
// because it's free, requires no API key, and sends CORS headers for direct
// browser use (ipapi.co's free tier is capped at 1k/day; ip-api.com doesn't
// support HTTPS on its free tier, which browsers on an HTTPS site would
// block as mixed content).
async function getVisitorGeo(): Promise<VisitorGeo> {
  try {
    const cached = sessionStorage.getItem(GEO_CACHE_KEY);
    if (cached) return JSON.parse(cached);
  } catch {}

  const empty: VisitorGeo = { ip: null, country: null, countryCode: null };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch("https://get.geojs.io/v1/ip/geo.json", { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`geo lookup HTTP ${res.status}`);
    const data = await res.json();
    const geo: VisitorGeo = {
      ip: data.ip || null,
      country: data.country || null,
      countryCode: data.country_code || null,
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

export async function trackPageview(path: string): Promise<void> {
  if (typeof window === "undefined") return;
  if (EXCLUDED_PATH_PREFIXES.some((p) => path.startsWith(p))) return;

  const userAgent = navigator.userAgent || "";
  const referrer = document.referrer || "";
  const { source, category } = classifySource(referrer, window.location.hostname);
  const geo = await getVisitorGeo();

  const baseEvent = {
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

  const { error } = await supabase.from("analytics_events").insert([eventWithGeo]);
  if (!error) return;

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
  } else {
    console.debug("Analytics tracking skipped:", error.message);
  }
}
