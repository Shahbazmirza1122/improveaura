import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { COUNTRY_CODES, CountryCode } from '../data/countryCodes';
import { FlagIcon } from './FlagIcon';

interface CountrySelectProps {
  id?: string;
  value: CountryCode | null;
  onChange: (country: CountryCode) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  /** Slightly shorter field height, for space-constrained layouts like modal popups. */
  dense?: boolean;
}

// Flag + name dropdown for selecting a Country (as opposed to PhoneInput, which
// pairs the flag with a dial code for phone numbers). Reuses the same
// COUNTRY_CODES list so both pickers stay in sync.
export const CountrySelect: React.FC<CountrySelectProps> = ({
  id,
  value,
  onChange,
  placeholder = 'Select your country',
  required = false,
  error,
  dense = false,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredCountries = COUNTRY_CODES.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={wrapperRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center gap-2.5 rounded-xl bg-slate-50 border ${
          error ? 'border-red-400' : 'border-slate-200'
        } px-4 ${dense ? 'py-2.5' : 'py-3.5'} text-sm text-left focus:outline-none focus:ring-2 focus:ring-accent-500 focus:bg-white transition-all`}
      >
        {value ? (
          <>
            <FlagIcon iso2={value.iso2} />
            <span className="flex-1 truncate text-spirit-900">{value.name}</span>
          </>
        ) : (
          <span className="flex-1 truncate text-slate-400">{placeholder}</span>
        )}
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {/* Hidden input so native `required` form validation still fires. */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          value={value?.iso2 || ''}
          required
          onChange={() => {}}
          className="absolute inset-0 w-full h-full opacity-0 pointer-events-none -z-10"
        />
      )}

      {open && (
        <div className="absolute z-30 mt-1.5 w-full min-w-[16rem] bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="p-2 border-b border-slate-100">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                autoFocus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country..."
                className="w-full bg-transparent text-xs text-spirit-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>
          <ul role="listbox" className="max-h-56 overflow-y-auto py-1">
            {filteredCountries.length === 0 && (
              <li className="px-4 py-3 text-xs text-slate-400">No country found</li>
            )}
            {filteredCountries.map((c) => (
              <li key={c.iso2}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(c);
                    setOpen(false);
                    setSearch('');
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors ${
                    value?.iso2 === c.iso2 ? 'bg-accent-50 text-accent-700 font-semibold' : 'text-spirit-900'
                  }`}
                >
                  <FlagIcon iso2={c.iso2} />
                  <span className="flex-1 truncate">{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
};

export default CountrySelect;
