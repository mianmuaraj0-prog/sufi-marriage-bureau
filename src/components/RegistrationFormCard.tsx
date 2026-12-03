import React, {useState} from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  DistrictName,
  EducationLevel,
  MaritalStatus,
  MatrimonialProfile,
  PageId,
  ProfileGender,
  TehsilName,
  VillageEntry,
} from '../types/marriage';
import {
  EDUCATION_LABELS,
  EDUCATION_VALUES,
  MARITAL_STATUS_VALUES,
} from '../data/profiles';
import {
  SubmitRegistrationResult,
  generateUniqueRegistrationId,
  normalizeAsciiPhone,
  submitRegistration,
} from '../services/registrationService';
import {LocationSelector} from './LocationSelector';
import {CasteSelector} from './CasteSelector';
import {compressCandidatePhoto} from '../utils/imageCompression';
import {downloadProfilePdf} from '../utils/profilePdf';
import type {SessionSubmittedProfile} from './ProfileDetailPage';

interface RegistrationFormCardProps {
  profiles?: MatrimonialProfile[];
  registeredVillages?: VillageEntry[];
  onRegisterProfile: (profile: MatrimonialProfile) => void;
  onNavigate: (page: PageId) => void;
  onViewProfile?: (
    profileId: string,
    sessionPreview?: SessionSubmittedProfile,
    options?: {autoPrint?: boolean}
  ) => void;
  idPrefix?: string;
}

interface FormState {
  gender: ProfileGender;
  fullName: string;
  caste: string;
  age: string;
  height: string;
  maritalStatus: MaritalStatus;
  education: EducationLevel;
  educationDetails: string;
  occupation: string;
  monthlyIncome: string;
  district: DistrictName | '';
  tehsil: TehsilName | '';
  village: string;
  sect: string;
  familyDetails: string;
  partnerPreference: string;
  guardianPhone: string;
  whatsappNumber: string;
  guardianEmail: string;
  photoDataUrl: string;
  consent: boolean;
}

const INITIAL_FORM: FormState = {
  gender: 'bride',
  fullName: '',
  caste: '',
  age: '',
  height: '',
  maritalStatus: 'Single',
  education: 'Matric',
  educationDetails: '',
  occupation: '',
  monthlyIncome: '',
  district: '',
  tehsil: '',
  village: '',
  sect: 'Sunni',
  familyDetails: '',
  partnerPreference: '',
  guardianPhone: '',
  whatsappNumber: '',
  guardianEmail: '',
  photoDataUrl: '',
  consent: false,
};

const MARITAL_URDU: Record<MaritalStatus, string> = {
  Single: 'غیر شادی شدہ',
  Divorce: 'طلاق یافتہ',
  'Widow/Widower': 'بیوہ / رنڈوا',
};

