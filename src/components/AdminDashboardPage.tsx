import React, {useEffect, useMemo, useState} from 'react';
import {User, onAuthStateChanged} from 'firebase/auth';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  PageId,
  RegistrationStatus,
  RegistrationSubmission,
} from '../types/marriage';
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
import {DISTRICT_VALUES, EDUCATION_LABELS} from '../data/profiles';
import {
  deleteRegistrationRecord,
  publishRegistrationToDirectory,
  subscribeAllRegistrations,
  unpublishFromDirectory,
  updateRegistrationRecord,
} from '../services/registrationService';
import {IslamicDivider} from './IslamicOrnament';
import {SearchableDropdown} from './LocationSelector';

interface AdminDashboardPageProps {
  onNavigate?: (page: PageId) => void;
}

const STATUS_BADGE: Record<
  RegistrationStatus,
  {label: string; className: string}
> = {
  new: {
    label: 'New Submission',
    className: 'bg-[#7A1724]/10 text-[#7A1724] border-[#7A1724]/25',
  },
  reviewed: {
    label: 'Reviewed',
    className: 'bg-[#B88B28]/15 text-[#8A6512] border-[#B88B28]/30',
  },
  approved: {
    label: 'Published to Directory',
    className: 'bg-[#0A2E22]/10 text-[#0A2E22] border-[#0A2E22]/25',
  },
  archived: {
    label: 'Archived',
    className: 'bg-[#10241C]/8 text-[#10241C]/65 border-[#10241C]/15',
  },
};

function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0092')) return digits.slice(2);
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  if (digits.startsWith('92')) return digits;
  return `92${digits}`;
}

