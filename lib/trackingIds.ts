// Admins often paste the whole tracking snippet Google hands them (full
// <script> tags, the gtag.js loader, inline init code) into what's meant to
// be a bare-ID field. If we use that raw text as-is when building the actual
// script src / gtag('config', ...) call, the injected tag 404s or silently
// does nothing, and Google's property verification can never see a real tag.
// These pull the real ID out of whatever was pasted, whichever snippet shape
// it came in.

const GA4_ID_RE = /\bG-[A-Z0-9]{6,}\b/i;
const GTM_ID_RE = /\bGTM-[A-Z0-9]{4,}\b/i;

export function extractGa4MeasurementId(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const match = raw.match(GA4_ID_RE);
  return match ? match[0].toUpperCase() : null;
}

export function extractGtmContainerId(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const match = raw.match(GTM_ID_RE);
  return match ? match[0].toUpperCase() : null;
}

// Search Console / Bing hand you a whole <meta name="..." content="VALUE" />
// tag to copy, but these fields only want VALUE. If a full tag got pasted in,
// pull just the content out; otherwise use the text as typed.
export function extractMetaContent(raw: string | undefined | null): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  const match = trimmed.match(/content\s*=\s*["']([^"']+)["']/i);
  return match ? match[1].trim() : trimmed;
}
