import React, { useState, useEffect } from 'react';
import { Loader2, Trash2, Download, Mail, History, Sparkles, Clock, CheckCircle2, LucideIcon } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { BlogPost } from '../../types';
import { getRequestBucket, getLeadContact, RequestBucket, RequestBucketTab } from '../../lib/leadStatus';
import { RequestStatusTabs } from './RequestStatusTabs';
import { RequestEmailModal } from './RequestEmailModal';
import { EmailSentPopup } from './EmailSentPopup';
import { EmailHistoryPopup } from './EmailHistoryPopup';

interface SpiritualRequestCategoryDetailProps {
  category: string;
}

const BUCKET_BADGE: Record<RequestBucket, { label: string; className: string; icon: LucideIcon }> = {
  new: { label: 'New', className: 'bg-indigo-100 text-indigo-800', icon: Sparkles },
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-800', icon: Clock },
  approved: { label: 'Approved', className: 'bg-emerald-100 text-emerald-800', icon: CheckCircle2 },
};

// Full-detail table for one spiritual-service category (Dua, Wazaif,
// Istikhara, Rohaani Ilaj, Jaadu ki Kaat, Job Success, ...). These are the
// same `_form_lead_` rows already listed (mixed together) under Admin > Users
// — this view just scopes the table to a single category, the way the
// Prayer Requests / Spiritual Requests tabs already scope to their own data.
//
// On top of that it adds the New / All / Pending / Approved workflow: a
// request is "new" for its first few days, an admin can mark it Pending
// (still not fixed) or Approved (fixed), and the workflow status itself is
// stored under a reserved `_leadStatus` key inside the row's JSON `content`
// blob (never shown as a table column) so no schema change is needed.
export const SpiritualRequestCategoryDetail: React.FC<SpiritualRequestCategoryDetailProps> = ({
  category,
}) => {
  const [leads, setLeads] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<RequestBucketTab>('all');
  const [emailTarget, setEmailTarget] = useState<{ id: string; name: string; email: string } | null>(null);
  const [sentPopupName, setSentPopupName] = useState<string | null>(null);
  const [historyTarget, setHistoryTarget] = useState<{ name: string; email: string } | null>(null);

  useEffect(() => {
    fetchLeads();
    setActiveTab('all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const fetchLeads = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('category', '_form_lead_')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setLeads(
          data.filter(
            (lead: any) => (lead.title || '').toLowerCase() === category.toLowerCase()
          )
        );
      }
    } catch (e) {
      console.warn('Failed to fetch spiritual request leads', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this request?')) return;
    setLeads((prev) => prev.filter((l) => l.id !== id));
    try {
      await supabase.from('posts').delete().eq('id', id);
    } catch (e) {
      console.warn(e);
    }
  };

  const handleSetStatus = async (id: string, status: 'pending' | 'approved') => {
    const lead = leads.find((l) => l.id === id);
    if (!lead) return;
    let parsed: Record<string, any> = {};
    if (lead.content) {
      try {
        parsed = JSON.parse(lead.content);
      } catch (e) {}
    }
    parsed._leadStatus = status;
    const newContent = JSON.stringify(parsed);

    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, content: newContent } : l)));
    try {
      await supabase.from('posts').update({ content: newContent }).eq('id', id);
    } catch (e) {
      console.warn('Failed to update request status', e);
    }
  };

  const parsedDataMap = new Map<string, Record<string, string>>();
  const bucketMap = new Map<string, RequestBucket>();
  const currentHeaders = new Set<string>();

  leads.forEach((lead) => {
    let parsed: Record<string, string> = {};
    if (lead.content) {
      try {
        parsed = JSON.parse(lead.content);
      } catch (e) {}
    }
    parsedDataMap.set(lead.id, parsed);

    const explicit =
      parsed._leadStatus === 'approved' ? 'approved' : parsed._leadStatus === 'pending' ? 'pending' : undefined;
    bucketMap.set(lead.id, getRequestBucket(lead.date || lead.created_at, explicit));

    Object.keys(parsed).forEach((k) => {
      if (k !== 'Title' && k !== 'category' && k !== 'Requesting Service' && k !== '_leadStatus') {
        currentHeaders.add(k);
      }
    });
  });

  const headersArray = Array.from(currentHeaders);

  const counts: Record<RequestBucketTab, number> = { new: 0, all: leads.length, pending: 0, approved: 0 };
  leads.forEach((lead) => {
    const b = bucketMap.get(lead.id);
    if (b) counts[b]++;
  });

  const filteredLeads = leads.filter((lead) => {
    if (activeTab !== 'all' && bucketMap.get(lead.id) !== activeTab) return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const parsed = parsedDataMap.get(lead.id) || {};
    return Object.values(parsed).some((v) => String(v).toLowerCase().includes(q));
  });

  const handleExportCSV = () => {
    if (filteredLeads.length === 0) return;

    const headerArray = ['Date', ...headersArray];
    let csv = headerArray.join(',') + '\n';

    filteredLeads.forEach((lead) => {
      const parsed = parsedDataMap.get(lead.id) || {};
      const row = [
        new Date(lead.date || lead.created_at || '').toLocaleDateString(),
        ...headersArray.map((h) => parsed[h] || ''),
      ];
      csv += row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${category.toLowerCase().replace(/\s+/g, '-')}-requests-${
      new Date().toISOString().split('T')[0]
    }.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-2">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-spirit-50 border border-spirit-200 text-spirit-700 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles size={13} className="text-spirit-700" />
            <span>Spiritual Requests</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-gray-800">
            {category === 'IsmeAzam' ? 'Ism-e-Azam' : category}
          </h1>
          <p className="text-gray-500 mt-1 text-sm">
            Every "{category}" request submitted from the site.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          disabled={filteredLeads.length === 0}
          className="bg-spirit-800 text-white font-bold py-2.5 px-6 rounded-lg hover:bg-spirit-700 transition shadow-md flex items-center cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Download size={18} className="mr-2" /> Export CSV
        </button>
      </div>

      <RequestStatusTabs
        active={activeTab}
        onChange={setActiveTab}
        counts={counts}
        search={{
          value: searchQuery,
          onChange: setSearchQuery,
          placeholder: "Search this category's requests...",
        }}
      />

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin text-spirit-500" />
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {filteredLeads.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              <Sparkles size={32} className="mx-auto mb-2 text-gray-300" />
              No "{category}" requests found{activeTab !== 'all' ? ` in ${activeTab}` : ''} yet.
            </div>
          ) : (
            <div className="overflow-auto max-h-[70vh]">
              <table className="w-full text-left border-collapse">
                {/* Sticky header: position:sticky is set on each <th> (not
                    <tr>/<thead>) because that's the only form browsers
                    support reliably inside a table. It sticks to the top of
                    this div's own scrollport — which only works because this
                    div scrolls vertically itself (max-h + overflow-auto);
                    plain overflow-x-auto silently breaks sticky here since it
                    forces overflow-y to "auto" against the *page's* scroller
                    instead of this one. */}
                <thead>
                  <tr className="text-xs text-gray-500 uppercase tracking-wider">
                    <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-3 py-2.5 font-semibold whitespace-nowrap">Date</th>
                    {headersArray.map((header) => (
                      <th
                        key={header}
                        className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-3 py-2.5 font-semibold whitespace-nowrap"
                      >
                        {header}
                      </th>
                    ))}
                    <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-3 py-2.5 font-semibold whitespace-nowrap">Status</th>
                    <th className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 px-3 py-2.5 font-semibold text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredLeads.map((lead) => {
                    const parsed = parsedDataMap.get(lead.id) || {};
                    const bucket = bucketMap.get(lead.id) || 'new';
                    const badge = BUCKET_BADGE[bucket];
                    const BadgeIcon = badge.icon;
                    return (
                      <tr key={lead.id} className="hover:bg-gray-50/50 transition">
                        <td className="px-3 py-2.5 text-sm text-gray-500 whitespace-nowrap">
                          {new Date(lead.date || lead.created_at || '').toLocaleDateString()}
                          <span className="block text-xs text-gray-400 mt-1">
                            {new Date(lead.date || lead.created_at || '').toLocaleTimeString()}
                          </span>
                        </td>
                        {headersArray.map((header) => (
                          <td
                            key={header}
                            className="px-3 py-2.5 text-sm text-gray-700 max-w-[160px] truncate"
                            title={parsed[header]}
                          >
                            {parsed[header] || '-'}
                          </td>
                        ))}
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.className}`}
                          >
                            <BadgeIcon size={12} />
                            <span>{badge.label}</span>
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => setEmailTarget({ id: lead.id, ...getLeadContact(parsed, lead.author) })}
                              title="Email this requester"
                              className="text-gray-400 hover:text-spirit-700 p-2 rounded-full hover:bg-spirit-50 transition cursor-pointer"
                            >
                              <Mail size={16} />
                            </button>
                            <button
                              onClick={() => setHistoryTarget(getLeadContact(parsed, lead.author))}
                              title="View email history"
                              className="text-gray-400 hover:text-gray-700 p-2 rounded-full hover:bg-gray-100 transition cursor-pointer"
                            >
                              <History size={16} />
                            </button>
                            {bucket !== 'pending' && (
                              <button
                                onClick={() => handleSetStatus(lead.id, 'pending')}
                                title="Mark as Pending"
                                className="text-gray-400 hover:text-amber-600 p-2 rounded-full hover:bg-amber-50 transition cursor-pointer"
                              >
                                <Clock size={16} />
                              </button>
                            )}
                            {bucket !== 'approved' && (
                              <button
                                onClick={() => handleSetStatus(lead.id, 'approved')}
                                title="Mark as Approved"
                                className="text-gray-400 hover:text-emerald-600 p-2 rounded-full hover:bg-emerald-50 transition cursor-pointer"
                              >
                                <CheckCircle2 size={16} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(lead.id)}
                              className="text-gray-400 hover:text-red-600 p-2 rounded-full hover:bg-red-50 transition cursor-pointer"
                              title="Delete Request"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <RequestEmailModal
        isOpen={!!emailTarget}
        onClose={() => setEmailTarget(null)}
        onSent={() => {
          if (emailTarget) {
            handleSetStatus(emailTarget.id, 'approved');
            setSentPopupName(emailTarget.name);
          }
        }}
        recipientName={emailTarget?.name || ''}
        recipientEmail={emailTarget?.email || ''}
      />

      <EmailSentPopup recipientName={sentPopupName} onClose={() => setSentPopupName(null)} />

      <EmailHistoryPopup
        isOpen={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        recipientName={historyTarget?.name || ''}
        recipientEmail={historyTarget?.email || ''}
      />
    </div>
  );
};

export default SpiritualRequestCategoryDetail;
