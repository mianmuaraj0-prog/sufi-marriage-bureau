import React, {useCallback, useEffect, useState} from 'react';
import {MessageCircle, Phone, X} from 'lucide-react';
import {MotionConfig} from 'motion/react';
import {
  MatrimonialProfile,
  PageId,
  ProfileGender,
  SearchFilters,
  VillageEntry,
} from './types/marriage';
import {
  BUREAU_CALL_CONTACTS,
  BUREAU_CONTACTS,
  INITIAL_PROFILES,
  buildWhatsAppUrlFor,
} from './data/profiles';
import {Navbar} from './components/Navbar';
import {HomePage} from './components/HomePage';
import {DirectoryPage} from './components/DirectoryPage';
import {RegistrationPage} from './components/RegistrationPage';
import {StoriesPage} from './components/StoriesPage';
import {AboutPage} from './components/AboutPage';
import {ContactPage} from './components/ContactPage';
import {ProfileModal} from './components/ProfileModal';
import {Footer} from './components/Footer';
import {OpeningCeremonyIntro} from './components/OpeningCeremonyIntro';
import {AdminDashboardPage} from './components/AdminDashboardPage';
import {
  ProfileDetailPage,
  SessionSubmittedProfile,
} from './components/ProfileDetailPage';
import {ErrorBoundary} from './components/ErrorBoundary';
import {
  buildVillageDocId,
  subscribePublicProfiles,
  subscribeVillages,
} from './services/registrationService';
import {
  recordWebsiteVisitOncePerSession,
  trackButtonClick,
} from './services/analyticsService';

const STORAGE_KEY = 'sufi_marriage_custom_profiles_v2';

const PAGE_TITLES: Record<PageId, string> = {
  home: 'Sufi Marriage Bureau — Faisalabad, Nankana Sahib & Sheikhupura',
  brides: 'Bride Profiles — Sufi Marriage Bureau Punjab',
  grooms: 'Groom Profiles — Sufi Marriage Bureau Punjab',
  register: 'Registration — Sufi Marriage Bureau Punjab',
  stories: 'Success Stories — Sufi Marriage Bureau Punjab',
  about: 'About Us — Sufi Marriage Bureau Punjab',
  contact: 'Contact Us — Sufi Marriage Bureau Punjab',
  admin: 'Admin Dashboard — Sufi Marriage Bureau Punjab',
  profile: 'Candidate Profile Dossier — Sufi Marriage Bureau Punjab',
};

const PATH_TO_PAGE: Record<string, PageId> = {
  '/': 'home',
  '/brides': 'brides',
  '/grooms': 'grooms',
  '/register': 'register',
  '/stories': 'stories',
  '/about': 'about',
  '/contact': 'contact',
  '/admin': 'admin',
};

const PAGE_TO_PATH: Record<Exclude<PageId, 'profile'>, string> = {
  home: '/',
  brides: '/brides',
  grooms: '/grooms',
  register: '/register',
  stories: '/stories',
  about: '/about',
  contact: '/contact',
  admin: '/admin',
};

function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

function parseRoute(pathname: string): {page: PageId; profileId: string | null} {
  const normalized = normalizePathname(pathname);
  const profileMatch = normalized.match(/^\/profile\/([a-zA-Z0-9_-]+)$/);
  if (profileMatch) {
    return {page: 'profile', profileId: profileMatch[1]};
  }
  return {page: PATH_TO_PAGE[normalized] ?? 'home', profileId: null};
}

function getInitialRoute() {
  if (typeof window === 'undefined') {
    return {page: 'home' as PageId, profileId: null as string | null};
  }
  return parseRoute(window.location.pathname);
}