export function RegistrationFormCard({
  profiles = [],
  registeredVillages = [],
  onRegisterProfile,
  onNavigate,
  onViewProfile,
  idPrefix = 'reg',
}: RegistrationFormCardProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [sameWhatsappAsPhone, setSameWhatsappAsPhone] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<{
    profile: MatrimonialProfile;
    guardianPhone: string;
    whatsappNumber: string;
    guardianEmail?: string;
    photoDataUrl?: string;
    createdAtMs: number;
    hasPhoto: boolean;
    result: SubmitRegistrationResult;
  } | null>(null);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const dataUrl = await compressCandidatePhoto(file);
      setForm((prev) => ({...prev, photoDataUrl: dataUrl}));
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Could not process the selected photo.'
      );
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const validate = (): Record<string, string> => {
    const nextErrors: Record<string, string> = {};
    if (form.fullName.trim().length < 2) {
      nextErrors.fullName = 'مکمل نام درج کریں (کم از کم 2 حروف) · Enter full name.';
    }
    if (!form.caste.trim()) {
      nextErrors.caste = 'ذات / برادری منتخب کریں یا خود لکھیں · Select or type caste.';
    }
    const ageNum = Number(form.age);
    if (!form.age || Number.isNaN(ageNum) || ageNum < 18 || ageNum > 65) {
      nextErrors.age = 'عمر 18 سے 65 کے درمیان درج کریں · Enter age 18–65.';
    }
    if (!form.height.trim()) {
      nextErrors.height = "قد درج کریں (مثلاً 5'5\") · Enter height.";
    }
    if (!form.occupation.trim()) {
      nextErrors.occupation = 'پیشہ یا روزگار درج کریں · Enter occupation.';
    }
    if (!form.monthlyIncome.trim()) {
      nextErrors.monthlyIncome = 'ماہانہ آمدنی درج کریں · Enter monthly income.';
    }
    if (!form.district) {
      nextErrors.district = 'ضلع منتخب کریں · Please select District.';
    }
    if (!form.tehsil) {
      nextErrors.tehsil = 'تحصیل / شہر منتخب کریں · Please select Tehsil.';
    }
    if (!form.village.trim()) {
      nextErrors.village = 'گاؤں / چک منتخب کریں یا خود لکھیں · Enter village.';
    }
    if (form.familyDetails.trim().length < 2) {
      nextErrors.familyDetails =
        'خاندان کی مختصر تفصیل لکھیں · Enter brief family details.';
    }
    if (form.partnerPreference.trim().length < 2) {
      nextErrors.partnerPreference =
        'رشتے کی شرائط لکھیں · Describe partner requirements.';
    }
    const normalizedPhone = normalizeAsciiPhone(form.guardianPhone);
    const cleanPhone = normalizedPhone.replace(/[\s-]/g, '');
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (
      !/^(\+92|0092|0)?[0-9\s-]{9,18}$/.test(normalizedPhone) ||
      digitsOnly.length < 10 ||
      digitsOnly.length > 14 ||
      normalizedPhone.length > 20
    ) {
      nextErrors.guardianPhone =
        'درست فون نمبر درج کریں (مثلاً 0341-6313726) · Valid contact number required.';
    }
    const normalizedWa = normalizeAsciiPhone(form.whatsappNumber);
    const cleanWa = normalizedWa.replace(/[\s-]/g, '');
    const waDigitsOnly = cleanWa.replace(/\D/g, '');
    if (
      !/^(\+92|0092|0)?[0-9\s-]{9,18}$/.test(normalizedWa) ||
      waDigitsOnly.length < 10 ||
      waDigitsOnly.length > 14 ||
      normalizedWa.length > 20
    ) {
      nextErrors.whatsappNumber =
        'درست واٹس ایپ نمبر درج کریں (مثلاً 0308-8402832) · Valid WhatsApp required.';
    }
    if (
      form.guardianEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guardianEmail.trim())
    ) {
      nextErrors.guardianEmail =
        'درست ای میل لکھیں یا خالی چھوڑ دیں · Enter valid email or leave blank.';
    }
    if (!form.consent) {
      nextErrors.consent =
        'والدین / سرپرست کی اجازت کی تصدیق کریں · Please check consent box.';
    }
    setErrors(nextErrors);
    return nextErrors;
  };

  const scrollToFirstError = (validationErrors: Record<string, string>) => {
    const fieldOrder: Array<{key: string; elementId: string}> = [
      {key: 'fullName', elementId: `${idPrefix}-name`},
      {key: 'caste', elementId: `${idPrefix}-caste`},
      {key: 'age', elementId: `${idPrefix}-age`},
      {key: 'height', elementId: `${idPrefix}-height`},
      {key: 'occupation', elementId: `${idPrefix}-occupation`},
      {key: 'monthlyIncome', elementId: `${idPrefix}-income`},
      {key: 'district', elementId: `${idPrefix}-district`},
      {key: 'tehsil', elementId: `${idPrefix}-tehsil`},
      {key: 'village', elementId: `${idPrefix}-village-trigger`},
      {key: 'familyDetails', elementId: `${idPrefix}-family`},
      {key: 'partnerPreference', elementId: `${idPrefix}-preference`},
      {key: 'guardianPhone', elementId: `${idPrefix}-phone`},
      {key: 'whatsappNumber', elementId: `${idPrefix}-whatsapp`},
      {key: 'guardianEmail', elementId: `${idPrefix}-email`},
      {key: 'consent', elementId: `${idPrefix}-consent`},
    ];
    for (const entry of fieldOrder) {
      if (validationErrors[entry.key]) {
        const el =
          document.getElementById(entry.elementId) ||
          (entry.key === 'caste'
            ? document.getElementById(`${idPrefix}-caste-manual`)
            : null) ||
          (entry.key === 'village'
            ? document.getElementById(`${idPrefix}-village-manual`)
            : null);
        if (el) {
          el.scrollIntoView({behavior: 'smooth', block: 'center'});
          el.focus({preventScroll: true});
        }
        break;
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || photoBusy) return;
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      scrollToFirstError(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const uniqueId = generateUniqueRegistrationId(form.gender);
    const normalizedPhone = normalizeAsciiPhone(form.guardianPhone);
    const normalizedWhatsapp = normalizeAsciiPhone(form.whatsappNumber);
    const trimmedEduDetails = form.educationDetails.trim().slice(0, 120);

    const newProfile: MatrimonialProfile = {
      id: uniqueId,
      gender: form.gender,
      displayName: form.fullName.trim().slice(0, 80),
      caste: form.caste.trim().slice(0, 50),
      age: Number(form.age),
      height: form.height.trim().slice(0, 24),
      maritalStatus: form.maritalStatus,
      education: form.education,
      ...(trimmedEduDetails ? {educationDetails: trimmedEduDetails} : {}),
      occupation: form.occupation.trim().slice(0, 120),
      monthlyIncome: form.monthlyIncome.trim().slice(0, 80),
      district: form.district as DistrictName,
      tehsil: form.tehsil as TehsilName,
      village: form.village.trim().slice(0, 120),
      sect: form.sect,
      familyDetails: form.familyDetails.trim().slice(0, 400),
      partnerPreference: form.partnerPreference.trim().slice(0, 600),
      verifiedDate: 'December 2026',
      isNewSubmission: true,
    };

    try {
      const result = await submitRegistration({
        profile: newProfile,
        guardianPhone: normalizedPhone,
        whatsappNumber: normalizedWhatsapp,
        guardianEmail: form.guardianEmail.trim() || undefined,
        photoDataUrl: form.photoDataUrl || undefined,
      });

      onRegisterProfile(newProfile);
      setSubmittedData({
        profile: newProfile,
        guardianPhone: normalizedPhone,
        whatsappNumber: normalizedWhatsapp,
        guardianEmail: form.guardianEmail.trim() || undefined,
        photoDataUrl: form.photoDataUrl || undefined,
        createdAtMs: Date.now(),
        hasPhoto: Boolean(form.photoDataUrl),
        result,
      });
    } catch (err) {
      console.error('Registration submission error:', err);
      setSubmitError(
        'Could not complete registration right now. Please check your internet connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedData) {
    const {
      profile: submittedProfile,
      guardianPhone,
      whatsappNumber,
      guardianEmail,
      photoDataUrl,
      createdAtMs,
      hasPhoto,
    } = submittedData;

    const sessionPreview: SessionSubmittedProfile = {
      profile: submittedProfile,
      guardianPhone,
      whatsappNumber,
      guardianEmail,
      photoDataUrl,
      createdAtMs,
    };

    return (
      <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-6 sm:p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-[#0A2E22]/10 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8 text-[#0A2E22]" />
        </div>
        <p className="font-urdu text-xl text-[#B88B28] mt-4" dir="rtl">
          جزاکم اللہ خیراً — آپ کی رجسٹریشن کامیابی سے موصول ہو گئی ہے، ہماری ٹیم جلد رابطہ کرے گی
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#0A2E22] mt-2 text-balance">
          Registration submitted successfully. Our team will contact you soon.
        </h3>

        <div className="mt-6 max-w-md mx-auto rounded-2xl border border-[#0A2E22]/15 bg-[#FAF9F5] p-5 text-left space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#0A2E22]/10">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#10241C]/60">
              Registration ID
            </span>
            <span className="font-bold text-[#7A1724] tabular-nums">
              {submittedProfile.id}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#10241C]/65">Full Name</span>
            <span className="font-semibold text-[#0A2E22]">
              {submittedProfile.displayName} ({submittedProfile.age} yrs)
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#10241C]/65">Caste / Biradri</span>
            <span className="font-medium text-[#0A2E22]">
              {submittedProfile.caste}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#10241C]/65">Education</span>
            <span className="font-medium text-[#0A2E22] text-right">
              {EDUCATION_LABELS[submittedProfile.education] ||
                submittedProfile.education}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#10241C]/65">Location</span>
            <span className="font-medium text-[#0A2E22] text-right">
              {submittedProfile.village}, {submittedProfile.tehsil},{' '}
              {submittedProfile.district}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#10241C]/65">Contact Number</span>
            <span className="font-medium text-[#0A2E22] tabular-nums">
              {guardianPhone}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#10241C]/65">WhatsApp Number</span>
            <span className="font-medium text-[#0A2E22] tabular-nums">
              {whatsappNumber}
            </span>
          </div>
          {hasPhoto && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#10241C]/65">Private Photo</span>
              <span className="font-medium text-[#0A2E22]">
                Saved privately for admin verification
              </span>
            </div>
          )}
        </div>

        {/* Dedicated Profile Actions: View Profile, Print, Download PDF */}
        <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
          {onViewProfile && (
            <button
              type="button"
              onClick={() => onViewProfile(submittedProfile.id, sessionPreview)}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4 text-[#E8C86E]" />
              <span>View Profile</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (onViewProfile) {
                onViewProfile(submittedProfile.id, sessionPreview, {
                  autoPrint: true,
                });
              } else {
                window.print();
              }
            }}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-[#0A2E22] bg-[#FAF9F5] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#7A1724]" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadProfilePdf(submittedProfile, {
                guardianPhone,
                whatsappNumber,
                guardianEmail,
                photoDataUrl,
                createdAtMs,
                status: 'new',
              })
            }
            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-[#071D15] bg-[#E8C86E] hover:bg-[#D8B45A] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate(submittedProfile.gender === 'bride' ? 'brides' : 'grooms')
            }
            className="min-h-[44px] px-5 text-xs sm:text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            Browse {submittedProfile.gender === 'bride' ? 'Bride' : 'Groom'} Directory
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmittedData(null);
              setSameWhatsappAsPhone(false);
              setPhotoError(null);
              setErrors({});
              setForm(INITIAL_FORM);
            }}
            className="min-h-[44px] px-5 text-xs sm:text-sm font-semibold text-[#7A1724] border border-[#7A1724]/25 hover:bg-[#7A1724]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            Register Another Family Member
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-10 space-y-7 sm:space-y-8"
    >
      {/* Easy Bilingual 3-Step Guide (Urdu + English) */}
      <div className="rounded-2xl bg-[#FAF9F5] border border-[#D8B45A]/45 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-[#0A2E22]/10 pb-2.5">
          <span className="text-xs sm:text-sm font-semibold text-[#0A2E22]">
            Easy 3-Step Registration Guide
          </span>
          <span className="font-urdu text-base sm:text-lg font-semibold text-[#7A1724]" dir="rtl">
            فارم پُر کرنے کا آسان طریقہ کار
          </span>
        </div>
        <div
          dir="rtl"
          className="font-urdu text-sm sm:text-base text-[#10241C]/90 leading-[2.05] space-y-1.5"
        >
          <p>
            <strong className="text-[#0A2E22]">1. پہلا قدم:</strong> دلہن یا دولہا منتخب کریں، نام، ذات (کلک کر کے منتخب کریں یا خود لکھیں)، عمر، قد، تعلیم اور آمدن لکھیں۔
          </p>
          <p>
            <strong className="text-[#0A2E22]">2. دوسرا قدم:</strong> اپنا ضلع (District)، تحصیل اور گاؤں/چک منتخب کریں — اگر گاؤں لسٹ میں نہ ہو تو خود لکھ دیں۔
          </p>
          <p>
            <strong className="text-[#0A2E22]">3. تیسرا قدم:</strong> گھر کی تفصیل، رشتے کی شرائط اور فون/واٹس ایپ نمبر لکھ کر نیچے سبز بٹن پر کلک کریں۔ آپ کا ریکارڈ فوراً محفوظ ہو جائے گا۔
          </p>
        </div>
      </div>

      {/* Gender Toggle */}
      <div>
        <span className="block text-sm font-semibold text-[#0A2E22] mb-3">
          Gender (Registering For) * ·{' '}
          <span className="font-urdu text-base font-normal text-[#7A1724]">
            دلہن یا دولہا منتخب کریں
          </span>
        </span>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <button
            type="button"
            onClick={() => setForm({...form, gender: 'bride'})}
            className={`min-h-[48px] px-4 text-sm sm:text-base font-semibold rounded-xl border transition-all active:scale-[0.98] cursor-pointer ${
              form.gender === 'bride'
                ? 'bg-[#0A2E22] text-[#FAF9F5] border-[#0A2E22]'
                : 'bg-[#FAF9F5] text-[#10241C] border-[#0A2E22]/15 hover:border-[#0A2E22]/40'
            }`}
          >
            Bride (دلہن)
          </button>
          <button
            type="button"
            onClick={() => setForm({...form, gender: 'groom'})}
            className={`min-h-[48px] px-4 text-sm sm:text-base font-semibold rounded-xl border transition-all active:scale-[0.98] cursor-pointer ${
              form.gender === 'groom'
                ? 'bg-[#0A2E22] text-[#FAF9F5] border-[#0A2E22]'
                : 'bg-[#FAF9F5] text-[#10241C] border-[#0A2E22]/15 hover:border-[#0A2E22]/40'
            }`}
          >
            Groom (دولہا)
          </button>
        </div>
      </div>

      {/* Section 1: Candidate Details */}
      <div className="pt-6 border-t border-[#0A2E22]/10">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
            01. Candidate Information
          </h3>
          <span className="font-urdu text-base text-[#7A1724]" dir="rtl">
            امیدوار کی بنیادی معلومات
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor={`${idPrefix}-name`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Full Name *{' '}
              <span className="font-urdu text-sm font-normal text-[#7A1724]">
                (مکمل نام)
              </span>
            </label>
            <input
              id={`${idPrefix}-name`}
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({...form, fullName: e.target.value})}
              placeholder="e.g. Ayesha Bibi or Bilal Ahmad"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-700">{errors.fullName}</p>
            )}
          </div>

          <CasteSelector
            idPrefix={idPrefix}
            value={form.caste}
            onChange={(nextCaste) =>
              setForm((prev) => ({...prev, caste: nextCaste}))
            }
            profiles={profiles}
            error={errors.caste}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${idPrefix}-age`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Age (Years) *{' '}
                <span className="font-urdu text-sm font-normal text-[#7A1724]">
                  (عمر)
                </span>
              </label>
              <input
                id={`${idPrefix}-age`}
                type="number"
                inputMode="numeric"
                min={18}
                max={65}
                value={form.age}
                onChange={(e) => setForm({...form, age: e.target.value})}
                placeholder="24"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22] tabular-nums"
              />
              {errors.age && (
                <p className="mt-1 text-xs text-red-700">{errors.age}</p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-height`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Height *{' '}
                <span className="font-urdu text-sm font-normal text-[#7A1724]">
                  (قد)
                </span>
              </label>
              <input
                id={`${idPrefix}-height`}
                type="text"
                value={form.height}
                onChange={(e) => setForm({...form, height: e.target.value})}
                placeholder={`5'5"`}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
              />
              {errors.height && (
                <p className="mt-1 text-xs text-red-700">{errors.height}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${idPrefix}-marital`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Marital Status *{' '}
                <span className="font-urdu text-sm font-normal text-[#7A1724]">
                  (ازدواجی حیثیت)
                </span>
              </label>
              <select
                id={`${idPrefix}-marital`}
                value={form.maritalStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    maritalStatus: e.target.value as MaritalStatus,
                  })
                }
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
              >
                {MARITAL_STATUS_VALUES.map((status) => (
                  <option key={status} value={status}>
                    {status} ({MARITAL_URDU[status]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-sect`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Sect / Maslak{' '}
                <span className="font-urdu text-sm font-normal text-[#7A1724]">
                  (مسلک)
                </span>
              </label>
              <select
                id={`${idPrefix}-sect`}
                value={form.sect}
                onChange={(e) => setForm({...form, sect: e.target.value})}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
              >
                <option value="Sunni">Sunni</option>
                <option value="Ahl-e-Hadith">Ahl-e-Hadith</option>
                <option value="Shia">Shia</option>
                <option value="Muslim (No Preference)">
                  Muslim (No Preference)
                </option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Education, Occupation & Monthly Income */}
      <div className="pt-6 border-t border-[#0A2E22]/10">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
            02. Education, Occupation &amp; Income
          </h3>
          <span className="font-urdu text-base text-[#7A1724]" dir="rtl">
            تعلیم، پیشہ اور ماہانہ آمدنی
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor={`${idPrefix}-education`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Education *{' '}
              <span className="font-urdu text-sm font-normal text-[#7A1724]">
                (تعلیم منتخب کریں)
              </span>
            </label>
            <select
              id={`${idPrefix}-education`}
              value={form.education}
              onChange={(e) =>
                setForm({
                  ...form,
                  education: e.target.value as EducationLevel,
                })
              }
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            >
              {EDUCATION_VALUES.map((edu) => (
                <option key={edu} value={edu}>
                  {EDUCATION_LABELS[edu]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-edu-details`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Degree / Note (Optional){' '}
              <span className="font-urdu text-sm font-normal text-[#7A1724]">
                (ڈگری کی تفصیل، اختیاری)
              </span>
            </label>
            <input
              id={`${idPrefix}-edu-details`}
              type="text"
              value={form.educationDetails}
              onChange={(e) =>
                setForm({...form, educationDetails: e.target.value})
              }
              placeholder="e.g. BA, B.Sc, Dars-e-Nizami, Hifz, or leave blank"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-occupation`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Occupation *{' '}
              <span className="font-urdu text-sm font-normal text-[#7A1724]">
                (پیشہ / کام کاج)
              </span>
            </label>
            <input
              id={`${idPrefix}-occupation`}
              type="text"
              value={form.occupation}
              onChange={(e) => setForm({...form, occupation: e.target.value})}
              placeholder="e.g. Zamindara, Business, Govt Job, Teacher, Homemaker"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.occupation && (
              <p className="mt-1 text-xs text-red-700">{errors.occupation}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-income`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Monthly Income *{' '}
              <span className="font-urdu text-sm font-normal text-[#7A1724]">
                (ماہانہ آمدنی)
              </span>
            </label>
            <input
              id={`${idPrefix}-income`}
              type="text"
              value={form.monthlyIncome}
              onChange={(e) =>
                setForm({...form, monthlyIncome: e.target.value})
              }
              placeholder="e.g. PKR 60,000 / Land Income / Family Supported"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.monthlyIncome && (
              <p className="mt-1 text-xs text-red-700">
                {errors.monthlyIncome}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Section 3: Smart Punjab Cascading Location (District -> Tehsil -> Village/Chak) */}
      <div className="pt-6 border-t border-[#0A2E22]/10">
        <div className="mb-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
              03. Location (District → Tehsil → Village/Chak)
            </h3>
            <span className="font-urdu text-base text-[#7A1724]" dir="rtl">
              اپنا علاقہ منتخب کریں
            </span>
          </div>
          <p className="font-urdu text-sm text-[#10241C]/80 mt-1" dir="rtl">
            پہلے ضلع منتخب کریں، پھر تحصیل اور پھر گاؤں یا چک کی لسٹ سے چنیں (یا خود لکھیں)۔
          </p>
        </div>
        <LocationSelector
          idPrefix={idPrefix}
          district={form.district}
          tehsil={form.tehsil}
          village={form.village}
          onDistrictChange={(nextDistrict) =>
            setForm((prev) => ({
              ...prev,
              district: nextDistrict,
              tehsil: '',
              village: '',
            }))
          }
          onTehsilChange={(nextTehsil) =>
            setForm((prev) => ({
              ...prev,
              tehsil: nextTehsil,
              village: '',
            }))
          }
          onVillageChange={(nextVillage) =>
            setForm((prev) => ({
              ...prev,
              village: nextVillage,
            }))
          }
          registeredVillages={registeredVillages}
          profiles={profiles}
          errors={{
            district: errors.district,
            tehsil: errors.tehsil,
            village: errors.village,
          }}
        />
      </div>

      {/* Section 4: Family Details, Partner Requirements, Contacts & Private Photo */}
      <div className="pt-6 border-t border-[#0A2E22]/10">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
            04. Family Details, Partner Requirements &amp; Photo
          </h3>
          <span className="font-urdu text-base text-[#7A1724]" dir="rtl">
            خاندانی تفصیل، شرائط اور رابطہ نمبر
          </span>
        </div>
        <div className="space-y-4 sm:space-y-5">
          <div>
            <label
              htmlFor={`${idPrefix}-family`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Family Details *{' '}
              <span className="font-urdu text-sm font-normal text-[#7A1724]">
                (والد کا کام، بہن بھائی، ذاتی گھر یا زمین کی تفصیل)
              </span>
            </label>
            <textarea
              id={`${idPrefix}-family`}
              rows={3}
              value={form.familyDetails}
              onChange={(e) =>
                setForm({...form, familyDetails: e.target.value})
              }
              placeholder="e.g. Father runs dairy & 6 acres land, 2 brothers, 1 married sister, own 10-marla pakka home."
              className="w-full px-3.5 py-3 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.familyDetails && (
              <p className="mt-1 text-xs text-red-700">
                {errors.familyDetails}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-preference`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Partner Requirements *{' '}
              <span className="font-urdu text-sm font-normal text-[#7A1724]">
                (کیسا رشتہ چاہیے؟ عمر، تعلیم، علاقہ یا ذات کی ترجیح)
              </span>
            </label>
            <textarea
              id={`${idPrefix}-preference`}
              rows={2}
              value={form.partnerPreference}
              onChange={(e) =>
                setForm({...form, partnerPreference: e.target.value})
              }
              placeholder="Describe preferred caste, age, area, education, or simple Nikah preference..."
              className="w-full px-3.5 py-3 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.partnerPreference && (
              <p className="mt-1 text-xs text-red-700">
                {errors.partnerPreference}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            <div>
              <label
                htmlFor={`${idPrefix}-phone`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Contact Number *{' '}
                <span className="font-urdu text-sm font-normal text-[#7A1724]">
                  (فون نمبر · خفیہ)
                </span>
              </label>
              <input
                id={`${idPrefix}-phone`}
                type="tel"
                inputMode="tel"
                value={form.guardianPhone}
                onChange={(e) => {
                  const nextPhone = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    guardianPhone: nextPhone,
                    whatsappNumber: sameWhatsappAsPhone
                      ? nextPhone
                      : prev.whatsappNumber,
                  }));
                }}
                placeholder="03XX-XXXXXXX"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22] tabular-nums"
              />
              {errors.guardianPhone && (
                <p className="mt-1 text-xs text-red-700">
                  {errors.guardianPhone}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor={`${idPrefix}-whatsapp`}
                  className="block text-xs font-semibold text-[#0A2E22]"
                >
                  WhatsApp *{' '}
                  <span className="font-urdu text-sm font-normal text-[#7A1724]">
                    (واٹس ایپ)
                  </span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7A1724] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={sameWhatsappAsPhone}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSameWhatsappAsPhone(checked);
                      if (checked) {
                        setForm((prev) => ({
                          ...prev,
                          whatsappNumber: prev.guardianPhone,
                        }));
                      }
                    }}
                    className="h-3.5 w-3.5 accent-[#7A1724]"
                  />
                  <span>Same as Phone</span>
                </label>
              </div>
              <input
                id={`${idPrefix}-whatsapp`}
                type="tel"
                inputMode="tel"
                value={form.whatsappNumber}
                onChange={(e) => {
                  const nextWa = e.target.value;
                  setSameWhatsappAsPhone(false);
                  setForm((prev) => ({...prev, whatsappNumber: nextWa}));
                }}
                placeholder="03XX-XXXXXXX"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22] tabular-nums"
              />
              {errors.whatsappNumber && (
                <p className="mt-1 text-xs text-red-700">
                  {errors.whatsappNumber}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-email`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Email (Optional){' '}
                <span className="font-urdu text-sm font-normal text-[#7A1724]">
                  (ای میل، اختیاری)
                </span>
              </label>
              <input
                id={`${idPrefix}-email`}
                type="email"
                inputMode="email"
                value={form.guardianEmail}
                onChange={(e) =>
                  setForm({...form, guardianEmail: e.target.value})
                }
                placeholder="family@example.com"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
              />
              {errors.guardianEmail && (
                <p className="mt-1 text-xs text-red-700">
                  {errors.guardianEmail}
                </p>
              )}
            </div>
          </div>

          {/* Photo Upload (Private — Strictly for Admin Review & Email Only) */}
          <div className="rounded-xl border border-[#0A2E22]/15 bg-[#FAF9F5] p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <label
                  htmlFor={`${idPrefix}-photo`}
                  className="block text-xs sm:text-sm font-semibold text-[#0A2E22]"
                >
                  Photo Upload (Optional · Private){' '}
                  <span className="font-urdu text-sm font-normal text-[#7A1724]">
                    · تصویر اپ لوڈ کریں (اختیاری)
                  </span>
                </label>
                <p className="text-xs text-[#10241C]/65 mt-1">
                  Photos stay strictly confidential (صرف ایڈمن کی تصدیق کے لیے، ویب سائٹ پر ظاہر نہیں ہوگی).
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {form.photoDataUrl ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={form.photoDataUrl}
                      alt="Uploaded candidate preview"
                      className="w-14 h-14 rounded-xl object-cover border border-[#0A2E22]/20 bg-white"
                    />
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor={`${idPrefix}-photo`}
                        className="text-xs font-semibold text-[#0A2E22] hover:underline cursor-pointer"
                      >
                        Change Photo
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({...prev, photoDataUrl: ''}));
                          setPhotoError(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#7A1724] hover:underline cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor={`${idPrefix}-photo`}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0A2E22] bg-white border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl transition-colors cursor-pointer ${
                      photoBusy ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    {photoBusy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Preparing...
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4 text-[#7A1724]" />
                        Upload Photo
                      </>
                    )}
                  </label>
                )}
                <input
                  id={`${idPrefix}-photo`}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handlePhotoSelect}
                  className="sr-only"
                />
              </div>
            </div>

            {photoError && (
              <p className="mt-2 text-xs text-red-700">{photoError}</p>
            )}
          </div>
        </div>
      </div>

      {/* Consent & Submit */}
      <div className="pt-6 border-t border-[#0A2E22]/10 space-y-5">
        <label
          htmlFor={`${idPrefix}-consent`}
          className="flex items-start gap-3 cursor-pointer py-1"
        >
          <input
            id={`${idPrefix}-consent`}
            type="checkbox"
            checked={form.consent}
            onChange={(e) => setForm({...form, consent: e.target.checked})}
            className="mt-0.5 h-5 w-5 accent-[#0A2E22] shrink-0"
          />
          <span className="text-xs sm:text-sm text-[#10241C]/80 leading-relaxed space-y-1">
            <span className="block">
              I confirm that all particulars provided above are truthful, submitted with parent/guardian consent, and authorize Sufi Marriage Bureau to verify and introduce compatible proposals confidentially.
            </span>
            <span className="block font-urdu text-sm text-[#0A2E22]" dir="rtl">
              میں تصدیق کرتا/کرتی ہوں کہ تمام معلومات درست ہیں اور والدین/سرپرست کی اجازت سے دی جا رہی ہیں۔
            </span>
          </span>
        </label>
        {errors.consent && (
          <p className="text-xs text-red-700">{errors.consent}</p>
        )}

        {Object.keys(errors).length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-700/25 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              براہ کرم اوپر سرخ رنگ میں دکھائے گئے ضروری خانے مکمل کریں · Please fill in all highlighted required fields above.
            </span>
          </div>
        )}

        {submitError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-700/25 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#10241C]/65">
            <ShieldCheck className="w-4 h-4 text-[#0A2E22] shrink-0" />
            <span>Private numbers &amp; photos are never published online.</span>
          </div>
          <button
            type="submit"
            disabled={isSubmitting || photoBusy}
            className="w-full sm:w-auto min-h-[50px] px-8 inline-flex items-center justify-center gap-2 text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] disabled:opacity-60 active:scale-[0.98] rounded-xl transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting Registration...
              </>
            ) : (
              <>
                <span className="font-urdu text-lg leading-none pt-1 text-[#E8C86E]">
                  فارم جمع کروائیں
                </span>
                <span aria-hidden="true" className="text-[#E8C86E]/70">
                  ·
                </span>
                <span>Submit Registration</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
