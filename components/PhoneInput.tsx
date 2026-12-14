import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { COUNTRY_CODES, CountryCode } from '../data/countryCodes';
import { FlagIcon } from './FlagIcon';

interface PhoneInputProps {
  id?: string;
  country: CountryCode;
  value: string;
  onCountryChange: (country: CountryCode) => void;
  onValueChange: (digitsOnly: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  onBlurValidate?: () => void;
  /** Slightly shorter field height, for space-constrained layouts like modal popups. */
  dense?: boolean;
}

export const isPhoneNumberValid = (country: CountryCode, value: string): boolean => {
  return country.lengths.includes(value.length);
};

export const PhoneInput: React.FC<PhoneInputProps> = ({
  id,
  country,
  value,
  onCountryChange,
  onValueChange,
  placeholder = 'Phone Number',
  required = false,
  error,
  onBlurValidate,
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

  const filteredCountries = COUNTRY_CODES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.dialCode.includes(search)
  );

  const maxLength = Math.max(...country.lengths);

  const handleDigitsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, maxLength);
    onValueChange(digitsOnly);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div
        className={`flex w-full rounded-xl bg-slate-50 border ${
          error ? 'border-red-400' : 'border-slate-200'
        } focus-within:ring-2 focus-within:ring-accent-500 focus-within:bg-white transition-all`}
      >
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 pl-4 pr-2.5 ${dense ? 'py-2.5' : 'py-3.5'} text-sm font-medium text-spirit-900 shrink-0 border-r border-slate-200`}
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <FlagIcon iso2={country.iso2} />
          <span>+{country.dialCode}</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>

        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={handleDigitsChange}
          onBlur={onBlurValidate}
          placeholder={placeholder}
          required={required}
          maxLength={maxLength}
          className={`w-full min-w-0 px-3 ${dense ? 'py-2.5' : 'py-3.5'} bg-transparent text-spirit-900 placeholder:text-slate-400 focus:outline-none text-sm`}
        />
      </div>

      {open && (
        <div className="absolute z-30 mt-1.5 w-72 max-w-[90vw] bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="p-2 border-b border-slate-100">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                autoFocus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code..."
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
                    onCountryChange(c);
                    onValueChange('');
                    setOpen(false);
                    setSearch('');
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors ${
                    c.iso2 === country.iso2 ? 'bg-accent-50 text-accent-700 font-semibold' : 'text-spirit-900'
                  }`}
                >
                  <FlagIcon iso2={c.iso2} />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-slate-400">+{c.dialCode}</span>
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

export default PhoneInput;