export default function App() {
  const initialRoute = getInitialRoute();
  const [currentPage, setCurrentPage] = useState<PageId>(initialRoute.page);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(
    initialRoute.profileId
  );
  const [previousPage, setPreviousPage] = useState<Exclude<PageId, 'profile'>>(
    'home'
  );
  const [sessionSubmission, setSessionSubmission] =
    useState<SessionSubmittedProfile | null>(null);
  const [autoPrintProfile, setAutoPrintProfile] = useState(false);
  const [showIntro, setShowIntro] = useState(
    () => initialRoute.page !== 'admin' && initialRoute.page !== 'profile'
  );
  const [introKey, setIntroKey] = useState(0);
  const [waMenuOpen, setWaMenuOpen] = useState(false);
  const [customProfiles, setCustomProfiles] = useState<MatrimonialProfile[]>(
    () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw) as MatrimonialProfile[];
        return parsed.map((p) => {
          const rawMarital = String(p.maritalStatus || 'Single');
          const maritalStatus: MatrimonialProfile['maritalStatus'] =
            rawMarital === 'Divorce' || rawMarital === 'Divorced'
              ? 'Divorce'
              : rawMarital === 'Widow/Widower' || rawMarital === 'Widowed'
                ? 'Widow/Widower'
                : 'Single';
          return {
            ...p,
            maritalStatus,
          };
        });
      } catch {
        return [];
      }
    }
  );
  const [publicFirestoreProfiles, setPublicFirestoreProfiles] = useState<
    MatrimonialProfile[]
  >([]);
  const [registeredVillages, setRegisteredVillages] = useState<VillageEntry[]>(
    []
  );
  const [selectedProfile, setSelectedProfile] =
    useState<MatrimonialProfile | null>(null);
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    district: 'All Districts',
    tehsil: 'All Tehsils / Cities',
    village: 'All Villages',
    ageRange: 'All Ages',
    education: 'All Education',
    caste: 'All Castes',
    maritalStatus: 'All Marital Status',
  });

  const allProfiles = React.useMemo(() => {
    const merged = [
      ...publicFirestoreProfiles,
      ...customProfiles,
      ...INITIAL_PROFILES,
    ];
    const seen = new Set<string>();
    return merged.filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [publicFirestoreProfiles, customProfiles]);

  useEffect(() => {
    const unsubProfiles = subscribePublicProfiles(
      (items) => setPublicFirestoreProfiles(items),
      () => undefined
    );
    const unsubVillages = subscribeVillages(
      (items) => setRegisteredVillages(items),
      () => undefined
    );
    return () => {
      unsubProfiles();
      unsubVillages();
    };
  }, []);

  useEffect(() => {
    if (currentPage === 'profile' && activeProfileId) {
      document.title = `Profile ${activeProfileId} — Sufi Marriage Bureau Punjab`;
    } else {
      document.title = PAGE_TITLES[currentPage];
    }
  }, [currentPage, activeProfileId]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseRoute(window.location.pathname);
      setCurrentPage(next.page);
      setActiveProfileId(next.profileId);
      setAutoPrintProfile(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (currentPage !== 'admin') {
      void recordWebsiteVisitOncePerSession();
    }
  }, [currentPage]);

  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      if (currentPage === 'admin') return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (href.startsWith('https://wa.me/')) {
        trackButtonClick('whatsapp');
      } else if (href.startsWith('tel:')) {
        trackButtonClick('call');
      }
    };
    document.addEventListener('click', handleGlobalClick, true);
    return () => document.removeEventListener('click', handleGlobalClick, true);
  }, [currentPage]);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroKey((k) => k + 1);
    setShowIntro(true);
  }, []);

  const navigate = useCallback((page: PageId) => {
    if (page === 'profile') return;
    setCurrentPage(page);
    setActiveProfileId(null);
    setAutoPrintProfile(false);
    const targetPath = PAGE_TO_PATH[page];
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const navigateToProfile = useCallback(
    (
      profileId: string,
      sessionPreview?: SessionSubmittedProfile,
      options?: {autoPrint?: boolean}
    ) => {
      if (currentPage !== 'profile') {
        setPreviousPage(currentPage);
      }
      if (sessionPreview) {
        setSessionSubmission(sessionPreview);
      }
      setActiveProfileId(profileId);
      setAutoPrintProfile(Boolean(options?.autoPrint));
      setCurrentPage('profile');
      const targetPath = `/profile/${encodeURIComponent(profileId)}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [currentPage]
  );

  const handleQuickSearch = (
    gender: ProfileGender,
    nextFilters: SearchFilters
  ) => {
    setFilters(nextFilters);
    navigate(gender === 'bride' ? 'brides' : 'grooms');
  };

  const handleRegisterProfile = (profile: MatrimonialProfile) => {
    const updated = [profile, ...customProfiles];
    setCustomProfiles(updated);
    const trimmedVillage = profile.village.trim();
    if (trimmedVillage) {
      const villageId = buildVillageDocId(
        profile.district,
        profile.tehsil,
        trimmedVillage
      );
      setRegisteredVillages((prev) => {
        if (
          prev.some(
            (v) =>
              v.id === villageId ||
              (v.district === profile.district &&
                v.tehsil === profile.tehsil &&
                v.name.trim().toLowerCase() === trimmedVillage.toLowerCase())
          )
        ) {
          return prev;
        }
        return [
          {
            id: villageId,
            name: trimmedVillage,
            district: profile.district,
            tehsil: profile.tehsil,
            createdAtMs: Date.now(),
          },
          ...prev,
        ];
      });
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota issues gracefully
    }
  };

  const defaultWaMsg =
    'Assalam-o-Alaikum Sufi Marriage Bureau, I would like to inquire about rishta services.';

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <OpeningCeremonyIntro
          key={introKey}
          visible={showIntro}
          onComplete={handleIntroComplete}
        />

        <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#10241C] pb-[56px] lg:pb-0 print:pb-0 print:bg-white">
          <Navbar currentPage={currentPage} onNavigate={navigate} />

          <main className="flex-1">
            {currentPage === 'home' && (
              <HomePage
                profiles={allProfiles}
                registeredVillages={registeredVillages}
                onSelectProfile={setSelectedProfile}
                onNavigate={navigate}
                onQuickSearch={handleQuickSearch}
                onRegisterProfile={handleRegisterProfile}
                onViewProfile={navigateToProfile}
              />
            )}

            {currentPage === 'brides' && (
              <DirectoryPage
                gender="bride"
                profiles={allProfiles}
                registeredVillages={registeredVillages}
                filters={filters}
                onFiltersChange={setFilters}
                onSelectProfile={setSelectedProfile}
                onNavigate={navigate}
              />
            )}

            {currentPage === 'grooms' && (
              <DirectoryPage
                gender="groom"
                profiles={allProfiles}
                registeredVillages={registeredVillages}
                filters={filters}
                onFiltersChange={setFilters}
                onSelectProfile={setSelectedProfile}
                onNavigate={navigate}
              />
            )}

            {currentPage === 'register' && (
              <RegistrationPage
                profiles={allProfiles}
                registeredVillages={registeredVillages}
                onRegisterProfile={handleRegisterProfile}
                onNavigate={navigate}
                onViewProfile={navigateToProfile}
              />
            )}

            {currentPage === 'stories' && <StoriesPage onNavigate={navigate} />}

            {currentPage === 'about' && <AboutPage onNavigate={navigate} />}

            {currentPage === 'contact' && <ContactPage />}

            {currentPage === 'admin' && (
              <AdminDashboardPage
                onNavigate={navigate}
                onViewProfile={navigateToProfile}
              />
            )}

            {currentPage === 'profile' && activeProfileId && (
              <ProfileDetailPage
                profileId={activeProfileId}
                knownProfiles={allProfiles}
                sessionSubmission={sessionSubmission}
                autoPrint={autoPrintProfile}
                onAutoPrintHandled={() => setAutoPrintProfile(false)}
                onNavigate={navigate}
                onBack={() => navigate(previousPage)}
              />
            )}
          </main>

          <Footer onNavigate={navigate} onReplayIntro={handleReplayIntro} />

          {/* Profile Dossier Modal / Mobile Bottom Sheet */}
          <ProfileModal
            profile={selectedProfile}
            onClose={() => setSelectedProfile(null)}
            onViewProfile={navigateToProfile}
          />

          {/* Mobile Sticky Bottom Call & WhatsApp Bar */}
          {waMenuOpen && (
            <div className="print:hidden lg:hidden fixed bottom-[58px] inset-x-3 z-40 bg-white border border-[#0A2E22]/15 rounded-2xl shadow-xl p-3 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-[#0A2E22]">
                  WhatsApp Support (All 3 Lines)
                </span>
                <button
                  type="button"
                  onClick={() => setWaMenuOpen(false)}
                  aria-label="Close WhatsApp menu"
                  className="p-1 text-[#10241C]/60 hover:text-[#0A2E22]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {BUREAU_CONTACTS.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 bg-[#FAF9F5] border border-[#0A2E22]/10 rounded-xl px-3 py-2"
                >
                  <div>
                    <div className="text-[11px] font-medium text-[#10241C]/65">
                      {c.label}
                    </div>
                    <div className="text-xs font-semibold text-[#0A2E22] tabular-nums">
                      {c.display}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {c.supportsCall && c.tel && (
                      <a
                        href={c.tel}
                        className="px-2.5 py-1.5 text-[11px] font-semibold border border-[#0A2E22]/20 text-[#0A2E22] bg-white rounded-lg inline-flex items-center gap-1"
                      >
                        <Phone className="w-3 h-3 text-[#7A1724]" />
                        Call
                      </a>
                    )}
                    {c.supportsWhatsApp && (
                      <a
                        href={buildWhatsAppUrlFor(c.whatsappDigits, defaultWaMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 text-[11px] font-semibold bg-[#0A2E22] text-[#E8C86E] rounded-lg inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="print:hidden lg:hidden fixed bottom-0 inset-x-0 z-30 h-[54px] bg-[#FAF9F5]/95 backdrop-blur-md border-t border-[#0A2E22]/15 px-3 flex items-center gap-2">
            {BUREAU_CALL_CONTACTS.map((c) => (
              <a
                key={c.id}
                href={c.tel}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1 text-[11px] sm:text-xs font-semibold text-[#7A1724] bg-white border border-[#7A1724]/30 active:scale-[0.98] rounded-xl transition-transform whitespace-nowrap tabular-nums"
              >
                <Phone className="w-3 h-3 text-[#7A1724] shrink-0" />
                <span>{c.display}</span>
              </a>
            ))}
            <button
              type="button"
              onClick={() => setWaMenuOpen((prev) => !prev)}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#FAF9F5] bg-[#0A2E22] active:scale-[0.98] rounded-xl transition-transform whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#E8C86E] shrink-0" />
              <span>WhatsApp</span>
            </button>
          </div>

          {/* Desktop Floating Call & WhatsApp Launcher */}
          <div className="print:hidden hidden lg:flex fixed bottom-6 right-6 z-30 flex-col items-end gap-2.5">
            {waMenuOpen && (
              <div className="bg-white border border-[#0A2E22]/15 rounded-2xl shadow-xl p-3.5 w-72 space-y-2.5">
                <div className="text-xs font-semibold text-[#0A2E22] px-1">
                  Call &amp; WhatsApp Lines
                </div>
                {BUREAU_CONTACTS.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 bg-[#FAF9F5] border border-[#0A2E22]/10 rounded-xl px-3 py-2"
                  >
                    <div>
                      <div className="text-[10px] font-medium text-[#10241C]/60">
                        {c.label}
                      </div>
                      {c.supportsCall && c.tel ? (
                        <a
                          href={c.tel}
                          className="text-xs font-semibold text-[#0A2E22] hover:text-[#7A1724] inline-flex items-center gap-1.5 tabular-nums"
                        >
                          <Phone className="w-3 h-3 text-[#7A1724]" />
                          {c.display}
                        </a>
                      ) : (
                        <span className="text-xs font-semibold text-[#0A2E22] tabular-nums">
                          {c.display}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {c.supportsCall && c.tel && (
                        <a
                          href={c.tel}
                          className="px-2 py-1 text-[11px] font-semibold bg-white text-[#0A2E22] border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 rounded-lg"
                        >
                          Call
                        </a>
                      )}
                      {c.supportsWhatsApp && (
                        <a
                          href={buildWhatsAppUrlFor(c.whatsappDigits, defaultWaMsg)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 text-[11px] font-semibold bg-[#0A2E22] text-[#E8C86E] hover:bg-[#134635] rounded-lg"
                        >
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setWaMenuOpen((prev) => !prev)}
              aria-label="Open Call and WhatsApp numbers 0341-6313726, 0308-8402832, and Business WhatsApp 0342-7314611"
              className="w-13 h-13 rounded-full bg-[#0A2E22] hover:bg-[#7A1724] text-[#E8C86E] border border-[#E8C86E]/55 shadow-lg flex items-center justify-center transition-all duration-150 hover:scale-105 cursor-pointer"
            >
              {waMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <MessageCircle className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
