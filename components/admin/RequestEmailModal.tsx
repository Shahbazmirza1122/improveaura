import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  X,
  Send,
  Loader2,
  AlertCircle,
  Lock,
  Paperclip,
  FileText,
  ChevronDown,
  ChevronUp,
  History,
} from 'lucide-react';
import SimpleRichTextEditor from '../SimpleRichTextEditor';
import { sendRequestEmail, getEmailCapabilities, RequestEmailAttachment } from '../../services/requestEmailService';
import { logSentEmail, getSentEmailLog, EmailLogEntry } from '../../services/emailLogService';

// The site's outgoing mail relay (Google Apps Script — see server.ts's
// relaySendOne, used as a fallback) always sends from the one account it's
// bound to and can't carry Cc/Bcc or attachments. Direct Gmail SMTP
// (GMAIL_USER/GMAIL_APP_PASSWORD) supports all of it — see
// getEmailCapabilities() below, which is how this composer knows which mode
// it's in.
const SENDER_OPTIONS = ['Improveaura Support', 'Improveaura Team', 'Jaadu Ki Kaat Spiritual Guidance'];

const MAX_ATTACHMENTS_BYTES = 15 * 1024 * 1024; // 15MB combined, well under Gmail's ~25MB message cap once base64-encoded

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const parseEmailList = (value: string): { valid: string[]; invalid: string[] } => {
  const parts = value.split(',').map((p) => p.trim()).filter(Boolean);
  return { valid: parts.filter(isValidEmail), invalid: parts.filter((p) => !isValidEmail(p)) };
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.split(',')[1] || '');
    };
    reader.onerror = () => reject(new Error(`Could not read "${file.name}"`));
    reader.readAsDataURL(file);
  });

interface PendingAttachment {
  id: string;
  file: File;
}

interface RequestEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Fired right after the email sends successfully, before onClose — lets
  // the caller move the request to the Approved tab and show the
  // "Congratulations" popup.
  onSent?: () => void;
  recipientName: string;
  recipientEmail: string;
}

