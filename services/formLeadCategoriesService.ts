import { supabase } from '../lib/supabase';
import { getRequestBucket, getLeadContact, RequestBucket } from '../lib/leadStatus';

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

export interface FormLeadRecord {
  id: string;
  // The specific form it came from (Dua, Prayer Requests, ...) — what each
  // per-category tab scopes down to; this is the un-scoped, every-category
  // version used by Admin > Spiritual Requests > Overview.
  category: string;
  name: string;
  email: string;
  summary: string;
  createdAt: string;
  bucket: RequestBucket;
}

// Keys that already have their own column/field elsewhere (name, email,
// metadata) — skipped when picking a one-line summary out of whatever's
// left, so the summary doesn't just repeat the name back.
const SUMMARY_SKIP_KEYS = new Set([
  'Title',
  'category',
  '_leadStatus',
  'Full Name',
  "Mother's Name",
  'Email Address',
  'Date of Birth',
]);
const SUMMARY_PRIORITY_KEYS = ['Message', 'Purpose', 'Requesting Service'];

function buildLeadSummary(parsed: Record<string, string>): string {
  for (const key of SUMMARY_PRIORITY_KEYS) {
    if (parsed[key]) return String(parsed[key]);
  }
  const firstOther = Object.entries(parsed).find(([k, v]) => !SUMMARY_SKIP_KEYS.has(k) && v);
  return firstOther ? String(firstOther[1]) : '';
}

// Every `_form_lead_` row across every category/form — the data Admin >
// Spiritual Requests > Overview aggregates, instead of showing only the one
// narrow `_spiritual_request_` category it used to be scoped to (which left
// Overview showing "0 results" even when every other tab had real data).
export async function getAllFormLeads(): Promise<FormLeadRecord[]> {
  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('category', '_form_lead_')
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    return data.map((row: any) => {
      let parsed: Record<string, string> = {};
      try {
        parsed = JSON.parse(row.content);
      } catch {}

      const { name, email } = getLeadContact(parsed, row.author);
      const explicit =
        parsed._leadStatus === 'approved' ? 'approved' : parsed._leadStatus === 'pending' ? 'pending' : undefined;
      const createdAt = row.date || row.created_at;

      return {
        id: row.id,
        category: row.title || 'Other',
        name: name || 'Anonymous',
        email,
        summary: buildLeadSummary(parsed),
        createdAt,
        bucket: getRequestBucket(createdAt, explicit),
      };
    });
  } catch (err) {
    console.warn('Failed to load form leads:', err);
    return [];
  }
}

// Mirrors SpiritualRequestCategoryDetail's own handleSetStatus (which keeps
// its own optimistic-update copy since it already has the row's content
// loaded locally) — this version is for callers like Overview that only
// have the id and need to fetch-then-patch.
export async function setFormLeadStatus(id: string, status: 'pending' | 'approved'): Promise<boolean> {
  try {
    const { data } = await supabase.from('posts').select('content').eq('id', id).maybeSingle();
    let parsed: Record<string, any> = {};
    if (data?.content) {
      try {
        parsed = JSON.parse(data.content);
      } catch {}
    }
    parsed._leadStatus = status;

    const { error } = await supabase.from('posts').update({ content: JSON.stringify(parsed) }).eq('id', id);
    if (error) throw error;
    return true;
  } catch (err) {
    console.error('Failed to update form lead status:', err);
    return false;
  }
}
