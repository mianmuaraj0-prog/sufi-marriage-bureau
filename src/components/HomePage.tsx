import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Phone,
  MessageCircle,
  Search,
  ShieldCheck,
  Lock,
  Users,
  MapPin,
  Clock,
} from 'lucide-react';
import {motion} from 'motion/react';
import {
  EducationLevel,
  MatrimonialProfile,
  PageId,
  ProfileGender,
  SearchFilters,
  VillageEntry,
} from '../types/marriage';
import {
  AGE_RANGE_OPTIONS,
  BUREAU_CALL_CONTACTS,
  BUREAU_CONTACTS,
  BUREAU_STATISTICS,
  DISTRICT_VALUES,
  EDUCATION_LABELS,
  EDUCATION_VALUES,
  MARITAL_STATUS_OPTIONS,
  SUCCESS_STORIES,
  buildWhatsAppUrlFor,
  getCasteFilterOptions,
  getTehsilsForDistrict,
  getVillagesForFilter,
} from '../data/profiles';
import {IslamicDivider} from './IslamicOrnament';
import {
  AnimatedStatNumber,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from './MotionPrimitives';
import {SwipeableProfileTrack} from './SwipeableProfileTrack';
import {TestimonialsCarousel} from './TestimonialsCarousel';
import {RegistrationFormCard} from './RegistrationFormCard';
import {ContactFormCard} from './ContactFormCard';
import {SearchableDropdown, VillageFilterDropdown} from './LocationSelector';
import {LeadershipSection} from './LeadershipSection';
import type {SessionSubmittedProfile} from './ProfileDetailPage';

interface HomePageProps {
  profiles: MatrimonialProfile[];
  registeredVillages?: VillageEntry[];
  onSelectProfile: (profile: MatrimonialProfile) => void;
  onNavigate: (page: PageId) => void;
  onQuickSearch: (gender: ProfileGender, filters: SearchFilters) => void;
  onRegisterProfile: (profile: MatrimonialProfile) => void;
  onViewProfile?: (
    profileId: string,
    sessionPreview?: SessionSubmittedProfile,
    options?: {autoPrint?: boolean}
  ) => void;
}

const HERO_SPARKLES = [
  {id: 'hs-1', left: '62%', top: '24%', size: 4, delay: 0.2, duration: 4.5},
  {id: 'hs-2', left: '78%', top: '34%', size: 5, delay: 0.9, duration: 5.1},
  {id: 'hs-3', left: '86%', top: '58%', size: 4, delay: 0.5, duration: 4.8},
  {id: 'hs-4', left: '70%', top: '70%', size: 3, delay: 1.2, duration: 4.4},
  {id: 'hs-5', left: '54%', top: '42%', size: 4, delay: 0.7, duration: 5.0},
];

export function HomePage({
  profiles,
  registeredVillages = [],
  onSelectProfile,
  onNavigate,
  onQuickSearch,
  onRegisterProfile,
  onViewProfile,
}: HomePageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [lookingFor, setLookingFor] = useState<ProfileGender>('bride');
  const [district, setDistrict] = useState<string>('All Districts');
  const [tehsil, setTehsil] = useState<string>('All Tehsils / Cities');
  const [village, setVillage] = useState<string>('All Villages');
  const [caste, setCaste] = useState<string>('All Castes');
  const [maritalStatus, setMaritalStatus] = useState<string>('All Marital Status');
  const [ageRange, setAgeRange] = useState<string>('All Ages');
  const [education, setEducation] = useState<string>('All Education');

  const tehsilValues = useMemo(
    () => getTehsilsForDistrict(district),
    [district]
  );

  const casteValues = useMemo(
    () => getCasteFilterOptions(profiles).filter((c) => c !== 'All Castes'),
    [profiles]
  );

  const villageOptions = useMemo(
    () => getVillagesForFilter(district, tehsil, registeredVillages, profiles),
    [district, tehsil, registeredVillages, profiles]
  );

  const featuredBrides = profiles.filter((p) => p.gender === 'bride').slice(0, 6);
  const featuredGrooms = profiles.filter((p) => p.gender === 'groom').slice(0, 6);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch(lookingFor, {
      query: '',
      district,
      tehsil,
      village,
      caste,
      maritalStatus,
      ageRange,
      education,
    });
  };

  const scrollToRegistration = () => {
    const el = document.getElementById('home-registration');
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    } else {
      onNavigate('register');
    }
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative bg-[#071D15] text-[#FAF9F5] overflow-hidden min-h-[540px] sm:min-h-[640px] flex items-center">
        {!heroImgError && (
          <img
            src="/src/assets/images/hero_couple_silhouette_1796148968975.jpg"
            alt="Silhouette of a happy Pakistani Muslim wedding couple standing beneath a golden Islamic archway"
            referrerPolicy="no-referrer"
            {...({fetchpriority: 'high'} as Record<string, string>)}
            decoding="async"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-65"
          />
        )}

        {/* Premium Deep Green + Elegant Red Velvet Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(6, 26, 19, 0.94) 0%, rgba(10, 46, 34, 0.80) 48%, rgba(122, 23, 36, 0.48) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#061A13] via-[#061A13]/45 to-transparent"
          aria-hidden="true"
        />

        {/* Subtle Floating Golden Particles in Hero */}
        <div
          className="absolute inset-0 pointer-events-none hidden sm:block"
          aria-hidden="true"
        >
          {HERO_SPARKLES.map((dot) => (
            <motion.span
              key={dot.id}
              initial={{opacity: 0, y: 10}}
              animate={{opacity: [0, 0.75, 0.25, 0], y: [-6, -34]}}
              transition={{
                duration: dot.duration,
                delay: dot.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                left: dot.left,
                top: dot.top,
                width: dot.size,
                height: dot.size,
              }}
              className="absolute rounded-full bg-[#E8C86E] shadow-[0_0_8px_rgba(232,200,110,0.75)]"
            />
          ))}
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 sm:py-28">
          <motion.div
            initial={{opacity: 0, y: 20}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.7, ease: [0.16, 1, 0.3, 1]}}
            className="max-w-3xl"
          >
            <p className="font-urdu text-xl sm:text-2xl text-[#E8C86E]">
              اعتماد، رازداری اور بہترین رشتے
            </p>

            <h1 className="font-urdu text-[2rem] sm:text-5xl lg:text-[3.4rem] font-bold text-white mt-3 leading-[2.05] sm:leading-[1.85] text-balance">
              پنجاب کا قابلِ اعتماد صوفی میرج بیورو
            </h1>

            <p className="font-urdu text-2xl sm:text-[1.85rem] text-[#F5E6BC] mt-2">
              فیصل آباد، ننکانہ صاحب، شیخوپورہ اور گردونواح کے معزز رشتے
            </p>

            <p className="mt-4 text-base sm:text-lg text-[#FAF9F5]/88 max-w-2xl leading-relaxed">
              Trusted, confidential matchmaking for respected families across Faisalabad, Nankana Sahib, Sheikhupura, Khurrianwala, Manawala, Shahkot, Sangla Hill, Safdarabad, Muridke, Ferozewala, and local Chaks/villages.
            </p>

            {/* Call-To-Action Buttons — Register + Call/WhatsApp (0341 & 0308) + Business WhatsApp Only (0342-7314611) */}
            <div className="mt-8 sm:mt-10 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <motion.button
                  type="button"
                  onClick={scrollToRegistration}
                  whileHover={{y: -2}}
                  whileTap={{scale: 0.98}}
                  className="min-h-[52px] inline-flex items-center justify-center gap-2.5 px-7 py-3 text-base font-semibold text-white bg-[#7A1724] hover:bg-[#962231] border border-[#E8C86E]/55 shadow-[0_12px_28px_-10px_rgba(122,23,36,0.65)] rounded-xl transition-colors duration-150 whitespace-nowrap cursor-pointer"
                >
                  <span className="font-urdu text-lg leading-none pt-1 text-[#E8C86E]">
                    آج ہی رجسٹر کریں
                  </span>
                  <span aria-hidden="true" className="text-[#E8C86E]/70">
                    ·
                  </span>
                  <span>Register Now</span>
                </motion.button>

                {BUREAU_CONTACTS.map((c) => (
                  <motion.a
                    key={c.id}
                    href={buildWhatsAppUrlFor(
                      c.whatsappDigits,
                      'Assalam-o-Alaikum, I would like confidential rishta consultation from Sufi Marriage Bureau.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{y: -2}}
                    whileTap={{scale: 0.98}}
                    className="min-h-[50px] inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-[#0A2E22] bg-[#E8C86E] hover:bg-[#F0D68A] rounded-xl transition-colors duration-150 whitespace-nowrap tabular-nums"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {c.id === 'business'
                        ? `Business WA ${c.display}`
                        : `WhatsApp ${c.display}`}
                    </span>
                  </motion.a>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#FAF9F5]/85 tabular-nums">
                <span className="text-[#E8C86E] font-medium">Direct Call:</span>
                {BUREAU_CALL_CONTACTS.map((c) => (
                  <a
                    key={c.id}
                    href={c.tel}
                    className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#E8C86E] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#E8C86E]" />
                    {c.display}
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Quick Match Search Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <RevealSection>
          <form
            onSubmit={handleQuickSearchSubmit}
            className="bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-6 shadow-[0_18px_42px_-20px_rgba(10,46,34,0.18)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-4 border-b border-[#0A2E22]/10">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0A2E22]">
                  Search Local Punjab Proposals
                </h2>
                <p className="text-xs sm:text-sm text-[#10241C]/65 mt-0.5">
                  Filter across all Punjab Districts, Tehsils, Villages, Caste, Marital Status, Age &amp; Education
                </p>
              </div>
              <div className="grid grid-cols-2 sm:inline-flex items-center p-1 bg-[#FAF9F5] border border-[#0A2E22]/12 rounded-xl">
                <button
                  type="button"
                  onClick={() => setLookingFor('bride')}
                  className={`min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    lookingFor === 'bride'
                      ? 'bg-[#7A1724] text-white'
                      : 'text-[#10241C]/75 hover:text-[#0A2E22]'
                  }`}
                >
                  Looking for Bride
                </button>
                <button
                  type="button"
                  onClick={() => setLookingFor('groom')}
                  className={`min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    lookingFor === 'groom'
                      ? 'bg-[#0A2E22] text-[#FAF9F5]'
                      : 'text-[#10241C]/75 hover:text-[#0A2E22]'
                  }`}
                >
                  Looking for Groom
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
              <SearchableDropdown
                id="home-district"
                label="1. District (All Punjab)"
                value={district}
                placeholder="All Districts"
                searchPlaceholder="Search Punjab district..."
                options={DISTRICT_VALUES}
                allOptionLabel="All Districts"
                onChange={(nextDistrict) => {
                  setDistrict(nextDistrict);
                  setTehsil('All Tehsils / Cities');
                  setVillage('All Villages');
                }}
              />

              <SearchableDropdown
                id="home-tehsil"
                label="2. Tehsil / City"
                value={tehsil}
                placeholder="All Tehsils / Cities"
                searchPlaceholder="Search tehsil..."
                options={tehsilValues}
                allOptionLabel="All Tehsils / Cities"
                onChange={(nextTehsil) => {
                  setTehsil(nextTehsil);
                  setVillage('All Villages');
                }}
              />

              <VillageFilterDropdown
                id="home-village"
                label="3. Village / Chak"
                district={district}
                tehsil={tehsil}
                value={village}
                onChange={setVillage}
                villages={villageOptions}
              />

              <SearchableDropdown
                id="home-caste"
                label="Caste / Biradri"
                value={caste}
                placeholder="All Castes"
                searchPlaceholder="Search caste..."
                options={casteValues}
                allOptionLabel="All Castes"
                onChange={setCaste}
              />

              <div>
                <label
                  htmlFor="home-marital"
                  className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
                >
                  Marital Status
                </label>
                <select
                  id="home-marital"
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value)}
                  className="w-full min-h-[46px] px-3 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
                >
                  {MARITAL_STATUS_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="home-age"
                  className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
                >
                  Age Range
                </label>
                <select
                  id="home-age"
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value)}
                  className="w-full min-h-[46px] px-3 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
                >
                  {AGE_RANGE_OPTIONS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="home-education"
                  className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
                >
                  Education
                </label>
                <select
                  id="home-education"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  className="w-full min-h-[46px] px-3 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
                >
                  <option value="All Education">All Education</option>
                  {EDUCATION_VALUES.map((edu: EducationLevel) => (
                    <option key={edu} value={edu}>
                      {EDUCATION_LABELS[edu]}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all duration-150 cursor-pointer whitespace-nowrap"
              >
                <Search className="w-4 h-4 text-[#E8C86E]" />
                Find Matches
              </button>
            </div>
          </form>
        </RevealSection>
      </section>

      {/* 2. About Sufi Marriage Bureau + Statistics Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-20">
        <RevealSection>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#0A2E22]/12 bg-[#0A2E22]/10">
              <img
                src="/src/assets/images/about_heritage_arch_1796147344776.jpg"
                alt="Heritage emerald and white marble Islamic architectural archway"
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="w-full h-72 sm:h-80 lg:h-full object-cover"
              />
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
                  About Sufi Marriage Bureau ·{' '}
                  <span className="font-urdu text-base text-[#B88B28]">
                    تعارف
                  </span>
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1.5 text-balance">
                  Dedicated to Local Punjab Families, Villages &amp; Towns
                </h2>
                <p className="mt-3 text-base text-[#10241C]/80 leading-relaxed">
                  Respectable families in rural Chaks and local tehsils need genuine, trustworthy matchmakers who know our Biradri values, agricultural and business households, and neighborhood reputations. Sufi Marriage Bureau serves Faisalabad, Nankana Sahib, and Sheikhupura districts including Khurrianwala, Manawala, Shahkot, Sangla Hill, Safdarabad, Muridke, and Ferozewala.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4">
                    <Lock className="w-4 h-4 text-[#7A1724]" />
                    <div className="font-semibold text-sm text-[#0A2E22] mt-2">
                      Complete Privacy
                    </div>
                    <p className="text-xs text-[#10241C]/70 mt-1">
                      Family numbers and photos stay strictly private.
                    </p>
                  </div>
                  <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4">
                    <ShieldCheck className="w-4 h-4 text-[#7A1724]" />
                    <div className="font-semibold text-sm text-[#0A2E22] mt-2">
                      Local Verification
                    </div>
                    <p className="text-xs text-[#10241C]/70 mt-1">
                      Direct elder confirmation across villages &amp; cities.
                    </p>
                  </div>
                  <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4">
                    <Users className="w-4 h-4 text-[#7A1724]" />
                    <div className="font-semibold text-sm text-[#0A2E22] mt-2">
                      All Backgrounds
                    </div>
                    <p className="text-xs text-[#10241C]/70 mt-1">
                      Respectful service from simple village homes to graduates.
                    </p>
                  </div>
                </div>
              </div>

              {/* Statistics Section */}
              <div className="bg-[#0A2E22] text-[#FAF9F5] rounded-2xl p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-3 gap-5 border border-[#E8C86E]/30">
                {BUREAU_STATISTICS.map((stat) => (
                  <div
                    key={stat.id}
                    className="pb-4 sm:pb-0 border-b sm:border-b-0 border-white/10 last:border-b-0 last:pb-0"
                  >
                    <div className="font-display text-3xl sm:text-4xl font-semibold text-[#E8C86E]">
                      <AnimatedStatNumber
                        target={stat.target}
                        suffix={stat.suffix}
                      />
                    </div>
                    <div className="text-sm font-semibold text-white mt-0.5">
                      {stat.label}
                    </div>
                    <p className="font-urdu text-base text-[#E8C86E]/90 mt-1">
                      {stat.urduLabel}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 2B. Leadership Team & Our Mission */}
      <LeadershipSection variant="home" />

      {/* 3. Bride Profiles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20">
        <RevealSection>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
                Verified Dossiers ·{' '}
                <span className="font-urdu text-base text-[#B88B28]">
                  دلہن پروفائلز
                </span>
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1">
                Bride Profiles
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('brides')}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#7A1724] hover:text-[#0A2E22] transition-colors cursor-pointer whitespace-nowrap"
            >
              View All Brides
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </RevealSection>

        <SwipeableProfileTrack
          profiles={featuredBrides}
          onSelectProfile={onSelectProfile}
        />
      </section>

      {/* 4. Groom Profiles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20">
        <RevealSection>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
                Verified Dossiers ·{' '}
                <span className="font-urdu text-base text-[#B88B28]">
                  دولہا پروفائلز
                </span>
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1">
                Groom Profiles
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('grooms')}
              className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[#7A1724] hover:text-[#0A2E22] transition-colors cursor-pointer whitespace-nowrap"
            >
              View All Grooms
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </RevealSection>

        <SwipeableProfileTrack
          profiles={featuredGrooms}
          onSelectProfile={onSelectProfile}
        />
      </section>

      {/* 5. How It Works */}
      <section className="bg-[#0A2E22] text-[#FAF9F5] mt-16 sm:mt-24 py-16 sm:py-20 border-y border-[#E8C86E]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealSection className="max-w-2xl">
            <p className="font-urdu text-xl sm:text-2xl text-[#E8C86E]">
              طریقۂ کار — سادگی، وقار اور رازداری
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2 text-balance">
              How Sufi Marriage Bureau Works
            </h2>
            <p className="mt-3 text-base text-[#FAF9F5]/80 leading-relaxed">
              Four straightforward, family-led steps from confidential registration to a blessed Nikah.
            </p>
          </RevealSection>

          <StaggerGrid className="mt-10 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            <StaggerItem>
              <div className="h-full border border-[#E8C86E]/25 bg-[#071D15]/75 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#962231]">
                <div className="text-sm font-semibold text-[#E8C86E] tabular-nums">
                  01. Confidential Registration
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-3">
                  Submit Family Details
                </h3>
                <p className="mt-2 text-sm text-[#FAF9F5]/75 leading-relaxed">
                  Fill out our form online or send particulars on WhatsApp. Guardian phone numbers stay private.
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full border border-[#E8C86E]/25 bg-[#071D15]/75 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#962231]">
                <div className="text-sm font-semibold text-[#E8C86E] tabular-nums">
                  02. Guardian Verification
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-3">
                  Elder Confirmation
                </h3>
                <p className="mt-2 text-sm text-[#FAF9F5]/75 leading-relaxed">
                  Our matchmakers speak directly with parents to verify caste, livelihood, residence, and expectations.
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full border border-[#E8C86E]/25 bg-[#071D15]/75 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#962231]">
                <div className="text-sm font-semibold text-[#E8C86E] tabular-nums">
                  03. Local Matching
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-3">
                  Nearby Proposals
                </h3>
                <p className="mt-2 text-sm text-[#FAF9F5]/75 leading-relaxed">
                  Receive compatible proposals from your preferred District, Tehsil, and nearby Chaks or towns.
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full border border-[#E8C86E]/25 bg-[#071D15]/75 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#962231]">
                <div className="text-sm font-semibold text-[#E8C86E] tabular-nums">
                  04. Blessed Nikah
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-3">
                  Respectful Meetings
                </h3>
                <p className="mt-2 text-sm text-[#FAF9F5]/75 leading-relaxed">
                  Upon mutual parent agreement, we coordinate dignified home visits toward a Sunnah Nikah.
                </p>
              </div>
            </StaggerItem>
          </StaggerGrid>
        </div>
      </section>

      {/* 6. Success Stories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-24">
        <RevealSection className="text-center max-w-2xl mx-auto">
          <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
            Blessed Unions ·{' '}
            <span className="font-urdu text-base text-[#B88B28]">
              کامیاب رشتے
            </span>
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1">
            Success Stories
          </h2>
          <IslamicDivider />
          <p className="text-base text-[#10241C]/75">
            Real stories of Punjab village and town families united through trusted matchmaking.
          </p>
        </RevealSection>

        <StaggerGrid className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-7">
          {SUCCESS_STORIES.map((story) => (
            <StaggerItem key={story.id}>
              <article className="h-full bg-white border border-[#0A2E22]/12 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-[#7A1724]/45 hover:shadow-[0_14px_34px_-14px_rgba(122,23,36,0.14)]">
                <div className="aspect-[4/3] bg-[#0A2E22]/10 overflow-hidden">
                  <img
                    src={story.image}
                    alt={story.coupleTitle}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#7A1724]">
                      {story.cities} · {story.nikahDate}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mt-1.5">
                      {story.coupleTitle}
                    </h3>
                    <p className="font-urdu text-base text-[#B88B28] mt-1">
                      {story.urduTitle}
                    </p>
                    <p className="mt-3 text-sm text-[#10241C]/80 leading-relaxed">
                      {story.summary}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[#0A2E22]/10 text-xs font-semibold text-[#0A2E22]">
                    — {story.guardianAttribution}
                  </div>
                </div>
              </article>
            </StaggerItem>
          ))}
        </StaggerGrid>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => onNavigate('stories')}
            className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#7A1724] border border-[#7A1724]/30 hover:bg-[#7A1724]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            Read Detailed Stories
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 7. Swipeable Testimonials Slider */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-24">
        <RevealSection>
          <div className="text-center max-w-2xl mx-auto mb-8">
            <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
              Guardian Endorsements ·{' '}
              <span className="font-urdu text-base text-[#B88B28]">
                والدین کی آراء
              </span>
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1">
              Words From Trusted Families
            </h2>
            <IslamicDivider />
          </div>

          <TestimonialsCarousel />
        </RevealSection>
      </section>

      {/* 8. Mobile-Friendly Registration Form Section */}
      <section
        id="home-registration"
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-24 scroll-mt-16"
      >
        <RevealSection>
          <div className="text-center max-w-2xl mx-auto mb-8">
            <p className="font-urdu text-xl sm:text-2xl text-[#7A1724]">
              آج ہی رجسٹر کریں — اعتماد، رازداری اور بہترین رشتے
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1">
              Family Profile Registration
            </h2>
            <IslamicDivider />
            <p className="text-base text-[#10241C]/75">
              Submit your son or daughter’s particulars securely for local Punjab matchmaking across Faisalabad, Nankana Sahib, and Sheikhupura districts.
            </p>
          </div>

          <RegistrationFormCard
            idPrefix="home-reg"
            profiles={profiles}
            registeredVillages={registeredVillages}
            onRegisterProfile={onRegisterProfile}
            onNavigate={onNavigate}
            onViewProfile={onViewProfile}
          />
        </RevealSection>
      </section>

      {/* 9. Contact Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-24 mb-16 sm:mb-20">
        <RevealSection>
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
            <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
              Direct Consultation ·{' '}
              <span className="font-urdu text-base text-[#B88B28]">
                براہِ راست رابطہ
              </span>
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1">
              Speak With Our Matchmaking Desk
            </h2>
            <IslamicDivider />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 bg-white border border-[#0A2E22]/12 rounded-2xl overflow-hidden flex flex-col justify-between">
              <div className="aspect-[4/3] bg-[#0A2E22]/10">
                <img
                  src="/src/assets/images/contact_hospitality_lounge_1796147345552.jpg"
                  alt="Private family consultation lounge at Sufi Marriage Bureau"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-4">
                <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
                  Call &amp; WhatsApp Desk
                </h3>
                <div className="space-y-3 text-sm text-[#10241C]/80">
                  {BUREAU_CONTACTS.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start justify-between gap-3 pb-2.5 border-b border-[#0A2E22]/10"
                    >
                      <div className="flex items-start gap-2.5">
                        {c.supportsCall ? (
                          <Phone className="w-4 h-4 text-[#7A1724] mt-1 shrink-0" />
                        ) : (
                          <MessageCircle className="w-4 h-4 text-[#0A2E22] mt-1 shrink-0" />
                        )}
                        <div>
                          <span className="block text-xs text-[#10241C]/55">
                            {c.supportsCall
                              ? `${c.label} (Call + WhatsApp)`
                              : `${c.label} (WhatsApp Only)`}
                          </span>
                          {c.supportsCall && c.tel ? (
                            <a
                              href={c.tel}
                              className="font-semibold text-[#0A2E22] hover:text-[#7A1724] tabular-nums"
                            >
                              {c.display}
                            </a>
                          ) : (
                            <span className="font-semibold text-[#0A2E22] tabular-nums">
                              {c.display}
                            </span>
                          )}
                        </div>
                      </div>
                      <a
                        href={buildWhatsAppUrlFor(
                          c.whatsappDigits,
                          'Assalam-o-Alaikum, I would like to connect with Sufi Marriage Bureau.'
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] rounded-lg shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#E8C86E]" />
                        {c.supportsCall ? 'WhatsApp' : 'WhatsApp Only'}
                      </a>
                    </div>
                  ))}
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#7A1724] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        Service Areas
                      </span>
                      <span className="font-medium text-[#10241C]">
                        All Punjab Districts, Tehsils &amp; Nearby Villages / Chaks
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#7A1724] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        Hours
                      </span>
                      <span className="font-medium text-[#10241C]">
                        Mon – Sat · 10:00 AM – 8:00 PM PKT
                      </span>
                    </div>
                  </div>
                </div>
                <div className="pt-2 grid grid-cols-2 gap-3">
                  {BUREAU_CALL_CONTACTS.map((c, idx) => (
                    <a
                      key={c.id}
                      href={c.tel}
                      className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-all whitespace-nowrap tabular-nums active:scale-[0.98] ${
                        idx === 0
                          ? 'text-[#7A1724] border border-[#7A1724]/30 hover:bg-[#7A1724]/5'
                          : 'text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5'
                      }`}
                    >
                      <Phone className="w-4 h-4" />
                      Call {c.display}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactFormCard idPrefix="home-contact" />
            </div>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
