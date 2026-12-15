import React from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRANSLATE_LANGUAGES, flagForLanguageCode } from '../data/translateLanguages';
import FlagIcon from './FlagIcon';

const AutoTranslateNotice: React.FC = () => {
  const { language, autoDetectedCountryCode, noticeVisible, dismissNotice, setLanguage } = useLanguage();

  if (!noticeVisible || language === 'en') return null;

  const label = TRANSLATE_LANGUAGES.find((l) => l.code === language)?.name || language;
  const flag = autoDetectedCountryCode || flagForLanguageCode(language);

  return (
    <div className="relative bg-[#9e164a] text-white text-xs sm:text-sm px-10 py-2 flex items-center justify-center gap-3 flex-wrap text-center">
      <FlagIcon iso2={flag} className="w-5 h-[15px] shrink-0" />
      <span>This site has been translated to {label} based on your location.</span>
      <button
        type="button"
        onClick={() => setLanguage('en', 'manual')}
        className="underline font-semibold whitespace-nowrap"
      >
        View in English
      </button>
      <button
        type="button"
        onClick={dismissNotice}
        aria-label="Dismiss"
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:opacity-80"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export default AutoTranslateNotice;
