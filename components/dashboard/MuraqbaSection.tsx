import React, { useEffect, useRef, useState } from 'react';
import { Brain, Play, Pause, RotateCcw, FastForward, CheckCircle2, Loader2, Sparkles, CalendarCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';

const SESSION_NAME = 'Sukoon-e-Qalb (Peace of Heart)';
// Surah Al-Fatiha, Mishary Alafasy — AlQuran Cloud's public audio CDN (same source the Quran page uses).
const SESSION_AUDIO_URL = 'https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/1.mp3';

const formatTime = (seconds: number) => {
  if (!isFinite(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

/** Daily Muraqba (meditation) session — a real audio player (calming recitation) the
 *  customer can play through; finishing it (or marking complete) logs a session. */
export const MuraqbaSection: React.FC = () => {
  const { user } = useAuth();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [sessionCount, setSessionCount] = useState<number | null>(null);
  const [lastSessionAt, setLastSessionAt] = useState<string | null>(null);
  const [justCompleted, setJustCompleted] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  const loadStats = async () => {
    if (!user) return;
    setIsLoadingStats(true);
    try {
      const { data, error, count } = await supabase
        .from('muraqba_sessions')
        .select('created_at', { count: 'exact' })
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);
      if (!error) {
        setSessionCount(count ?? 0);
        setLastSessionAt(data && data[0] ? data[0].created_at : null);
      }
    } catch (e) {
      console.warn('Failed to load muraqba stats:', e);
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const logSessionComplete = async () => {
    if (!user) return;
    try {
      await supabase.from('muraqba_sessions').insert([{ user_id: user.id, session_name: SESSION_NAME }]);
      setJustCompleted(true);
      await loadStats();
    } catch (e) {
      console.warn('Failed to log muraqba session:', e);
    }
  };

  const handleStart = () => {
    setHasStarted(true);
    setJustCompleted(false);
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = 0;
      audio.play();
      setIsPlaying(true);
    }
  };

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play();
      setIsPlaying(true);
    }
  };

  const handleRestart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
  };

  const handleForward = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    logSessionComplete();
  };

  const progressPct = duration ? (progress / duration) * 100 : 0;

  return (
    <div className="space-y-5">
      <audio
        ref={audioRef}
        src={SESSION_AUDIO_URL}
        onTimeUpdate={(e) => setProgress((e.target as HTMLAudioElement).currentTime)}
        onLoadedMetadata={(e) => setDuration((e.target as HTMLAudioElement).duration)}
        onEnded={handleEnded}
      />

      {/* Hero banner */}
      <div className="bg-gradient-to-br from-spirit-900 to-accent-700 rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
            <Brain size={26} />
          </div>
          <div>
            <p className="text-accent-200 font-sans font-extrabold text-xs uppercase tracking-[0.2em] mb-1">Daily Practice</p>
            <h2 className="text-xl sm:text-2xl font-serif font-bold leading-tight">Daily Muraqba (Meditation)</h2>
            <p className="text-white/70 text-sm mt-1">Featured Session: {SESSION_NAME}</p>
          </div>
        </div>
      </div>

      {/* Player */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-100 text-center">
        {justCompleted && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-center gap-2 animate-fade-in">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>Session complete. May your heart find peace.</span>
          </div>
        )}

        {/* Big play button with pulsing ring while playing */}
        <div className="relative w-28 h-28 mx-auto mb-6">
          {isPlaying && <span className="absolute inset-0 rounded-full bg-accent-400/40 animate-ping" />}
          <button
            onClick={hasStarted ? togglePlayPause : handleStart}
            className="relative w-28 h-28 rounded-full bg-gradient-to-br from-spirit-900 to-accent-600 hover:to-accent-500 text-white flex items-center justify-center transition shadow-lg"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={34} /> : <Play size={34} className="ml-1" />}
          </button>
        </div>

        <div className="flex items-center justify-center gap-6 mb-5">
          <button
            onClick={handleRestart}
            disabled={!hasStarted}
            className="text-slate-400 hover:text-spirit-900 disabled:opacity-30 transition"
            title="Restart"
          >
            <RotateCcw size={20} />
          </button>
          <button
            onClick={handleForward}
            disabled={!hasStarted}
            className="text-slate-400 hover:text-spirit-900 disabled:opacity-30 transition"
            title="Forward 15s"
          >
            <FastForward size={20} />
          </button>
        </div>

        {/* Progress bar */}
        <div className="flex items-center gap-3 max-w-sm mx-auto mb-6">
          <span className="text-xs font-bold text-slate-500 shrink-0 tabular-nums w-10 text-right">
            {formatTime(progress)}
          </span>
          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-spirit-700 to-accent-500 transition-all" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="text-xs font-bold text-slate-400 shrink-0 tabular-nums w-10">{formatTime(duration || 0)}</span>
        </div>

        <button
          onClick={handleStart}
          className="inline-flex items-center justify-center gap-2 bg-spirit-900 hover:bg-accent-600 text-white font-sans font-extrabold text-sm py-3 px-8 rounded-xl transition shadow-sm"
        >
          <Sparkles size={16} />
          {hasStarted ? 'Restart Session' : 'Start Session'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="group relative overflow-hidden bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex items-center gap-3">
          <span className="absolute inset-0 bg-[#9e164a] origin-bottom-right scale-0 group-hover:scale-100 transition-transform duration-500 ease-out" />
          <div className="relative w-11 h-11 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center shrink-0 transition-colors duration-500 group-hover:bg-white/20 group-hover:text-white">
            <Sparkles size={20} />
          </div>
          <div className="relative">
            {isLoadingStats ? (
              <Loader2 className="animate-spin text-accent-500 w-5 h-5" />
            ) : (
              <p className="text-2xl font-sans font-extrabold text-spirit-900 transition-colors duration-500 group-hover:text-white">{sessionCount ?? 0}</p>
            )}
            <p className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wide transition-colors duration-500 group-hover:text-white/80">
              Sessions Completed
            </p>
          </div>
        </div>
        <div className="group relative overflow-hidden bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex items-center gap-3">
          <span className="absolute inset-0 bg-[#9e164a] origin-bottom-right scale-0 group-hover:scale-100 transition-transform duration-500 ease-out" />
          <div className="relative w-11 h-11 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center shrink-0 transition-colors duration-500 group-hover:bg-white/20 group-hover:text-white">
            <CalendarCheck size={20} />
          </div>
          <div className="relative">
            <p className="text-lg font-sans font-extrabold text-spirit-900 transition-colors duration-500 group-hover:text-white leading-tight">
              {lastSessionAt ? new Date(lastSessionAt).toLocaleDateString() : '—'}
            </p>
            <p className="text-xs font-sans font-bold text-slate-500 uppercase tracking-wide transition-colors duration-500 group-hover:text-white/80">
              Last Session
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MuraqbaSection;
