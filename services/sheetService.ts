
import { supabase } from "../lib/supabase";
import { sendCampaignEmail } from "./campaignEmailService";

// NOTE: Ensure your Google Apps Script is deployed as a Web App with:
// Execute as: "Me"
// Who has access: "Anyone"
const scriptUrl = 'https://script.google.com/macros/s/AKfycbzw73C-NQzPpF0mFAz4heqHvUHyXp7lzdqfN1hsRGsk-JdOfnk6NYvKdbt_zJ62v9kvxQ/exec'; 

export const submitToGoogleSheet = async (
  sheetName: string,
  data: Record<string, any>,
  options?: { sendConfirmation?: boolean }
) => {
  const now = new Date();
  const timestamp = now.toLocaleDateString() + ' ' + now.toLocaleTimeString();

  const formData = new URLSearchParams();
  formData.append('sheetName', sheetName);
  formData.append('Timestamp', timestamp);

  Object.keys(data).forEach(key => {
    const value = data[key] === undefined || data[key] === null ? '' : String(data[key]);
    formData.append(key, value);
  });

  try {
    // Save locally to Supabase as a form lead
    await supabase.from("posts").insert([{
      title: sheetName,
      category: "_form_lead_",
      content: JSON.stringify(data),
      status: "published",
      author: data["Full Name"] || data["Email Address"] || "Anonymous",
      excerpt: Object.values(data).filter(v => v).join(" | ").substring(0, 100)
    }]);
  } catch (e) {
    console.log("Failed to save lead to supabase", e);
  }

  // Most forms (Contact, Istikhara, Isme Azam, Prayer Requests, Dua, custom
  // service consultations, Donations) have no confirmation email at all today
  // — the submitter just sees an on-page success state. Send a short generic
  // "we've got it" email so they have something in their inbox too. Callers
  // with their own tailored confirmation (e.g. CartPage's order receipt) opt
  // out via { sendConfirmation: false } to avoid sending two emails.
  if (options?.sendConfirmation !== false) {
    const email =
      data["Email Address"] || data["Email"] || data["email"] || "";
    const fullName =
      data["Full Name"] ||
      [data["First Name"], data["Last Name"]].filter(Boolean).join(" ") ||
      "";
    if (email && email.trim() && email.trim().toLowerCase() !== "n/a") {
      try {
        await sendFormConfirmationEmail(email.trim(), fullName.trim(), data);
      } catch (e) {
        console.warn("Failed to send form confirmation email:", e);
      }
    }
  }

  try {
    await fetch(scriptUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
    });
    return true;
  } catch (error) {
    console.warn('Error submitting to Google Sheet:', error);
    return false;
  }
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Fields that are either redundant with the greeting/subject or internal
// bookkeeping — not useful for the submitter to see echoed back to them.
const CONFIRMATION_EMAIL_HIDDEN_FIELDS = new Set(['Timestamp', 'sheetName']);

// Renders the submitted form fields as a simple key/value list for the
// confirmation email, so the user can see exactly what they sent.
const renderSubmittedDataRows = (data: Record<string, any>): string =>
  Object.entries(data)
    .filter(([key, value]) => {
      if (CONFIRMATION_EMAIL_HIDDEN_FIELDS.has(key)) return false;
      if (value === undefined || value === null) return false;
      const str = String(value).trim();
      return str !== '' && str.toLowerCase() !== 'n/a';
    })
    .map(([key, value]) => `
      <p style="margin: 10px 0; font-size: 14px;">
        <strong style="color: #64748b; display: inline-block; min-width: 160px; vertical-align: top;">${escapeHtml(key)}:</strong>
        <span style="color: #334155; white-space: pre-wrap;">${escapeHtml(String(value))}</span>
      </p>
    `)
    .join('');

// Generic "we've received it" acknowledgement sent to whoever just filled out
// any form on the site — not a status update, just confirmation it arrived.
// When the submitted field data is passed in, it's echoed back in the email
// so the user can confirm exactly what they sent.
export const sendFormConfirmationEmail = async (
  toEmail: string,
  fullName?: string,
  data?: Record<string, any>
) => {
  const greetingName = fullName && fullName.trim() ? escapeHtml(fullName.trim()) : 'there';
  const detailsRows = data ? renderSubmittedDataRows(data) : '';

  const htmlBody = `
    <div style="font-family: 'Georgia', serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
      <div style="background-color: #384959; padding: 30px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 2px;">IMPROVEAURA.COM</h1>
        <p style="color: #bdddfc; margin: 8px 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Spiritual Sanctuary</p>
      </div>
      <div style="padding: 30px; color: #334155;">
        <p>As-salamu alaykum <strong>${greetingName}</strong>,</p>
        <p style="line-height: 1.6;">We have received your message with the following information:</p>
        ${detailsRows ? `
        <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #f1f5f9;">
          ${detailsRows}
        </div>
        ` : ''}
        <p style="line-height: 1.6;">Our spiritual team will reach out to you soon, In Sha Allah.</p>
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center;">
          <p>&copy; ${new Date().getFullYear()} Improveaura.com. All rights reserved.</p>
        </div>
      </div>
    </div>
  `;

  try {
    const result = await sendCampaignEmail([toEmail], 'Your Request Has Been Received - Improveaura.com', htmlBody, 'Improveaura.com');
    return result.failedCount === 0;
  } catch (error) {
    console.warn('Error sending form confirmation email:', error);
    return false;
  }
};

