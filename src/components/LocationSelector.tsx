import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  ChevronDown,
  MapPin,
  PlusCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DistrictName,
  MatrimonialProfile,
  TehsilName,
  VillageEntry,
} from '../types/marriage';
import {
  DISTRICT_VALUES,
  getTehsilsForDistrict,
  getVillagesForExactLocation,
} from '../data/profiles';

interface LocationSelectorProps {
  idPrefix: string;
  district: DistrictName | '';
  tehsil: TehsilName | '';
  village: string;
  onDistrictChange: (district: DistrictName | '') => void;
  onTehsilChange: (tehsil: TehsilName | '') => void;
  onVillageChange: (village: string) => void;
  registeredVillages: VillageEntry[];
  profiles: MatrimonialProfile[];
  errors?: {
    district?: string;
    tehsil?: string;
    village?: string;
  };
}

export function LocationSelector({
  idPrefix,
  district,
  tehsil,
  village,
  onDistrictChange,
  onTehsilChange,
  onVillageChange,
  registeredVillages,
  profiles,
  errors,
}: LocationSelectorProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const manualInputRef = useRef<HTMLInputElement>(null);

  const availableTehsils = useMemo(
    () => (district ? getTehsilsForDistrict(district) : []),
    [district]
  );

  const availableVillages = useMemo(() => {
    if (!district || !tehsil) return [];
    return getVillagesForExactLocation(
      district,
      tehsil,
      registeredVillages,
      profiles
    );
  }, [district, tehsil, registeredVillages, profiles]);

  const filteredVillages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return availableVillages;
    return availableVillages.filter((v) => v.toLowerCase().includes(q));
  }, [availableVillages, searchQuery]);

  const isExactRegisteredMatch = useMemo(() => {
    const trimmed = village.trim().toLowerCase();
    if (!trimmed) return false;
    return availableVillages.some((v) => v.toLowerCase() === trimmed);
  }, [availableVillages, village]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (dropdownOpen) {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [dropdownOpen]);

  useEffect(() => {
    if (!district || !tehsil) {
      setManualMode(false);
      setDropdownOpen(false);
      setSearchQuery('');
    }
  }, [district, tehsil]);

  const handleDistrictSelect = (value: string) => {
    onDistrictChange(value as DistrictName | '');
    onTehsilChange('');
    onVillageChange('');
    setManualMode(false);
    setDropdownOpen(false);
    setSearchQuery('');
  };

  const handleTehsilSelect = (value: string) => {
    onTehsilChange(value as TehsilName | '');
    onVillageChange('');
    setManualMode(false);
    setSearchQuery('');
    if (value) {
      setDropdownOpen(true);
    } else {
      setDropdownOpen(false);
    }
  };

  const handleSelectVillage = (selected: string) => {
    onVillageChange(selected);
    setManualMode(false);
    setDropdownOpen(false);
    setSearchQuery('');
  };

  const switchToManualMode = (prefill?: string) => {
    const candidate = (prefill ?? searchQuery).trim();
    setManualMode(true);
    setDropdownOpen(false);
    if (candidate && !village.trim()) {
      onVillageChange(candidate);
    }
    setSearchQuery('');
    window.setTimeout(() => {
      manualInputRef.current?.focus();
    }, 40);
  };

  const stepDisabledTehsil = !district;
  const stepDisabledVillage = !district || !tehsil;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 items-start">
        {/* Step 1: District (Required) */}
        <div>
          <label
            htmlFor={`${idPrefix}-district`}
            className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
          >
            1. District *
          </label>
          <select
            id={`${idPrefix}-district`}
            value={district}
            onChange={(e) => handleDistrictSelect(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
          >
            <option value="">Select District...</option>
            {DISTRICT_VALUES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          {errors?.district && (
            <p className="mt-1 text-xs text-red-700">{errors.district}</p>
          )}
        </div>

        {/* Step 2: Tehsil / City (Required, scoped to selected District) */}
        <div>
          <label
            htmlFor={`${idPrefix}-tehsil`}
            className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
          >
            2. Tehsil / City *
          </label>
          <select
            id={`${idPrefix}-tehsil`}
            value={tehsil}
            disabled={stepDisabledTehsil}
            onChange={(e) => handleTehsilSelect(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22] disabled:opacity-55 disabled:cursor-not-allowed"
          >
            <option value="">
              {stepDisabledTehsil
                ? 'Select District first...'
                : 'Select Tehsil / City...'}
            </option>
            {availableTehsils.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          {errors?.tehsil && (
            <p className="mt-1 text-xs text-red-700">{errors.tehsil}</p>
          )}
        </div>

        {/* Step 3: Searchable Village Dropdown + Manual Fallback */}
        <div ref={containerRef} className="relative">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor={
                manualMode
                  ? `${idPrefix}-village-manual`
                  : `${idPrefix}-village-trigger`
              }
              className="block text-xs font-semibold text-[#0A2E22]"
            >
              3. Village / Chak *
            </label>
            {!stepDisabledVillage && availableVillages.length > 0 && !manualMode && (
              <span className="text-[11px] font-medium text-[#7A1724] tabular-nums">
                {availableVillages.length} listed
              </span>
            )}
          </div>

          {!manualMode ? (
            <>
              <button
                id={`${idPrefix}-village-trigger`}
                type="button"
                disabled={stepDisabledVillage}
                aria-expanded={dropdownOpen}
                aria-haspopup="listbox"
                onClick={() => setDropdownOpen((prev) => !prev)}
                className={`w-full min-h-[46px] px-3.5 py-2.5 text-left text-base sm:text-sm rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                  stepDisabledVillage
                    ? 'bg-[#FAF9F5] border-[#0A2E22]/15 text-[#10241C]/45 opacity-55 cursor-not-allowed'
                    : dropdownOpen
                      ? 'bg-white border-[#0A2E22] ring-2 ring-[#0A2E22]/10 cursor-pointer'
                      : 'bg-[#FAF9F5] border-[#0A2E22]/15 hover:border-[#0A2E22]/40 cursor-pointer'
                }`}
              >
                <span
                  className={`truncate ${
                    village ? 'text-[#10241C] font-medium' : 'text-[#10241C]/50'
                  }`}
                >
                  {stepDisabledVillage
                    ? 'Select Tehsil first...'
                    : village || `Search or select village in ${tehsil}...`}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#0A2E22]/60 shrink-0 transition-transform duration-150 ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {dropdownOpen && !stepDisabledVillage && (
                <div
                  role="listbox"
                  aria-label={`Villages in ${tehsil}, ${district}`}
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-white border border-[#0A2E22]/20 rounded-xl shadow-[0_18px_40px_-14px_rgba(10,46,34,0.28)] overflow-hidden"
                >
                  {/* Sticky Search Box inside Dropdown */}
                  <div className="p-2.5 border-b border-[#0A2E22]/10 bg-[#FAF9F5]">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#0A2E22]/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={`Search village in ${tehsil}...`}
                        className="w-full min-h-[42px] pl-9 pr-8 py-2 text-base sm:text-sm bg-white border border-[#0A2E22]/15 rounded-lg text-[#10241C] placeholder:text-[#10241C]/45 focus:outline-none focus:border-[#0A2E22]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear village search"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#10241C]/45 hover:text-[#0A2E22] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 px-1 text-[11px] text-[#10241C]/60 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#7A1724] shrink-0" />
                      <span>
                        Showing villages for{' '}
                        <strong className="text-[#0A2E22]">{tehsil}</strong> ({district})
                      </span>
                    </p>
                  </div>

                  {/* Filtered Village List */}
                  <div className="max-h-56 overflow-y-auto divide-y divide-[#0A2E22]/5">
                    {filteredVillages.length > 0 ? (
                      filteredVillages.map((item) => {
                        const isSelected =
                          village.trim().toLowerCase() === item.toLowerCase();
                        return (
                          <button
                            key={item}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleSelectVillage(item)}
                            className={`w-full min-h-[44px] px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#0A2E22] text-[#FAF9F5] font-semibold'
                                : 'text-[#10241C] hover:bg-[#FAF9F5]'
                            }`}
                          >
                            <span className="truncate">{item}</span>
                            {isSelected && (
                              <Check className="w-4 h-4 text-[#E8C86E] shrink-0" />
                            )}
                          </button>
                        );
                      })
                    ) : (
                      <div className="px-4 py-4 text-center space-y-2">
                        <p className="text-xs text-[#10241C]/70">
                          No registered village matched &ldquo;{searchQuery}&rdquo; in{' '}
                          {tehsil}.
                        </p>
                        <button
                          type="button"
                          onClick={() => switchToManualMode(searchQuery)}
                          className="min-h-[40px] w-full px-3 py-2 text-xs font-semibold text-[#FAF9F5] bg-[#7A1724] hover:bg-[#962231] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Use &ldquo;{searchQuery.trim() || 'Manual Entry'}&rdquo;
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Pinned Manual Entry Trigger */}
                  <div className="p-2 border-t border-[#0A2E22]/10 bg-[#FAF9F5]">
                    <button
                      type="button"
                      onClick={() => switchToManualMode(searchQuery)}
                      className="w-full min-h-[42px] px-3 py-2 text-xs font-semibold text-[#7A1724] hover:bg-[#7A1724]/10 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4 shrink-0" />
                      <span>Village not listed? Enter manually</span>
                    </button>
                  </div>
                </div>
              )}

              {!stepDisabledVillage && (
                <button
                  type="button"
                  onClick={() => switchToManualMode('')}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#7A1724] hover:text-[#0A2E22] underline-offset-2 hover:underline cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Village not listed? Enter manually
                </button>
              )}
            </>
          ) : (
            <div className="space-y-1.5">
              <div className="relative">
                <input
                  ref={manualInputRef}
                  id={`${idPrefix}-village-manual`}
                  type="text"
                  value={village}
                  onChange={(e) => onVillageChange(e.target.value)}
                  placeholder={`Enter Village / Chak in ${tehsil}...`}
                  className="w-full min-h-[46px] pl-3.5 pr-9 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22] rounded-xl text-[#10241C] focus:outline-none"
                />
                {village && (
                  <button
                    type="button"
                    onClick={() => onVillageChange('')}
                    aria-label="Clear manual village name"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#10241C]/45 hover:text-[#0A2E22] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#0A2E22]/80 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#B88B28] shrink-0" />
                  {isExactRegisteredMatch
                    ? 'Already in directory'
                    : `Will save under ${tehsil}`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setManualMode(false);
                    setDropdownOpen(true);
                  }}
                  className="font-semibold text-[#7A1724] hover:underline cursor-pointer shrink-0"
                >
                  Choose from list
                </button>
              </div>
            </div>
          )}

          {errors?.village && (
            <p className="mt-1 text-xs text-red-700">{errors.village}</p>
          )}
        </div>
      </div>
    </div>
  );
}

interface VillageFilterDropdownProps {
  id: string;
  label?: string;
  district: string;
  tehsil: string;
  value: string;
  onChange: (village: string) => void;
  villages: string[];
}

export function VillageFilterDropdown({
  id,
  label = 'Village / Chak',
  district,
  tehsil,
  value,
  onChange,
  villages,
}: VillageFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return villages;
    return villages.filter((v) => v.toLowerCase().includes(q));
  }, [villages, search]);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, []);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [open]);

  const contextLabel =
    tehsil !== 'All Tehsils / Cities'
      ? tehsil
      : district !== 'All Districts'
        ? district
        : 'All Areas';

  return (
    <div ref={wrapperRef} className="relative">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
      >
        {label}
      </label>
      <button
        id={id}
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[44px] px-3.5 py-2.5 text-left text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 hover:border-[#0A2E22]/40 rounded-xl text-[#10241C] flex items-center justify-between gap-2 focus:outline-none focus:border-[#0A2E22] cursor-pointer"
      >
        <span className="truncate">
          {value && value !== 'All Villages' ? value : 'All Villages'}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#0A2E22]/55 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={`Filter villages in ${contextLabel}`}
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-white border border-[#0A2E22]/20 rounded-xl shadow-[0_18px_40px_-14px_rgba(10,46,34,0.28)] overflow-hidden min-w-[230px]"
        >
          <div className="p-2 border-b border-[#0A2E22]/10 bg-[#FAF9F5]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#0A2E22]/50 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search in ${contextLabel}...`}
                className="w-full min-h-[38px] pl-8 pr-7 py-1.5 text-base sm:text-sm bg-white border border-[#0A2E22]/15 rounded-lg text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#10241C]/45 hover:text-[#0A2E22] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-[#0A2E22]/5">
            <button
              type="button"
              role="option"
              aria-selected={value === 'All Villages'}
              onClick={() => {
                onChange('All Villages');
                setOpen(false);
                setSearch('');
              }}
              className={`w-full min-h-[42px] px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 cursor-pointer ${
                value === 'All Villages'
                  ? 'bg-[#0A2E22] text-[#FAF9F5] font-semibold'
                  : 'text-[#10241C] hover:bg-[#FAF9F5]'
              }`}
            >
              <span>All Villages ({villages.length})</span>
              {value === 'All Villages' && (
                <Check className="w-4 h-4 text-[#E8C86E] shrink-0" />
              )}
            </button>
            {filtered.map((item) => {
              const selected = value.toLowerCase() === item.toLowerCase();
              return (
                <button
                  key={item}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(item);
                    setOpen(false);
                    setSearch('');
                  }}
                  className={`w-full min-h-[42px] px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 cursor-pointer ${
                    selected
                      ? 'bg-[#0A2E22] text-[#FAF9F5] font-semibold'
                      : 'text-[#10241C] hover:bg-[#FAF9F5]'
                  }`}
                >
                  <span className="truncate">{item}</span>
                  {selected && (
                    <Check className="w-4 h-4 text-[#E8C86E] shrink-0" />
                  )}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="px-3.5 py-3 text-xs text-[#10241C]/65 text-center">
                No matching villages in {contextLabel}.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

