import React, { useEffect, useState } from 'react';
import { Copy, MessageCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { adminDb } from '../../lib/adminAuth';
import { useAdminSession } from '../../context/AdminSessionContext';
import { CHAT_WIDGET_VISIBLE_KEY, SITE_SETTINGS_TABLE_SQL, isMissingTableError } from '../../lib/siteSettings';

interface AppearanceSettingsProps {
  onNotification?: (msg: string) => void;
}

const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({ onNotification }) => {
  const session = useAdminSession();
  const [chatVisible, setChatVisible] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tableMissing, setTableMissing] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('key, value')
        .eq('key', CHAT_WIDGET_VISIBLE_KEY)
        .maybeSingle();
      if (error) {
        setTableMissing(isMissingTableError(error));
      } else {
        setTableMissing(false);
        setChatVisible(data?.value !== false);
      }
    } catch {
      // Network error — leave the last-known value in place rather than
      // defaulting to something that might flip the live toggle.
    } finally {
      setLoading(false);
    }
  };

  const copySql = async () => {
    try {
      await navigator.clipboard.writeText(SITE_SETTINGS_TABLE_SQL);
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const toggleChat = async () => {
    if (!session || saving) return;
    const next = !chatVisible;
    setSaving(true);
    try {
      await adminDb.upsert('site_settings', [{ key: CHAT_WIDGET_VISIBLE_KEY, value: next }], session.token, 'key');
      setChatVisible(next);
      onNotification?.(next ? 'Live chat icon is now visible to visitors.' : 'Live chat icon is now hidden from visitors.');
    } catch (e: any) {
      if (isMissingTableError(e)) {
        setTableMissing(true);
      } else {
        onNotification?.(e?.message || 'Failed to save. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="max-w-2xl mx-auto py-12 text-center text-slate-400 text-sm">Loading…</div>;
  }

  if (tableMissing) {
    return (
      <div className="max-w-2xl mx-auto bg-spirit-900 rounded-2xl p-6 text-center">
        <p className="text-white font-bold mb-1">One-time setup needed</p>
        <p className="text-spirit-200 text-sm mb-4">
          Run this once in your Supabase SQL editor to enable Appearance settings.
        </p>
        <div className="relative text-left">
          <pre className="bg-gray-900 text-emerald-300 text-[11px] rounded-xl p-4 overflow-x-auto whitespace-pre-wrap max-h-72">
            {SITE_SETTINGS_TABLE_SQL}
          </pre>
          <button
            onClick={copySql}
            className="absolute top-3 right-3 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5"
          >
            <Copy size={13} /> {sqlCopied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        <button
          onClick={loadData}
          className="mt-4 text-xs font-bold text-spirit-200 hover:text-white underline"
        >
          I've run it — refresh
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-bold text-slate-800 mb-1">Widget</h2>
      <p className="text-sm text-slate-500 mb-6">Control which floating widgets visitors see on the site.</p>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-spirit-900 flex items-center justify-center shrink-0">
            <MessageCircle size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-800">Live Chat Icon</p>
            <p className="text-xs text-slate-500">The floating chat bubble shown bottom-left on every page.</p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={chatVisible}
          aria-label="Toggle live chat icon visibility"
          onClick={toggleChat}
          disabled={saving}
          className={`relative shrink-0 w-12 h-6 rounded-full transition-colors disabled:opacity-50 disabled:cursor-wait ${
            chatVisible ? 'bg-[#9e164a]' : 'bg-slate-300'
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
              chatVisible ? 'translate-x-6' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
      <p className="text-xs text-slate-400 mt-3">
        {chatVisible ? 'Visible to all visitors.' : 'Hidden from all visitors — the "Chat With Us" link in the Contact menu is hidden too.'}
      </p>
    </div>
  );
};

export default AppearanceSettings;
