import React, {useEffect, useMemo, useRef, useState} from 'react';
import {User, onAuthStateChanged} from 'firebase/auth';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  Printer,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  FeedbackMessage,
  FeedbackStatus,
  PageId,
  RegistrationStatus,
  RegistrationSubmission,
  SiteDailyStat,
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
  sendTestBureauNotification,
  subscribeAllRegistrations,
  unpublishFromDirectory,
  updateRegistrationRecord,
} from '../services/registrationService';
import {
  deleteFeedbackMessage,
  getPakistanDateKeys,
  subscribeFeedbackMessages,
  subscribeSiteDailyStats,
  updateFeedbackMessageStatus,
} from '../services/analyticsService';
import {IslamicDivider} from './IslamicOrnament';
import {SearchableDropdown} from './LocationSelector';
import {AdminChartsAndReports} from './AdminChartsAndReports';
import {downloadProfilePdf} from '../utils/profilePdf';
import type {SessionSubmittedProfile} from './ProfileDetailPage';

interface AdminDashboardPageProps {
  onNavigate?: (page: PageId) => void;
  onViewProfile?: (
    profileId: string,
    sessionPreview?: SessionSubmittedProfile,
    options?: {autoPrint?: boolean}
  ) => void;
}

type AdminTab = 'overview' | 'registrations' | 'feedback';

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

