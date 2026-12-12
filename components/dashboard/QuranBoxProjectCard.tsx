import React, { useState } from 'react';
import { Heart, ShieldCheck, Sparkles, CheckCircle2, PackageCheck, Send, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const QuranBoxProjectCard: React.FC = () => {
  const { user } = useAuth();
  const [option, setOption] = useState<'full' | 'custom'>('full');
  const [customAmount, setCustomAmount] = useState<string>('500');
  const [isalSawabName, setIsalSawabName] = useState('');
  const [receiveProof, setReceiveProof] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const finalAmount = option === 'full' ? 1000 : (parseInt(customAmount, 10) || 500);

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-gradient-to-b from-emerald-50/50 via-white to-white rounded-2xl border-2 border-emerald-500/25 shadow-sm hover:shadow-md transition-all p-5 relative overflow-hidden">
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-12 -right-12 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

      {/* Prominent Header */}
      <div className="flex items-start gap-3.5 pb-4 border-b border-emerald-100/70 relative">
        {/* Quran Box 3D Graphic (Compact 46x46) */}
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-spirit-950 via-spirit-900 to-emerald-950 border border-emerald-400/40 shadow-md flex items-center justify-center shrink-0 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-emerald-300/20" />
          <svg className="w-8 h-8 drop-shadow" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 24L32 14L52 24L32 34L12 24Z" fill="#15803d" stroke="#facc15" strokeWidth="2.5" />
            <path d="M12 24V42L32 52V34L12 24Z" fill="#047857" stroke="#facc15" strokeWidth="2.5" />
            <path d="M52 24V42L32 52V34L52 24Z" fill="#065f46" stroke="#facc15" strokeWidth="2.5" />
            <circle cx="32" cy="24" r="4.5" fill="#facc15" />
            <circle cx="32" cy="38" r="3" fill="#facc15" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="bg-emerald-100 text-emerald-800 border border-emerald-200/80 text-[10px] font-sans font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
              <Sparkles size={10} className="text-emerald-600" />
              Sadaqah Jariyah
            </span>
            <span className="text-[11px] font-bold text-emerald-700 bg-white/90 border border-emerald-200 px-2 py-0.5 rounded-md shadow-xs">
              Rs. 1,000 / Box
            </span>
          </div>
          <h3 className="font-serif font-bold text-base text-spirit-900 mt-1 leading-snug">
            Qurani Auraq ki Hifazat
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">
            Shaheed wa purane auraq ki be-hurmati se tahaffuz
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="py-6 text-center animate-fade-in">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-xs">
            <CheckCircle2 size={28} />
          </div>
          <h4 className="text-base font-serif font-bold text-spirit-900 mb-1">JazakAllah Khair!</h4>
          <p className="text-xs text-slate-600 mb-4 max-w-xs mx-auto leading-relaxed">
            Aap ka hissa <strong>Rs. {finalAmount.toLocaleString()}</strong> darj ho gaya hai.
            {isalSawabName && <> Marhoom <strong>"{isalSawabName}"</strong> ke liye dua ki jaye gi.</>}
            {receiveProof && <> Nasab hone par proof video/photo bhej di jaye gi.</>}
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="text-xs text-emerald-700 font-bold hover:underline"
          >
            ← Mazeed hissa dalein
          </button>
        </div>
      ) : (
        <form onSubmit={handleContribute} className="mt-3.5 space-y-3">
          {/* Segmented Horizontal Pill Switcher (Saves 120px+ vertical height) */}
          <div>
            <label className="block text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Select Contribution
            </label>
            <div className="grid grid-cols-2 p-1 bg-slate-100/90 rounded-xl gap-1 border border-slate-200/60">
              <button
                type="button"
                onClick={() => setOption('full')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-all flex flex-col items-center justify-center leading-tight cursor-pointer ${
                  option === 'full'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-spirit-900 hover:bg-white/50'
                }`}
              >
                <span>1 Full Box</span>
                <span className={`text-[10px] font-medium mt-0.5 ${option === 'full' ? 'text-emerald-100' : 'text-emerald-600'}`}>
                  Rs. 1,000
                </span>
              </button>

              <button
                type="button"
                onClick={() => setOption('custom')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-all flex flex-col items-center justify-center leading-tight cursor-pointer ${
                  option === 'custom'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-spirit-900 hover:bg-white/50'
                }`}
              >
                <span>Custom Hissa</span>
                <span className={`text-[10px] font-medium mt-0.5 ${option === 'custom' ? 'text-emerald-100' : 'text-slate-500'}`}>
                  Apni Marzi ka
                </span>
              </button>
            </div>
          </div>

          {/* If Custom Selected: Compact Quick Row */}
          {option === 'custom' && (
            <div className="p-2.5 bg-emerald-50/70 border border-emerald-200/60 rounded-xl animate-fade-in space-y-2">
              <div className="flex items-center gap-1.5">
                {[200, 500, 1000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCustomAmount(amt.toString())}
                    className={`flex-1 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                      parseInt(customAmount, 10) === amt
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-white border border-emerald-200 text-slate-700 hover:bg-emerald-100/50'
                    }`}
                  >
                    Rs. {amt}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-emerald-200">
                <span className="text-[11px] font-bold text-slate-600 shrink-0">Other Rs:</span>
                <input
                  type="number"
                  min="100"
                  step="50"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full text-xs font-bold text-slate-800 focus:outline-none bg-transparent"
                />
              </div>
            </div>
          )}

          {/* Isal-e-Sawab Field */}
          <div>
            <label className="block text-[10px] font-sans font-bold uppercase tracking-wider text-slate-500 mb-1">
              Isal-e-Sawab <span className="text-slate-400 font-normal lowercase">(optional)</span>
            </label>
            <input
              type="text"
              value={isalSawabName}
              onChange={(e) => setIsalSawabName(e.target.value)}
              placeholder="Marhoom ka naam likhein..."
              className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1.5 focus:ring-emerald-500 bg-white"
            />
          </div>

          {/* Proof Checkbox */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={receiveProof}
              onChange={(e) => setReceiveProof(e.target.checked)}
              className="accent-emerald-600 w-3.5 h-3.5 rounded cursor-pointer"
            />
            <span className="text-[11px] text-slate-600 font-medium leading-tight">
              Nasab hone par video/photo proof bhej di jaye
            </span>
          </label>

          {/* Prominent High-Visibility Contribute Button */}
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl font-sans font-bold text-white text-xs sm:text-sm shadow-md hover:shadow-lg transition-all duration-200 bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-800 hover:from-emerald-700 hover:to-teal-900 flex items-center justify-center gap-2 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <Heart size={14} className="fill-white/80" />
            <span>Sponsor Now • Rs. {finalAmount.toLocaleString()}</span>
          </button>

          {/* Micro Trust Badge */}
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-medium pt-1">
            <ShieldCheck size={12} className="text-emerald-600" />
            <span>100% Verified Sadaqah Jariyah Project</span>
          </div>
        </form>
      )}
    </div>
  );
};
