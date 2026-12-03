import React, {useEffect} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {X, Phone, MessageCircle, ShieldCheck, Eye, Printer, Download} from 'lucide-react';
import {MatrimonialProfile} from '../types/marriage';
import {
  BUREAU_CALL_CONTACTS,
  BUREAU_CONTACTS,
  EDUCATION_LABELS,
  buildWhatsAppUrlFor,
} from '../data/profiles';
import {IslamicCrest} from './IslamicOrnament';
import {downloadProfilePdf} from '../utils/profilePdf';
import type {SessionSubmittedProfile} from './ProfileDetailPage';

interface ProfileModalProps {
  profile: MatrimonialProfile | null;
  onClose: () => void;
  onViewProfile?: (
    profileId: string,
    sessionPreview?: SessionSubmittedProfile,
    options?: {autoPrint?: boolean}
  ) => void;
}

export function ProfileModal({
  profile,
  onClose,
  onViewProfile,
}: ProfileModalProps) {
  useEffect(() => {
    if (!profile) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [profile, onClose]);

  const isBride = profile?.gender === 'bride';
  const inquiryMessage = profile
    ? `Assalam-o-Alaikum Sufi Marriage Bureau, our family would like to request a confidential introduction for Profile ${profile.id} (${profile.displayName}, ${profile.age} yrs, ${profile.tehsil}, ${profile.district}).`
    : '';

  return (
    <AnimatePresence>
      {profile && (
        <motion.div
          key="dossier-backdrop"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.2}}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#071D15]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dossier-modal-title"
          onClick={onClose}
        >
          <motion.div
            key="dossier-sheet"
            initial={{y: 40, opacity: 0}}
            animate={{y: 0, opacity: 1}}
            exit={{y: 40, opacity: 0}}
            transition={{duration: 0.28, ease: [0.16, 1, 0.3, 1]}}
            className="w-full max-w-2xl bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-t-3xl sm:rounded-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Emerald Header with Mobile Sheet Handle */}
            <div className="bg-[#0A2E22] text-[#FAF9F5] px-5 sm:px-6 pt-3 sm:pt-5 pb-5">
              <div
                className="w-10 h-1 bg-white/25 rounded-full mx-auto mb-3 sm:hidden"
                aria-hidden="true"
              />
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <IslamicCrest className="w-7 h-7 text-[#D8B45A] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-[#D8B45A] tabular-nums">
                      {profile.id} ·{' '}
                      {isBride ? 'Verified Bride' : 'Verified Groom'} ·{' '}
                      {profile.verifiedDate}
                    </div>
                    <h2
                      id="dossier-modal-title"
                      className="font-display text-2xl sm:text-3xl font-semibold text-white mt-0.5"
                    >
                      {profile.displayName}
                    </h2>
                    <p className="text-sm text-[#FAF9F5]/80 mt-0.5 tabular-nums">
                      {profile.age} Years · {profile.height} ·{' '}
                      {profile.tehsil}, {profile.district}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close profile dossier"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#FAF9F5]/75 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-[#B88B28]">
                    Personal &amp; Career
                  </div>
                  <div>
                    <span className="text-[#10241C]/55 block text-xs">
                      Education
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {EDUCATION_LABELS[profile.education] || profile.education}
                      {profile.educationDetails
                        ? ` (${profile.educationDetails})`
                        : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#10241C]/55 block text-xs">
                      Occupation
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {profile.occupation}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#10241C]/55 block text-xs">
                      Monthly Income
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {profile.monthlyIncome}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#10241C]/55 block text-xs">
                      Marital Status
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {profile.maritalStatus}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-[#B88B28]">
                    Area &amp; Biradri
                  </div>
                  <div>
                    <span className="text-[#10241C]/55 block text-xs">
                      Caste &amp; Sect
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {profile.caste} · {profile.sect}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#10241C]/55 block text-xs">
                      District
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {profile.district}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#10241C]/55 block text-xs">
                      Tehsil / City
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {profile.tehsil}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#10241C]/55 block text-xs">
                      Village / Chak Name
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {profile.village}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#0A2E22]/10 rounded-xl p-4 space-y-3 text-sm">
                <div>
                  <span className="text-xs font-semibold text-[#B88B28] block">
                    Family Details
                  </span>
                  <p className="text-[#10241C] mt-0.5 leading-relaxed">
                    {profile.familyDetails}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#0A2E22]/8">
                  <span className="text-xs font-semibold text-[#B88B28] block">
                    Partner Expectations
                  </span>
                  <p className="text-[#10241C]/85 mt-0.5 leading-relaxed">
                    {profile.partnerPreference}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-[#10241C]/75 bg-[#0A2E22]/5 border border-[#0A2E22]/10 rounded-xl p-3.5">
                <ShieldCheck className="w-4 h-4 text-[#0A2E22] shrink-0 mt-0.5" />
                <p>
                  In keeping with family privacy (اعتماد و رازداری), guardian contact numbers and home details are shared strictly after mutual consent through our bureau elders.
                </p>
              </div>
            </div>

            {/* Footer Actions — View Profile / Print / PDF + Bureau Call & WhatsApp */}
            <div className="px-5 sm:px-6 py-4 bg-white border-t border-[#0A2E22]/10 space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                {onViewProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = profile.id;
                      onClose();
                      onViewProfile(targetId);
                    }}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-semibold text-[#0A2E22] bg-[#FAF9F5] border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 rounded-xl cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#7A1724] shrink-0" />
                    <span>View Profile</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const targetId = profile.id;
                    onClose();
                    if (onViewProfile) {
                      onViewProfile(targetId, undefined, {autoPrint: true});
                    } else {
                      window.print();
                    }
                  }}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-semibold text-[#0A2E22] bg-[#FAF9F5] border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 rounded-xl cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#7A1724] shrink-0" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadProfilePdf(profile)}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 text-xs font-semibold text-[#071D15] bg-[#E8C86E] hover:bg-[#D8B45A] rounded-xl cursor-pointer ${
                    onViewProfile ? '' : 'col-span-2'
                  }`}
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download PDF</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {BUREAU_CONTACTS.map((c) => (
                  <a
                    key={c.id}
                    href={buildWhatsAppUrlFor(c.whatsappDigits, inquiryMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap tabular-nums"
                  >
                    <MessageCircle className="w-4 h-4 text-[#D8B45A] shrink-0" />
                    {c.id === 'business'
                      ? `Business WA (${c.display})`
                      : `WhatsApp (${c.display})`}
                  </a>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {BUREAU_CALL_CONTACTS.map((c) => (
                  <a
                    key={c.id}
                    href={c.tel}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 text-xs sm:text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#7A1724] shrink-0" />
                    Call {c.display}
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
