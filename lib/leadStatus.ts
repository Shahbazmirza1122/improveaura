// Shared "New / Pending / Approved" bucketing used across every tab under
// Admin > Spiritual Requests (Overview + each per-service category). A
// request starts out unactioned ("new") and stays in the New Requests view
// for NEW_REQUEST_WINDOW_DAYS days. An admin can explicitly move it to
// Pending (still not fixed) or Approved (fixed) at any time, and once the
// window passes without a decision it falls into Pending so it never
// silently disappears from the queue.
export const NEW_REQUEST_WINDOW_DAYS = 3;

export type RequestBucket = 'new' | 'pending' | 'approved';
export type RequestBucketTab = RequestBucket | 'all';

export function getRequestBucket(
  createdAt: string | null | undefined,
  explicit?: 'pending' | 'approved' | null
): RequestBucket {
  if (explicit === 'approved') return 'approved';
  if (explicit === 'pending') return 'pending';

  const created = createdAt ? new Date(createdAt).getTime() : NaN;
  if (!Number.isFinite(created)) return 'pending';

  const windowMs = NEW_REQUEST_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return Date.now() - created <= windowMs ? 'new' : 'pending';
}

// Every `_form_lead_` row (posts.category) comes from arbitrary per-form
// JSON — each form on the site names its fields a little differently — so
// anything that needs a name/email out of one (the email composer, the
// Overview aggregate) has to go find them in whatever keys are actually
// there. Every known form uses "Email Address" / "Full Name" (see
// services/sheetService.ts's submitToGoogleSheet callers), so those are
// tried first, then a loose key-name match, then an `author` fallback the
// same way sheetService itself derived it when the lead was first saved.
export function getLeadContact(
  parsed: Record<string, string>,
  author?: string | null
): { name: string; email: string } {
  const emailKey =
    Object.keys(parsed).find((k) => k === 'Email Address') || Object.keys(parsed).find((k) => /email/i.test(k));
  const nameKey =
    Object.keys(parsed).find((k) => k === 'Full Name') || Object.keys(parsed).find((k) => /name/i.test(k));

  const email = (emailKey ? parsed[emailKey] : '') || '';
  const name = (nameKey ? parsed[nameKey] : '') || (author && author !== 'Anonymous' ? author : '');

  return { name: name.trim(), email: email.trim() };
}
