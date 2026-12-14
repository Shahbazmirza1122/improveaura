import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, Pencil } from 'lucide-react';
import { loadCitiesForCountry } from '../data/citiesByCountry';

interface CitySelectProps {
  id?: string;
  countryIso2?: string;
  value: string;
  onChange: (city: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  /** Slightly shorter field height, for space-constrained layouts like modal popups. */
  dense?: boolean;
}

// Dropdown of cities for the currently-selected country (from CountrySelect),
// so picking a city is a tap instead of free typing. Falls back to a plain
// text input — via the "My city isn't listed" option — for anyone whose city
// isn't in our shortlist, or before a country has been chosen at all.
export const CitySelect: React.FC<CitySelectProps> = ({
  id,
  countryIso2,
  value,
  onChange,
  placeholder = 'Select your city',
  required = false,
  error,
  dense = false,
}) => {
  const [cities, setCities] = useState<string[]>([]);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  // Manual mode: either the user picked "My city isn't listed", or there's no
  // dropdown data for the chosen country (or no country chosen yet).
  const [manualMode, setManualMode] = useState(!countryIso2);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const prevCountry = useRef(countryIso2);

  useEffect(() => {
    const changed = prevCountry.current !== countryIso2;
    prevCountry.current = countryIso2;
    if (changed) onChange('');

    if (!countryIso2) {
      setCities([]);
      setCitiesLoading(false);
      setManualMode(true);
      return;
    }

    let cancelled = false;
    setCitiesLoading(true);
    loadCitiesForCountry(countryIso2).then((list) => {
      if (cancelled) return;
      setCities(list);
      setManualMode(list.length === 0);
      setCitiesLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryIso2]);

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

  const filteredCities = cities.filter((c) => c.toLowerCase().includes(search.toLowerCase()));

  if (manualMode) {
    return (
      <div>
        <div className="relative">
          <input
            id={id}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={cities.length === 0 && countryIso2 && !citiesLoading ? 'Type your city' : placeholder}
            required={required}
            className={`w-full px-4 ${dense ? 'py-2.5' : 'py-3.5'} rounded-xl bg-slate-50 border ${
              error ? 'border-red-400' : 'border-slate-200'
            } text-spirit-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-accent-500 focus:bg-white transition-all text-sm`}
          />
          {cities.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setManualMode(false);
                onChange('');
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-accent-700 hover:text-accent-800"
            >
              Pick from list
            </button>
          )}
        </div>
        {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
      </div>
    );
  }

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
        <span className={`flex-1 truncate ${value ? 'text-spirit-900' : 'text-slate-400'}`}>
          {value || placeholder}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>

      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          value={value}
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
                placeholder="Search city..."
                className="w-full bg-transparent text-xs text-spirit-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>
          <ul role="listbox" className="max-h-56 overflow-y-auto py-1">
            {citiesLoading && (
              <li className="px-4 py-3 text-xs text-slate-400">Loading cities…</li>
            )}
            {!citiesLoading && filteredCities.length === 0 && (
              <li className="px-4 py-3 text-xs text-slate-400">No city found</li>
            )}
            {!citiesLoading &&
              filteredCities.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(c);
                      setOpen(false);
                      setSearch('');
                    }}
                    className={`w-full px-4 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors ${
                      value === c ? 'bg-accent-50 text-accent-700 font-semibold' : 'text-spirit-900'
                    }`}
                  >
                    {c}
                  </button>
                </li>
              ))}
            <li className="border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setManualMode(true);
                  onChange('');
                  setOpen(false);
                  setSearch('');
                }}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-left text-slate-500 hover:bg-slate-50 transition-colors"
              >
                <Pencil className="w-3 h-3 shrink-0" />
                My city isn't listed
              </button>
            </li>
          </ul>
        </div>
      )}

      {error && <p className="mt-1.5 text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
};

export default CitySelect;
