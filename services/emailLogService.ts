import { adminDb, adminApiFetch, loadAdminSession } from '../lib/adminAuth';

export interface EmailLogEntry {
  id: string;
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  // A trimmed preview of the message, not the full body — enough to show
  // "what did we say last time" in the UI without the log growing the way
  // storing every full email body forever would.
  bodyPreview: string;
  senderName: string;
  attachmentNames?: string[];
  status: 'sent' | 'failed';
  errorMessage?: string;
  sentAt: string;
}

// Keeps a record of every email sent from the "Email this requester"
// composer, in its own `email_logs` table (schema + RLS: EMAIL_LOGS_TABLE_SQL
// in lib/adminAuth.ts) — locked down the same way admin_users is (zero
// policies, so only the server's SECRET key can touch it). Reads/writes go
// through /api/admin/db/email_logs and /api/admin/email-logs (server.ts),
// the same admin-session-gated path already used for orders/reviews/
// analytics, not the public anon client.
const BODY_PREVIEW_LIMIT = 500;

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export async function logSentEmail(entry: {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  bodyHtml: string;
  senderName: string;
  attachmentNames?: string[];
  status: 'sent' | 'failed';
  errorMessage?: string;
}): Promise<void> {
  const session = loadAdminSession();
  if (!session) return;

  try {
    await adminApiFetch('/api/admin/email-logs', {
      method: 'POST',
      token: session.token,
      body: {
        to: entry.to,
        cc: entry.cc,
        bcc: entry.bcc,
        subject: entry.subject,
        bodyPreview: stripHtml(entry.bodyHtml).slice(0, BODY_PREVIEW_LIMIT),
        senderName: entry.senderName,
        attachmentNames: entry.attachmentNames,
        status: entry.status,
        errorMessage: entry.errorMessage,
      },
    });
  } catch (e) {
    console.warn('Failed to log sent email', e);
  }
}

export async function getSentEmailLog(toEmail: string, limit = 5): Promise<EmailLogEntry[]> {
  const email = toEmail.trim();
  if (!email) return [];

  const session = loadAdminSession();
  if (!session) return [];

  try {
    const rows = await adminDb.list('email_logs', session.token, {
      order: 'created_at.desc',
      limit,
      filters: { eq_to_email: email },
    });

    return (rows || []).map((row: any) => ({
      id: row.id,
      to: row.to_email,
      cc: row.cc || undefined,
      bcc: row.bcc || undefined,
      subject: row.subject,
      bodyPreview: row.body_preview || '',
      senderName: row.sender_name || '',
      attachmentNames: row.attachment_names || [],
      status: row.status,
      errorMessage: row.error_message || undefined,
      sentAt: row.created_at,
    }));
  } catch (e) {
    console.warn('Failed to load sent email log', e);
    return [];
  }
}
