import React, { useEffect, useRef, useState } from 'react';
import { Globe, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRANSLATE_LANGUAGES, flagForLanguageCode } from '../data/translateLanguages';
import FlagIcon from './FlagIcon';

interface LanguageSwitcherProps {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ variant = 'desktop', onNavigate }) => {
  const { language, autoDetectedCountryCode, setLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isMobile = variant === 'mobile';
  // Prefer the visitor's actual detected country flag (e.g. a Pakistani
  // visitor sees PK, not just "a generic Urdu-speaking country"); falls back
  // to each language's representative flag once they manually override it
  // (setLanguage clears autoDetectedCountryCode on a manual pick) or when
  // auto-detection ran from browser language with no country attached.
  const currentFlag = autoDetectedCountryCode || flagForLanguageCode(language);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const current = TRANSLATE_LANGUAGES.find((l) => l.code === language);

  const handleSelect = (code: string) => {
    setLanguage(code, 'manual');
    setIsOpen(false);
    onNavigate?.();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Change language"
        className={
          isMobile
            ? 'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors'
            : 'flex items-center gap-1 px-2.5 py-2 rounded-full transition-colors text-white bg-white/15 border border-white/20 hover:bg-white/25'
        }
      >
        <FlagIcon iso2={currentFlag} className={isMobile ? 'w-5 h-[14px]' : 'w-[22px] h-4'} />
        <Globe size={isMobile ? 14 : 16} className="ml-1" />
        {isMobile && <span>{current?.nativeName || 'English'}</span>}
      </button>

      {isOpen && (
        <div
          className={
            isMobile
              ? 'absolute left-0 top-full mt-2 w-56 max-h-80 overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-lg z-[96] py-1'
              : 'absolute right-0 top-full mt-2 w-56 max-h-80 overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-[0_20px_50px_rgba(0,0,0,0.18)] z-[96] py-1'
          }
        >
          {TRANSLATE_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleSelect(lang.code)}
              className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-left text-sm hover:bg-slate-50 transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <FlagIcon iso2={lang.flag} />
                <span className="flex flex-col min-w-0">
                  <span className="font-medium text-slate-800">{lang.nativeName}</span>
                  {lang.nativeName !== lang.name && (
                    <span className="text-[11px] text-slate-400">{lang.name}</span>
                  )}
                </span>
              </span>
              {language === lang.code && <Check size={14} className="text-spirit-700 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
