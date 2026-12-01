import React, {useMemo} from 'react';
import {Search, RotateCcw} from 'lucide-react';
import {
  MatrimonialProfile,
  PageId,
  ProfileGender,
  SearchFilters,
} from '../types/marriage';
import {
  AGE_RANGE_OPTIONS,
  CITY_OPTIONS,
  EDUCATION_OPTIONS,
  PROFESSION_OPTIONS,
} from '../data/profiles';
import {ProfileCard} from './ProfileCard';
import {IslamicDivider} from './IslamicOrnament';
import {StaggerGrid, StaggerItem} from './MotionPrimitives';

interface DirectoryPageProps {
  gender: ProfileGender;
  profiles: MatrimonialProfile[];
  filters: SearchFilters;
  onFiltersChange: (next: SearchFilters) => void;
  onSelectProfile: (profile: MatrimonialProfile) => void;
  onNavigate: (page: PageId) => void;
}

function matchesAgeRange(age: number, range: string): boolean {
  if (range === 'All Ages') return true;
  if (range === '20–24') return age >= 20 && age <= 24;
  if (range === '25–28') return age >= 25 && age <= 28;
  if (range === '29–33') return age >= 29 && age <= 33;
  if (range === '34+') return age >= 34;
  return true;
}

export function DirectoryPage({
  gender,
  profiles,
  filters,
  onFiltersChange,
  onSelectProfile,
  onNavigate,
}: DirectoryPageProps) {
  const isBride = gender === 'bride';

  const filteredProfiles = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return profiles.filter((p) => {
      if (p.gender !== gender) return false;
      if (filters.city !== 'All Cities' && p.city !== filters.city) return false;
      if (!matchesAgeRange(p.age, filters.ageRange)) return false;
      if (
        filters.educationCategory !== 'All Education' &&
        p.educationCategory !== filters.educationCategory
      ) {
        return false;
      }
      if (
        filters.professionCategory !== 'All Professions' &&
        p.professionCategory !== filters.professionCategory
      ) {
        return false;
      }
      if (q) {
        const haystack = `${p.id} ${p.displayName} ${p.city} ${p.area} ${p.education} ${p.profession} ${p.caste} ${p.sect}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [profiles, gender, filters]);

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.city !== 'All Cities' ||
    filters.ageRange !== 'All Ages' ||
    filters.educationCategory !== 'All Education' ||
    filters.professionCategory !== 'All Professions';

  const resetFilters = () => {
    onFiltersChange({
      query: '',
      city: 'All Cities',
      ageRange: 'All Ages',
      educationCategory: 'All Education',
      professionCategory: 'All Professions',
    });
  };

  return (
    <div className="pb-16 sm:pb-20">
      <section className="bg-[#0A2E22] text-[#FAF9F5] py-12 sm:py-16 border-b border-[#D8B45A]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-urdu text-xl sm:text-2xl text-[#D8B45A]">
            {isBride
              ? 'معزز خاندانوں کی تعلیم یافتہ اور باوقار دلہنوں کے رشتے'
              : 'پاکستان اور بیرونِ ملک مقیم تعلیم یافتہ و خوش اخلاق دولہوں کے رشتے'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-3 tracking-tight text-balance">
            {isBride ? 'Verified Bride Profiles' : 'Verified Groom Profiles'}
          </h1>
          <IslamicDivider dark />
          <p className="max-w-2xl mx-auto text-base text-[#FAF9F5]/80 leading-relaxed">
            {isBride
              ? 'Browse confidential, family-verified bride dossiers across Lahore, Islamabad, Karachi, and overseas Pakistani households.'
              : 'Explore vetted, career-established groom profiles from respected Muslim families across Pakistan and abroad.'}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <label
                htmlFor="directory-search"
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Search by Keyword, Caste or ID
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
                  placeholder="e.g. Doctor, Syed, DHA, SMB-B101..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] placeholder:text-[#10241C]/40 focus:outline-none focus:border-[#0A2E22]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-city"
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                City
              </label>
              <select
                id="filter-city"
                value={filters.city}
                onChange={(e) =>
                  onFiltersChange({...filters, city: e.target.value})
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
              >
                {CITY_OPTIONS.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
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
                value={filters.educationCategory}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    educationCategory: e.target.value,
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

            <div>
              <label
                htmlFor="filter-profession"
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Profession
              </label>
              <select
                id="filter-profession"
                value={filters.professionCategory}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    professionCategory: e.target.value,
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
              >
                {PROFESSION_OPTIONS.map((prof) => (
                  <option key={prof} value={prof}>
                    {prof}
                  </option>
                ))}
              </select>
            </div>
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
              We maintain many private off-directory family dossiers that are shared upon direct consultation. Try widening your search criteria or contact our matchmakers directly.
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
