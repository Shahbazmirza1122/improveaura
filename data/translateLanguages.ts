// Curated list of languages offered in the manual language switcher
// (components/LanguageSwitcher.tsx). Auto-detection in
// context/LanguageContext.tsx can resolve to any code in
// data/countryLanguageMap.ts — this shorter list just keeps the dropdown UI
// manageable while covering the languages of our largest visitor countries.
export interface TranslateLanguage {
  code: string;
  name: string;
  nativeName: string;
  /** ISO2 country code whose flag best represents this language in the UI (not necessarily where auto-detection resolved it from). */
  flag: string;
}

export const TRANSLATE_LANGUAGES: TranslateLanguage[] = [
  { code: 'en', name: 'English', nativeName: 'English', flag: 'US' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', flag: 'PK' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: 'SA' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: 'IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: 'BD' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', flag: 'IR' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: 'TR' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: 'ID' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', flag: 'MY' },
  { code: 'tl', name: 'Filipino', nativeName: 'Filipino', flag: 'PH' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: 'VN' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: 'TH' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '中文', flag: 'CN' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: 'JP' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: 'KR' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: 'RU' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', flag: 'UA' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: 'FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: 'DE' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: 'ES' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: 'PT' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: 'IT' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: 'NL' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', flag: 'PL' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flag: 'TZ' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: 'LK' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: 'IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', flag: 'PK' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', flag: 'IL' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', flag: 'GR' },
];

/** Best-effort ISO2 flag for any Google Translate code, including ones outside the curated dropdown above (e.g. resolved by IP/browser auto-detection). */
export function flagForLanguageCode(code: string): string {
  const known = TRANSLATE_LANGUAGES.find((l) => l.code === code);
  if (known) return known.flag;
  const base = code.split('-')[0].toUpperCase();
  const GUESS: Record<string, string> = {
    AM: 'ET', AZ: 'AZ', BE: 'BY', BG: 'BG', BS: 'BA', CA: 'ES', CS: 'CZ', DA: 'DK',
    ET: 'EE', EU: 'ES', FI: 'FI', GA: 'IE', GL: 'ES', HR: 'HR', HT: 'HT', HU: 'HU',
    HY: 'AM', IS: 'IS', KA: 'GE', KK: 'KZ', KM: 'KH', KN: 'IN', KY: 'KG', LO: 'LA',
    LT: 'LT', LV: 'LV', MG: 'MG', MK: 'MK', MN: 'MN', MR: 'IN', MT: 'MT', MY: 'MM',
    NE: 'NP', NO: 'NO', RO: 'RO', RW: 'RW', SD: 'PK', SI: 'LK', SK: 'SK', SL: 'SI',
    SM: 'WS', SN: 'IN', SO: 'SO', SQ: 'AL', SR: 'RS', ST: 'LS', SV: 'SE', TG: 'TJ',
    TK: 'TM', UZ: 'UZ', ZH: 'CN',
  };
  return GUESS[base] || 'US';
}
