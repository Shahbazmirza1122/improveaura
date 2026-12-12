export interface CountryCode {
  name: string;
  iso2: string;
  dialCode: string;
  /** Expected length(s) of the national number (digits only, excluding dial code) */
  lengths: number[];
}

// Dial code + expected national significant number length(s).
// Flags are rendered from the iso2 code (see PhoneInput) rather than emoji,
// since flag emoji glyphs don't render on all platforms (e.g. Windows).
// Pakistan is listed first as the primary market for this business.
export const COUNTRY_CODES: CountryCode[] = [
  { name: 'Pakistan', iso2: 'PK', dialCode: '92', lengths: [10] },
  { name: 'Saudi Arabia', iso2: 'SA', dialCode: '966', lengths: [9] },
  { name: 'United Arab Emirates', iso2: 'AE', dialCode: '971', lengths: [9] },
  { name: 'United Kingdom', iso2: 'GB', dialCode: '44', lengths: [10] },
  { name: 'United States', iso2: 'US', dialCode: '1', lengths: [10] },
  { name: 'Canada', iso2: 'CA', dialCode: '1', lengths: [10] },
  { name: 'India', iso2: 'IN', dialCode: '91', lengths: [10] },
  { name: 'Bangladesh', iso2: 'BD', dialCode: '880', lengths: [10] },
  { name: 'Qatar', iso2: 'QA', dialCode: '974', lengths: [8] },
  { name: 'Kuwait', iso2: 'KW', dialCode: '965', lengths: [8] },
  { name: 'Bahrain', iso2: 'BH', dialCode: '973', lengths: [8] },
  { name: 'Oman', iso2: 'OM', dialCode: '968', lengths: [8] },
  { name: 'Australia', iso2: 'AU', dialCode: '61', lengths: [9] },
  { name: 'Germany', iso2: 'DE', dialCode: '49', lengths: [10, 11] },
  { name: 'France', iso2: 'FR', dialCode: '33', lengths: [9] },
  { name: 'Malaysia', iso2: 'MY', dialCode: '60', lengths: [9, 10] },
  { name: 'Turkey', iso2: 'TR', dialCode: '90', lengths: [10] },
  { name: 'South Africa', iso2: 'ZA', dialCode: '27', lengths: [9] },
  { name: 'Indonesia', iso2: 'ID', dialCode: '62', lengths: [9, 10, 11] },
  { name: 'Singapore', iso2: 'SG', dialCode: '65', lengths: [8] },
];

export const DEFAULT_COUNTRY = COUNTRY_CODES[0];
