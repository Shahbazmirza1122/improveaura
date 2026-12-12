import React, { useEffect, useState } from 'react';
import { HandHeart, Loader2, CheckCircle2, Calendar, Hash, Sparkles, TrendingUp } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { SponsorDuaVideoWidget } from './SponsorDuaVideoWidget';

interface Submission {
  id: string;
  createdAt: string;
  count: number;
}

/** Friday Sacred Dua & Wazifa Submission — customers log how many times they recited
 *  their assigned wazifa each Friday; every submission is kept as a simple history log. */
export const WazifaSection: React.FC = () => {
  const { user } = useAuth();
  const [count, setCount] = useState('');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const loadSubmissions = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('wazifa_submissions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);
      if (!error && data) {
        setSubmissions(data.map((r: any) => ({ id: r.id, createdAt: r.created_at, count: r.wazifa_count })));
      }
    } catch (e) {
      console.warn('Failed to load wazifa submissions:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(count, 10);
    if (!user || !parsed || parsed <= 0) return;

    setIsSubmitting(true);
    setJustSubmitted(false);
    try {
      await supabase.from('wazifa_submissions').insert([{ user_id: user.id, wazifa_count: parsed }]);
      setCount('');
      setJustSubmitted(true);
      await loadSubmissions();
    } catch (e) {
      console.warn('Failed to submit wazifa count:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalRecitations = submissions.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="space-y-5">
      {/* Hero banner */}
      <div className="bg-gradient-to-br from-spirit-900 to-accent-700 rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
            <HandHeart size={26} />
          </div>
          <div>
            <p className="text-accent-200 font-sans font-extrabold text-xs uppercase tracking-[0.2em] mb-1">Every Friday</p>
            <h2 className="text-xl sm:text-2xl font-serif font-bold leading-tight">Friday Sacred Dua &amp; Wazifa Submission</h2>
          </div>
        </div>
      </div>

      {/* Sponsor or Share a Dua Video Widget */}
      <SponsorDuaVideoWidget />

      {/* Quick stats */}
      {!isLoading && submissions.length > 0 && (
        <div className="grid grid-cols-2 gap-4">
          <div className="group relative overflow-hidden bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-3">
            <span className="absolute inset-0 bg-[#9e164a] origin-bottom-right scale-0 group-hover:scale-100 transition-transform duration-500 ease-out" />
            <div className="relative w-10 h-10 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center shrink-0 transition-colors duration-500 group-hover:bg-white/20 group-hover:text-white">
              <TrendingUp size={18} />
            </div>
            <div className="relative">
              <p className="text-xl font-sans font-extrabold text-spirit-900 transition-colors duration-500 group-hover:text-white">{totalRecitations}</p>
              <p className="text-[11px] font-sans font-bold text-slate-500 uppercase tracking-wide transition-colors duration-500 group-hover:text-white/80">
                Total Recitations
              </p>
            </div>
          </div>
          <div className="group relative overflow-hidden bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-3">
            <span className="absolute inset-0 bg-[#9e164a] origin-bottom-right scale-0 group-hover:scale-100 transition-transform duration-500 ease-out" />
            <div className="relative w-10 h-10 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center shrink-0 transition-colors duration-500 group-hover:bg-white/20 group-hover:text-white">
              <Calendar size={18} />
            </div>
            <div className="relative">
              <p className="text-xl font-sans font-extrabold text-spirit-900 transition-colors duration-500 group-hover:text-white">{submissions.length}</p>
              <p className="text-[11px] font-sans font-bold text-slate-500 uppercase tracking-wide transition-colors duration-500 group-hover:text-white/80">
                Fridays Logged
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Submission form */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-1">Submit This Week's Count</h3>
        <p className="text-sm text-slate-500 mb-4">Enter your recited Wazifa count for Friday Dua:</p>

        {justSubmitted && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-2 animate-fade-in">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>Your submission has been recorded. JazakAllah Khair!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="number"
              min={1}
              required
              value={count}
              onChange={(e) => setCount(e.target.value)}
              placeholder="e.g. 100"
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-accent-500 transition text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 bg-spirit-900 hover:bg-accent-600 text-white font-sans font-extrabold text-sm py-3 px-6 rounded-xl transition disabled:opacity-60 shadow-sm"
          >
            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {isSubmitting ? 'Submitting...' : 'Submit for Friday Dua'}
          </button>
        </form>
      </div>

      {/* History */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h4 className="font-sans font-extrabold text-sm uppercase tracking-wide text-spirit-900 mb-4">Submission History</h4>
        {isLoading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="animate-spin text-accent-500 w-6 h-6" />
          </div>
        ) : submissions.length === 0 ? (
          <div className="py-8 text-center">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-400">No submissions yet — your first one will appear here.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {submissions.map((s) => {
              const d = new Date(s.createdAt);
              return (
                <li
                  key={s.id}
                  className="flex items-center gap-3 bg-slate-50 hover:bg-accent-50 rounded-xl px-4 py-3 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0 leading-none">
                    <span className="text-[9px] font-extrabold text-accent-600 uppercase">
                      {d.toLocaleDateString(undefined, { month: 'short' })}
                    </span>
                    <span className="text-sm font-extrabold text-spirit-900">{d.getDate()}</span>
                  </div>
                  <span className="flex-1 text-sm text-slate-500 font-medium">
                    {d.toLocaleDateString(undefined, { weekday: 'long' })}
                  </span>
                  <span className="font-sans font-extrabold text-white text-xs bg-accent-500 px-3 py-1.5 rounded-full">
                    {s.count} recitations
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default WazifaSection;
