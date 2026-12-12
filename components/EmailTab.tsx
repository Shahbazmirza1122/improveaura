import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Loader2,
  Mail,
  CheckSquare,
  Square,
  UploadCloud,
  X,
  Info,
  Send,
  Users,
  Type,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ListChecks,
  FileEdit,
  Eye,
} from 'lucide-react';
import RichTextEditor from './RichTextEditor';
import {
  getAudienceSegments,
  parseEmailsFromText,
  AudienceSegment,
} from '../services/emailAudienceService';
import { sendCampaignEmail, CampaignSendResult } from '../services/campaignEmailService';

const StepBadge: React.FC<{ n: number }> = ({ n }) => (
  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-spirit-900 text-white text-xs font-bold shrink-0">
    {n}
  </span>
);

export const EmailTab: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [bodyData, setBodyData] = useState('');

  const [segments, setSegments] = useState<AudienceSegment[]>([]);
  const [isLoadingAudience, setIsLoadingAudience] = useState(false);
  const [selectedSegmentKeys, setSelectedSegmentKeys] = useState<string[]>([]);

  const [manualEmailsText, setManualEmailsText] = useState('');
  const [uploadedEmails, setUploadedEmails] = useState<string[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [senderName, setSenderName] = useState('Improveaura Team');

  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<CampaignSendResult | null>(null);
  const [sendErrorMsg, setSendErrorMsg] = useState('');

  // Campaign Audience popup
  const [isAudienceModalOpen, setIsAudienceModalOpen] = useState(false);

  // Email Preview popup
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // Test Email popup
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [testEmailInput, setTestEmailInput] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    loadAudience();
  }, []);

  const loadAudience = async () => {
    setIsLoadingAudience(true);
    try {
      const data = await getAudienceSegments();
      setSegments(data);
    } catch (e) {
      console.warn('Failed to load audience segments', e);
    } finally {
      setIsLoadingAudience(false);
    }
  };

  const segmentGroups = useMemo(() => {
    const groups: Record<string, AudienceSegment[]> = {};
    segments.forEach((s) => {
      if (!groups[s.group]) groups[s.group] = [];
      groups[s.group].push(s);
    });
    return groups;
  }, [segments]);

  const manualEmails = useMemo(() => parseEmailsFromText(manualEmailsText), [manualEmailsText]);

  const selectedSegmentEmails = useMemo(() => {
    const set = new Set<string>();
    segments
      .filter((s) => selectedSegmentKeys.includes(s.key))
      .forEach((s) => s.emails.forEach((e) => set.add(e)));
    return set;
  }, [segments, selectedSegmentKeys]);

  const finalEmails = useMemo(() => {
    const set = new Set<string>(selectedSegmentEmails);
    manualEmails.forEach((e) => set.add(e));
    uploadedEmails.forEach((e) => set.add(e));
    return Array.from(set);
  }, [selectedSegmentEmails, manualEmails, uploadedEmails]);

  const toggleSegment = (key: string) => {
    setSelectedSegmentKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const allSelected = segments.length > 0 && selectedSegmentKeys.length === segments.length;
  const toggleSelectAllSegments = () => {
    setSelectedSegmentKeys(allSelected ? [] : segments.map((s) => s.key));
  };

  const clearAllAudience = () => {
    setSelectedSegmentKeys([]);
    setManualEmailsText('');
    setUploadedEmails([]);
    setUploadedFileName('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const emails = parseEmailsFromText(text);
      setUploadedEmails(emails);
      setUploadedFileName(file.name);
    };
    reader.onerror = () => {
      setUploadedFileName('');
      setUploadedEmails([]);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const clearUploadedFile = () => {
    setUploadedEmails([]);
    setUploadedFileName('');
  };

  const parseRichTextToHtml = (jsonString: string) => {
    try {
      const data = JSON.parse(jsonString);
      if (data.version === 1 && Array.isArray(data.rows)) {
        let html = '<div style="width: 100%; max-width: 600px; margin: 0 auto; font-family: sans-serif;">';
        data.rows.forEach((row: any) => {
          html += '<table width="100%" border="0" cellpadding="0" cellspacing="0" style="margin-bottom: 15px;"><tr>';
          row.columns.forEach((col: any) => {
            html += `<td width="${col.width}%" valign="top" style="padding: 10px;">${col.content}</td>`;
          });
          html += '</tr></table>';
        });
        html += '</div>';
        return html;
      }
      return jsonString;
    } catch (e) {
      return jsonString;
    }
  };

  const previewHtml = useMemo(() => {
    const content =
      parseRichTextToHtml(bodyData) ||
      '<p style="color:#94a3b8;font-family:sans-serif;">Nothing to preview yet — start designing your email above.</p>';
    return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>body{margin:0;padding:20px;font-family:sans-serif;}</style></head><body>${content}</body></html>`;
  }, [bodyData]);

  const openTestModal = () => {
    setTestEmailInput('');
    setTestResult(null);
    setIsTestModalOpen(true);
  };

  const handleSendTestEmail = async () => {
    setTestResult(null);
    if (!testEmailInput || !testEmailInput.includes('@')) {
      setTestResult({ ok: false, text: 'Please enter a valid email address.' });
      return;
    }
    if (!subject.trim()) {
      setTestResult({ ok: false, text: 'Please enter an email subject first.' });
      return;
    }
    if (!bodyData.trim()) {
      setTestResult({ ok: false, text: 'Email design cannot be empty.' });
      return;
    }

    setIsSendingTest(true);
    const fullHtml = parseRichTextToHtml(bodyData);

    try {
      const result = await sendCampaignEmail([testEmailInput.trim()], `[TEST] ${subject}`, fullHtml, senderName);
      if (result.sent > 0) {
        setTestResult({ ok: true, text: `Test email successfully sent to ${testEmailInput}.` });
      } else {
        const reason = result.failed[0]?.message || 'Unknown error from the email relay.';
        setTestResult({ ok: false, text: `Delivery failed: ${reason}` });
      }
    } catch (err: any) {
      setTestResult({ ok: false, text: err.message || 'Failed to reach the email server.' });
    }
    setIsSendingTest(false);
  };

  const handleSendEmail = async () => {
    setSendResult(null);
    setSendErrorMsg('');

    if (finalEmails.length === 0) {
      setSendErrorMsg('No recipients selected. Pick an audience, type emails, or upload a list.');
      return;
    }
    if (!subject.trim()) {
      setSendErrorMsg('Please enter an email subject.');
      return;
    }
    if (!bodyData.trim()) {
      setSendErrorMsg('Email design cannot be empty.');
      return;
    }

    setIsSending(true);
    const fullHtml = parseRichTextToHtml(bodyData);

    try {
      const result = await sendCampaignEmail(finalEmails, subject, fullHtml, senderName);
      setSendResult(result);
      if (result.sent > 0) setSubject('');
    } catch (err: any) {
      setSendErrorMsg(err.message || 'Failed to reach the email server.');
    }

    setIsSending(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-spirit-900 via-spirit-800 to-spirit-700 rounded-2xl p-6 sm:p-7 shadow-lg relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-white/5 rounded-full" />
        <div className="absolute -right-2 bottom-0 w-24 h-24 bg-white/5 rounded-full" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Sparkles className="text-accent-400" size={24} />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">Email Campaigns</h1>
            <p className="text-slate-300 text-sm mt-1">
              Write your email, pick an audience, and send — in that order.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6 max-w-full">
        {/* STEP 1: Email Subject */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3">
            <StepBadge n={1} />
            <Type size={15} className="text-spirit-700" />
            Email Subject
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-spirit-500 transition"
            placeholder="Enter a compelling subject line..."
          />
        </div>

        {/* STEP 2: Email Design */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 w-full overflow-hidden">
          <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-4">
            <StepBadge n={2} />
            <FileEdit size={15} className="text-spirit-700" />
            Email Design
          </label>
          <RichTextEditor
            initialValue={bodyData}
            onChange={(val) => setBodyData(val)}
            minHeight={200}
          />

          <div className="mt-4 flex justify-start">
            <button
              type="button"
              onClick={() => setIsPreviewModalOpen(true)}
              className="inline-flex items-center gap-1.5 bg-gray-800 text-white font-bold text-xs py-2 px-3.5 rounded-lg hover:bg-gray-900 transition shadow-sm"
            >
              <Eye size={14} />
              Preview Email
            </button>
          </div>
        </div>

        {/* STEP 3: Campaign Audience, Sender Name & Send — one row */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-700">
              <StepBadge n={3} />
              Audience, Sender &amp; Send
            </div>
            <button
              onClick={openTestModal}
              type="button"
              className="inline-flex items-center gap-1.5 bg-gray-800 text-white font-bold text-xs py-1.5 px-3 rounded-lg hover:bg-gray-900 transition shadow-sm shrink-0"
            >
              <Mail size={13} />
              Send Test Email
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Campaign Audience */}
            <div>
              <label className="flex items-center gap-2 text-xs font-bold text-gray-700 mb-2">
                <Users size={14} className="text-spirit-700" />
                Campaign Audience
              </label>
              <button
                type="button"
                onClick={() => setIsAudienceModalOpen(true)}
                className="w-full h-[50px] bg-gray-800 text-white font-bold px-4 rounded-xl hover:bg-gray-900 transition shadow-sm flex items-center justify-center gap-2"
              >
                <Users size={16} />
                Select Audience
              </button>

              {finalEmails.length > 0 ? (
                <div className="flex items-center justify-between mt-1.5">
                  <p className="text-[11px] text-gray-400 flex items-start gap-1">
                    <Info size={12} className="mt-0.5 shrink-0" />
                    <span className="font-bold text-spirit-700">{finalEmails.length}</span>&nbsp;recipient(s) selected
                  </p>
                  <button
                    type="button"
                    onClick={clearAllAudience}
                    className="text-[11px] font-bold text-red-500 hover:text-red-600 transition shrink-0 ml-2"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-gray-400 mt-1.5 flex items-start gap-1">
                  <Info size={12} className="mt-0.5 shrink-0" />
                  Pick a segment, type emails, or upload a list.
                </p>
              )}
            </div>

            {/* Sender Name */}
            <div>
              <label className="flex items-center gap-2 text-xs font-bold text-gray-700 mb-2">
                <Users size={14} className="text-spirit-700" />
                Sender Name
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full h-[50px] px-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-spirit-500 transition"
                placeholder="e.g. Improveaura Team"
              />
              <p className="text-[11px] text-gray-400 mt-1.5 flex items-start gap-1">
                <Info size={12} className="mt-0.5 shrink-0" />
                Display name recipients see as the sender.
              </p>
            </div>

            {/* Send Campaign */}
            <div>
              <label className="flex items-center gap-2 text-xs font-bold text-gray-700 mb-2">
                <Send size={14} className="text-spirit-700" />
                Send Campaign
              </label>
              <button
                onClick={handleSendEmail}
                type="button"
                disabled={isSending || finalEmails.length === 0}
                className="w-full h-[50px] bg-spirit-800 text-white font-bold px-4 rounded-xl hover:bg-spirit-700 transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSending ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send size={16} /> Send To {finalEmails.length} Recipients
                  </>
                )}
              </button>
              <p className="text-[11px] text-gray-400 mt-1.5 flex items-start gap-1">
                <Info size={12} className="mt-0.5 shrink-0" />
                Sends to everyone selected as Campaign Audience.
              </p>
            </div>
          </div>
        </div>

        {/* Send Results */}
        {(sendErrorMsg || sendResult) && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-10">
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-4">
              <ListChecks size={15} className="text-spirit-700" />
              Send Results
            </label>

            {sendErrorMsg && (
              <div className="flex items-start gap-2 p-4 rounded-xl text-sm font-bold bg-red-50 text-red-700 border border-red-200">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                <span>{sendErrorMsg}</span>
              </div>
            )}

            {sendResult && (
              <div
                className={`p-4 rounded-xl border ${
                  sendResult.failedCount === 0
                    ? 'bg-green-50 border-green-200'
                    : sendResult.sent === 0
                    ? 'bg-red-50 border-red-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {sendResult.failedCount === 0 ? (
                    <CheckCircle2 size={18} className="text-green-600" />
                  ) : (
                    <AlertTriangle size={18} className={sendResult.sent === 0 ? 'text-red-600' : 'text-amber-600'} />
                  )}
                  <span className={sendResult.failedCount === 0 ? 'text-green-700' : sendResult.sent === 0 ? 'text-red-700' : 'text-amber-700'}>
                    Sent {sendResult.sent} of {sendResult.total} email(s) successfully.
                  </span>
                </div>

                {sendResult.failed.length > 0 && (
                  <div className="mt-3 max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {sendResult.failed.map((f, idx) => (
                      <div key={idx} className="text-xs bg-white/70 border border-red-100 rounded-lg px-3 py-2">
                        <span className="font-bold text-gray-700">{f.recipient}</span>
                        <span className="text-gray-500"> — {f.message || 'Unknown error'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Email Preview Popup */}
      {isPreviewModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-spirit-900/80 backdrop-blur-sm"
            onClick={() => setIsPreviewModalOpen(false)}
          />
          <div className="bg-white rounded-2xl w-full max-w-2xl relative z-10 shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100 max-h-[85vh] flex flex-col">
            <div className="bg-spirit-900 px-6 py-4 flex items-center justify-center relative shrink-0">
              <h3 className="text-lg font-serif font-bold text-white flex items-center gap-2">
                <Eye size={18} className="text-accent-400" />
                Email Preview
              </h3>
              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-1.5 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto">
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
                {/* Simulated email client header */}
                <div className="bg-white border-b border-gray-200 px-4 py-3 space-y-1">
                  <p className="text-xs text-gray-500">
                    <span className="font-bold text-gray-700">From:</span>{' '}
                    {senderName || 'Improveaura Team'}
                  </p>
                  <p className="text-xs text-gray-500">
                    <span className="font-bold text-gray-700">Subject:</span>{' '}
                    {subject || <span className="text-gray-400 italic">(no subject yet)</span>}
                  </p>
                </div>
                <iframe
                  title="Email preview"
                  srcDoc={previewHtml}
                  sandbox=""
                  className="w-full h-[420px] bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Campaign Audience Popup */}
      {isAudienceModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-spirit-900/80 backdrop-blur-sm"
            onClick={() => setIsAudienceModalOpen(false)}
          />
          <div className="bg-white rounded-2xl w-full max-w-lg relative z-10 shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100 max-h-[85vh] flex flex-col">
            <div className="bg-spirit-900 px-6 py-4 flex items-center justify-center relative shrink-0">
              <h3 className="text-lg font-serif font-bold text-white flex items-center gap-2">
                <Users size={18} className="text-accent-400" />
                Campaign Audience
              </h3>
              <button
                onClick={() => setIsAudienceModalOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-1.5 rounded-full"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto custom-scrollbar space-y-5">
              {/* Manual email entry */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-1.5">
                  <Type size={13} className="text-spirit-600" />
                  Type email addresses (comma separated)
                </label>
                <textarea
                  value={manualEmailsText}
                  onChange={(e) => setManualEmailsText(e.target.value)}
                  placeholder="e.g. ahmed@example.com, fatima@example.com"
                  rows={2}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:bg-white focus:border-spirit-500 transition resize-none"
                />
                {manualEmailsText.trim() && (
                  <p className="text-[11px] text-gray-400 mt-1">
                    {manualEmails.length} valid email(s) detected
                  </p>
                )}
              </div>

              {/* CSV / TXT upload */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-1.5">
                  <UploadCloud size={13} className="text-spirit-600" />
                  Upload email list (.csv or .txt)
                </label>
                {uploadedFileName ? (
                  <div className="flex items-center justify-between bg-spirit-50 border border-spirit-200 rounded-lg px-3 py-2">
                    <span className="text-xs font-semibold text-spirit-800 truncate">
                      {uploadedFileName} — {uploadedEmails.length} email(s)
                    </span>
                    <button
                      type="button"
                      onClick={clearUploadedFile}
                      className="text-gray-400 hover:text-red-500 transition shrink-0 ml-2"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 border border-dashed border-gray-300 rounded-lg text-xs font-semibold text-gray-500 hover:bg-gray-50 hover:border-spirit-400 transition"
                  >
                    <UploadCloud size={15} />
                    Choose a file...
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </div>

              {/* Submitted-form audience segments */}
              <div>
                <div
                  className="flex items-center justify-between py-2 border-b border-gray-100 cursor-pointer"
                  onClick={toggleSelectAllSegments}
                >
                  <span className="font-bold text-sm text-gray-700">Select All Segments</span>
                  {allSelected ? (
                    <CheckSquare className="text-spirit-600" size={18} />
                  ) : (
                    <Square className="text-gray-400" size={18} />
                  )}
                </div>

                {isLoadingAudience ? (
                  <div className="p-6 text-center text-gray-400 flex flex-col items-center gap-2">
                    <Loader2 className="animate-spin" size={22} />
                    <span className="text-xs">Loading submitted-form audiences...</span>
                  </div>
                ) : segments.length === 0 ? (
                  <div className="p-6 text-center text-gray-400 text-xs">
                    No form submissions with email addresses found yet.
                  </div>
                ) : (
                  Object.entries(segmentGroups).map(([groupName, groupSegments]) => (
                    <div key={groupName} className="pt-2">
                      <p className="py-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {groupName}
                      </p>
                      <div className="flex flex-wrap gap-2 pb-2">
                        {groupSegments.map((seg) => {
                          const isActive = selectedSegmentKeys.includes(seg.key);
                          return (
                            <button
                              type="button"
                              key={seg.key}
                              onClick={() => toggleSegment(seg.key)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                                isActive
                                  ? 'bg-spirit-700 border-spirit-700 text-white shadow-sm'
                                  : 'bg-white border-gray-200 text-gray-600 hover:border-spirit-400 hover:text-spirit-700'
                              }`}
                            >
                              {isActive ? <CheckCircle2 size={13} /> : null}
                              {seg.label}
                              <span className={isActive ? 'text-white/70' : 'text-gray-400'}>
                                ({seg.emails.length})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-5 border-t border-gray-100 flex items-center justify-between shrink-0 bg-gray-50">
              <span className="text-sm text-gray-600">
                <span className="font-bold text-spirit-900">{finalEmails.length}</span> recipient(s) selected
              </span>
              <button
                type="button"
                onClick={() => setIsAudienceModalOpen(false)}
                className="bg-spirit-800 text-white font-bold py-2.5 px-6 rounded-xl hover:bg-spirit-700 transition shadow-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Test Email Popup */}
      {isTestModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 animate-fade-in">
          <div
            className="absolute inset-0 bg-spirit-900/80 backdrop-blur-sm"
            onClick={() => setIsTestModalOpen(false)}
          />
          <div className="bg-white rounded-2xl w-full max-w-md relative z-10 shadow-2xl overflow-hidden animate-fade-in-up border border-slate-100">
            <div className="bg-spirit-900 px-6 py-4 flex items-center justify-center relative">
              <h3 className="text-lg font-serif font-bold text-white flex items-center gap-2">
                <Mail size={18} className="text-accent-400" />
                Send Test Email
              </h3>
              <button
                onClick={() => setIsTestModalOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors bg-white/10 hover:bg-white/20 p-1.5 rounded-full"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Where should we send the test?
                </label>
                <input
                  type="email"
                  autoFocus
                  value={testEmailInput}
                  onChange={(e) => setTestEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendTestEmail();
                  }}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-spirit-500 transition"
                  placeholder="Enter your email address..."
                />
                <p className="text-[11px] text-gray-400 mt-1.5">
                  Check your Spam or Promotions folder if it doesn't arrive within a minute.
                </p>
              </div>

              {testResult && (
                <div
                  className={`flex items-start gap-2 p-3 rounded-xl text-xs font-semibold ${
                    testResult.ok
                      ? 'bg-green-50 text-green-700 border border-green-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                  ) : (
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  )}
                  <span>{testResult.text}</span>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsTestModalOpen(false)}
                  className="flex-1 bg-gray-100 text-gray-600 font-bold py-3 rounded-xl hover:bg-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSendTestEmail}
                  disabled={isSendingTest || !testEmailInput}
                  className="flex-1 bg-spirit-800 text-white font-bold py-3 rounded-xl hover:bg-spirit-700 transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSendingTest ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
