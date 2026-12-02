import React, {useMemo} from 'react';
import {Search, RotateCcw} from 'lucide-react';
import {
  MatrimonialProfile,
  PageId,
  ProfileGender,
  SearchFilters,
  VillageEntry,
} from '../types/marriage';
import {
  AGE_RANGE_OPTIONS,
  DISTRICT_OPTIONS,
  EDUCATION_OPTIONS,
  getTehsilsForDistrict,
  getVillagesForFilter,
} from '../data/profiles';
import {ProfileCard} from './ProfileCard';
import {IslamicDivider} from './IslamicOrnament';
import {StaggerGrid, StaggerItem} from './MotionPrimitives';
import {VillageFilterDropdown} from './LocationSelector';

interface DirectoryPageProps {
  gender: ProfileGender;
  profiles: MatrimonialProfile[];
  registeredVillages?: VillageEntry[];
  filters: SearchFilters;
  onFiltersChange: (next: SearchFilters) => void;
  onSelectProfile: (profile: MatrimonialProfile) => void;
  onNavigate: (page: PageId) => void;
}

function matchesAgeRange(age: number, range: string): boolean {
  if (range === 'All Ages') return true;
  if (range === '18–23') return age >= 18 && age <= 23;
  if (range === '24–28') return age >= 24 && age <= 28;
  if (range === '29–34') return age >= 29 && age <= 34;
  if (range === '35+') return age >= 35;
  return true;
}

