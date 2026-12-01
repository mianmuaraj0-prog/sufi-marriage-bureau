import React, {useCallback, useEffect, useState} from 'react';
import {MessageCircle, Phone} from 'lucide-react';
import {MotionConfig} from 'motion/react';
import {
  MatrimonialProfile,
  PageId,
  ProfileGender,
  SearchFilters,
} from './types/marriage';
import {
  BUREAU_PHONE_TEL,
  INITIAL_PROFILES,
  buildWhatsAppUrl,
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
import {ErrorBoundary} from './components/ErrorBoundary';
import {subscribePublicProfiles} from './services/registrationService';

const STORAGE_KEY = 'sufi_marriage_custom_profiles_v1';

const PAGE_TITLES: Record<PageId, string> = {
  home: 'Sufi Marriage Bureau Pakistan',
  brides: 'Bride Profiles — Sufi Marriage Bureau Pakistan',
  grooms: 'Groom Profiles — Sufi Marriage Bureau Pakistan',
  register: 'Registration — Sufi Marriage Bureau Pakistan',
  stories: 'Success Stories — Sufi Marriage Bureau Pakistan',
  about: 'About Us — Sufi Marriage Bureau Pakistan',
  contact: 'Contact Us — Sufi Marriage Bureau Pakistan',
  admin: 'Admin Dashboard — Sufi Marriage Bureau Pakistan',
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

const PAGE_TO_PATH: Record<PageId, string> = {
  home: '/',
  brides: '/brides',
  grooms: '/grooms',
  register: '/register',
  stories: '/stories',
  about: '/about',
  contact: '/contact',
  admin: '/admin',
};

function getInitialPage(): PageId {
  if (typeof window === 'undefined') return 'home';
  return PATH_TO_PAGE[window.location.pathname] ?? 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(getInitialPage);
  const [showIntro, setShowIntro] = useState(() => getInitialPage() !== 'admin');
  const [introKey, setIntroKey] = useState(0);
  const [customProfiles, setCustomProfiles] = useState<MatrimonialProfile[]>(
    () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw) as MatrimonialProfile[];
        return parsed.map((p) => ({
          ...p,
          maritalStatus:
            (p.maritalStatus as string) === 'Never Married'
              ? 'Single'
              : p.maritalStatus,
        }));
      } catch {
        return [];
      }
    }
  );
  const [publicFirestoreProfiles, setPublicFirestoreProfiles] = useState<
    MatrimonialProfile[]
  >([]);
  const [selectedProfile, setSelectedProfile] =
    useState<MatrimonialProfile | null>(null);
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    city: 'All Cities',
    ageRange: 'All Ages',
    educationCategory: 'All Education',
    professionCategory: 'All Professions',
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
    const unsub = subscribePublicProfiles(
      (items) => setPublicFirestoreProfiles(items),
      () => undefined
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    document.title = PAGE_TITLES[currentPage];
  }, [currentPage]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(PATH_TO_PAGE[window.location.pathname] ?? 'home');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroKey((k) => k + 1);
    setShowIntro(true);
  }, []);

  const navigate = (page: PageId) => {
    setCurrentPage(page);
    const targetPath = PAGE_TO_PATH[page];
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota issues gracefully
    }
  };

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <OpeningCeremonyIntro
          key={introKey}
          visible={showIntro}
          onComplete={handleIntroComplete}
        />

      <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#10241C] pb-[56px] lg:pb-0">
        <Navbar currentPage={currentPage} onNavigate={navigate} />

        <main className="flex-1">
          {currentPage === 'home' && (
            <HomePage
              profiles={allProfiles}
              onSelectProfile={setSelectedProfile}
              onNavigate={navigate}
              onQuickSearch={handleQuickSearch}
              onRegisterProfile={handleRegisterProfile}
            />
          )}

          {currentPage === 'brides' && (
            <DirectoryPage
              gender="bride"
              profiles={allProfiles}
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
              filters={filters}
              onFiltersChange={setFilters}
              onSelectProfile={setSelectedProfile}
              onNavigate={navigate}
            />
          )}

          {currentPage === 'register' && (
            <RegistrationPage
              onRegisterProfile={handleRegisterProfile}
              onNavigate={navigate}
            />
          )}

          {currentPage === 'stories' && <StoriesPage onNavigate={navigate} />}

          {currentPage === 'about' && <AboutPage onNavigate={navigate} />}

          {currentPage === 'contact' && <ContactPage />}

          {currentPage === 'admin' && <AdminDashboardPage />}
        </main>

        <Footer onNavigate={navigate} onReplayIntro={handleReplayIntro} />

        {/* Profile Dossier Modal / Mobile Bottom Sheet */}
        <ProfileModal
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
        />

        {/* Mobile Sticky Bottom Call Now + WhatsApp Bar */}
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[54px] bg-[#FAF9F5]/95 backdrop-blur-md border-t border-[#0A2E22]/15 px-3 flex items-center gap-2.5">
          <a
            href={BUREAU_PHONE_TEL}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#7A1724] bg-white border border-[#7A1724]/30 active:scale-[0.98] rounded-xl transition-transform whitespace-nowrap"
          >
            <Phone className="w-4 h-4 text-[#7A1724]" />
            <span>Call Now</span>
          </a>
          <a
            href={buildWhatsAppUrl(
              'Assalam-o-Alaikum Sufi Marriage Bureau, I would like to inquire about rishta services.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] active:scale-[0.98] rounded-xl transition-transform whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 text-[#E8C86E]" />
            <span>WhatsApp</span>
          </a>
        </div>

        {/* Desktop Floating WhatsApp Button */}
        <a
          href={buildWhatsAppUrl(
            'Assalam-o-Alaikum Sufi Marriage Bureau, I would like to inquire about rishta services.'
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp 0341-6313726"
          className="hidden lg:flex fixed bottom-6 right-6 z-30 w-13 h-13 rounded-full bg-[#0A2E22] hover:bg-[#7A1724] text-[#E8C86E] border border-[#E8C86E]/55 shadow-lg items-center justify-center transition-all duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C86E]"
        >
          <MessageCircle className="w-6 h-6" />
        </a>
      </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
