// Maps an ISO 3166-1 alpha-2 country code to the Google Translate language
// code most representative of that country's dominant native language.
// Used to auto-translate the site for first-time visitors based on the
// country resolved from their IP (see context/LanguageContext.tsx and the
// server-side /api/visitor-geo endpoint in server.ts).
//
// Multilingual countries (e.g. India, Canada, Switzerland) are mapped to a
// single practical default rather than every official language — a visitor
// can always switch languages manually via the header language switcher.
// Countries/territories not listed here fall back to English.
export const COUNTRY_TO_LANGUAGE: Record<string, string> = {
  // Africa
  DZ: 'ar', AO: 'pt', BJ: 'fr', BW: 'en', BF: 'fr', BI: 'fr', CV: 'pt',
  CM: 'fr', CF: 'fr', TD: 'fr', KM: 'ar', CG: 'fr', CD: 'fr', CI: 'fr',
  DJ: 'fr', EG: 'ar', GQ: 'es', ER: 'ti', SZ: 'en', ET: 'am', GA: 'fr',
  GM: 'en', GH: 'en', GN: 'fr', GW: 'pt', KE: 'sw', LS: 'st', LR: 'en',
  LY: 'ar', MG: 'mg', MW: 'en', ML: 'fr', MR: 'ar', MU: 'en', YT: 'fr',
  MA: 'ar', MZ: 'pt', NA: 'en', NE: 'fr', NG: 'en', RE: 'fr', RW: 'rw',
  SH: 'en', ST: 'pt', SN: 'fr', SC: 'en', SL: 'en', SO: 'so', ZA: 'en',
  SS: 'en', SD: 'ar', TZ: 'sw', TG: 'fr', TN: 'ar', UG: 'en', EH: 'ar',
  ZM: 'en', ZW: 'en',

  // Americas
  AI: 'en', AG: 'en', AR: 'es', AW: 'nl', BS: 'en', BB: 'en', BZ: 'en',
  BM: 'en', BO: 'es', BQ: 'nl', BR: 'pt', VG: 'en', CA: 'en', KY: 'en',
  CL: 'es', CO: 'es', CR: 'es', CU: 'es', CW: 'nl', DM: 'en', DO: 'es',
  EC: 'es', SV: 'es', FK: 'en', GF: 'fr', GD: 'en', GP: 'fr', GT: 'es',
  GY: 'en', HT: 'ht', HN: 'es', JM: 'en', MQ: 'fr', MX: 'es', MS: 'en',
  NI: 'es', PA: 'es', PY: 'es', PE: 'es', PR: 'es', BL: 'fr', KN: 'en',
  LC: 'en', MF: 'fr', PM: 'fr', VC: 'en', SX: 'nl', SR: 'nl', TT: 'en',
  TC: 'en', VI: 'en', UY: 'es', VE: 'es', US: 'en',

  // Asia
  AF: 'fa', AM: 'hy', AZ: 'az', BH: 'ar', BD: 'bn', BT: 'en', BN: 'ms',
  KH: 'km', CN: 'zh-CN', CX: 'en', CC: 'en', GE: 'ka', HK: 'zh-TW',
  IN: 'hi', ID: 'id', IR: 'fa', IQ: 'ar', IL: 'he', JP: 'ja', JO: 'ar',
  KZ: 'kk', KW: 'ar', KG: 'ky', LA: 'lo', LB: 'ar', MO: 'zh-TW',
  MY: 'ms', MV: 'dv', MN: 'mn', MM: 'my', NP: 'ne', KP: 'ko', OM: 'ar',
  PK: 'ur', PS: 'ar', PH: 'tl', QA: 'ar', SA: 'ar', SG: 'en', KR: 'ko',
  LK: 'si', SY: 'ar', TW: 'zh-TW', TJ: 'tg', TH: 'th', TL: 'pt',
  TR: 'tr', TM: 'tk', AE: 'ar', UZ: 'uz', VN: 'vi', YE: 'ar',

  // Europe
  AX: 'sv', AL: 'sq', AD: 'ca', AT: 'de', BY: 'be', BE: 'nl', BA: 'bs',
  BG: 'bg', HR: 'hr', CY: 'el', CZ: 'cs', DK: 'da', EE: 'et', FO: 'da',
  FI: 'fi', FR: 'fr', DE: 'de', GI: 'en', GR: 'el', GL: 'da', GG: 'en',
  VA: 'it', HU: 'hu', IS: 'is', IE: 'en', IM: 'en', IT: 'it', JE: 'en',
  XK: 'sq', LV: 'lv', LI: 'de', LT: 'lt', LU: 'fr', MT: 'mt', MD: 'ro',
  MC: 'fr', ME: 'sr', NL: 'nl', MK: 'mk', NO: 'no', PL: 'pl', PT: 'pt',
  RO: 'ro', RU: 'ru', SM: 'it', RS: 'sr', SK: 'sk', SI: 'sl', ES: 'es',
  SJ: 'no', SE: 'sv', CH: 'de', UA: 'uk', GB: 'en',

  // Oceania
  AS: 'en', AU: 'en', CK: 'en', FJ: 'en', PF: 'fr', GU: 'en', KI: 'en',
  MH: 'en', FM: 'en', NR: 'en', NC: 'fr', NZ: 'en', NU: 'en', NF: 'en',
  MP: 'en', PW: 'en', PG: 'en', WS: 'sm', SB: 'en', TK: 'en', TO: 'en',
  TV: 'en', VU: 'en', WF: 'fr',

  // Small/remote territories
  AC: 'en', IO: 'en', TA: 'en',
};

/** Resolves a Google Translate language code from an ISO2 country code, defaulting to English. */
export function languageForCountryCode(countryCode: string | null | undefined): string {
  if (!countryCode) return 'en';
  return COUNTRY_TO_LANGUAGE[countryCode.toUpperCase()] || 'en';
}
