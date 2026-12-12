export interface CampaignSendFailure {
  recipient: string;
  ok: boolean;
  message?: string;
}

export interface CampaignSendResult {
  total: number;
  sent: number;
  failedCount: number;
  failed: CampaignSendFailure[];
}

// Sends through our own server (/api/send-campaign-email) instead of posting
// to the Google Apps Script relay directly from the browser. The client-side
// path required `mode: 'no-cors'`, which always resolves "successfully" no
// matter what the script actually did — this way we get the script's real
// per-recipient response back.
export async function sendCampaignEmail(
  recipients: string[],
  subject: string,
  html: string,
  senderName?: string
): Promise<CampaignSendResult> {
  const response = await fetch('/api/send-campaign-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipients, subject, html, senderName }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.message || body.error || `Server responded with ${response.status}`);
  }

  return body as CampaignSendResult;
}