export function AdminDashboardPage({onNavigate}: AdminDashboardPageProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [submissions, setSubmissions] = useState<RegistrationSubmission[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [emailReady, setEmailReady] = useState<boolean | null>(null);
  const [hasResendWithoutDomain, setHasResendWithoutDomain] = useState(false);
  const [whatsappConfigured, setWhatsappConfigured] = useState<boolean | null>(
    null
  );
  const [copiedDomain, setCopiedDomain] = useState(false);

  const [genderFilter, setGenderFilter] = useState<'all' | 'bride' | 'groom'>(
    'all'
  );
  const [districtFilter, setDistrictFilter] = useState<string>('All Districts');
  const [statusFilter, setStatusFilter] = useState<'all' | RegistrationStatus>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [notesDraft, setNotesDraft] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const isAuthorizedAdmin = Boolean(
    user && user.emailVerified && isAuthorizedAdminEmail(user.email)
  );

  useEffect(() => {
    let active = true;
    resolveGoogleRedirectResult()
      .then((cred) => {
        if (!active || !cred?.user) return;
        if (cred.user.emailVerified && isAuthorizedAdminEmail(cred.user.email)) {
          onNavigate?.('admin');
        } else {
          setAuthError(
            `Access restricted for ${cred.user.email || 'this account'}. Only ${ADMIN_EMAIL} is authorized.`
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('Google redirect sign-in error:', err);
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
  }, [onNavigate]);

  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) {
      setSubmissions([]);
      return;
    }

    setLoadingData(true);
    setDataError(null);

    const unsub = subscribeAllRegistrations(
      (items) => {
        setSubmissions(items);
        setLoadingData(false);
        setSelectedId((prev) => {
          if (prev && items.some((i) => i.id === prev)) return prev;
          return items[0]?.id ?? null;
        });
      },
      (err) => {
        console.error('Failed to load admin submissions:', err);
        setDataError('Could not load submissions. Check admin permissions.');
        setLoadingData(false);
      }
    );

    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            emailReady?: boolean;
            emailConfigured?: boolean;
            hasSmtp?: boolean;
            hasResend?: boolean;
            hasVerifiedResendFrom?: boolean;
            whatsappConfigured?: boolean;
          } | null
        ) => {
          if (data) {
            const ready =
              typeof data.emailReady === 'boolean'
                ? data.emailReady
                : Boolean(data.emailConfigured);
            setEmailReady(ready);
            setHasResendWithoutDomain(
              Boolean(
                data.hasResend && !data.hasVerifiedResendFrom && !data.hasSmtp
              )
            );
            if (typeof data.whatsappConfigured === 'boolean') {
              setWhatsappConfigured(data.whatsappConfigured);
            }
          }
        }
      )
      .catch(() => undefined);

    return () => unsub();
  }, [authReady, isAuthorizedAdmin]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((item) => {
      if (genderFilter !== 'all' && item.gender !== genderFilter) return false;
      if (districtFilter !== 'All Districts' && item.district !== districtFilter) {
        return false;
      }
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.displayName.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q) ||
        item.tehsil.toLowerCase().includes(q) ||
        item.village.toLowerCase().includes(q) ||
        item.occupation.toLowerCase().includes(q) ||
        item.caste.toLowerCase().includes(q) ||
        item.guardianPhone.toLowerCase().includes(q) ||
        item.whatsappNumber.toLowerCase().includes(q)
      );
    });
  }, [submissions, genderFilter, districtFilter, statusFilter, searchQuery]);

  const selectedSubmission = useMemo(
    () =>
      filteredSubmissions.find((s) => s.id === selectedId) ||
      filteredSubmissions[0] ||
      null,
    [filteredSubmissions, selectedId]
  );

  useEffect(() => {
    setNotesDraft(selectedSubmission?.adminNotes || '');
    setConfirmDeleteId(null);
  }, [selectedSubmission?.id, selectedSubmission?.adminNotes]);

  const counts = useMemo(() => {
    const brides = submissions.filter((s) => s.gender === 'bride').length;
    const grooms = submissions.filter((s) => s.gender === 'groom').length;
    const pending = submissions.filter((s) => s.status === 'new').length;
    return {total: submissions.length, brides, grooms, pending};
  }, [submissions]);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    window.setTimeout(() => {
      setFeedbackToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithAdminGoogle();
      if (cred?.user) {
        if (
          cred.user.emailVerified &&
          isAuthorizedAdminEmail(cred.user.email)
        ) {
          onNavigate?.('admin');
        } else {
          setAuthError(
            `Access restricted for ${cred.user.email || 'this account'}. Only ${ADMIN_EMAIL} is authorized.`
          );
        }
      }
    } catch (err) {
      console.error('Admin sign-in error:', err);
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
      console.error('Admin redirect sign-in error:', err);
      setAuthError(formatFirebaseAuthError(err));
      setAuthBusy(false);
    }
  };

  const handleSwitchAccount = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOutAdmin();
      const cred = await signInWithAdminGoogle();
      if (
        cred?.user &&
        cred.user.emailVerified &&
        isAuthorizedAdminEmail(cred.user.email)
      ) {
        onNavigate?.('admin');
      }
    } catch (err) {
      console.error('Switch account error:', err);
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStatusChange = async (
    submission: RegistrationSubmission,
    nextStatus: RegistrationStatus
  ) => {
    setBusyActionId(submission.id);
    try {
      if (nextStatus === 'approved') {
        await publishRegistrationToDirectory(submission);
        showToast(`Profile ${submission.id} published to public directory.`);
      } else if (submission.status === 'approved') {
        await unpublishFromDirectory(submission.id);
        if (nextStatus !== 'reviewed') {
          await updateRegistrationRecord(submission.id, {status: nextStatus});
        }
        showToast(`Profile ${submission.id} moved to ${nextStatus}.`);
      } else {
        await updateRegistrationRecord(submission.id, {status: nextStatus});
        showToast(`Profile ${submission.id} status updated to ${nextStatus}.`);
      }
    } catch (err) {
      console.error('Status update error:', err);
      showToast('Could not update profile status.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSaveNotes = async (submission: RegistrationSubmission) => {
    setBusyActionId(submission.id);
    try {
      await updateRegistrationRecord(submission.id, {adminNotes: notesDraft});
      showToast(`Notes saved for ${submission.id}.`);
    } catch (err) {
      console.error('Save notes error:', err);
      showToast('Could not save notes.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyActionId(id);
    try {
      await deleteRegistrationRecord(id);
      setConfirmDeleteId(null);
      showToast(`Profile ${id} deleted.`);
    } catch (err) {
      console.error('Delete error:', err);
      showToast('Could not delete profile.');
    } finally {
      setBusyActionId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <Loader2 className="w-7 h-7 animate-spin text-[#0A2E22]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="pb-20">
        <section className="bg-[#0A2E22] text-[#FAF9F5] py-14 border-b border-[#D8B45A]/20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
            <p className="font-urdu text-lg text-[#D8B45A]">
              ایڈمن پورٹل — خفیہ پروفائل ریکارڈز
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-2">
              Admin Dashboard
            </h1>
            <IslamicDivider dark />
            <p className="text-sm sm:text-base text-[#FAF9F5]/80 max-w-xl mx-auto">
              Authorized matchmaker access for viewing submitted bride &amp; groom dossiers and confidential guardian contacts.
            </p>
          </div>
        </section>

        <section className="max-w-lg mx-auto px-4 -mt-7 relative z-10">
          <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-8 text-center shadow-sm">
            <div className="w-12 h-12 rounded-full bg-[#0A2E22]/10 text-[#0A2E22] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#0A2E22] mt-4">
              Administrator Sign-In
            </h2>
            <p className="mt-2 text-sm text-[#10241C]/75 leading-relaxed">
              Sign in with the authorized administrator Google account (
              <span className="font-semibold text-[#0A2E22]">{ADMIN_EMAIL}</span>
              ) to access submitted bride and groom dossiers.
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-red-50 border border-red-700/20 px-4 py-3 text-xs text-red-800 text-left leading-relaxed space-y-2.5"
              >
                <p>{authError}</p>
                {authError.includes('unauthorized-domain') && (
                  <div className="pt-2 border-t border-red-700/15 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const domainToCopy =
                            typeof window !== 'undefined' &&
                            window.location.hostname
                              ? window.location.hostname
                              : PRODUCTION_VERCEL_DOMAIN;
                          navigator.clipboard
                            ?.writeText(domainToCopy)
                            .then(() => {
                              setCopiedDomain(true);
                              window.setTimeout(
                                () => setCopiedDomain(false),
                                2000
                              );
                            })
                            .catch(() => undefined);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-red-700/25 text-[#0A2E22] font-semibold hover:bg-[#FAF9F5] cursor-pointer"
                      >
                        {copiedDomain ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedDomain
                          ? 'Domain Copied'
                          : `Copy ${
                              typeof window !== 'undefined' &&
                              window.location.hostname
                                ? window.location.hostname
                                : PRODUCTION_VERCEL_DOMAIN
                            }`}
                      </button>

                      <a
                        href={FIREBASE_AUTH_SETTINGS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0A2E22] text-white font-semibold hover:bg-[#134635]"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#E8C86E]" />
                        Open Firebase Authorized Domains
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleSignIn}
              disabled={authBusy}
              className="mt-6 w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 text-sm font-semibold text-white bg-[#0A2E22] hover:bg-[#134635] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              {authBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#E8C86E]" />
                  Sign in with Google
                </>
              )}
            </button>

            {!isInsideIframe() && (
              <button
                type="button"
                onClick={handleRedirectSignIn}
                disabled={authBusy}
                className="mt-3 w-full min-h-[44px] inline-flex items-center justify-center px-5 text-xs font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                Having popup trouble? Use Full-Page Redirect Sign-In
              </button>
            )}

            <p className="mt-4 text-[11px] text-[#10241C]/60 leading-relaxed">
              Vercel Production:{' '}
              <a
                href={FIREBASE_AUTH_SETTINGS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0A2E22] underline hover:text-[#7A1724]"
              >
                Authorize {PRODUCTION_VERCEL_DOMAIN} in Firebase Console
              </a>
            </p>
          </div>
        </section>
      </div>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#7A1724]/25 rounded-2xl p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-[#7A1724] mx-auto" />
          <h1 className="font-display text-2xl font-semibold text-[#0A2E22] mt-3">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm text-[#10241C]/75 leading-relaxed">
            Signed in as <strong>{user.email || 'Unknown Account'}</strong>
            {!user.emailVerified ? ' (unverified email)' : ''}. Only the authorized administrator account (<strong>{ADMIN_EMAIL}</strong>) may view confidential submitted registrations.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-red-50 border border-red-700/20 px-4 py-2.5 text-xs text-red-800 text-left"
            >
              {authError}
            </div>
          )}

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={authBusy}
              onClick={handleSwitchAccount}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-white bg-[#0A2E22] hover:bg-[#134635] disabled:opacity-60 rounded-xl cursor-pointer"
            >
              {authBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#E8C86E]" />
              )}
              Switch to {ADMIN_EMAIL}
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => signOutAdmin()}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-[#7A1724] border border-[#7A1724]/30 hover:bg-[#7A1724]/5 rounded-xl cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20">
      {/* Admin Header */}
      <section className="bg-[#0A2E22] text-[#FAF9F5] py-10 border-b border-[#D8B45A]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="font-urdu text-lg text-[#E8C86E]">
              صوفی میرج بیورو — ایڈمن ڈیش بورڈ
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Submitted Profiles &amp; Inquiries
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#FAF9F5]/75">
              Signed in as <span className="text-[#E8C86E]">{user.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {emailReady !== null && (
              <div
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                  emailReady
                    ? 'bg-[#071D15]/70 border-[#E8C86E]/35 text-[#E8C86E]'
                    : 'bg-[#7A1724]/40 border-[#E8C86E]/30 text-[#FAF9F5]'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                {emailReady
                  ? 'Instant Email Active'
                  : 'Complete Email Setup'}
              </div>
            )}
            {whatsappConfigured !== null && (
              <div
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 ${
                  whatsappConfigured
                    ? 'bg-[#071D15]/70 border-[#E8C86E]/35 text-[#E8C86E]'
                    : 'bg-[#7A1724]/40 border-[#E8C86E]/30 text-[#FAF9F5]'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                {whatsappConfigured
                  ? 'Instant WhatsApp Active (2 Lines)'
                  : 'Complete WhatsApp Setup'}
              </div>
            )}
            <button
              type="button"
              onClick={() => signOutAdmin()}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 text-xs sm:text-sm font-semibold text-[#FAF9F5] border border-white/25 hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {feedbackToast && (
          <div className="rounded-xl bg-[#0A2E22] text-[#FAF9F5] px-4 py-3 text-sm flex items-center gap-2 shadow-md">
            <CheckCircle2 className="w-4 h-4 text-[#E8C86E] shrink-0" />
            <span>{feedbackToast}</span>
          </div>
        )}

        {((emailReady === false) || (whatsappConfigured === false)) && (
          <div className="rounded-2xl bg-[#FAF9F5] border border-[#D8B45A]/60 p-4 sm:p-5 text-xs sm:text-sm text-[#10241C] space-y-2">
            <div className="font-semibold text-[#0A2E22]">
              Vercel Instant Notification Setup Needed (Email &amp; WhatsApp)
            </div>
            {emailReady === false && (
              <p className="leading-relaxed text-[#10241C]/80">
                <strong>Email to {ADMIN_EMAIL}:</strong>{' '}
                {hasResendWithoutDomain
                  ? 'Resend API key is set without a verified sender domain. Add a verified RESEND_FROM_EMAIL or set Gmail SMTP_USER + SMTP_PASS (Gmail App Password) in Vercel Environment Variables.'
                  : 'Add Gmail SMTP_USER + SMTP_PASS (Gmail App Password) or RESEND_API_KEY + RESEND_FROM_EMAIL in Vercel Environment Variables for instant email alerts.'}
              </p>
            )}
            {whatsappConfigured === false && (
              <p className="leading-relaxed text-[#10241C]/80">
                <strong>WhatsApp to 0341-6313726 &amp; 0308-8402832:</strong>{' '}
                Add CALLMEBOT_APIKEY_03416313726 &amp; CALLMEBOT_APIKEY_03088402832 (or WHATSAPP_CLOUD_TOKEN + WHATSAPP_PHONE_NUMBER_ID / ULTRAMSG_INSTANCE_ID + ULTRAMSG_TOKEN) in Vercel Environment Variables so notifications dispatch silently on every form submit.
              </p>
            )}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-[#10241C]/60 font-medium">
              Total Submitted
            </div>
            <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1 tabular-nums">
              {counts.total}
            </div>
          </div>
          <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-[#10241C]/60 font-medium">
              Bride Profiles
            </div>
            <div className="font-display text-3xl font-semibold text-[#7A1724] mt-1 tabular-nums">
              {counts.brides}
            </div>
          </div>
          <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-[#10241C]/60 font-medium">
              Groom Profiles
            </div>
            <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1 tabular-nums">
              {counts.grooms}
            </div>
          </div>
          <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
            <div className="text-xs text-[#10241C]/60 font-medium">
              New / Pending Review
            </div>
            <div className="font-display text-3xl font-semibold text-[#B88B28] mt-1 tabular-nums">
              {counts.pending}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'bride', 'groom'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={`min-h-[40px] px-4 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                  genderFilter === g
                    ? 'bg-[#0A2E22] text-white border-[#0A2E22]'
                    : 'bg-[#FAF9F5] text-[#10241C] border-[#0A2E22]/15 hover:border-[#0A2E22]/35'
                }`}
              >
                {g === 'all'
                  ? 'All Categories'
                  : g === 'bride'
                    ? 'Bride Profiles'
                    : 'Groom Profiles'}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 flex-1 lg:max-w-2xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#0A2E22]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, tehsil, village/chak, caste, phone..."
                className="w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
              />
            </div>

            <div className="sm:w-52">
              <SearchableDropdown
                id="admin-district-filter"
                label="District"
                value={districtFilter}
                placeholder="All Districts"
                searchPlaceholder="Search Punjab district..."
                options={DISTRICT_VALUES}
                allOptionLabel="All Districts"
                onChange={setDistrictFilter}
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | RegistrationStatus)
              }
              className="min-h-[46px] px-3.5 py-2 text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="approved">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        {dataError && (
          <div className="rounded-xl bg-red-50 border border-red-700/20 px-4 py-3 text-sm text-red-800">
            {dataError}
          </div>
        )}

        {loadingData ? (
          <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-12 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0A2E22] mx-auto" />
            <p className="mt-3 text-sm text-[#10241C]/70">
              Loading submitted bride &amp; groom dossiers...
            </p>
          </div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-10 text-center">
            <h2 className="font-display text-2xl font-semibold text-[#0A2E22]">
              No Submitted Profiles Found
            </h2>
            <p className="mt-2 text-sm text-[#10241C]/70 max-w-md mx-auto">
              New candidate registrations submitted through the form will appear here in real time with their private guardian numbers.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* List Column */}
            <div className="lg:col-span-5 space-y-3">
              {filteredSubmissions.map((item) => {
                const isSelected = selectedSubmission?.id === item.id;
                const badge = STATUS_BADGE[item.status];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#0A2E22] text-[#FAF9F5] border-[#0A2E22] shadow-md'
                        : 'bg-white text-[#10241C] border-[#0A2E22]/12 hover:border-[#0A2E22]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          isSelected ? 'text-[#E8C86E]' : 'text-[#7A1724]'
                        }`}
                      >
                        {item.id} ·{' '}
                        {item.gender === 'bride' ? 'Bride' : 'Groom'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${
                          isSelected
                            ? 'bg-white/10 text-[#FAF9F5] border-white/20'
                            : badge.className
                        }`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <div className="font-display text-xl font-semibold">
                        {item.displayName}
                      </div>
                      {item.photoDataUrl && (
                        <span
                          title="Private candidate photo attached"
                          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md shrink-0 ${
                            isSelected
                              ? 'bg-white/15 text-[#E8C86E]'
                              : 'bg-[#0A2E22]/8 text-[#0A2E22]'
                          }`}
                        >
                          <Camera className="w-3 h-3" />
                          Photo
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-xs mt-1 ${
                        isSelected ? 'text-[#FAF9F5]/80' : 'text-[#10241C]/70'
                      }`}
                    >
                      {item.age} yrs · {item.tehsil}, {item.district} (
                      {item.village}) · {item.occupation}
                    </div>
                    <div
                      className={`mt-2 pt-2 border-t text-xs flex items-center justify-between gap-2 tabular-nums ${
                        isSelected
                          ? 'border-white/15 text-[#E8C86E]'
                          : 'border-[#0A2E22]/10 text-[#0A2E22]'
                      }`}
                    >
                      <span className="truncate">
                        Phone: {item.guardianPhone} · WA: {item.whatsappNumber}
                      </span>
                      <span className="opacity-75 shrink-0">
                        {new Date(item.createdAtMs).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detail Inspector Column */}
            {selectedSubmission && (
              <div className="lg:col-span-7 bg-white border border-[#0A2E22]/15 rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-[#FAF9F5] border-b border-[#0A2E22]/10 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#7A1724] tabular-nums">
                      Registration ID {selectedSubmission.id} ·{' '}
                      {selectedSubmission.gender === 'bride'
                        ? 'Bride Profile (دلہن)'
                        : 'Groom Profile (دولہا)'}
                    </div>
                    <h2 className="font-display text-3xl font-semibold text-[#0A2E22] mt-0.5">
                      {selectedSubmission.displayName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#10241C]/65 tabular-nums">
                      <span>
                        Submitted{' '}
                        {new Date(selectedSubmission.createdAtMs).toLocaleString()}
                      </span>
                      <span>·</span>
                      <span>
                        Email:{' '}
                        <strong className="text-[#0A2E22]">
                          {selectedSubmission.emailNotificationStatus}
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        WhatsApp:{' '}
                        <strong className="text-[#0A2E22]">
                          {selectedSubmission.whatsappNotificationStatus ||
                            'pending_config'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Update profile status"
                      disabled={busyActionId === selectedSubmission.id}
                      value={selectedSubmission.status}
                      onChange={(e) =>
                        handleStatusChange(
                          selectedSubmission,
                          e.target.value as RegistrationStatus
                        )
                      }
                      className="min-h-[42px] px-3 text-xs sm:text-sm font-semibold bg-white border border-[#0A2E22]/20 rounded-xl focus:outline-none focus:border-[#0A2E22]"
                    >
                      <option value="new">New Submission</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="approved">Published to Directory</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* Confidential Applicant Contact Box & Private Photo */}
                  <div className="rounded-xl bg-[#0A2E22] text-[#FAF9F5] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {selectedSubmission.photoDataUrl &&
                        /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
                          selectedSubmission.photoDataUrl
                        ) && (
                          <img
                            src={selectedSubmission.photoDataUrl}
                            alt={`${selectedSubmission.displayName} private verification photo`}
                            className="w-20 h-20 rounded-xl object-cover border-2 border-[#E8C86E]/60 bg-white shrink-0"
                          />
                        )}
                      <div className="space-y-1">
                        <div className="text-[11px] uppercase tracking-wider text-[#E8C86E] font-semibold">
                          Confidential Contact Details
                        </div>
                        <div className="text-sm sm:text-base font-semibold tabular-nums">
                          Phone: {selectedSubmission.guardianPhone}
                        </div>
                        <div className="text-sm sm:text-base font-semibold text-[#E8C86E] tabular-nums">
                          WhatsApp: {selectedSubmission.whatsappNumber}
                        </div>
                        {selectedSubmission.guardianEmail && (
                          <div className="text-xs text-[#FAF9F5]/80">
                            Email: {selectedSubmission.guardianEmail}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`https://wa.me/${toWhatsAppDigits(
                          selectedSubmission.whatsappNumber ||
                            selectedSubmission.guardianPhone
                        )}?text=${encodeURIComponent(
                          `Assalam-o-Alaikum, this is Sufi Marriage Bureau regarding your registered profile ${selectedSubmission.id} (${selectedSubmission.displayName}).`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold bg-[#E8C86E] text-[#071D15] hover:bg-[#D8B45A] rounded-xl transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp
                      </a>
                      <a
                        href={`tel:${selectedSubmission.guardianPhone.replace(/\s+/g, '')}`}
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold border border-white/25 text-white hover:bg-white/10 rounded-xl transition-colors"
                      >
                        <Phone className="w-4 h-4" />
                        Call
                      </a>
                      {selectedSubmission.guardianEmail && (
                        <a
                          href={`mailto:${selectedSubmission.guardianEmail}?subject=${encodeURIComponent(
                            `Sufi Marriage Bureau — Profile ${selectedSubmission.id}`
                          )}`}
                          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold border border-white/25 text-white hover:bg-white/10 rounded-xl transition-colors"
                        >
                          <Mail className="w-4 h-4" />
                          Email
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Structured Bio Grid */}
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    <div>
                      <dt className="text-xs text-[#10241C]/55">
                        Age &amp; Height
                      </dt>
                      <dd className="font-medium text-[#0A2E22] tabular-nums">
                        {selectedSubmission.age} years ·{' '}
                        {selectedSubmission.height}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#10241C]/55">
                        Marital Status
                      </dt>
                      <dd className="font-medium text-[#0A2E22]">
                        {selectedSubmission.maritalStatus}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#10241C]/55">
                        Caste &amp; Sect
                      </dt>
                      <dd className="font-medium text-[#0A2E22]">
                        {selectedSubmission.caste} ({selectedSubmission.sect})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#10241C]/55">Education</dt>
                      <dd className="font-medium text-[#0A2E22]">
                        {EDUCATION_LABELS[selectedSubmission.education] ||
                          selectedSubmission.education}
                        {selectedSubmission.educationDetails
                          ? ` (${selectedSubmission.educationDetails})`
                          : ''}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#10241C]/55">Occupation</dt>
                      <dd className="font-medium text-[#0A2E22]">
                        {selectedSubmission.occupation}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#10241C]/55">
                        Monthly Income
                      </dt>
                      <dd className="font-medium text-[#0A2E22]">
                        {selectedSubmission.monthlyIncome}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#10241C]/55">
                        District &amp; Tehsil / City
                      </dt>
                      <dd className="font-medium text-[#0A2E22]">
                        {selectedSubmission.district} —{' '}
                        {selectedSubmission.tehsil}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#10241C]/55">
                        Village / Chak Name
                      </dt>
                      <dd className="font-medium text-[#0A2E22]">
                        {selectedSubmission.village}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[#10241C]/55">
                        Family Details
                      </dt>
                      <dd className="mt-1 p-3 rounded-xl bg-[#FAF9F5] border border-[#0A2E22]/10 text-[#10241C]/85 leading-relaxed">
                        {selectedSubmission.familyDetails}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[#10241C]/55">
                        Partner &amp; Family Expectations
                      </dt>
                      <dd className="mt-1 p-3 rounded-xl bg-[#FAF9F5] border border-[#0A2E22]/10 text-[#10241C]/85 leading-relaxed">
                        {selectedSubmission.partnerPreference}
                      </dd>
                    </div>
                  </dl>

                  {/* Admin Notes */}
                  <div className="pt-4 border-t border-[#0A2E22]/10 space-y-2">
                    <label
                      htmlFor="admin-notes"
                      className="block text-xs font-semibold text-[#0A2E22]"
                    >
                      Internal Matchmaker Notes (Private)
                    </label>
                    <textarea
                      id="admin-notes"
                      rows={2}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Add verification call remarks, proposed matches, or follow-up dates..."
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyActionId === selectedSubmission.id}
                          onClick={() => handleSaveNotes(selectedSubmission)}
                          className="min-h-[42px] px-4 text-xs sm:text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl transition-colors cursor-pointer"
                        >
                          Save Notes
                        </button>

                        {selectedSubmission.status === 'approved' ? (
                          <button
                            type="button"
                            disabled={busyActionId === selectedSubmission.id}
                            onClick={() =>
                              handleStatusChange(selectedSubmission, 'reviewed')
                            }
                            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold text-[#7A1724] border border-[#7A1724]/30 hover:bg-[#7A1724]/5 rounded-xl transition-colors cursor-pointer"
                          >
                            <Globe className="w-4 h-4" />
                            Unpublish from Directory
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyActionId === selectedSubmission.id}
                            onClick={() =>
                              handleStatusChange(selectedSubmission, 'approved')
                            }
                            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold text-white bg-[#0A2E22] hover:bg-[#134635] rounded-xl transition-colors cursor-pointer"
                          >
                            <Globe className="w-4 h-4 text-[#E8C86E]" />
                            Approve &amp; Publish to Directory
                          </button>
                        )}
                      </div>

                      {confirmDeleteId === selectedSubmission.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyActionId === selectedSubmission.id}
                            onClick={() => handleDelete(selectedSubmission.id)}
                            className="min-h-[40px] px-3.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-xl cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] px-3 text-xs font-medium text-[#10241C]/70 hover:text-[#0A2E22] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId(selectedSubmission.id)
                          }
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
