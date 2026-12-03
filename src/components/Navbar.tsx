import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Menu, X, Phone, MessageCircle, ChevronRight} from 'lucide-react';
import {PageId} from '../types/marriage';
import {BUREAU_CONTACTS, buildWhatsAppUrlFor} from '../data/profiles';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_ITEMS: {id: PageId; label: string; urdu: string}[] = [
  {id: 'home', label: 'Home', urdu: 'ہوم'},
  {id: 'brides', label: 'Bride Profiles', urdu: 'دلہن پروفائلز'},
  {id: 'grooms', label: 'Groom Profiles', urdu: 'دولہا پروفائلز'},
  {id: 'stories', label: 'Success Stories', urdu: 'کامیاب رشتے'},
  {id: 'about', label: 'About Us', urdu: 'ہمارے بارے میں'},
  {id: 'contact', label: 'Contact', urdu: 'رابطہ'},
];

export function Navbar({currentPage, onNavigate}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  return (
    <header className="print:hidden sticky top-0 z-40 bg-[#FAF9F5]/95 backdrop-blur-md border-b border-[#0A2E22]/12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[52px] lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#0A2E22] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A1724]"
        >
          Sufi Marriage Bureau
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A1724] ${
                  active
                    ? 'text-[#7A1724] font-semibold'
                    : 'text-[#10241C]/75 hover:text-[#0A2E22]'
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#E8C86E] transition-opacity duration-150 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Actions & Mobile Hamburger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'admin'
                ? 'bg-[#0A2E22] text-[#E8C86E] border-[#0A2E22]'
                : 'text-[#0A2E22] border-[#0A2E22]/20 hover:bg-[#0A2E22]/5'
            }`}
          >
            Admin
          </button>

          <button
            type="button"
            onClick={() => handleNav('register')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#7A1724] hover:bg-[#962231] border border-[#E8C86E]/40 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8C86E]"
          >
            Register Now
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            aria-expanded={mobileOpen}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-[#0A2E22] hover:bg-[#0A2E22]/5 active:scale-95 rounded-lg transition-all cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Smooth Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="mobile-backdrop"
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.2}}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden fixed inset-x-0 top-[52px] bottom-0 bg-[#071D15]/45 backdrop-blur-[2px] z-30"
            />
            <motion.nav
              key="mobile-drawer"
              aria-label="Mobile navigation"
              initial={{opacity: 0, y: -12}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -12}}
              transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
              className="lg:hidden absolute inset-x-0 top-[52px] z-40 border-b border-[#0A2E22]/15 bg-[#FAF9F5] px-4 py-4 shadow-xl space-y-1.5 max-h-[82vh] overflow-y-auto"
            >
              {NAV_ITEMS.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full min-h-[48px] px-4 py-2.5 flex items-center justify-between text-base font-medium rounded-xl transition-colors active:scale-[0.99] cursor-pointer ${
                      active
                        ? 'bg-[#0A2E22] text-[#FAF9F5]'
                        : 'text-[#10241C] hover:bg-[#0A2E22]/5'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="flex items-center gap-2">
                      <span
                        className={`font-urdu text-sm ${
                          active ? 'text-[#E8C86E]' : 'text-[#7A1724]/80'
                        }`}
                      >
                        {item.urdu}
                      </span>
                      <ChevronRight className="w-4 h-4 opacity-50" />
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => handleNav('register')}
                className={`w-full min-h-[50px] px-4 py-3 flex items-center justify-between text-base font-semibold rounded-xl transition-colors active:scale-[0.99] cursor-pointer ${
                  currentPage === 'register'
                    ? 'bg-[#E8C86E] text-[#0A2E22]'
                    : 'bg-[#7A1724] text-white hover:bg-[#962231]'
                }`}
              >
                <span>Register Profile</span>
                <span className="font-urdu text-base leading-none">
                  آج ہی رجسٹر کریں
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleNav('admin')}
                className={`w-full min-h-[46px] px-4 py-2.5 flex items-center justify-between text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                  currentPage === 'admin'
                    ? 'bg-[#0A2E22] text-[#E8C86E] border-[#0A2E22]'
                    : 'bg-white text-[#0A2E22] border-[#0A2E22]/15'
                }`}
              >
                <span>Admin Dashboard</span>
                <ChevronRight className="w-4 h-4 opacity-50" />
              </button>

              <div className="pt-3 mt-2 border-t border-[#0A2E22]/10 space-y-2">
                {BUREAU_CONTACTS.map((c) =>
                  c.supportsCall && c.tel ? (
                    <div key={c.id} className="grid grid-cols-2 gap-2.5">
                      <a
                        href={c.tel}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 text-xs sm:text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 rounded-xl active:scale-95 transition-transform tabular-nums"
                      >
                        <Phone className="w-4 h-4 text-[#7A1724]" />
                        Call {c.display}
                      </a>
                      <a
                        href={buildWhatsAppUrlFor(
                          c.whatsappDigits,
                          'Assalam-o-Alaikum, I would like to inquire about Sufi Marriage Bureau rishta services.'
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 text-xs sm:text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] rounded-xl active:scale-95 transition-transform tabular-nums"
                      >
                        <MessageCircle className="w-4 h-4 text-[#E8C86E]" />
                        WhatsApp {c.display}
                      </a>
                    </div>
                  ) : (
                    <a
                      key={c.id}
                      href={buildWhatsAppUrlFor(
                        c.whatsappDigits,
                        'Assalam-o-Alaikum, I would like to inquire about Sufi Marriage Bureau rishta services.'
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 text-xs sm:text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] rounded-xl active:scale-95 transition-transform tabular-nums"
                    >
                      <MessageCircle className="w-4 h-4 text-[#E8C86E]" />
                      Business WhatsApp: {c.display}
                    </a>
                  )
                )}
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
