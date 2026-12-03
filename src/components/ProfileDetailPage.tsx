import React, {useEffect, useMemo, useState} from 'react';
import {User, onAuthStateChanged} from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  MatrimonialProfile,
  PageId,
  RegistrationSubmission,
} from '../types/marriage';
import {
  BUREAU_CALL_CONTACTS,
  BUREAU_CONTACTS,
  EDUCATION_LABELS,
  buildWhatsAppUrlFor,
} from '../data/profiles';
import {
  ADMIN_EMAIL,
  FIREBASE_AUTH_SETTINGS_URL,
  PRODUCTION_VERCEL_DOMAIN,
  auth,
  formatFirebaseAuthError,
  isAuthorizedAdminEmail,
  isInsideIframe,
  resolveGoogleRedirectResult,
  signInWithAdminGoogle,
  signInWithAdminGoogleRedirect,
  signOutAdmin,
} from '../firebase';
import {
  getPublicProfileById,
  getRegistrationById,
} from '../services/registrationService';
import {
  downloadProfilePdf,
  triggerProfilePrint,
} from '../utils/profilePdf';
import {IslamicCrest, IslamicDivider} from './IslamicOrnament';

export interface SessionSubmittedProfile {
  profile: MatrimonialProfile;
  guardianPhone: string;
  whatsappNumber: string;
  guardianEmail?: string;
  photoDataUrl?: string;
  createdAtMs: number;
}

interface ProfileDetailPageProps {
  profileId: string;
  knownProfiles: MatrimonialProfile[];
  sessionSubmission?: SessionSubmittedProfile | null;
  autoPrint?: boolean;
  onAutoPrintHandled?: () => void;
  onNavigate: (page: PageId) => void;
  onBack?: () => void;
}

function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0092')) return digits.slice(2);
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  if (digits.startsWith('92')) return digits;
  return `92${digits}`;
}

