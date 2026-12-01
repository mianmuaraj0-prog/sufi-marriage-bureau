import React, {useState} from 'react';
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
  MatrimonialProfile,
  PageId,
  ProfileGender,
  SearchFilters,
} from '../types/marriage';
import {
  AGE_RANGE_OPTIONS,
  BUREAU_CALL_NUMBERS,
  BUREAU_PHONE_DISPLAY,
  BUREAU_PHONE_TEL,
  BUREAU_STATISTICS,
  BUREAU_WHATSAPP_DISPLAY,
  CITY_OPTIONS,
  EDUCATION_OPTIONS,
  PROFESSION_OPTIONS,
  SUCCESS_STORIES,
  buildWhatsAppUrl,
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

interface HomePageProps {
  profiles: MatrimonialProfile[];
  onSelectProfile: (profile: MatrimonialProfile) => void;
  onNavigate: (page: PageId) => void;
  onQuickSearch: (gender: ProfileGender, filters: SearchFilters) => void;
  onRegisterProfile: (profile: MatrimonialProfile) => void;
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
  onSelectProfile,
  onNavigate,
  onQuickSearch,
  onRegisterProfile,
}: HomePageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [lookingFor, setLookingFor] = useState<ProfileGender>('bride');
  const [city, setCity] = useState<string>('All Cities');
  const [ageRange, setAgeRange] = useState<string>('All Ages');
  const [educationCategory, setEducationCategory] =
    useState<string>('All Education');
  const [professionCategory, setProfessionCategory] =
    useState<string>('All Professions');

  const featuredBrides = profiles.filter((p) => p.gender === 'bride').slice(0, 4);
  const featuredGrooms = profiles.filter((p) => p.gender === 'groom').slice(0, 4);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch(lookingFor, {
      query: '',
      city,
      ageRange,
      educationCategory,
      professionCategory,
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
      {/* 1. Large Romantic Wedding Hero Section */}
      <section className="relative bg-[#071D15] text-[#FAF9F5] overflow-hidden min-h-[540px] sm:min-h-[640px] flex items-center">
        {!heroImgError && (
          <img
            src="/src/assets/images/hero_couple_silhouette_1796148968975.jpg"
            alt="Silhouette of a happy Pakistani Muslim wedding couple standing beneath a golden Islamic archway"
            referrerPolicy="no-referrer"
            fetchPriority="high"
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
        <div className="absolute inset-0 pointer-events-none hidden sm:block" aria-hidden="true">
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
              پاکستان کا قابل اعتماد صوفی میرج بیورو
            </h1>

            <p className="font-urdu text-2xl sm:text-[1.85rem] text-[#F5E6BC] mt-2">
              مناسب رشتوں کی تلاش اب آسان
            </p>

            <p className="mt-4 text-base sm:text-lg text-[#FAF9F5]/88 max-w-2xl leading-relaxed">
              Confidential, guardian-verified Islamic matchmaking for respected families across Lahore, Islamabad, Karachi, and overseas Pakistani households.
            </p>

            {/* Animated Call-To-Action Buttons */}
            <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4">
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
                <span aria-hidden="true" className="text-[#E8C86E]/70">·</span>
                <span>Register Now</span>
              </motion.button>

              <div className="grid grid-cols-2 sm:flex items-center gap-3">
                <motion.a
                  href={buildWhatsAppUrl(
                    'Assalam-o-Alaikum, I would like confidential rishta consultation from Sufi Marriage Bureau.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{y: -2}}
                  whileTap={{scale: 0.98}}
                  className="min-h-[50px] inline-flex items-center justify-center gap-2 px-4 sm:px-6 text-sm sm:text-base font-semibold text-[#0A2E22] bg-[#E8C86E] hover:bg-[#F0D68A] rounded-xl transition-colors duration-150 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>WhatsApp</span>
                </motion.a>

                <motion.a
                  href={BUREAU_PHONE_TEL}
                  whileHover={{y: -2}}
                  whileTap={{scale: 0.98}}
                  className="min-h-[50px] inline-flex items-center justify-center gap-2 px-4 sm:px-5 text-sm sm:text-base font-medium text-white border border-white/30 hover:border-[#E8C86E] hover:bg-white/10 rounded-xl transition-colors duration-150 whitespace-nowrap"
                >
                  <Phone className="w-4 h-4 text-[#E8C86E] shrink-0" />
                  <span>Call Now</span>
                </motion.a>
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
                  Search Verified Proposals
                </h2>
                <p className="text-xs sm:text-sm text-[#10241C]/65 mt-0.5">
                  Filter directly by city, age, education, and profession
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
              <div>
                <label
                  htmlFor="home-city"
                  className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
                >
                  City
                </label>
                <select
                  id="home-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
                >
                  {CITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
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
                  className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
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
                  value={educationCategory}
                  onChange={(e) => setEducationCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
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
                  htmlFor="home-profession"
                  className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
                >
                  Profession
                </label>
                <select
                  id="home-profession"
                  value={professionCategory}
                  onChange={(e) => setProfessionCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl text-[#10241C] focus:outline-none focus:border-[#0A2E22]"
                >
                  {PROFESSION_OPTIONS.map((prof) => (
                    <option key={prof} value={prof}>
                      {prof}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all duration-150 cursor-pointer whitespace-nowrap"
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
                  <span className="font-urdu text-base text-[#B88B28]">تعارف</span>
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1.5 text-balance">
                  Built on Islamic Dignity, Guardian Verification, and Trust
                </h2>
                <p className="mt-3 text-base text-[#10241C]/80 leading-relaxed">
                  Respectable families across Pakistan deserve better than unverified public dating feeds. Sufi Marriage Bureau pairs traditional family-led matchmaking with careful credential screening across Lahore, Islamabad, Karachi, Rawalpindi, Multan, Faisalabad, and overseas diaspora households.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4">
                    <Lock className="w-4 h-4 text-[#7A1724]" />
                    <div className="font-semibold text-sm text-[#0A2E22] mt-2">
                      Complete Privacy
                    </div>
                    <p className="text-xs text-[#10241C]/70 mt-1">
                      Photos and guardian contacts stay strictly confidential.
                    </p>
                  </div>
                  <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4">
                    <ShieldCheck className="w-4 h-4 text-[#7A1724]" />
                    <div className="font-semibold text-sm text-[#0A2E22] mt-2">
                      Verified Families
                    </div>
                    <p className="text-xs text-[#10241C]/70 mt-1">
                      Direct elder screening of education and lineage.
                    </p>
                  </div>
                  <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4">
                    <Users className="w-4 h-4 text-[#7A1724]" />
                    <div className="font-semibold text-sm text-[#0A2E22] mt-2">
                      Personal Advisors
                    </div>
                    <p className="text-xs text-[#10241C]/70 mt-1">
                      Dedicated support until a blessed Nikah.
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

      {/* 3. Bride Profiles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20">
        <RevealSection>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
                Verified Dossiers ·{' '}
                <span className="font-urdu text-base text-[#B88B28]">دلہن پروفائلز</span>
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
                <span className="font-urdu text-base text-[#B88B28]">دولہا پروفائلز</span>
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
              Four structured, family-honoring stages from confidential registration to a blessed Nikah.
            </p>
          </RevealSection>

          <StaggerGrid className="mt-10 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            <StaggerItem>
              <div className="h-full border border-[#E8C86E]/25 bg-[#071D15]/75 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#962231]">
                <div className="text-sm font-semibold text-[#E8C86E] tabular-nums">
                  01. Confidential Registration
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-3">
                  Submit Family Dossier
                </h3>
                <p className="mt-2 text-sm text-[#FAF9F5]/75 leading-relaxed">
                  Complete our registration form online or on WhatsApp. Sensitive contact numbers stay private.
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full border border-[#E8C86E]/25 bg-[#071D15]/75 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#962231]">
                <div className="text-sm font-semibold text-[#E8C86E] tabular-nums">
                  02. Guardian Verification
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-3">
                  Personal Screening
                </h3>
                <p className="mt-2 text-sm text-[#FAF9F5]/75 leading-relaxed">
                  Our senior matchmakers speak directly with parents or guardians to confirm credentials.
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full border border-[#E8C86E]/25 bg-[#071D15]/75 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#962231]">
                <div className="text-sm font-semibold text-[#E8C86E] tabular-nums">
                  03. Curated Shortlisting
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-3">
                  Compatible Proposals
                </h3>
                <p className="mt-2 text-sm text-[#FAF9F5]/75 leading-relaxed">
                  Receive handpicked dossiers aligned with your city, sect, education, and household culture.
                </p>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="h-full border border-[#E8C86E]/25 bg-[#071D15]/75 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 hover:border-[#962231]">
                <div className="text-sm font-semibold text-[#E8C86E] tabular-nums">
                  04. Blessed Nikah
                </div>
                <h3 className="font-display text-xl font-semibold text-white mt-3">
                  Dignified Introductions
                </h3>
                <p className="mt-2 text-sm text-[#FAF9F5]/75 leading-relaxed">
                  Upon mutual guardian consent, we coordinate respectful family meetings toward Nikah.
                </p>
              </div>
            </StaggerItem>
          </StaggerGrid>
        </div>
      </section>

      {/* 6. Success Stories with Animations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-24">
        <RevealSection className="text-center max-w-2xl mx-auto">
          <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
            Blessed Unions ·{' '}
            <span className="font-urdu text-base text-[#B88B28]">کامیاب رشتے</span>
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1">
            Success Stories
          </h2>
          <IslamicDivider />
          <p className="text-base text-[#10241C]/75">
            Real stories of Pakistani and overseas families united through verified matchmaking.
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
              <span className="font-urdu text-base text-[#B88B28]">والدین کی آراء</span>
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
              Submit your son or daughter’s matrimonial particulars securely for confidential matching.
            </p>
          </div>

          <RegistrationFormCard
            idPrefix="home-reg"
            onRegisterProfile={onRegisterProfile}
            onNavigate={onNavigate}
          />
        </RevealSection>
      </section>

      {/* 9. Contact Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-24 mb-16 sm:mb-20">
        <RevealSection>
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
            <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
              Direct Consultation ·{' '}
              <span className="font-urdu text-base text-[#B88B28]">براہِ راست رابطہ</span>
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
                  Private Office & Helpline
                </h3>
                <div className="space-y-3 text-sm text-[#10241C]/80">
                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-[#7A1724] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        Click to Call
                      </span>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 tabular-nums">
                        {BUREAU_CALL_NUMBERS.map((num) => (
                          <a
                            key={num.display}
                            href={num.tel}
                            className="font-semibold text-[#0A2E22] hover:text-[#7A1724]"
                          >
                            {num.display}
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MessageCircle className="w-4 h-4 text-[#7A1724] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        WhatsApp Desk
                      </span>
                      <a
                        href={buildWhatsAppUrl(
                          'Assalam-o-Alaikum, I would like to connect with Sufi Marriage Bureau.'
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#0A2E22] hover:text-[#7A1724] tabular-nums"
                      >
                        {BUREAU_WHATSAPP_DISPLAY}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#7A1724] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        Head Office
                      </span>
                      <span className="font-medium text-[#10241C]">
                        Gulberg III, Lahore · Serving All Pakistan & Overseas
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
                  <a
                    href={BUREAU_PHONE_TEL}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-[#7A1724] border border-[#7A1724]/30 hover:bg-[#7A1724]/5 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap"
                  >
                    <Phone className="w-4 h-4" />
                    Call Now
                  </a>
                  <a
                    href={buildWhatsAppUrl(
                      'Assalam-o-Alaikum Sufi Marriage Bureau, I would like to inquire about your services.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 text-[#E8C86E]" />
                    WhatsApp
                  </a>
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