export function DirectoryPage({
  gender,
  profiles,
  registeredVillages = [],
  filters,
  onFiltersChange,
  onSelectProfile,
  onNavigate,
}: DirectoryPageProps) {
  const isBride = gender === 'bride';

  const tehsilOptions = useMemo(
    () => [
      'All Tehsils / Cities',
      ...getTehsilsForDistrict(filters.district),
    ],
    [filters.district]
  );

  const villageOptions = useMemo(
    () =>
      getVillagesForFilter(
        filters.district,
        filters.tehsil,
        registeredVillages,
        profiles
      ),
    [filters.district, filters.tehsil, registeredVillages, profiles]
  );

  const filteredProfiles = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const targetVillage = (filters.village || 'All Villages')
      .trim()
      .toLowerCase();
    return profiles.filter((p) => {
      if (p.gender !== gender) return false;
      if (
        filters.district !== 'All Districts' &&
        p.district !== filters.district
      ) {
        return false;
      }
      if (
        filters.tehsil !== 'All Tehsils / Cities' &&
        p.tehsil !== filters.tehsil
      ) {
        return false;
      }
      if (
        targetVillage !== 'all villages' &&
        p.village.trim().toLowerCase() !== targetVillage
      ) {
        return false;
      }
      if (!matchesAgeRange(p.age, filters.ageRange)) return false;
      if (
        filters.education !== 'All Education' &&
        p.education !== filters.education
      ) {
        return false;
      }
      if (q) {
        const haystack =
          `${p.id} ${p.displayName} ${p.district} ${p.tehsil} ${p.village} ${p.education} ${p.educationDetails || ''} ${p.occupation} ${p.monthlyIncome} ${p.caste} ${p.sect} ${p.maritalStatus}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [profiles, gender, filters]);

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.district !== 'All Districts' ||
    filters.tehsil !== 'All Tehsils / Cities' ||
    (filters.village && filters.village !== 'All Villages') ||
    filters.ageRange !== 'All Ages' ||
    filters.education !== 'All Education';

  const resetFilters = () => {
    onFiltersChange({
      query: '',
      district: 'All Districts',
      tehsil: 'All Tehsils / Cities',
      village: 'All Villages',
      ageRange: 'All Ages',
      education: 'All Education',
    });
  };

  return (
    <div className="pb-16 sm:pb-20">
      <section className="bg-[#0A2E22] text-[#FAF9F5] py-12 sm:py-16 border-b border-[#D8B45A]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-urdu text-xl sm:text-2xl text-[#D8B45A]">
            {isBride
              ? 'فیصل آباد، ننکانہ صاحب، شیخوپورہ اور دیہات کے باوقار دلہنوں کے رشتے'
              : 'فیصل آباد، ننکانہ صاحب، شیخوپورہ اور تحصیلوں کے معزز دولہوں کے رشتے'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-3 tracking-tight text-balance">
            {isBride ? 'Verified Bride Profiles' : 'Verified Groom Profiles'}
          </h1>
          <IslamicDivider dark />
          <p className="max-w-2xl mx-auto text-base text-[#FAF9F5]/80 leading-relaxed">
            {isBride
              ? 'Browse verified bride proposals from Faisalabad, Nankana Sahib, Sheikhupura, surrounding tehsils, and rural Chaks.'
              : 'Explore respected groom dossiers from local farming, business, and working families across Punjab districts and villages.'}
          </p>

          {/* Gender Switch Tabs */}
          <div className="mt-7 grid grid-cols-2 sm:inline-flex items-center p-1 bg-[#072017] border border-[#D8B45A]/25 rounded-xl max-w-sm mx-auto">
            <button
              type="button"
              onClick={() => onNavigate('brides')}
              className={`min-h-[44px] px-5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                isBride
                  ? 'bg-[#D8B45A] text-[#0A2E22] font-semibold'
                  : 'text-[#FAF9F5]/80 hover:text-white'
              }`}
            >
              Bride Profiles
            </button>
            <button
              type="button"
              onClick={() => onNavigate('grooms')}
              className={`min-h-[44px] px-5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                !isBride
                  ? 'bg-[#D8B45A] text-[#0A2E22] font-semibold'
                  : 'text-[#FAF9F5]/80 hover:text-white'
              }`}
            >
              Groom Profiles
            </button>
          </div>
        </div>
      </section>

      {/* Advanced Search & Filter Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-10">
        <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="directory-search"
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Search Village / Chak, Caste, Occupation or ID
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#0A2E22]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="directory-search"
                  type="text"
                  value={filters.query}
                  onChange={(e) =>
                    onFiltersChange({...filters, query: e.target.value})
                  }
                  placeholder="e.g. Arain, Chak 103, Zamindara, Khurrianwala..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] placeholder:text-[#10241C]/40 focus:outline-none focus:border-[#0A2E22]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-age"
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Age Range
              </label>
              <select
                id="filter-age"
                value={filters.ageRange}
                onChange={(e) =>
                  onFiltersChange({...filters, ageRange: e.target.value})
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
              >
                {AGE_RANGE_OPTIONS.map((age) => (
                  <option key={age} value={age}>
                    {age}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-education"
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Education
              </label>
              <select
                id="filter-education"
                value={filters.education}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    education: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
              >
                {EDUCATION_OPTIONS.map((edu) => (
                  <option key={edu} value={edu}>
                    {edu}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="filter-district"
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                1. District
              </label>
              <select
                id="filter-district"
                value={filters.district}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    district: e.target.value,
                    tehsil: 'All Tehsils / Cities',
                    village: 'All Villages',
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
              >
                {DISTRICT_OPTIONS.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-tehsil"
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                2. Tehsil / City
              </label>
              <select
                id="filter-tehsil"
                value={filters.tehsil}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    tehsil: e.target.value,
                    village: 'All Villages',
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
              >
                {tehsilOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <VillageFilterDropdown
              id="filter-village"
              label="3. Village / Chak (Searchable)"
              district={filters.district}
              tehsil={filters.tehsil}
              value={filters.village || 'All Villages'}
              onChange={(village) => onFiltersChange({...filters, village})}
              villages={villageOptions}
            />
          </div>

          <div className="mt-4 pt-4 border-t border-[#0A2E22]/10 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#10241C]/75 tabular-nums">
              Showing{' '}
              <span className="font-semibold text-[#0A2E22]">
                {filteredProfiles.length}
              </span>{' '}
              verified {isBride ? 'bride' : 'groom'}{' '}
              {filteredProfiles.length === 1 ? 'profile' : 'profiles'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[40px] px-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A2E22] hover:text-[#B88B28] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset All Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Profiles Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">
        {filteredProfiles.length > 0 ? (
          <StaggerGrid
            key={`${gender}-${filteredProfiles.length}`}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
          >
            {filteredProfiles.map((profile) => (
              <StaggerItem key={profile.id}>
                <ProfileCard profile={profile} onSelect={onSelectProfile} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-8 sm:p-12 text-center max-w-xl mx-auto">
            <h2 className="font-display text-2xl font-semibold text-[#0A2E22]">
              No Matching Profiles Found
            </h2>
            <p className="mt-2 text-sm text-[#10241C]/70 leading-relaxed">
              We maintain many private off-directory family dossiers across Faisalabad, Nankana Sahib, and Sheikhupura villages. Try widening your search or contact our bureau directly.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[46px] px-5 text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] rounded-xl transition-colors cursor-pointer"
              >
                Show All {isBride ? 'Bride' : 'Groom'} Profiles
              </button>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="min-h-[46px] px-5 text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl transition-colors cursor-pointer"
              >
                Register Your Requirements
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