export const sendCustomEmail = async (
    recipients: string[],
    subject: string,
    htmlBody: string,
    senderName?: string
) => {
    const validRecipients = recipients.map(e => e.trim()).filter(Boolean);
    if (validRecipients.length === 0) return true;

    // Construct HTML Body
    const wrappedHtmlBody = `
      <div style="font-family: 'Georgia', serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #384959; padding: 30px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 2px;">IMPROVEAURA</h1>
          <p style="color: #bdddfc; margin: 8px 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Spiritual Sanctuary</p>
        </div>
        <div style="padding: 30px; color: #334155;">
          ${htmlBody}
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center;">
            <p>&copy; ${new Date().getFullYear()} Improveaura. All rights reserved.</p>
          </div>
        </div>
      </div>
    `;

    try {
        const result = await sendCampaignEmail(validRecipients, subject, wrappedHtmlBody, senderName);
        return result.failedCount === 0;
    } catch (error) {
        console.warn("Error sending custom email via relay:", error);
        return false;
    }
};

export const sendOrderEmail = async (orderData: any) => {
    // Construct HTML Body
    const htmlBody = `
      <div style="font-family: 'Georgia', serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #384959; padding: 30px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 2px;">IMPROVEAURA</h1>
          <p style="color: #bdddfc; margin: 8px 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Spiritual Sanctuary</p>
        </div>
        
        <div style="padding: 30px; color: #334155;">
          <h2 style="color: #384959; margin-top: 0;">Payment Receipt</h2>
          <p>As-salamu alaykum <strong>${orderData.fullName}</strong>,</p>
          <p>Your payment has been successfully processed. We have received your order for spiritual essentials.</p>
          
          <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 25px 0; border: 1px solid #f1f5f9;">
            <h3 style="margin-top: 0; color: #384959; font-size: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px;">Order Details</h3>
            
            <p style="margin: 10px 0; font-size: 14px;">
              <strong style="color: #64748b; display: inline-block; width: 120px;">Order ID:</strong>
              <span style="font-family: monospace; font-size: 15px;">${orderData.orderId}</span>
            </p>
            
            <p style="margin: 10px 0; font-size: 14px;">
              <strong style="color: #64748b; display: inline-block; width: 120px;">Items:</strong>
              <span>${orderData.details}</span>
            </p>
            
            <p style="margin: 10px 0; font-size: 14px;">
              <strong style="color: #64748b; display: inline-block; width: 120px;">Total Amount:</strong>
              <span style="color: #384959; font-weight: bold;">${orderData.total}</span>
            </p>
            
             <p style="margin: 10px 0; font-size: 14px;">
              <strong style="color: #64748b; display: inline-block; width: 120px;">Payment:</strong>
              <span>${orderData.paymentMethod}</span>
            </p>
          </div>
          
          <p style="line-height: 1.6;">Our team is preparing your items with care and specific duas for your protection. You will be notified once shipping begins.</p>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center;">
            <p>May this bring you Shifa and peace.</p>
            <p>&copy; ${new Date().getFullYear()} Improveaura. All rights reserved.</p>
          </div>
        </div>
      </div>
    `;

    try {
        const result = await sendCampaignEmail([orderData.email], `Order Confirmation #${orderData.orderId}`, htmlBody);
        return result.failedCount === 0;
    } catch (error) {
        console.warn("Error sending order email via relay:", error);
        return false;
    }
};

export interface DigitalDownloadItem {
    name: string;
    url: string;
}

export const sendDigitalDownloadEmail = async (
    toEmail: string,
    fullName: string,
    orderId: string,
    items: DigitalDownloadItem[]
) => {
    const itemsHtml = items.map(item => `
        <div style="margin: 14px 0; padding: 16px; background-color: #f8fafc; border: 1px solid #f1f5f9; border-radius: 8px;">
          <p style="margin: 0 0 10px; font-weight: bold; color: #384959;">${item.name}</p>
          <a href="${item.url}" style="display: inline-block; background-color: #384959; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 6px; font-size: 13px; font-weight: bold;">Download File</a>
        </div>
    `).join('');

    const htmlBody = `
      <div style="font-family: 'Georgia', serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background-color: #ffffff;">
        <div style="background-color: #384959; padding: 30px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 2px;">IMPROVEAURA</h1>
          <p style="color: #bdddfc; margin: 8px 0 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Spiritual Sanctuary</p>
        </div>

        <div style="padding: 30px; color: #334155;">
          <h2 style="color: #384959; margin-top: 0;">Your Download Is Ready</h2>
          <p>As-salamu alaykum <strong>${fullName}</strong>,</p>
          <p>Your payment for Order <strong>#${orderId}</strong> has been confirmed. You can download your digital item(s) below:</p>

          ${itemsHtml}

          <p style="line-height: 1.6; margin-top: 20px;">These links are also available any time from your account under <strong>My Orders</strong>. For security, each download link expires after 7 days — simply revisit My Orders to generate a fresh one.</p>

          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; text-align: center;">
            <p>May this bring you Shifa and peace.</p>
            <p>&copy; ${new Date().getFullYear()} Improveaura. All rights reserved.</p>
          </div>
        </div>
      </div>
    `;

    try {
        const result = await sendCampaignEmail([toEmail], `Your Download Is Ready - Order #${orderId}`, htmlBody);
        return result.failedCount === 0;
    } catch (error) {
        console.warn("Error sending digital download email via relay:", error);
        return false;
    }
};