export function ProfileDetailPage({
  profileId,
  knownProfiles,
  sessionSubmission,
  autoPrint = false,
  onAutoPrintHandled,
  onNavigate,
  onBack,
}: ProfileDetailPageProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const [loading, setLoading] = useState(true);
  const [adminSubmission, setAdminSubmission] =
    useState<RegistrationSubmission | null>(null);
  const [publicProfile, setPublicProfile] = useState<MatrimonialProfile | null>(
    null
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  const isAuthorizedAdmin = Boolean(
    user && user.emailVerified && isAuthorizedAdminEmail(user.email)
  );

  const matchingSession =
    sessionSubmission && sessionSubmission.profile.id === profileId
      ? sessionSubmission
      : null;

  useEffect(() => {
    let active = true;
    resolveGoogleRedirectResult()
      .then((cred) => {
        if (!active || !cred?.user) return;
        if (
          !(cred.user.emailVerified && isAuthorizedAdminEmail(cred.user.email))
        ) {
          setAuthError(
            `Access restricted for ${cred.user.email || 'this account'}. Only ${ADMIN_EMAIL} is authorized.`
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('Profile redirect sign-in error:', err);
        setAuthError(formatFirebaseAuthError(err));
      });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let active = true;

    const loadProfile = async () => {
      setLoading(true);
      setLoadError(null);

      try {
        if (isAuthorizedAdmin) {
          const fullRecord = await getRegistrationById(profileId).catch(
            () => null
          );
          if (!active) return;
          if (fullRecord) {
            setAdminSubmission(fullRecord);
            setPublicProfile(fullRecord);
            setLoading(false);
            return;
          }
        } else {
          setAdminSubmission(null);
        }

        const localMatch =
          knownProfiles.find((p) => p.id === profileId) || null;
        if (localMatch) {
          setPublicProfile(localMatch);
          setLoading(false);
          return;
        }

        const remotePublic = await getPublicProfileById(profileId).catch(
          () => null
        );
        if (!active) return;
        setPublicProfile(remotePublic);
      } catch (err) {
        if (!active) return;
        console.error('Failed to load profile detail:', err);
        setLoadError('Could not load this profile record right now.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [authReady, isAuthorizedAdmin, profileId, knownProfiles]);

  const activeProfile: MatrimonialProfile | null = useMemo(() => {
    if (adminSubmission) return adminSubmission;
    if (matchingSession) return matchingSession.profile;
    return publicProfile;
  }, [adminSubmission, matchingSession, publicProfile]);

  useEffect(() => {
    if (!autoPrint || loading || !activeProfile) return;
    const timer = window.setTimeout(() => {
      triggerProfilePrint();
      onAutoPrintHandled?.();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [autoPrint, loading, activeProfile, onAutoPrintHandled]);

  const privateContact = useMemo(() => {
    if (adminSubmission) {
      return {
        guardianPhone: adminSubmission.guardianPhone,
        whatsappNumber: adminSubmission.whatsappNumber,
        guardianEmail: adminSubmission.guardianEmail,
        photoDataUrl: adminSubmission.photoDataUrl,
        createdAtMs: adminSubmission.createdAtMs,
        status: adminSubmission.status,
        adminNotes: adminSubmission.adminNotes,
      };
    }
    if (matchingSession) {
      return {
        guardianPhone: matchingSession.guardianPhone,
        whatsappNumber: matchingSession.whatsappNumber,
        guardianEmail: matchingSession.guardianEmail,
        photoDataUrl: matchingSession.photoDataUrl,
        createdAtMs: matchingSession.createdAtMs,
        status: 'new',
      };
    }
    return undefined;
  }, [adminSubmission, matchingSession]);

  const handleAdminGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithAdminGoogle();
      if (
        cred?.user &&
        !(cred.user.emailVerified && isAuthorizedAdminEmail(cred.user.email))
      ) {
        setAuthError(
          `Access restricted for ${cred.user.email || 'this account'}. Only ${ADMIN_EMAIL} is authorized.`
        );
      }
    } catch (err) {
      console.error('Profile admin sign-in error:', err);
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithAdminGoogleRedirect();
    } catch (err) {
      console.error('Profile redirect sign-in error:', err);
      setAuthError(formatFirebaseAuthError(err));
      setAuthBusy(false);
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (isAuthorizedAdmin) {
      onNavigate('admin');
      return;
    }
    if (activeProfile) {
      onNavigate(activeProfile.gender === 'bride' ? 'brides' : 'grooms');
      return;
    }
    onNavigate('home');
  };

  if (loading) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center p-8 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#0A2E22]" />
        <p className="mt-3 text-sm text-[#10241C]/75">
          Loading profile <span className="font-semibold">{profileId}</span>...
        </p>
      </div>
    );
  }

  // Private submitted record viewed without admin auth & without session cache
  if (!activeProfile) {
    return (
      <div className="pb-20">
        <section className="bg-[#0A2E22] text-[#FAF9F5] py-12 border-b border-[#D8B45A]/25">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
            <p className="font-urdu text-lg text-[#E8C86E]">
              صوفی میرج بیورو — خفیہ رشتہ پروفائل
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-2">
              Profile ID: {profileId}
            </h1>
            <IslamicDivider dark />
          </div>
        </section>

        <section className="max-w-xl mx-auto px-4 -mt-7 relative z-10">
          <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-6 sm:p-8 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#0A2E22]/10 text-[#0A2E22] flex items-center justify-center mx-auto">
              {user && !isAuthorizedAdmin ? (
                <ShieldAlert className="w-6 h-6 text-[#7A1724]" />
              ) : (
                <Lock className="w-6 h-6" />
              )}
            </div>

            {isAuthorizedAdmin ? (
              <>
                <h2 className="font-display text-2xl font-semibold text-[#0A2E22]">
                  Profile Record Not Found
                </h2>
                <p className="text-sm text-[#10241C]/75 leading-relaxed">
                  {loadError ||
                    `No registration or published profile was found for ID "${profileId}".`}
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="min-h-[44px] px-5 text-sm font-semibold text-white bg-[#0A2E22] hover:bg-[#134635] rounded-xl cursor-pointer"
                  >
                    Open Admin Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="min-h-[44px] px-5 text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl cursor-pointer"
                  >
                    Go to Homepage
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="font-display text-2xl font-semibold text-[#0A2E22]">
                  Confidential Matchmaking Dossier
                </h2>
                <p className="text-sm text-[#10241C]/75 leading-relaxed">
                  For family privacy, newly submitted registration details for{' '}
                  <strong className="text-[#0A2E22]">{profileId}</strong> are
                  only visible to the authorized administrator ({ADMIN_EMAIL}).
                </p>

                {user && !isAuthorizedAdmin && (
                  <p className="text-xs text-[#7A1724] bg-[#7A1724]/8 border border-[#7A1724]/20 rounded-xl px-4 py-2.5">
                    Currently signed in as <strong>{user.email}</strong>. Sign
                    out and sign in with <strong>{ADMIN_EMAIL}</strong> to
                    view, print, or download this profile.
                  </p>
                )}

                {authError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-red-50 border border-red-700/20 px-4 py-3 text-xs text-red-800 text-left space-y-2"
                  >
                    <p>{authError}</p>
                    {authError.includes('unauthorized-domain') && (
                      <div className="pt-2 border-t border-red-700/15 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const host =
                              typeof window !== 'undefined' &&
                              window.location.hostname
                                ? window.location.hostname
                                : PRODUCTION_VERCEL_DOMAIN;
                            navigator.clipboard
                              ?.writeText(host)
                              .then(() => {
                                setCopiedDomain(true);
                                window.setTimeout(
                                  () => setCopiedDomain(false),
                                  2000
                                );
                              })
                              .catch(() => undefined);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-red-700/25 text-[#0A2E22] font-semibold cursor-pointer"
                        >
                          {copiedDomain ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copiedDomain ? 'Copied' : 'Copy Domain'}
                        </button>
                        <a
                          href={FIREBASE_AUTH_SETTINGS_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0A2E22] text-white font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#E8C86E]" />
                          Firebase Domains
                        </a>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2.5 pt-1">
                  {user && !isAuthorizedAdmin ? (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={async () => {
                        await signOutAdmin();
                        await handleAdminGoogleSignIn();
                      }}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-white bg-[#0A2E22] hover:bg-[#134635] rounded-xl cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#E8C86E]" />
                      Switch to {ADMIN_EMAIL}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleAdminGoogleSignIn}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-white bg-[#0A2E22] hover:bg-[#134635] disabled:opacity-60 rounded-xl cursor-pointer"
                    >
                      {authBusy ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Signing in...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 text-[#E8C86E]" />
                          Admin Sign-In ({ADMIN_EMAIL})
                        </>
                      )}
                    </button>
                  )}

                  {!isInsideIframe() && (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={handleRedirectSignIn}
                      className="w-full min-h-[42px] inline-flex items-center justify-center px-4 text-xs font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl cursor-pointer"
                    >
                      Use Full-Page Redirect Sign-In
                    </button>
                  )}
                </div>

                <div className="pt-4 border-t border-[#0A2E22]/10 space-y-2">
                  <p className="text-xs font-medium text-[#10241C]/65">
                    Family Inquiry? Contact Sufi Marriage Bureau directly:
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {BUREAU_CALL_CONTACTS.map((c) => (
                      <a
                        key={c.id}
                        href={c.tel}
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-[#0A2E22] border border-[#0A2E22]/20 rounded-xl tabular-nums"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#7A1724]" />
                        {c.display}
                      </a>
                    ))}
                    <a
                      href={buildWhatsAppUrlFor(
                        BUREAU_CONTACTS[2].whatsappDigits,
                        `Assalam-o-Alaikum, I am inquiring about profile ${profileId}.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold bg-[#0A2E22] text-[#E8C86E] rounded-xl tabular-nums"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Business WA 0342-7314611
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    );
  }

  const isBride = activeProfile.gender === 'bride';
  const validPhoto =
    privateContact?.photoDataUrl &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
      privateContact.photoDataUrl
    )
      ? privateContact.photoDataUrl
      : undefined;
  const profileUrl = `${
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://sufi-marriage-bureau.vercel.app'
  }/profile/${encodeURIComponent(activeProfile.id)}`;

  const inquiryMsg = `Assalam-o-Alaikum Sufi Marriage Bureau, our family would like a confidential introduction for Profile ${activeProfile.id} (${activeProfile.displayName}, ${activeProfile.age} yrs, ${activeProfile.tehsil}, ${activeProfile.district}).`;

  return (
    <div className="pb-16 sm:pb-20 print:pb-0">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="print:hidden bg-[#FAF9F5] border-b border-[#0A2E22]/12 sticky top-[52px] lg:top-16 z-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleBack}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs sm:text-sm font-semibold text-[#0A2E22] bg-white border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isAuthorizedAdmin ? 'Back to Dashboard' : 'Back'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => triggerProfilePrint()}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 sm:px-4 text-xs sm:text-sm font-semibold text-[#0A2E22] bg-white border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#7A1724]" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={() => downloadProfilePdf(activeProfile, privateContact)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#E8C86E]" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Printable / Mobile-Responsive Profile Sheet */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 mt-5 sm:mt-8 print:mt-0 print:px-0 print:max-w-none">
        <article className="bg-white border border-[#0A2E22]/15 rounded-2xl overflow-hidden shadow-sm print:border-0 print:shadow-none print:rounded-none">
          {/* Header Banner */}
          <div className="bg-[#071D15] text-[#FAF9F5] px-5 sm:px-8 py-6 sm:py-7 border-b-2 border-[#E8C86E]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <IslamicCrest className="w-8 h-8 text-[#E8C86E] mt-1 shrink-0" />
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-[#E8C86E] font-semibold">
                    Sufi Marriage Bureau Punjab · اعتماد، رازداری اور بہترین رشتے
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1">
                    {activeProfile.displayName}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#FAF9F5]/85 tabular-nums">
                    <span className="font-semibold text-[#E8C86E]">
                      Registration ID: {activeProfile.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isBride ? 'Bride Profile (دلہن)' : 'Groom Profile (دولہا)'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeProfile.age} Years · {activeProfile.height}
                    </span>
                  </div>
                </div>
              </div>

              {validPhoto && (
                <img
                  src={validPhoto}
                  alt={`${activeProfile.displayName} candidate`}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-[#E8C86E] bg-white shrink-0"
                />
              )}
            </div>
          </div>

          {/* Body Content */}
          <div className="p-5 sm:p-8 space-y-6">
            {/* Confidential Contact Card (Authorized Admin OR Current Submission Session Only) */}
            {privateContact ? (
              <div className="rounded-2xl bg-[#0A2E22] text-[#FAF9F5] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-[11px] uppercase tracking-wider text-[#E8C86E] font-semibold">
                    Confidential Applicant Contact ·{' '}
                    <span className="font-urdu text-sm font-normal">
                      خفیہ رابطہ نمبر
                    </span>
                  </div>
                  <div className="text-base sm:text-lg font-semibold tabular-nums">
                    Phone Number: {privateContact.guardianPhone}
                  </div>
                  <div className="text-base sm:text-lg font-semibold text-[#E8C86E] tabular-nums">
                    WhatsApp Number: {privateContact.whatsappNumber}
                  </div>
                  {privateContact.guardianEmail && (
                    <div className="text-xs sm:text-sm text-[#FAF9F5]/85 break-all">
                      Email: {privateContact.guardianEmail}
                    </div>
                  )}
                  <div className="text-xs text-[#FAF9F5]/70 pt-0.5 tabular-nums">
                    Submitted: {new Date(privateContact.createdAtMs).toLocaleString()}
                  </div>
                </div>

                {isAuthorizedAdmin && (
                  <div className="print:hidden flex flex-wrap items-center gap-2">
                    <a
                      href={`https://wa.me/${toWhatsAppDigits(
                        privateContact.whatsappNumber ||
                          privateContact.guardianPhone
                      )}?text=${encodeURIComponent(
                        `Assalam-o-Alaikum, this is Sufi Marriage Bureau regarding your registered profile ${activeProfile.id} (${activeProfile.displayName}).`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold bg-[#E8C86E] text-[#071D15] hover:bg-[#D8B45A] rounded-xl transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Message Applicant
                    </a>
                    <a
                      href={`tel:${privateContact.guardianPhone.replace(/\s+/g, '')}`}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold border border-white/25 text-white hover:bg-white/10 rounded-xl transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      Call
                    </a>
                    {privateContact.guardianEmail && (
                      <a
                        href={`mailto:${privateContact.guardianEmail}?subject=${encodeURIComponent(
                          `Sufi Marriage Bureau — Profile ${activeProfile.id}`
                        )}`}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold border border-white/25 text-white hover:bg-white/10 rounded-xl transition-colors"
                      >
                        <Mail className="w-4 h-4" />
                        Email
                      </a>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#10241C]/75 bg-[#0A2E22]/5 border border-[#0A2E22]/12 rounded-xl p-4">
                <ShieldCheck className="w-4 h-4 text-[#0A2E22] shrink-0 mt-0.5" />
                <p>
                  Guardian contact numbers remain strictly confidential. Contact Sufi Marriage Bureau below with Registration ID{' '}
                  <strong className="text-[#0A2E22]">{activeProfile.id}</strong>{' '}
                  for a respectful family introduction.
                </p>
              </div>
            )}

            {/* Structured Biodata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 sm:gap-5">
              <div className="bg-[#FAF9F5] border border-[#0A2E22]/12 rounded-xl p-4 sm:p-5 space-y-3 text-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#B88B28]">
                  Personal &amp; Career Details
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Full Name
                  </span>
                  <span className="font-semibold text-[#0A2E22]">
                    {activeProfile.displayName}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-xs text-[#10241C]/55 block">Age</span>
                    <span className="font-medium text-[#10241C] tabular-nums">
                      {activeProfile.age} Years
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-[#10241C]/55 block">
                      Height
                    </span>
                    <span className="font-medium text-[#10241C]">
                      {activeProfile.height}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Marital Status
                  </span>
                  <span className="font-medium text-[#10241C]">
                    {activeProfile.maritalStatus}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Education
                  </span>
                  <span className="font-medium text-[#10241C]">
                    {EDUCATION_LABELS[activeProfile.education] ||
                      activeProfile.education}
                    {activeProfile.educationDetails
                      ? ` (${activeProfile.educationDetails})`
                      : ''}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Occupation
                  </span>
                  <span className="font-medium text-[#10241C]">
                    {activeProfile.occupation}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Monthly Income
                  </span>
                  <span className="font-medium text-[#10241C]">
                    {activeProfile.monthlyIncome}
                  </span>
                </div>
              </div>

              <div className="bg-[#FAF9F5] border border-[#0A2E22]/12 rounded-xl p-4 sm:p-5 space-y-3 text-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#B88B28]">
                  Location &amp; Biradri
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Caste &amp; Sect
                  </span>
                  <span className="font-semibold text-[#0A2E22]">
                    {activeProfile.caste} · {activeProfile.sect}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    District
                  </span>
                  <span className="font-medium text-[#10241C]">
                    {activeProfile.district}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Tehsil / City
                  </span>
                  <span className="font-medium text-[#10241C]">
                    {activeProfile.tehsil}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Village / Chak Name
                  </span>
                  <span className="font-medium text-[#10241C]">
                    {activeProfile.village}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Verification / Date
                  </span>
                  <span className="font-medium text-[#10241C]">
                    {activeProfile.verifiedDate}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#10241C]/55 block">
                    Dedicated Profile URL
                  </span>
                  <span className="text-xs font-medium text-[#0A2E22] break-all">
                    {profileUrl}
                  </span>
                </div>
              </div>
            </div>

            {/* Family Details & Partner Expectations */}
            <div className="grid grid-cols-1 gap-4 text-sm">
              <div className="bg-[#FAF9F5] border border-[#0A2E22]/12 rounded-xl p-4 sm:p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#B88B28]">
                  Family Details ·{' '}
                  <span className="font-urdu text-sm font-normal">
                    خاندانی تفصیل
                  </span>
                </div>
                <p className="mt-1.5 text-[#10241C] leading-relaxed">
                  {activeProfile.familyDetails}
                </p>
              </div>

              <div className="bg-[#FAF9F5] border border-[#0A2E22]/12 rounded-xl p-4 sm:p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#B88B28]">
                  Partner Requirements ·{' '}
                  <span className="font-urdu text-sm font-normal">
                    رشتے کی شرائط
                  </span>
                </div>
                <p className="mt-1.5 text-[#10241C] leading-relaxed">
                  {activeProfile.partnerPreference}
                </p>
              </div>

              {privateContact?.adminNotes && (
                <div className="bg-amber-50/70 border border-[#D8B45A]/50 rounded-xl p-4 sm:p-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#7A1724]">
                    Internal Matchmaker Notes (Admin Only)
                  </div>
                  <p className="mt-1.5 text-[#10241C] leading-relaxed">
                    {privateContact.adminNotes}
                  </p>
                </div>
              )}
            </div>

            {/* Bureau Contact Footer (Visible on both Web & Print) */}
            <div className="pt-4 border-t border-[#0A2E22]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#10241C]/70">
              <div>
                <strong className="text-[#0A2E22]">Sufi Marriage Bureau</strong>{' '}
                · Call &amp; WA: 0341-6313726 · 0308-8402832 | Business WA:
                0342-7314611
              </div>

              {!privateContact && (
                <div className="print:hidden flex flex-wrap items-center gap-2">
                  {BUREAU_CALL_CONTACTS.map((c) => (
                    <a
                      key={c.id}
                      href={c.tel}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#7A1724]" />
                      Call {c.display}
                    </a>
                  ))}
                  <a
                    href={buildWhatsAppUrlFor(
                      BUREAU_CONTACTS[2].whatsappDigits,
                      inquiryMsg
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold bg-[#0A2E22] text-[#E8C86E] hover:bg-[#134635] rounded-xl"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Inquire on WhatsApp
                  </a>
                </div>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
