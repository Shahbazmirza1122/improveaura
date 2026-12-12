import { supabase } from '../lib/supabase';

// Every form on the site that calls submitToGoogleSheet() writes a
// `_form_lead_` row whose `title` is the sheet/category name it was
// submitted under (see services/sheetService.ts). This is the known set of
// names used across the site today.
const BASE_FORM_LEAD_CATEGORIES = [
  'Dua',
  'Wazaif',
  'Istikhara',
  'Rohaani ilaaj',
  'Jaadu ki kaat',
  'Job Success',
  'Prayer Requests',
  'IsmeAzam',
  'Contact',
  'Wisdom Subscriber',
];

// Returns the known categories plus any other title actually found in the
// data (e.g. "Services" for store orders, or a one-off consultation service
// name), so a brand-new form category shows up automatically without a code
// change — matching the "Users & Leads" tab's own category list exactly.
export async function getFormLeadCategories(): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('posts')
      .select('title')
      .eq('category', '_form_lead_');

    if (error || !data) return BASE_FORM_LEAD_CATEGORIES;

    const dynamic = Array.from(
      new Set(data.map((d: any) => d.title).filter(Boolean))
    ).filter(
      (title) =>
        !BASE_FORM_LEAD_CATEGORIES.some(
          (b) => b.toLowerCase() === String(title).toLowerCase()
        )
    );

    return [...BASE_FORM_LEAD_CATEGORIES, ...dynamic];
  } catch (err) {
    console.warn('Failed to load form lead categories:', err);
    return BASE_FORM_LEAD_CATEGORIES;
  }
}
