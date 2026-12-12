import React, { useEffect, useState } from 'react';
import { Moon, Loader2, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

const PROGRAM_LENGTH_DAYS = 3;

const DAY_GUIDANCE: Record<number, { title: string; guidance: string }> = {
  1: {
    title: 'Day 1 — Purification of Intention',
    guidance: 'Begin with Wudu and a sincere intention. Recite Surah Al-Fatiha 7 times, then sit quietly for a few minutes in reflection.',
  },
  2: {
    title: 'Day 2 — Seeking Clarity',
    guidance: 'Recite Ayat-ul-Kursi 3 times after any prayer today, followed by your personal dua. Stay consistent with your five daily prayers.',
  },
  3: {
    title: 'Day 3 — Gratitude & Completion',
    guidance: 'Recite Surah Al-Ikhlas 11 times and end with a dua of gratitude. This completes your 3-Day Special Dua Program.',
  },
};

interface Enrollment {
  enrolledAt: string;
}

/** A simple 3-day guided dua program: joining stamps an enrollment row, and the current
 *  day is derived from how long ago that was — no separate "day" field to drift out of sync. */
export const DuaProgramSection: React.FC = () => {
  const { user } = useAuth();
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);

  const loadEnrollment = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('dua_program_enrollments')
        .select('enrolled_at')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!error && data) {
        setEnrollment({ enrolledAt: data.enrolled_at });
      } else {
        setEnrollment(null);
      }
    } catch (e) {
      console.warn('Failed to load dua program enrollment:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEnrollment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleJoin = async () => {
    if (!user) return;
    setIsJoining(true);
    try {
      const nowIso = new Date().toISOString();
      await supabase.from('dua_program_enrollments').upsert(
        [{ user_id: user.id, enrolled_at: nowIso }],
        { onConflict: 'user_id' }
      );
      setEnrollment({ enrolledAt: nowIso });
    } catch (e) {
      console.warn('Failed to join dua program:', e);
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="animate-spin text-accent-500 w-10 h-10" />
      </div>
    );
  }

  const daysSince = enrollment
    ? Math.floor((Date.now() - new Date(enrollment.enrolledAt).getTime()) / (1000 * 60 * 60 * 24))
    : 0;
  const currentDay = Math.min(PROGRAM_LENGTH_DAYS, daysSince + 1);
  const isCompleted = enrollment ? daysSince >= PROGRAM_LENGTH_DAYS : false;

  if (!enrollment) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center shadow-sm border border-slate-100">
        <div className="w-20 h-20 bg-accent-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <Moon className="w-10 h-10 text-accent-600" />
        </div>
        <h2 className="text-2xl font-serif font-bold text-spirit-900 mb-2">3-Day Special Dua Program</h2>
        <p className="text-slate-500 mb-8 max-w-md mx-auto">
          A guided, 3-day practice of dua and dhikr — one short task a day, with clear guidance for each step.
        </p>
        <button
          onClick={handleJoin}
          disabled={isJoining}
          className="inline-flex items-center gap-2 bg-spirit-900 hover:bg-accent-600 text-white font-sans font-extrabold text-sm py-3.5 px-8 rounded-xl transition disabled:opacity-60"
        >
          {isJoining ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {isJoining ? 'Joining...' : 'Join the Program'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-br from-spirit-900 to-accent-700 rounded-2xl p-6 text-white flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="text-accent-200 font-sans font-extrabold text-xs uppercase tracking-[0.2em] mb-1">3-Day Special Dua Program</p>
          <h3 className="text-xl font-serif font-bold">{isCompleted ? 'Program Completed' : `Day ${currentDay} of ${PROGRAM_LENGTH_DAYS} Active`}</h3>
        </div>
        <div className="bg-white/15 border border-white/30 rounded-xl px-4 py-2 text-center">
          <p className="text-[10px] font-sans font-extrabold uppercase tracking-widest text-accent-200">Status</p>
          <p className="font-sans font-extrabold text-sm">{isCompleted ? 'Day 3/3' : `Day ${currentDay}/3`}</p>
        </div>
      </div>

      {isCompleted ? (
        <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-slate-100">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
          <h4 className="text-xl font-serif font-bold text-spirit-900 mb-2">MashaAllah, you completed the program!</h4>
          <p className="text-slate-500 mb-6">Ready for another round of guided dua and reflection?</p>
          <button
            onClick={handleJoin}
            disabled={isJoining}
            className="inline-flex items-center gap-2 bg-spirit-900 hover:bg-accent-600 text-white font-sans font-extrabold text-sm py-3 px-6 rounded-xl transition disabled:opacity-60"
          >
            {isJoining ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            Start a New 3-Day Program
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((dayNum) => {
              const isCurrent = currentDay === dayNum;
              const isPast = currentDay > dayNum;
              const guidance = DAY_GUIDANCE[dayNum];

              return (
                <div
                  key={dayNum}
                  className={`rounded-2xl p-6 shadow-sm border transition-all flex flex-col justify-between ${
                    isCurrent
                      ? 'bg-white border-accent-400 ring-2 ring-accent-400/20 shadow-md'
                      : isPast
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : 'bg-white/70 border-slate-200 opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`text-xs font-sans font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg ${
                          isCurrent
                            ? 'bg-accent-600 text-white'
                            : isPast
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        Day {dayNum}
                      </span>
                      {isPast ? (
                        <CheckCircle2 size={18} className="text-emerald-600" />
                      ) : isCurrent ? (
                        <span className="text-xs font-bold text-accent-600 bg-accent-50 px-2 py-0.5 rounded-full">
                          Today's Task
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">Upcoming</span>
                      )}
                    </div>
                    <h4 className="font-serif font-bold text-base text-spirit-900 mb-2">
                      {guidance.title}
                    </h4>
                    <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                      {guidance.guidance}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 text-right">
                    {isCurrent ? (
                      <span className="text-xs font-bold text-accent-600 inline-flex items-center gap-1">
                        Active Today
                      </span>
                    ) : isPast ? (
                      <span className="text-xs font-bold text-emerald-600">Completed</span>
                    ) : (
                      <span className="text-xs text-slate-400">Locked until Day {dayNum}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default DuaProgramSection;
