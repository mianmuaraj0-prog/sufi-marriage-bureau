import React from 'react';
import {Phone, MessageCircle, Sparkles} from 'lucide-react';
import {PageId} from '../types/marriage';
import {BUREAU_CONTACTS, buildWhatsAppUrlFor} from '../data/profiles';

interface FooterProps {
  onNavigate: (page: PageId) => void;
  onReplayIntro?: () => void;
}

export function Footer({onNavigate, onReplayIntro}: FooterProps) {
  return (
    <footer className="print:hidden bg-[#071D15] text-[#FAF9F5] border-t border-[#E8C86E]/25">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          {/* Brand */}
          <div className="md:col-span-5 space-y-3">
            <div className="font-display text-2xl font-semibold text-white">
              Sufi Marriage Bureau
            </div>
            <p className="font-urdu text-xl text-[#E8C86E]">
              اعتماد، رازداری اور بہترین رشتے
            </p>
            <p className="text-sm text-[#FAF9F5]/75 max-w-sm leading-relaxed">
              Trusted, confidential Muslim matrimonial service serving families across Faisalabad, Nankana Sahib, Sheikhupura, surrounding tehsils, and rural Chaks/villages.
            </p>
            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8C86E]/90 hover:text-white transition-colors pt-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#962231]" />
                Replay Welcome Ceremony
              </button>
            )}
          </div>

          {/* Navigation */}
          <div className="md:col-span-4 grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#E8C86E]">
                Directory
              </div>
              <ul className="space-y-2 text-[#FAF9F5]/75">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('brides')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Bride Profiles
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('grooms')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Groom Profiles
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Registration
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#E8C86E]">
                Bureau
              </div>
              <ul className="space-y-2 text-[#FAF9F5]/75">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('stories')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Success Stories
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('about')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('contact')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="text-[#E8C86E]/90 hover:text-white transition-colors cursor-pointer"
                  >
                    Admin Dashboard
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Direct Contact — Call & WhatsApp + Business WhatsApp */}
          <div className="md:col-span-3 space-y-3 text-sm">
            <div className="text-xs font-semibold text-[#E8C86E]">
              Call &amp; WhatsApp Desk
            </div>
            <div className="space-y-3 text-[#FAF9F5]/85 tabular-nums">
              {BUREAU_CONTACTS.map((c) => (
                <div key={c.id} className="space-y-1">
                  {c.supportsCall && c.tel && (
                    <div>
                      <a
                        href={c.tel}
                        className="inline-flex items-center gap-2 hover:text-[#E8C86E] transition-colors font-semibold"
                      >
                        <Phone className="w-4 h-4 text-[#E8C86E]" />
                        <span>Call: {c.display}</span>
                      </a>
                    </div>
                  )}
                  {c.supportsWhatsApp && (
                    <div>
                      <a
                        href={buildWhatsAppUrlFor(
                          c.whatsappDigits,
                          'Assalam-o-Alaikum, I would like to inquire about Sufi Marriage Bureau.'
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-xs text-[#E8C86E]/90 hover:text-white transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#E8C86E]" />
                        <span>
                          {c.supportsCall
                            ? `WhatsApp: ${c.display}`
                            : `Business WhatsApp: ${c.display}`}
                        </span>
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FAF9F5]/65 tabular-nums">
          <p>© 2026 Sufi Marriage Bureau</p>
          <p className="text-center">
            Call &amp; WhatsApp: 0341-6313726 · 0308-8402832 | Business WhatsApp: 0342-7314611
          </p>
        </div>
      </div>
    </footer>
  );
}