export function AdminDashboardPage({
  onNavigate,
  onViewProfile,
}: AdminDashboardPageProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [submissions, setSubmissions] = useState<RegistrationSubmission[]>([]);
  const [dailyStats, setDailyStats] = useState<SiteDailyStat[]>([]);
  const [feedbackMessages, setFeedbackMessages] = useState<FeedbackMessage[]>(
    []
  );

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [emailReady, setEmailReady] = useState<boolean | null>(null);
  const [hasResendWithoutDomain, setHasResendWithoutDomain] = useState(false);
  const [whatsappConfigured, setWhatsappConfigured] = useState<boolean | null>(
    null
  );
  const [copiedDomain, setCopiedDomain] = useState(false);

  // Registrations tab filters
  const [genderFilter, setGenderFilter] = useState<'all' | 'bride' | 'groom'>(
    'all'
  );
  const [districtFilter, setDistrictFilter] = useState<string>('All Districts');
  const [statusFilter, setStatusFilter] = useState<'all' | RegistrationStatus>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Feedback tab filters
  const [feedbackStatusFilter, setFeedbackStatusFilter] = useState<
    'all' | FeedbackStatus
  >('all');
  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [confirmDeleteFeedbackId, setConfirmDeleteFeedbackId] = useState<
    string | null
  >(null);

  const [notesDraft, setNotesDraft] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [testingAlerts, setTestingAlerts] = useState(false);
  const [testAlertReport, setTestAlertReport] = useState<{
    ok: boolean;
    summary: string;
  } | null>(null);

  const isAuthorizedAdmin = Boolean(
    user && user.emailVerified && isAuthorizedAdminEmail(user.email)
  );

  const onNavigateRef = useRef(onNavigate);
  onNavigateRef.current = onNavigate;

  useEffect(() => {
    let active = true;
    resolveGoogleRedirectResult()
      .then((cred) => {
        if (!active || !cred?.user) return;
        if (cred.user.emailVerified && isAuthorizedAdminEmail(cred.user.email)) {
          onNavigateRef.current?.('admin');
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
  }, []);

  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) {
      setSubmissions([]);
      setDailyStats([]);
      setFeedbackMessages([]);
      return;
    }

    setLoadingData(true);
    setDataError(null);

    const unsubRegs = subscribeAllRegistrations(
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

    const unsubStats = subscribeSiteDailyStats(
      (items) => {
        setDailyStats(items);
      },
      (err) => {
        console.error('Failed to load daily traffic analytics:', err);
      }
    );

    const unsubFeedback = subscribeFeedbackMessages(
      (items) => {
        setFeedbackMessages(items);
      },
      (err) => {
        console.error('Failed to load feedback messages:', err);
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

    return () => {
      unsubRegs();
      unsubStats();
      unsubFeedback();
    };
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

  const filteredFeedback = useMemo(() => {
    const q = feedbackSearch.trim().toLowerCase();
    return feedbackMessages.filter((item) => {
      if (
        feedbackStatusFilter !== 'all' &&
        item.status !== feedbackStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q) ||
        item.tehsil.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [feedbackMessages, feedbackStatusFilter, feedbackSearch]);

  // Real-time computation of all 12 Dashboard Stats in Asia/Karachi calendar time
  const metrics = useMemo(() => {
    const {dayKey: todayKey, monthKey: currentMonthKey} = getPakistanDateKeys();

    let totalVisitors = 0;
    let todayVisitors = 0;
    let monthlyVisitors = 0;
    let totalWhatsappClicks = 0;
    let todayWhatsappClicks = 0;
    let totalCallClicks = 0;
    let todayCallClicks = 0;

    for (const stat of dailyStats) {
      totalVisitors += stat.visitors;
      totalWhatsappClicks += stat.whatsappClicks;
      totalCallClicks += stat.callClicks;
      if (stat.dayKey === todayKey) {
        todayVisitors += stat.visitors;
        todayWhatsappClicks += stat.whatsappClicks;
        todayCallClicks += stat.callClicks;
      }
      if (stat.monthKey === currentMonthKey) {
        monthlyVisitors += stat.visitors;
      }
    }

    let brides = 0;
    let grooms = 0;
    let newToday = 0;
    let pendingReview = 0;
    const districtSet = new Set<string>();
    const tehsilSet = new Set<string>();
    const districtCounts = new Map<string, number>();

    for (const reg of submissions) {
      if (reg.gender === 'bride') brides += 1;
      else grooms += 1;
      if (reg.status === 'new') pendingReview += 1;
      const regDay = getPakistanDateKeys(new Date(reg.createdAtMs)).dayKey;
      if (regDay === todayKey) newToday += 1;
      if (reg.district) {
        districtSet.add(reg.district);
        districtCounts.set(
          reg.district,
          (districtCounts.get(reg.district) || 0) + 1
        );
      }
      if (reg.tehsil) {
        tehsilSet.add(`${reg.district}::${reg.tehsil}`);
      }
    }

    let topDistrict = '—';
    let topDistrictCount = 0;
    for (const [dName, dCount] of districtCounts.entries()) {
      if (dCount > topDistrictCount) {
        topDistrict = dName;
        topDistrictCount = dCount;
      }
    }

    const newFeedbackCount = feedbackMessages.filter(
      (f) => f.status === 'new'
    ).length;

    return {
      todayKey,
      currentMonthKey,
      totalVisitors,
      todayVisitors,
      monthlyVisitors,
      totalRegistrations: submissions.length,
      newRegistrationsToday: newToday,
      brides,
      grooms,
      pendingReview,
      distinctDistricts: districtSet.size,
      distinctTehsils: tehsilSet.size,
      topDistrict,
      topDistrictCount,
      totalWhatsappClicks,
      todayWhatsappClicks,
      totalCallClicks,
      todayCallClicks,
      totalFeedbackMessages: feedbackMessages.length,
      newFeedbackCount,
    };
  }, [dailyStats, submissions, feedbackMessages]);

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    window.setTimeout(() => {
      setFeedbackToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  const handleSendTestNotification = async () => {
    setTestingAlerts(true);
    setTestAlertReport(null);
    try {
      const res = await sendTestBureauNotification();
      const emailPart = res.emailDelivered
        ? `Email to ${ADMIN_EMAIL}: Delivered (${res.provider || 'ok'})`
        : `Email to ${ADMIN_EMAIL}: ${res.message || res.emailStatus}`;
      const waPart = `WhatsApp (0342-7314611, 0341-6313726): ${res.whatsapp.deliveredCount}/${res.whatsapp.recipients.length} delivered (${res.whatsapp.status})`;
      setTestAlertReport({
        ok: Boolean(res.emailDelivered),
        summary: `${emailPart} · ${waPart}`,
      });
    } catch (err) {
      setTestAlertReport({
        ok: false,
        summary: `Could not reach /api/notify-registration (${
          err instanceof Error ? err.message : 'network error'
        }).`,
      });
    } finally {
      setTestingAlerts(false);
    }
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
      setMobileDetailOpen(false);
      showToast(`Profile ${id} deleted.`);
    } catch (err) {
      console.error('Delete error:', err);
      showToast('Could not delete profile.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleFeedbackStatusToggle = async (msg: FeedbackMessage) => {
    const nextStatus: FeedbackStatus =
      msg.status === 'new' ? 'reviewed' : 'new';
    setBusyActionId(msg.id);
    try {
      await updateFeedbackMessageStatus(msg.id, nextStatus);
      showToast(
        nextStatus === 'reviewed'
          ? `Message from ${msg.name} marked as reviewed.`
          : `Message from ${msg.name} marked as new.`
      );
    } catch (err) {
      console.error('Feedback status update error:', err);
      showToast('Could not update message status.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    setBusyActionId(id);
    try {
      await deleteFeedbackMessage(id);
      setConfirmDeleteFeedbackId(null);
      showToast('Feedback message deleted.');
    } catch (err) {
      console.error('Delete feedback error:', err);
      showToast('Could not delete feedback message.');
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
              Authorized matchmaker access for viewing submitted bride &amp; groom dossiers, traffic analytics, and confidential guardian contacts.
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
      <section className="bg-[#0A2E22] text-[#FAF9F5] py-8 sm:py-10 border-b border-[#D8B45A]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="font-urdu text-lg text-[#E8C86E]">
              صوفی میرج بیورو — ایڈمن ڈیش بورڈ
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Admin Operations &amp; Analytics
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#FAF9F5]/75">
              Signed in as <span className="text-[#E8C86E]">{user.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {emailReady !== null && (
              <div
                className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 ${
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
                className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 ${
                  whatsappConfigured
                    ? 'bg-[#071D15]/70 border-[#E8C86E]/35 text-[#E8C86E]'
                    : 'bg-[#7A1724]/40 border-[#E8C86E]/30 text-[#FAF9F5]'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                {whatsappConfigured
                  ? 'WhatsApp Active (2 Lines)'
                  : 'Complete WhatsApp Setup'}
              </div>
            )}
            <button
              type="button"
              disabled={testingAlerts}
              onClick={handleSendTestNotification}
              className="min-h-[42px] inline-flex items-center gap-2 px-3.5 text-xs sm:text-sm font-semibold bg-[#D8B45A] text-[#071D15] hover:bg-[#E8C86E] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              {testingAlerts ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {testingAlerts ? 'Testing Alerts...' : 'Test Alerts'}
            </button>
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

        {/* Mobile-Friendly Segmented Navigation Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'overview'
                  ? 'bg-[#D8B45A] text-[#071D15] border-[#D8B45A]'
                  : 'bg-[#071D15]/55 text-[#FAF9F5] border-white/15 hover:bg-white/10'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Overview &amp; Charts
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('registrations');
                setMobileDetailOpen(false);
              }}
              className={`min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                activeTab === 'registrations'
                  ? 'bg-[#D8B45A] text-[#071D15] border-[#D8B45A]'
                  : 'bg-[#071D15]/55 text-[#FAF9F5] border-white/15 hover:bg-white/10'
              }`}
            >
              <Users className="w-4 h-4" />
              Registrations ({metrics.totalRegistrations})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('feedback')}
              className={`min-h-[44px] px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                activeTab === 'feedback'
                  ? 'bg-[#D8B45A] text-[#071D15] border-[#D8B45A]'
                  : 'bg-[#071D15]/55 text-[#FAF9F5] border-white/15 hover:bg-white/10'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Feedback Messages ({metrics.totalFeedbackMessages})
              {metrics.newFeedbackCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#7A1724] text-white">
                  {metrics.newFeedbackCount} new
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {feedbackToast && (
          <div className="rounded-xl bg-[#0A2E22] text-[#FAF9F5] px-4 py-3 text-sm flex items-center gap-2 shadow-md">
            <CheckCircle2 className="w-4 h-4 text-[#E8C86E] shrink-0" />
            <span>{feedbackToast}</span>
          </div>
        )}

        {testAlertReport && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm flex items-start justify-between gap-3 ${
              testAlertReport.ok
                ? 'bg-emerald-50 border-emerald-700/25 text-emerald-900'
                : 'bg-amber-50 border-amber-700/30 text-amber-950'
            }`}
          >
            <span>{testAlertReport.summary}</span>
            <button
              type="button"
              onClick={() => setTestAlertReport(null)}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {((emailReady === false) || (whatsappConfigured === false)) && (
          <div className="rounded-2xl bg-[#FAF9F5] border border-[#D8B45A]/60 p-4 sm:p-5 text-xs sm:text-sm text-[#10241C] space-y-2">
            <div className="font-semibold text-[#0A2E22]">
              Notification Credentials Setup Needed (Email &amp; WhatsApp)
            </div>
            {emailReady === false && (
              <p className="leading-relaxed text-[#10241C]/80">
                <strong>Admin Email ({ADMIN_EMAIL}):</strong>{' '}
                {hasResendWithoutDomain
                  ? 'Resend API key is set without a verified sender domain. Add Gmail SMTP_USER + SMTP_PASS (Gmail App Password) or WEB3FORMS_ACCESS_KEY or a verified RESEND_FROM_EMAIL in Vercel Environment Variables and AI Studio Secrets.'
                  : 'Add Gmail SMTP_USER + SMTP_PASS (Gmail App Password), WEB3FORMS_ACCESS_KEY, or RESEND_API_KEY + RESEND_FROM_EMAIL in Vercel Environment Variables and AI Studio Secrets for instant email alerts.'}
              </p>
            )}
            {whatsappConfigured === false && (
              <p className="leading-relaxed text-[#10241C]/80">
                <strong>
                  Admin WhatsApp (0342-7314611 &amp; 0341-6313726):
                </strong>{' '}
                Add CALLMEBOT_APIKEY_03427314611 &amp; CALLMEBOT_APIKEY_03416313726
                (or WHATSAPP_CLOUD_TOKEN + WHATSAPP_PHONE_NUMBER_ID / ULTRAMSG_INSTANCE_ID +
                ULTRAMSG_TOKEN) in Vercel Environment Variables so WhatsApp
                alerts dispatch automatically on every registration.
              </p>
            )}
          </div>
        )}

        {dataError && (
          <div className="rounded-xl bg-red-50 border border-red-700/20 px-4 py-3 text-sm text-red-800">
            {dataError}
          </div>
        )}

        {/* TAB 1: OVERVIEW, ALL 12 KPI STATS, CHARTS & REPORTS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Group A: Traffic & Contact Engagement (5 Metrics) */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0A2E22]/75">
                  Website Visitors &amp; Contact Clicks (PKT: {metrics.todayKey})
                </h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Total Website Visitors</span>
                    <Eye className="w-4 h-4 text-[#0A2E22]/60 shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1.5 tabular-nums">
                    {metrics.totalVisitors.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1">
                    All recorded sessions
                  </div>
                </div>

                <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Today Visitors</span>
                    <TrendingUp className="w-4 h-4 text-[#B88B28] shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1.5 tabular-nums">
                    {metrics.todayVisitors.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1 tabular-nums">
                    {metrics.todayKey}
                  </div>
                </div>

                <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Monthly Visitors</span>
                    <Calendar className="w-4 h-4 text-[#0A2E22]/60 shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1.5 tabular-nums">
                    {metrics.monthlyVisitors.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1 tabular-nums">
                    Month {metrics.currentMonthKey}
                  </div>
                </div>

                <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>WhatsApp Click Count</span>
                    <MessageCircle className="w-4 h-4 text-[#B88B28] shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#8A6512] mt-1.5 tabular-nums">
                    {metrics.totalWhatsappClicks.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1 tabular-nums">
                    Today: {metrics.todayWhatsappClicks} clicks
                  </div>
                </div>

                <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5 col-span-2 sm:col-span-1">
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Call Button Click Count</span>
                    <PhoneCall className="w-4 h-4 text-[#7A1724] shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#7A1724] mt-1.5 tabular-nums">
                    {metrics.totalCallClicks.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1 tabular-nums">
                    Today: {metrics.todayCallClicks} clicks
                  </div>
                </div>
              </div>
            </div>

            {/* Group B: Registrations, Districts, Tehsils & Feedback (7 Metrics) */}
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0A2E22]/75 mb-3">
                Registrations, Coverage &amp; Feedback Summary
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setGenderFilter('all');
                    setActiveTab('registrations');
                  }}
                  className="text-left bg-white border border-[#0A2E22]/12 hover:border-[#0A2E22]/35 rounded-2xl p-4 sm:p-5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Total Registrations</span>
                    <Users className="w-4 h-4 text-[#0A2E22]/60 shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1.5 tabular-nums">
                    {metrics.totalRegistrations}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1 tabular-nums">
                    {metrics.pendingReview} pending review
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGenderFilter('all');
                    setActiveTab('registrations');
                  }}
                  className="text-left bg-white border border-[#0A2E22]/12 hover:border-[#0A2E22]/35 rounded-2xl p-4 sm:p-5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>New Registrations Today</span>
                    <UserCheck className="w-4 h-4 text-[#B88B28] shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#8A6512] mt-1.5 tabular-nums">
                    {metrics.newRegistrationsToday}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1">
                    Submitted today (PKT)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGenderFilter('bride');
                    setActiveTab('registrations');
                  }}
                  className="text-left bg-white border border-[#0A2E22]/12 hover:border-[#7A1724]/35 rounded-2xl p-4 sm:p-5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Bride Registrations</span>
                    <span className="font-urdu text-xs text-[#7A1724]">
                      دلہن
                    </span>
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#7A1724] mt-1.5 tabular-nums">
                    {metrics.brides}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1">
                    Tap to filter bride files
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGenderFilter('groom');
                    setActiveTab('registrations');
                  }}
                  className="text-left bg-white border border-[#0A2E22]/12 hover:border-[#0A2E22]/35 rounded-2xl p-4 sm:p-5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Groom Registrations</span>
                    <span className="font-urdu text-xs text-[#0A2E22]">
                      دولہا
                    </span>
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1.5 tabular-nums">
                    {metrics.grooms}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1">
                    Tap to filter groom files
                  </div>
                </button>

                <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>District-wise Registrations</span>
                    <Building2 className="w-4 h-4 text-[#0A2E22]/60 shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1.5 tabular-nums">
                    {metrics.distinctDistricts}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1 truncate tabular-nums">
                    Top: {metrics.topDistrict} ({metrics.topDistrictCount})
                  </div>
                </div>

                <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Tehsil-wise Registrations</span>
                    <MapPin className="w-4 h-4 text-[#B88B28] shrink-0" />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#0A2E22] mt-1.5 tabular-nums">
                    {metrics.distinctTehsils}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1">
                    Active tehsils &amp; cities
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('feedback')}
                  className="text-left bg-white border border-[#0A2E22]/12 hover:border-[#0A2E22]/35 rounded-2xl p-4 sm:p-5 transition-colors cursor-pointer col-span-2 sm:col-span-1 lg:col-span-2"
                >
                  <div className="flex items-center justify-between text-xs text-[#10241C]/65 font-medium">
                    <span>Feedback Messages &amp; Inquiries</span>
                    <MessageSquare className="w-4 h-4 text-[#7A1724] shrink-0" />
                  </div>
                  <div className="flex items-baseline gap-3 mt-1.5">
                    <span className="font-display text-3xl font-semibold text-[#0A2E22] tabular-nums">
                      {metrics.totalFeedbackMessages}
                    </span>
                    {metrics.newFeedbackCount > 0 && (
                      <span className="text-xs font-semibold text-[#7A1724] tabular-nums">
                        {metrics.newFeedbackCount} unread message
                        {metrics.newFeedbackCount === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#10241C]/55 mt-1">
                    Tap to read &amp; reply via WhatsApp or Call
                  </div>
                </button>
              </div>
            </div>

            {loadingData ? (
              <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-12 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#0A2E22] mx-auto" />
                <p className="mt-3 text-sm text-[#10241C]/70">
                  Loading live analytics &amp; charts...
                </p>
              </div>
            ) : (
              <>
                <AdminChartsAndReports
                  submissions={submissions}
                  dailyStats={dailyStats}
                />

                {/* Latest Registrations Snapshot (Newest First) */}
                <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
                        Latest Registrations (Newest First)
                      </h3>
                      <p className="text-xs sm:text-sm text-[#10241C]/65 tabular-nums">
                        Total Registrations: {submissions.length} · Showing most recent submissions with contact &amp; village details
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setGenderFilter('all');
                        setActiveTab('registrations');
                      }}
                      className="min-h-[42px] px-4 text-xs sm:text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      Open All Registrations ({submissions.length})
                    </button>
                  </div>

                  {submissions.length === 0 ? (
                    <p className="text-sm text-[#10241C]/65 py-6 text-center">
                      No registrations submitted yet. New entries will appear here immediately.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[920px]">
                        <thead>
                          <tr className="border-b border-[#0A2E22]/15 text-[11px] uppercase tracking-wider text-[#10241C]/60">
                            <th className="py-2.5 pr-3 font-semibold">Name</th>
                            <th className="py-2.5 px-3 font-semibold">Phone Number</th>
                            <th className="py-2.5 px-3 font-semibold">WhatsApp Number</th>
                            <th className="py-2.5 px-3 font-semibold">District</th>
                            <th className="py-2.5 px-3 font-semibold">Tehsil</th>
                            <th className="py-2.5 px-3 font-semibold">Village</th>
                            <th className="py-2.5 px-3 font-semibold">Registration Date</th>
                            <th className="py-2.5 pl-3 font-semibold text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#0A2E22]/10 text-xs sm:text-sm">
                          {submissions.slice(0, 12).map((item) => (
                            <tr
                              key={item.id}
                              onClick={() => {
                                setSelectedId(item.id);
                                setMobileDetailOpen(true);
                                setActiveTab('registrations');
                              }}
                              className="hover:bg-[#FAF9F5] cursor-pointer transition-colors"
                            >
                              <td className="py-3 pr-3">
                                <div className="font-semibold text-[#0A2E22]">
                                  {item.displayName}
                                </div>
                                <div className="text-[11px] text-[#7A1724] tabular-nums">
                                  {item.id} · {item.gender === 'bride' ? 'Bride' : 'Groom'} ({item.age} yrs)
                                </div>
                              </td>
                              <td className="py-3 px-3 font-medium text-[#10241C] tabular-nums whitespace-nowrap">
                                {item.guardianPhone}
                              </td>
                              <td className="py-3 px-3 font-medium text-[#0A2E22] tabular-nums whitespace-nowrap">
                                {item.whatsappNumber}
                              </td>
                              <td className="py-3 px-3 text-[#10241C]/85">
                                {item.district}
                              </td>
                              <td className="py-3 px-3 text-[#10241C]/85">
                                {item.tehsil}
                              </td>
                              <td className="py-3 px-3 text-[#10241C]/85">
                                {item.village}
                              </td>
                              <td className="py-3 px-3 text-xs text-[#10241C]/70 tabular-nums whitespace-nowrap">
                                {new Date(item.createdAtMs).toLocaleString()}
                              </td>
                              <td
                                className="py-3 pl-3 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {onViewProfile && (
                                    <button
                                      type="button"
                                      onClick={() => onViewProfile(item.id)}
                                      title="View Profile"
                                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 text-xs font-semibold bg-[#0A2E22] text-[#FAF9F5] hover:bg-[#134635] rounded-lg cursor-pointer"
                                    >
                                      <Eye className="w-3.5 h-3.5 text-[#E8C86E]" />
                                      View
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onViewProfile) {
                                        onViewProfile(item.id, undefined, {
                                          autoPrint: true,
                                        });
                                      } else {
                                        window.print();
                                      }
                                    }}
                                    title="Print Profile"
                                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 text-xs font-semibold border border-[#0A2E22]/20 text-[#0A2E22] bg-white hover:bg-[#FAF9F5] rounded-lg cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-[#7A1724]" />
                                    Print
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadProfilePdf(item, {
                                        guardianPhone: item.guardianPhone,
                                        whatsappNumber: item.whatsappNumber,
                                        guardianEmail: item.guardianEmail,
                                        photoDataUrl: item.photoDataUrl,
                                        createdAtMs: item.createdAtMs,
                                        status: item.status,
                                        adminNotes: item.adminNotes,
                                      })
                                    }
                                    title="Download PDF"
                                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 text-xs font-semibold bg-[#E8C86E] text-[#071D15] hover:bg-[#D8B45A] rounded-lg cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    PDF
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: REGISTRATIONS MASTER-DETAIL WORKSPACE */}
        {activeTab === 'registrations' && (
          <div className="space-y-5">
            {/* Filters */}
            <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'bride', 'groom'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGenderFilter(g);
                      setMobileDetailOpen(false);
                    }}
                    className={`min-h-[42px] px-4 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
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
                {/* List Column — hidden on mobile when detail drawer is open */}
                <div
                  className={`lg:col-span-5 space-y-3 ${
                    mobileDetailOpen ? 'hidden lg:block' : 'block'
                  }`}
                >
                  {filteredSubmissions.map((item) => {
                    const isSelected = selectedSubmission?.id === item.id;
                    const badge = STATUS_BADGE[item.status];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setMobileDetailOpen(true);
                        }}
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
                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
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
                  <div
                    className={`lg:col-span-7 bg-white border border-[#0A2E22]/15 rounded-2xl overflow-hidden shadow-sm ${
                      mobileDetailOpen ? 'block' : 'hidden lg:block'
                    }`}
                  >
                    <div className="lg:hidden bg-[#0A2E22] px-4 py-3 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setMobileDetailOpen(false)}
                        className="min-h-[40px] inline-flex items-center gap-2 text-xs font-semibold text-[#E8C86E] cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Registrations List
                      </button>
                      <span className="text-xs text-[#FAF9F5]/80 tabular-nums">
                        {selectedSubmission.id}
                      </span>
                    </div>

                    <div className="bg-[#FAF9F5] border-b border-[#0A2E22]/10 px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-[#7A1724] tabular-nums">
                          Registration ID {selectedSubmission.id} ·{' '}
                          {selectedSubmission.gender === 'bride'
                            ? 'Bride Profile (دلہن)'
                            : 'Groom Profile (دولہا)'}
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0A2E22] mt-0.5">
                          {selectedSubmission.displayName}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#10241C]/65 tabular-nums">
                          <span>
                            Submitted{' '}
                            {new Date(
                              selectedSubmission.createdAtMs
                            ).toLocaleString()}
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

                      <div className="flex flex-wrap items-center gap-2">
                        {onViewProfile && (
                          <button
                            type="button"
                            onClick={() => onViewProfile(selectedSubmission.id)}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 text-xs sm:text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] rounded-xl transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4 text-[#E8C86E]" />
                            <span>View Profile</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (onViewProfile) {
                              onViewProfile(selectedSubmission.id, undefined, {
                                autoPrint: true,
                              });
                            } else {
                              window.print();
                            }
                          }}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 text-xs sm:text-sm font-semibold text-[#0A2E22] bg-white border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl transition-colors cursor-pointer"
                        >
                          <Printer className="w-4 h-4 text-[#7A1724]" />
                          <span>Print</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadProfilePdf(selectedSubmission, {
                              guardianPhone: selectedSubmission.guardianPhone,
                              whatsappNumber: selectedSubmission.whatsappNumber,
                              guardianEmail: selectedSubmission.guardianEmail,
                              photoDataUrl: selectedSubmission.photoDataUrl,
                              createdAtMs: selectedSubmission.createdAtMs,
                              status: selectedSubmission.status,
                              adminNotes: selectedSubmission.adminNotes,
                            })
                          }
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 text-xs sm:text-sm font-semibold text-[#071D15] bg-[#E8C86E] hover:bg-[#D8B45A] rounded-xl transition-colors cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download PDF</span>
                        </button>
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
                          className="w-full sm:w-auto min-h-[44px] px-3 text-xs sm:text-sm font-semibold bg-white border border-[#0A2E22]/20 rounded-xl focus:outline-none focus:border-[#0A2E22]"
                        >
                          <option value="new">New Submission</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="approved">Published to Directory</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-5 sm:p-6 space-y-6">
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
                              <div className="text-xs text-[#FAF9F5]/80 break-all">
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
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold bg-[#E8C86E] text-[#071D15] hover:bg-[#D8B45A] rounded-xl transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                            WhatsApp
                          </a>
                          <a
                            href={`tel:${selectedSubmission.guardianPhone.replace(/\s+/g, '')}`}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold border border-white/25 text-white hover:bg-white/10 rounded-xl transition-colors"
                          >
                            <Phone className="w-4 h-4" />
                            Call
                          </a>
                          {selectedSubmission.guardianEmail && (
                            <a
                              href={`mailto:${selectedSubmission.guardianEmail}?subject=${encodeURIComponent(
                                `Sufi Marriage Bureau — Profile ${selectedSubmission.id}`
                              )}`}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold border border-white/25 text-white hover:bg-white/10 rounded-xl transition-colors"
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
                          <dt className="text-xs text-[#10241C]/55">
                            Education
                          </dt>
                          <dd className="font-medium text-[#0A2E22]">
                            {EDUCATION_LABELS[selectedSubmission.education] ||
                              selectedSubmission.education}
                            {selectedSubmission.educationDetails
                              ? ` (${selectedSubmission.educationDetails})`
                              : ''}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#10241C]/55">
                            Occupation
                          </dt>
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
                              className="min-h-[44px] px-4 text-xs sm:text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl transition-colors cursor-pointer"
                            >
                              Save Notes
                            </button>

                            {selectedSubmission.status === 'approved' ? (
                              <button
                                type="button"
                                disabled={busyActionId === selectedSubmission.id}
                                onClick={() =>
                                  handleStatusChange(
                                    selectedSubmission,
                                    'reviewed'
                                  )
                                }
                                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold text-[#7A1724] border border-[#7A1724]/30 hover:bg-[#7A1724]/5 rounded-xl transition-colors cursor-pointer"
                              >
                                <Globe className="w-4 h-4" />
                                Unpublish from Directory
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busyActionId === selectedSubmission.id}
                                onClick={() =>
                                  handleStatusChange(
                                    selectedSubmission,
                                    'approved'
                                  )
                                }
                                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs sm:text-sm font-semibold text-white bg-[#0A2E22] hover:bg-[#134635] rounded-xl transition-colors cursor-pointer"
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
                                onClick={() =>
                                  handleDelete(selectedSubmission.id)
                                }
                                className="min-h-[42px] px-3.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-xl cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[42px] px-3 text-xs font-medium text-[#10241C]/70 hover:text-[#0A2E22] cursor-pointer"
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
                              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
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
        )}

        {/* TAB 3: FEEDBACK MESSAGES & CONTACT INBOX */}
        {activeTab === 'feedback' && (
          <div className="space-y-5">
            <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    {id: 'all', label: `All (${feedbackMessages.length})`},
                    {id: 'new', label: `New (${metrics.newFeedbackCount})`},
                    {
                      id: 'reviewed',
                      label: `Reviewed (${feedbackMessages.length - metrics.newFeedbackCount})`,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFeedbackStatusFilter(item.id)}
                    className={`min-h-[42px] px-4 text-xs sm:text-sm font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      feedbackStatusFilter === item.id
                        ? 'bg-[#0A2E22] text-white border-[#0A2E22]'
                        : 'bg-[#FAF9F5] text-[#10241C] border-[#0A2E22]/15 hover:border-[#0A2E22]/35'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#0A2E22]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={feedbackSearch}
                  onChange={(e) => setFeedbackSearch(e.target.value)}
                  placeholder="Search sender name, phone, city..."
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
                />
              </div>
            </div>

            {filteredFeedback.length === 0 ? (
              <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-10 text-center">
                <MessageSquare className="w-9 h-9 text-[#0A2E22]/35 mx-auto" />
                <h2 className="font-display text-2xl font-semibold text-[#0A2E22] mt-3">
                  No Feedback Messages Found
                </h2>
                <p className="mt-2 text-sm text-[#10241C]/70 max-w-md mx-auto">
                  Inquiries and feedback sent via the Contact Us page will appear here immediately.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {filteredFeedback.map((msg) => {
                  const isNew = msg.status === 'new';
                  return (
                    <article
                      key={msg.id}
                      className="bg-white border border-[#0A2E22]/15 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-semibold text-[#10241C]/55 tabular-nums">
                              {msg.id} ·{' '}
                              {new Date(msg.createdAtMs).toLocaleString()}
                            </div>
                            <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mt-0.5">
                              {msg.name}
                            </h3>
                            <p className="text-xs text-[#10241C]/70 mt-0.5 tabular-nums">
                              {msg.phone} · {msg.tehsil}, {msg.district}
                            </p>
                          </div>

                          <span
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border shrink-0 ${
                              isNew
                                ? 'bg-[#7A1724]/10 text-[#7A1724] border-[#7A1724]/25'
                                : 'bg-[#0A2E22]/10 text-[#0A2E22] border-[#0A2E22]/25'
                            }`}
                          >
                            {isNew ? 'New' : 'Reviewed'}
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-[#0A2E22]/10 text-sm text-[#10241C]/85 leading-relaxed">
                          {msg.message}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#0A2E22]/10">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`https://wa.me/${toWhatsAppDigits(
                              msg.phone
                            )}?text=${encodeURIComponent(
                              `Assalam-o-Alaikum ${msg.name}, thank you for contacting Sufi Marriage Bureau.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold bg-[#0A2E22] text-white hover:bg-[#134635] rounded-xl transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#E8C86E]" />
                            WhatsApp
                          </a>
                          <a
                            href={`tel:${msg.phone.replace(/\s+/g, '')}`}
                            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold border border-[#0A2E22]/20 text-[#0A2E22] hover:bg-[#0A2E22]/5 rounded-xl transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            Call
                          </a>
                          <button
                            type="button"
                            disabled={busyActionId === msg.id}
                            onClick={() => handleFeedbackStatusToggle(msg)}
                            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold border border-[#D8B45A]/60 bg-[#FAF9F5] text-[#0A2E22] hover:bg-[#D8B45A]/15 rounded-xl transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#B88B28]" />
                            {isNew ? 'Mark Reviewed' : 'Mark New'}
                          </button>
                        </div>

                        {confirmDeleteFeedbackId === msg.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyActionId === msg.id}
                              onClick={() => handleDeleteFeedback(msg.id)}
                              className="min-h-[40px] px-3 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-xl cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteFeedbackId(null)}
                              className="min-h-[40px] px-2.5 text-xs text-[#10241C]/70 hover:text-[#0A2E22] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFeedbackId(msg.id)}
                            className="min-h-[40px] inline-flex items-center gap-1 px-3 text-xs font-medium text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