// One shared "reply to this request" composer, opened from the mail icon on
// every row across every Spiritual Requests tab (Overview + each category).
// The recipient is locked to whatever email was auto-picked up from the
// request's own data — display-only, never free text. Everything else
// mirrors a real Gmail compose window: Cc/Bcc, a formatted message body,
// file attachments, and a quick look at emails sent to this person before.
export const RequestEmailModal: React.FC<RequestEmailModalProps> = ({
  isOpen,
  onClose,
  onSent,
  recipientName,
  recipientEmail,
}) => {
  const [senderName, setSenderName] = useState(SENDER_OPTIONS[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [composeKey, setComposeKey] = useState(0);
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [canUseExtras, setCanUseExtras] = useState(false);
  const [history, setHistory] = useState<EmailLogEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getEmailCapabilities().then((caps) => setCanUseExtras(caps.viaGmail));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setSenderName(SENDER_OPTIONS[0]);
    setSubject(recipientName ? `Regarding your request, ${recipientName}` : 'Regarding your request');
    setMessage('');
    setComposeKey((k) => k + 1); // forces SimpleRichTextEditor to mount fresh and empty — see its own doc comment
    setCc('');
    setBcc('');
    setShowCcBcc(false);
    setAttachments([]);
    setSending(false);
    setResult(null);
    setShowHistory(false);
    setHistory([]);
    if (recipientEmail.trim()) {
      getSentEmailLog(recipientEmail.trim()).then(setHistory);
    }
  }, [isOpen, recipientEmail, recipientName]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasValidRecipient = isValidEmail(recipientEmail);
  const totalAttachmentBytes = attachments.reduce((sum, a) => sum + a.file.size, 0);

  const handleAttachFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const incoming = Array.from(files);
    const incomingBytes = incoming.reduce((sum, f) => sum + f.size, 0);
    if (totalAttachmentBytes + incomingBytes > MAX_ATTACHMENTS_BYTES) {
      setResult({ ok: false, message: `Attachments can't exceed ${formatBytes(MAX_ATTACHMENTS_BYTES)} combined.` });
      return;
    }
    setAttachments((prev) => [...prev, ...incoming.map((file) => ({ id: crypto.randomUUID(), file }))]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSend = async () => {
    if (!hasValidRecipient) {
      setResult({ ok: false, message: "This request has no valid email on file — nothing to send to." });
      return;
    }
    if (!subject.trim()) {
      setResult({ ok: false, message: 'Add a subject line.' });
      return;
    }
    if (!stripHtml(message)) {
      setResult({ ok: false, message: 'Write a message before sending.' });
      return;
    }
    const ccParsed = parseEmailList(cc);
    const bccParsed = parseEmailList(bcc);
    if (ccParsed.invalid.length) {
      setResult({ ok: false, message: `That Cc address doesn't look right: ${ccParsed.invalid[0]}` });
      return;
    }
    if (bccParsed.invalid.length) {
      setResult({ ok: false, message: `That Bcc address doesn't look right: ${bccParsed.invalid[0]}` });
      return;
    }

    const ccValue = ccParsed.valid.join(', ') || undefined;
    const bccValue = bccParsed.valid.join(', ') || undefined;

    setSending(true);
    setResult(null);
    try {
      const encodedAttachments: RequestEmailAttachment[] = await Promise.all(
        attachments.map(async (a) => ({
          filename: a.file.name,
          contentType: a.file.type || 'application/octet-stream',
          contentBase64: await fileToBase64(a.file),
        }))
      );

      const res = await sendRequestEmail({
        to: recipientEmail.trim(),
        cc: ccValue,
        bcc: bccValue,
        subject: subject.trim(),
        html: message,
        senderName,
        attachments: encodedAttachments,
      });

      await logSentEmail({
        to: recipientEmail.trim(),
        cc: ccValue,
        bcc: bccValue,
        subject: subject.trim(),
        bodyHtml: message,
        senderName,
        attachmentNames: attachments.map((a) => a.file.name),
        status: res.ok ? 'sent' : 'failed',
        errorMessage: res.ok ? undefined : res.message,
      });

      if (res.ok) {
        onSent?.();
        onClose();
      } else {
        setResult({ ok: false, message: res.message || 'The email relay reported a failure.' });
      }
    } catch (err: any) {
      await logSentEmail({
        to: recipientEmail.trim(),
        cc: ccValue,
        bcc: bccValue,
        subject: subject.trim(),
        bodyHtml: message,
        senderName,
        attachmentNames: attachments.map((a) => a.file.name),
        status: 'failed',
        errorMessage: err.message,
      });
      setResult({ ok: false, message: err.message || 'Failed to send email.' });
    } finally {
      setSending(false);
    }
  };

  const fieldLabel = 'block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1';
  const fieldInput =
    'w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:bg-white focus:border-spirit-700 transition';

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-spirit-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-spirit-800 text-white flex items-center justify-center shrink-0">
              <Mail size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-gray-900">Send Email</h3>
              <p className="text-xs text-gray-500 truncate">To {recipientName || 'this requester'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
          <div>
            <label className={fieldLabel}>Send As</label>
            <select
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              className={`${fieldInput} cursor-pointer`}
            >
              {SENDER_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`${fieldLabel} mb-0`}>
                To <span className="normal-case font-medium text-gray-400">(auto-picked from this request)</span>
              </label>
              {canUseExtras && !showCcBcc && (
                <button
                  type="button"
                  onClick={() => setShowCcBcc(true)}
                  className="text-[11px] font-bold text-spirit-700 hover:text-spirit-900 cursor-pointer"
                >
                  Cc/Bcc
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="email"
                value={recipientEmail || ''}
                readOnly
                disabled
                placeholder="No email on file"
                className="w-full px-3 py-2 pr-9 bg-gray-100 border border-gray-200 rounded-lg text-sm text-gray-700 outline-none cursor-not-allowed"
              />
              <Lock size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
            </div>
            {!hasValidRecipient && (
              <p className="text-[11px] text-amber-600 mt-1">
                No valid email was found for this request, so it can't be sent yet.
              </p>
            )}
          </div>

          {canUseExtras && showCcBcc && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={fieldLabel}>Cc</label>
                <input
                  type="text"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  placeholder="comma-separated emails"
                  className={fieldInput}
                />
              </div>
              <div>
                <label className={fieldLabel}>Bcc</label>
                <input
                  type="text"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  placeholder="comma-separated emails"
                  className={fieldInput}
                />
              </div>
            </div>
          )}

          <div>
            <label className={fieldLabel}>Subject</label>
            <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className={fieldInput} />
          </div>

          <div>
            <label className={fieldLabel}>Message</label>
            <SimpleRichTextEditor
              key={composeKey}
              value={message}
              onChange={setMessage}
              placeholder="Write your reply..."
              minHeight="140px"
            />
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => handleAttachFiles(e.target.files)}
            />
            {canUseExtras ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 text-xs font-bold text-spirit-700 hover:text-spirit-900 cursor-pointer"
              >
                <Paperclip size={14} /> Attach files
              </button>
            ) : (
              <p className="text-[11px] text-gray-400">
                Cc/Bcc and attachments need direct Gmail sending set up (GMAIL_USER/GMAIL_APP_PASSWORD) — only the
                plain message can be sent right now.
              </p>
            )}
            {attachments.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {attachments.map((a) => (
                  <span
                    key={a.id}
                    className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-gray-100 border border-gray-200 text-xs text-gray-700"
                  >
                    <FileText size={13} className="text-gray-400 shrink-0" />
                    <span className="max-w-[140px] truncate">{a.file.name}</span>
                    <span className="text-gray-400">({formatBytes(a.file.size)})</span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(a.id)}
                      className="p-0.5 rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {history.length > 0 && (
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setShowHistory((s) => !s)}
                className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 text-xs font-bold text-gray-600 cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <History size={14} /> Sent to this person before ({history.length})
                </span>
                {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              {showHistory && (
                <div className="divide-y divide-gray-100 max-h-40 overflow-y-auto">
                  {history.map((h) => (
                    <div key={h.id} className="px-3 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-gray-800 truncate">{h.subject}</span>
                        <span
                          className={`shrink-0 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                            h.status === 'sent' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {h.status === 'sent' ? 'Sent' : 'Failed'}
                        </span>
                      </div>
                      <p className="text-gray-400 mt-0.5">{new Date(h.sentAt).toLocaleString()}</p>
                      {h.bodyPreview && <p className="text-gray-500 mt-1 line-clamp-2">{h.bodyPreview}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {result && !result.ok && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold bg-red-50 text-red-700">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{result.message}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100 bg-gray-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-bold text-gray-600 hover:bg-gray-200 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || !hasValidRecipient}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-spirit-800 text-white hover:bg-spirit-700 transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            {sending ? 'Sending...' : 'Send Email'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RequestEmailModal;
