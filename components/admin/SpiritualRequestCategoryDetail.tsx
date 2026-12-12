import React, { useState, useEffect } from 'react';
import { Loader2, Trash2, Download, Search, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { BlogPost } from '../../types';

interface SpiritualRequestCategoryDetailProps {
  category: string;
}

// Full-detail table for one spiritual-service category (Dua, Wazaif,
// Istikhara, Rohaani Ilaj, Jaadu ki Kaat, Job Success, ...). These are the
// same `_form_lead_` rows already listed (mixed together) under Admin > Users
// — this view just scopes the table to a single category, the way the
// Prayer Requests / Spiritual Requests tabs already scope to their own data.
export const SpiritualRequestCategoryDetail: React.FC<SpiritualRequestCategoryDetailProps> = ({
  category,
}) => {
  const [leads, setLeads] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchLeads();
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

  const parsedDataMap = new Map<string, Record<string, string>>();
  const currentHeaders = new Set<string>();

  leads.forEach((lead) => {
    let parsed: Record<string, string> = {};
    if (lead.content) {
      try {
        parsed = JSON.parse(lead.content);
      } catch (e) {}
    }
    parsedDataMap.set(lead.id, parsed);
    Object.keys(parsed).forEach((k) => {
      if (k !== 'Title' && k !== 'category' && k !== 'Requesting Service') {
        currentHeaders.add(k);
      }
    });
  });

  const headersArray = Array.from(currentHeaders);

  const filteredLeads = leads.filter((lead) => {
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

      <div className="relative w-full sm:w-96">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search this category's requests..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:border-spirit-500 transition"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin text-spirit-500" />
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {filteredLeads.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              <Sparkles size={32} className="mx-auto mb-2 text-gray-300" />
              No "{category}" requests found yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs text-gray-500 uppercase tracking-wider">
                    <th className="px-6 py-4 font-semibold whitespace-nowrap">Date</th>
                    {headersArray.map((header) => (
                      <th key={header} className="px-6 py-4 font-semibold whitespace-nowrap">
                        {header}
                      </th>
                    ))}
                    <th className="px-6 py-4 font-semibold text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredLeads.map((lead) => {
                    const parsed = parsedDataMap.get(lead.id) || {};
                    return (
                      <tr key={lead.id} className="hover:bg-gray-50/50 transition">
                        <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">
                          {new Date(lead.date || lead.created_at || '').toLocaleDateString()}
                          <span className="block text-xs text-gray-400 mt-1">
                            {new Date(lead.date || lead.created_at || '').toLocaleTimeString()}
                          </span>
                        </td>
                        {headersArray.map((header) => (
                          <td
                            key={header}
                            className="px-6 py-4 text-sm text-gray-700 max-w-[220px] truncate"
                            title={parsed[header]}
                          >
                            {parsed[header] || '-'}
                          </td>
                        ))}
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleDelete(lead.id)}
                            className="text-gray-400 hover:text-red-600 p-2 rounded-full hover:bg-red-50 transition"
                            title="Delete Request"
                          >
                            <Trash2 size={16} />
                          </button>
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
    </div>
  );
};

export default SpiritualRequestCategoryDetail;
