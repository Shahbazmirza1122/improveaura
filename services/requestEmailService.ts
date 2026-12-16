export interface RequestEmailAttachment {
  filename: string;
  contentType: string;
  // Base64-encoded file content — read client-side via FileReader before
  // the request is sent.
  contentBase64: string;
}

export interface RequestEmailResult {
  ok: boolean;
  viaGmail: boolean;
  message?: string;
  // True when Cc/Bcc/attachments were requested but the server fell back to
  // the Apps Script relay, which can't carry them — only the plain message
  // went out.
  droppedExtras?: boolean;
}

// Whether Cc/Bcc and attachments will actually work right now (direct Gmail
// SMTP configured) or would silently be dropped (Apps Script relay
// fallback). The composer uses this to hide/disable those controls instead
// of letting an admin fill them in only to have them vanish.
export async function getEmailCapabilities(): Promise<{ viaGmail: boolean }> {
  try {
    const response = await fetch('/api/email-capabilities');
    if (!response.ok) return { viaGmail: false };
    return await response.json();
  } catch {
    return { viaGmail: false };
  }
}

// The single-recipient "reply to this request" send — richer than the bulk
// campaign sender (services/campaignEmailService.ts): supports Cc, Bcc and
// file attachments, which only work over the direct Gmail SMTP path (see
// server.ts's /api/send-request-email).
export async function sendRequestEmail(params: {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  html: string;
  senderName?: string;
  attachments?: RequestEmailAttachment[];
}): Promise<RequestEmailResult> {
  const response = await fetch('/api/send-request-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok && typeof body.ok !== 'boolean') {
    throw new Error(body.message || body.error || `Server responded with ${response.status}`);
  }

  return body as RequestEmailResult;
}
