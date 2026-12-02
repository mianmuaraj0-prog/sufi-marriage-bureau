import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Check, ChevronDown, PlusCircle, Search, X} from 'lucide-react';
import {MatrimonialProfile} from '../types/marriage';
import {CASTE_URDU_LABELS, COMMON_CASTE_VALUES} from '../data/profiles';

interface CasteSelectorProps {
  idPrefix: string;
  value: string;
  onChange: (caste: string) => void;
  profiles?: MatrimonialProfile[];
  error?: string;
}

export function CasteSelector({
  idPrefix,
  value,
  onChange,
  profiles = [],
  error,
}: CasteSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const manualRef = useRef<HTMLInputElement>(null);

  const allCastes = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of COMMON_CASTE_VALUES) {
      seen.set(c.toLowerCase(), c);
    }
    for (const p of profiles) {
      const cleaned = (p.caste || '').trim();
      if (cleaned && !seen.has(cleaned.toLowerCase())) {
        seen.set(cleaned.toLowerCase(), cleaned);
      }
    }
    return Array.from(seen.values());
  }, [profiles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCastes;
    return allCastes.filter((c) => {
      const urdu = CASTE_URDU_LABELS[c] || '';
      return c.toLowerCase().includes(q) || urdu.includes(q);
    });
  }, [allCastes, query]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (open && !manualMode) {
      const timer = window.setTimeout(() => {
        searchRef.current?.focus();
      }, 35);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [open, manualMode]);

  const switchToManual = (prefill?: string) => {
    const candidate = (prefill ?? query).trim();
    setManualMode(true);
    setOpen(false);
    if (candidate) {
      onChange(candidate);
    }
    setQuery('');
    window.setTimeout(() => {
      manualRef.current?.focus();
    }, 35);
  };

  const handleSelect = (caste: string) => {
    onChange(caste);
    setManualMode(false);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label
          htmlFor={manualMode ? `${idPrefix}-caste-manual` : `${idPrefix}-caste`}
          className="block text-xs font-semibold text-[#0A2E22]"
        >
          Caste / Biradri *{' '}
          <span className="font-urdu text-sm font-normal text-[#7A1724]">
            (ذات / برادری)
          </span>
        </label>
        <button
          type="button"
          onClick={() => {
            if (manualMode) {
              setManualMode(false);
              setOpen(true);
            } else {
              switchToManual('');
            }
          }}
          className="text-[11px] font-semibold text-[#0A2E22] hover:text-[#7A1724] underline cursor-pointer shrink-0"
        >
          {manualMode ? 'لسٹ دیکھیں · Show List' : 'خود لکھیں · Type Manually'}
        </button>
      </div>

      {!manualMode ? (
        <>
          <button
            id={`${idPrefix}-caste`}
            type="button"
            aria-expanded={open}
            aria-haspopup="listbox"
            onClick={() => setOpen((prev) => !prev)}
            className={`w-full min-h-[46px] px-3.5 py-2.5 text-left text-base sm:text-sm rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
              open
                ? 'bg-white border-[#0A2E22] ring-2 ring-[#0A2E22]/10'
                : 'bg-[#FAF9F5] border-[#0A2E22]/15 hover:border-[#0A2E22]/40'
            }`}
          >
            <span
              className={`truncate ${
                value ? 'text-[#10241C] font-medium' : 'text-[#10241C]/55'
              }`}
            >
              {value ? (
                <>
                  {value}
                  {CASTE_URDU_LABELS[value]
                    ? ` (${CASTE_URDU_LABELS[value]})`
                    : ''}
                </>
              ) : (
                'Click to see all castes · ذات منتخب کریں...'
              )}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#0A2E22]/60 shrink-0 transition-transform duration-150 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>

          {open && (
            <div
              role="listbox"
              aria-label="Select Caste or Biradri"
              className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-white border border-[#0A2E22]/20 rounded-xl shadow-[0_18px_40px_-14px_rgba(10,46,34,0.28)] overflow-hidden min-w-[240px]"
            >
              <div className="p-2 border-b border-[#0A2E22]/10 bg-[#FAF9F5]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#0A2E22]/50 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search caste or type new..."
                    className="w-full min-h-[40px] pl-8 pr-7 py-1.5 text-base sm:text-sm bg-white border border-[#0A2E22]/15 rounded-lg text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear caste search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#10241C]/45 hover:text-[#0A2E22] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-56 overflow-y-auto divide-y divide-[#0A2E22]/5">
                {filtered.map((caste) => {
                  const selected =
                    value.trim().toLowerCase() === caste.toLowerCase();
                  const urdu = CASTE_URDU_LABELS[caste];
                  return (
                    <button
                      key={caste}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelect(caste)}
                      className={`w-full min-h-[42px] px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 cursor-pointer ${
                        selected
                          ? 'bg-[#0A2E22] text-[#FAF9F5] font-semibold'
                          : 'text-[#10241C] hover:bg-[#FAF9F5]'
                      }`}
                    >
                      <span className="truncate">{caste}</span>
                      <span className="flex items-center gap-2 shrink-0">
                        {urdu && (
                          <span
                            className={`font-urdu text-sm ${
                              selected ? 'text-[#E8C86E]' : 'text-[#7A1724]'
                            }`}
                          >
                            {urdu}
                          </span>
                        )}
                        {selected && (
                          <Check className="w-4 h-4 text-[#E8C86E] shrink-0" />
                        )}
                      </span>
                    </button>
                  );
                })}

                {filtered.length === 0 && (
                  <div className="px-3.5 py-3 text-center space-y-2">
                    <p className="text-xs text-[#10241C]/70">
                      "{query}" لسٹ میں موجود نہیں۔
                    </p>
                    <button
                      type="button"
                      onClick={() => switchToManual(query)}
                      className="min-h-[38px] w-full px-3 py-1.5 text-xs font-semibold text-[#FAF9F5] bg-[#7A1724] hover:bg-[#962231] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      Use "{query.trim()}"
                    </button>
                  </div>
                )}
              </div>

              <div className="p-2 border-t border-[#0A2E22]/10 bg-[#FAF9F5]">
                <button
                  type="button"
                  onClick={() => switchToManual(query)}
                  className="w-full min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#7A1724] hover:bg-[#7A1724]/10 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 shrink-0" />
                  <span>ذات لسٹ میں نہیں؟ خود لکھیں (Type Manually)</span>
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-1">
          <div className="relative">
            <input
              ref={manualRef}
              id={`${idPrefix}-caste-manual`}
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="اپنی ذات خود لکھیں (e.g. Arain, Malik, Rana)..."
              className="w-full min-h-[46px] pl-3.5 pr-9 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22] rounded-xl text-[#10241C] focus:outline-none"
            />
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                aria-label="Clear caste"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#10241C]/45 hover:text-[#0A2E22] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
