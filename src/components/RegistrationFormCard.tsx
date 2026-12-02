import React, {useState} from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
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
  submitRegistration,
} from '../services/registrationService';
import {LocationSelector} from './LocationSelector';
import {compressCandidatePhoto} from '../utils/imageCompression';

interface RegistrationFormCardProps {
  profiles?: MatrimonialProfile[];
  registeredVillages?: VillageEntry[];
  onRegisterProfile: (profile: MatrimonialProfile) => void;
  onNavigate: (page: PageId) => void;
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

export function RegistrationFormCard({
  profiles = [],
  registeredVillages = [],
  onRegisterProfile,
  onNavigate,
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
      nextErrors.fullName =
        'Please enter full name (at least 2 characters).';
    }
    if (!form.caste.trim()) {
      nextErrors.caste = 'Please enter caste / biradri.';
    }
    const ageNum = Number(form.age);
    if (!form.age || Number.isNaN(ageNum) || ageNum < 18 || ageNum > 65) {
      nextErrors.age = 'Enter a valid age between 18 and 65.';
    }
    if (!form.height.trim()) {
      nextErrors.height = "Enter height (e.g. 5'5\" or 5 ft 4 in).";
    }
    if (!form.occupation.trim()) {
      nextErrors.occupation = 'Enter current occupation or homemaker status.';
    }
    if (!form.monthlyIncome.trim()) {
      nextErrors.monthlyIncome =
        'Enter monthly income (e.g. PKR 60,000 or Family Supported).';
    }
    if (!form.district) {
      nextErrors.district = 'Please select District.';
    }
    if (!form.tehsil) {
      nextErrors.tehsil = 'Please select Tehsil / City.';
    }
    if (!form.village.trim()) {
      nextErrors.village = 'Select a village or enter manually.';
    }
    if (form.familyDetails.trim().length < 2) {
      nextErrors.familyDetails =
        'Enter brief family details (parents, siblings, house/land).';
    }
    if (form.partnerPreference.trim().length < 2) {
      nextErrors.partnerPreference =
        'Describe partner requirements (at least 2 characters).';
    }
    const normalizedPhone = form.guardianPhone.replace(/\s+/g, ' ').trim();
    const cleanPhone = normalizedPhone.replace(/[\s-]/g, '');
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (
      !/^(\+92|0092|0)?[0-9\s-]{9,18}$/.test(normalizedPhone) ||
      digitsOnly.length < 10 ||
      digitsOnly.length > 14 ||
      normalizedPhone.length > 20
    ) {
      nextErrors.guardianPhone =
        'Enter a valid Contact Number (e.g. 0341-6313726).';
    }
    const normalizedWa = form.whatsappNumber.replace(/\s+/g, ' ').trim();
    const cleanWa = normalizedWa.replace(/[\s-]/g, '');
    const waDigitsOnly = cleanWa.replace(/\D/g, '');
    if (
      !/^(\+92|0092|0)?[0-9\s-]{9,18}$/.test(normalizedWa) ||
      waDigitsOnly.length < 10 ||
      waDigitsOnly.length > 14 ||
      normalizedWa.length > 20
    ) {
      nextErrors.whatsappNumber =
        'Enter a valid WhatsApp Number (e.g. 0308-8402832).';
    }
    if (
      form.guardianEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guardianEmail.trim())
    ) {
      nextErrors.guardianEmail =
        'Enter a valid email address or leave this field blank.';
    }
    if (!form.consent) {
      nextErrors.consent =
        'Please confirm guardian approval and privacy consent.';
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
    const normalizedPhone = form.guardianPhone
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 20);
    const normalizedWhatsapp = form.whatsappNumber
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 20);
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
      hasPhoto,
    } = submittedData;

    return (
      <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-6 sm:p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-[#0A2E22]/10 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8 text-[#0A2E22]" />
        </div>
        <p className="font-urdu text-xl text-[#B88B28] mt-4">
          جزاکم اللہ خیراً — آپ کی رجسٹریشن کامیابی سے موصول ہو گئی ہے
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

        <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate(submittedProfile.gender === 'bride' ? 'brides' : 'grooms')
            }
            className="min-h-[46px] px-6 text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            View {submittedProfile.gender === 'bride' ? 'Bride' : 'Groom'} Directory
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
            className="min-h-[46px] px-6 text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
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
      {/* Gender Toggle */}
      <div>
        <span className="block text-sm font-semibold text-[#0A2E22] mb-3">
          Gender (Registering Profile For) *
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
        <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mb-4">
          01. Candidate Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor={`${idPrefix}-name`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Full Name *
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

          <div>
            <label
              htmlFor={`${idPrefix}-caste`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Caste / Biradri *
            </label>
            <input
              id={`${idPrefix}-caste`}
              type="text"
              value={form.caste}
              onChange={(e) => setForm({...form, caste: e.target.value})}
              placeholder="e.g. Arain, Jutt, Rajput, Gujjar, Malik, Syed"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.caste && (
              <p className="mt-1 text-xs text-red-700">{errors.caste}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${idPrefix}-age`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Age (Years) *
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
                Height *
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
                Marital Status *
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
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-sect`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Sect / Maslak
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
        <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mb-4">
          02. Education, Occupation &amp; Income
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor={`${idPrefix}-education`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Education *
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
              Subject / Degree Note (Optional)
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
              Occupation *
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
              Monthly Income *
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
          <h3 className="font-display text-2xl font-semibold text-[#0A2E22]">
            03. Location in Punjab (District → Tehsil → Village/Chak)
          </h3>
          <p className="text-xs text-[#10241C]/65 mt-1">
            Search any Punjab District first, then pick your Tehsil, then search suggested villages or type your village/chak manually to save it for future matches.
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
        <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mb-4">
          04. Family Details, Partner Requirements &amp; Photo
        </h3>
        <div className="space-y-4 sm:space-y-5">
          <div>
            <label
              htmlFor={`${idPrefix}-family`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Family Details (Father’s Work, Brothers/Sisters, Own Home / Land) *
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
              Partner Requirements *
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
                Contact Number (Private) *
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
                  WhatsApp Number (Private) *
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
                  <span>Same as Contact</span>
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
                Email (Optional, Private)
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
                  Photo Upload (Optional · Private for Matchmaker Verification Only)
                </label>
                <p className="text-xs text-[#10241C]/65 mt-1">
                  Photos are strictly confidential—never published publicly on the website. JPG, PNG, or WEBP accepted.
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
          <span className="text-xs sm:text-sm text-[#10241C]/80 leading-relaxed">
            I confirm that all particulars provided above are truthful, submitted with parent/guardian consent, and authorize Sufi Marriage Bureau to verify and introduce compatible proposals confidentially.
          </span>
        </label>
        {errors.consent && (
          <p className="text-xs text-red-700">{errors.consent}</p>
        )}

        {Object.keys(errors).length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-700/25 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              Please fill in all highlighted required fields above before submitting your registration.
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
              'Submit Registration'
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
