import { supabase } from '../lib/supabase';
import { getPrayerRequestsList } from './prayerRequestService';

export interface AudienceSegment {
  key: string;
  label: string;
  group: string;
  emails: string[];
}

// Every form on the site that calls submitToGoogleSheet() also writes a
// `_form_lead_` row (see services/sheetService.ts), so this list — plus
// whatever other titles actually show up in the data — already covers
// virtually every form submitted anywhere on the site.
const KNOWN_FORM_TITLES = [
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
  'Donations',
  'Services',
];

function extractEmail(rawContent: string | null | undefined): string | null {
  if (!rawContent) return null;
  try {
    const parsed = JSON.parse(rawContent);
    const email =
      parsed['Email Address'] ||
      parsed['email'] ||
      parsed['Email'] ||
      parsed['Email_Address'];
    if (email && typeof email === 'string' && email.includes('@')) {
      return email.trim().toLowerCase();
    }
  } catch {}
  return null;
}

function prettyLabel(title: string): string {
  if (title === 'IsmeAzam') return 'Ism-e-Azam';
  return title;
}

export async function getAudienceSegments(): Promise<AudienceSegment[]> {
  const segments: AudienceSegment[] = [];

  // 1. Generic form leads — covers every submitToGoogleSheet-backed form
  let leads: any[] = [];
  try {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('category', '_form_lead_');
    if (!error && data) leads = data;
  } catch (err) {
    console.warn('Failed to fetch form leads for audience build:', err);
  }

  const titles = Array.from(
    new Set([...KNOWN_FORM_TITLES, ...leads.map((l) => l.title).filter(Boolean)])
  );

  titles.forEach((title) => {
    const matching = leads.filter(
      (l) => (l.title || '').toLowerCase() === title.toLowerCase()
    );
    const emails = Array.from(
      new Set(
        matching
          .map((l) => extractEmail(l.content))
          .filter((e): e is string => !!e)
      )
    );
    if (emails.length > 0) {
      segments.push({
        key: `form:${title}`,
        label: prettyLabel(title),
        group: 'Form Submissions',
        emails,
      });
    }
  });

  // 2. Prayer Request sub-segments — structured data from the dedicated
  // Prayer Request feature, split by which radio option was chosen.
  try {
    const prayerRequests = await getPrayerRequestsList();
    const selfEmails = Array.from(
      new Set(
        prayerRequests
          .filter((r) => r.type === 'self' && r.email && r.email.includes('@'))
          .map((r) => r.email.trim().toLowerCase())
      )
    );
    const deceasedEmails = Array.from(
      new Set(
        prayerRequests
          .filter((r) => r.type === 'deceased' && r.email && r.email.includes('@'))
          .map((r) => r.email.trim().toLowerCase())
      )
    );

    if (selfEmails.length > 0) {
      segments.push({
        key: 'prayer:self',
        label: 'Pray For Me',
        group: 'Prayer Requests',
        emails: selfEmails,
      });
    }
    if (deceasedEmails.length > 0) {
      segments.push({
        key: 'prayer:deceased',
        label: 'Pray For My Deceased',
        group: 'Prayer Requests',
        emails: deceasedEmails,
      });
    }
  } catch (err) {
    console.warn('Failed to fetch prayer requests for audience build:', err);
  }

  return segments;
}

// Accepts newline, comma, or semicolon separated text and returns the set of
// well-formed, de-duplicated, lower-cased email addresses within it.
export function parseEmailsFromText(text: string): string[] {
  if (!text) return [];
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return Array.from(
    new Set(
      text
        .split(/[\n,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => EMAIL_RE.test(e))
    )
  );
}
