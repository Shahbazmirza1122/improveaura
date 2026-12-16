import React, { useEffect, useState } from 'react';
import { X, History, Mail, Loader2, CheckCircle2, AlertCircle, Paperclip } from 'lucide-react';
import { getSentEmailLog, EmailLogEntry } from '../../services/emailLogService';

interface EmailHistoryPopupProps {
  isOpen: boolean;
  onClose: () => void;
  recipientName: string;
  recipientEmail: string;
}

// A dedicated "tracking" view for the email_logs records kept by
// services/emailLogService.ts — opened from its own icon on every row
// (separate from the mail icon that opens RequestEmailModal), so an admin
// can check what's already been sent to someone without opening the
// composer at all.
export const EmailHistoryPopup: React.FC<EmailHistoryPopupProps> = ({
  isOpen,
  onClose,
  recipientName,
  recipientEmail,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [entries, setEntries] = useState<EmailLogEntry[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setEntries([]);
    if (!recipientEmail.trim()) return;
    setIsLoading(true);
    getSentEmailLog(recipientEmail, 20).then((rows) => {
      setEntries(rows);
      setIsLoading(false);
    });
  }, [isOpen, recipientEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
              <History size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-gray-900">Email History</h3>
              <p className="text-xs text-gray-500 truncate">
                {recipientName || 'This requester'}
                {recipientEmail ? ` · ${recipientEmail}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 max-h-[70vh] overflow-y-auto">
          {!recipientEmail.trim() ? (
            <div className="text-center text-gray-400 py-10">
              <Mail size={32} className="mx-auto mb-2 text-gray-300" />
              <p className="text-sm font-bold text-gray-500">No email on file</p>
              <p className="text-xs text-gray-400 mt-1">There's no address to look up a history for.</p>
            </div>
          ) : isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-7 h-7 animate-spin text-spirit-500" />
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center text-gray-400 py-10">
              <History size={32} className="mx-auto mb-2 text-gray-300" />
              <p className="text-sm font-bold text-gray-500">No emails sent yet</p>
              <p className="text-xs text-gray-400 mt-1">Nothing's been sent to this person from here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <div key={entry.id} className="border border-gray-200 rounded-xl p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">{entry.subject}</p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {new Date(entry.sentAt).toLocaleDateString()} ·{' '}
                        {new Date(entry.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {entry.senderName ? ` · from ${entry.senderName}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        entry.status === 'sent' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {entry.status === 'sent' ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
                      {entry.status === 'sent' ? 'Sent' : 'Failed'}
                    </span>
                  </div>

                  {entry.bodyPreview && <p className="text-xs text-gray-600 mt-2 line-clamp-3">{entry.bodyPreview}</p>}

                  {(entry.cc || entry.bcc) && (
                    <p className="text-[11px] text-gray-400 mt-2">
                      {entry.cc && <>Cc: {entry.cc} </>}
                      {entry.bcc && <>Bcc: {entry.bcc}</>}
                    </p>
                  )}

                  {entry.attachmentNames && entry.attachmentNames.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {entry.attachmentNames.map((name, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-[10px] text-gray-600"
                        >
                          <Paperclip size={10} /> {name}
                        </span>
                      ))}
                    </div>
                  )}

                  {entry.status === 'failed' && entry.errorMessage && (
                    <p className="text-[11px] text-red-500 mt-2">{entry.errorMessage}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailHistoryPopup;
