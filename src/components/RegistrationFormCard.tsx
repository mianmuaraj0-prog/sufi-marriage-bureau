import React, {useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import {MatrimonialProfile, PageId, ProfileGender} from '../types/marriage';
import {
  BUREAU_PHONE_DISPLAY,
  CITY_OPTIONS,
  EDUCATION_OPTIONS,
  PROFESSION_OPTIONS,
  buildWhatsAppUrl,
} from '../data/profiles';
import {NOTIFICATION_EMAIL} from '../firebase';
import {
  SubmitRegistrationResult,
  submitRegistration,
} from '../services/registrationService';

interface RegistrationFormCardProps {
  onRegisterProfile: (profile: MatrimonialProfile) => void;
  onNavigate: (page: PageId) => void;
  idPrefix?: string;
}

interface FormState {
  gender: ProfileGender;
  fullName: string;
  age: string;
  height: string;
  maritalStatus: 'Single' | 'Divorced' | 'Widowed';
  city: string;
  area: string;
  education: string;
  educationCategory: MatrimonialProfile['educationCategory'];
  profession: string;
  professionCategory: MatrimonialProfile['professionCategory'];
  caste: string;
  sect: string;
  fatherOccupation: string;
  siblings: string;
  residence: string;
  partnerPreference: string;
  guardianPhone: string;
  guardianEmail: string;
  consent: boolean;
}

const INITIAL_FORM: FormState = {
  gender: 'bride',
  fullName: '',
  age: '',
  height: '',
  maritalStatus: 'Single',
  city: 'Lahore',
  area: '',
  education: '',
  educationCategory: 'Masters / MS',
  profession: '',
  professionCategory: 'Doctor / Medical',
  caste: '',
  sect: 'Sunni',
  fatherOccupation: '',
  siblings: '',
  residence: '',
  partnerPreference: '',
  guardianPhone: '',
  guardianEmail: '',
  consent: false,
};

export function RegistrationFormCard({
  onRegisterProfile,
  onNavigate,
  idPrefix = 'reg',
}: RegistrationFormCardProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<{
    profile: MatrimonialProfile;
    guardianPhone: string;
    guardianEmail: string;
    result: SubmitRegistrationResult;
  } | null>(null);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter candidate name (at least 2 characters).';
    }
    const ageNum = Number(form.age);
    if (!form.age || Number.isNaN(ageNum) || ageNum < 18 || ageNum > 65) {
      nextErrors.age = 'Enter a valid age between 18 and 65.';
    }
    if (!form.height.trim()) nextErrors.height = 'Enter height (e.g. 5\'5").';
    if (!form.area.trim()) nextErrors.area = 'Enter locality or sector.';
    if (!form.education.trim()) nextErrors.education = 'Enter qualification degree.';
    if (!form.profession.trim()) nextErrors.profession = 'Enter profession or status.';
    if (!form.caste.trim()) nextErrors.caste = 'Enter caste / biradri.';
    if (!form.fatherOccupation.trim()) {
      nextErrors.fatherOccupation = 'Enter father’s occupation.';
    }
    if (form.partnerPreference.trim().length < 5) {
      nextErrors.partnerPreference =
        'Describe desired partner expectations (at least 5 characters).';
    }
    const cleanPhone = form.guardianPhone.replace(/[\s-]/g, '');
    if (!/^(\+92|0)?3\d{9}$/.test(cleanPhone)) {
      nextErrors.guardianPhone =
        'Enter a valid Pakistani mobile number (e.g. 0341-6313726).';
    }
    if (
      form.guardianEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guardianEmail.trim())
    ) {
      nextErrors.guardianEmail = 'Enter a valid email address or leave blank.';
    }
    if (!form.consent) {
      nextErrors.consent = 'Please confirm guardian approval and privacy consent.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const codePrefix = form.gender === 'bride' ? 'SMB-B' : 'SMB-G';
    const uniqueDigits = `${Math.floor(300 + Math.random() * 699)}${String(Date.now()).slice(-2)}`;
    const newProfile: MatrimonialProfile = {
      id: `${codePrefix}${uniqueDigits}`,
      gender: form.gender,
      displayName: form.fullName.trim().slice(0, 80),
      age: Number(form.age),
      height: form.height.trim().slice(0, 20),
      city: form.city,
      area: form.area.trim().slice(0, 80),
      maritalStatus: form.maritalStatus,
      education: form.education.trim().slice(0, 120),
      educationCategory: form.educationCategory,
      profession: form.profession.trim().slice(0, 120),
      professionCategory: form.professionCategory,
      caste: form.caste.trim().slice(0, 50),
      sect: form.sect,
      fatherOccupation: form.fatherOccupation.trim().slice(0, 120),
      siblings:
        form.siblings.trim().slice(0, 120) || 'Shared upon guardian introduction',
      residence:
        form.residence.trim().slice(0, 140) ||
        `${form.area.trim()}, ${form.city}`,
      partnerPreference: form.partnerPreference.trim().slice(0, 600),
      verifiedDate: 'December 2026',
      isNewSubmission: true,
    };

    try {
      const result = await submitRegistration({
        profile: newProfile,
        guardianPhone: form.guardianPhone.trim(),
        guardianEmail: form.guardianEmail.trim() || undefined,
      });

      onRegisterProfile(newProfile);
      setSubmittedData({
        profile: newProfile,
        guardianPhone: form.guardianPhone.trim(),
        guardianEmail: form.guardianEmail.trim(),
        result,
      });
    } catch (err) {
      console.error('Registration submission error:', err);
      setSubmitError(
        'Could not complete registration right now. Please try again or contact 0341-6313726 on WhatsApp.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedData) {
    const {profile: submittedProfile, guardianPhone, guardianEmail, result} =
      submittedData;
    const whatsappMessage = `Assalam-o-Alaikum Sufi Marriage Bureau, I have registered Profile ${submittedProfile.id} (${submittedProfile.gender.toUpperCase()}):
Name: ${submittedProfile.displayName}
Age: ${submittedProfile.age} | Height: ${submittedProfile.height}
Marital Status: ${submittedProfile.maritalStatus}
City: ${submittedProfile.city} (${submittedProfile.area})
Education: ${submittedProfile.education}
Profession: ${submittedProfile.profession}
Caste/Sect: ${submittedProfile.caste} (${submittedProfile.sect})
Father Occupation: ${submittedProfile.fatherOccupation}
Guardian Contact: ${guardianPhone}${guardianEmail ? `\nGuardian Email: ${guardianEmail}` : ''}`;

    const mailtoHref = `mailto:${NOTIFICATION_EMAIL}?subject=${encodeURIComponent(
      `New ${submittedProfile.gender === 'bride' ? 'Bride' : 'Groom'} Registration: ${submittedProfile.id} — ${submittedProfile.displayName}`
    )}&body=${encodeURIComponent(whatsappMessage)}`;

    return (
      <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-6 sm:p-12 text-center">
        <CheckCircle2 className="w-12 h-12 text-[#0A2E22] mx-auto" />
        <p className="font-urdu text-xl text-[#B88B28] mt-4">
          جزاکم اللہ خیراً — آپ کی رجسٹریشن موصول ہو گئی ہے
        </p>
        <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-2">
          Profile Registered Successfully
        </h3>
        <p className="mt-3 text-base text-[#10241C]/75 max-w-xl mx-auto leading-relaxed">
          Your reference dossier code is{' '}
          <span className="font-semibold text-[#0A2E22] tabular-nums">
            {submittedProfile.id}
          </span>
          . Your submission has been saved in our bureau records and queued for{' '}
          <strong className="text-[#0A2E22]">{NOTIFICATION_EMAIL}</strong>.
        </p>

        <div className="mt-5 max-w-xl mx-auto rounded-xl border border-[#0A2E22]/12 bg-[#FAF9F5] px-4 py-3 text-xs sm:text-sm text-[#10241C]/80 flex items-center justify-center gap-2">
          <Mail className="w-4 h-4 text-[#7A1724] shrink-0" />
          {result.emailDelivered ? (
            <span>
              Copy sent automatically to{' '}
              <strong className="text-[#0A2E22]">{NOTIFICATION_EMAIL}</strong>.
            </span>
          ) : (
            <span>
              Saved in our Admin Dashboard. Send your dossier directly on WhatsApp or email copy to{' '}
              <strong className="text-[#0A2E22]">{NOTIFICATION_EMAIL}</strong> below.
            </span>
          )}
        </div>

        <div className="mt-7 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
          <a
            href={buildWhatsAppUrl(whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all"
          >
            <MessageCircle className="w-4 h-4 text-[#D8B45A]" />
            Send Dossier to WhatsApp ({BUREAU_PHONE_DISPLAY})
          </a>
          {!result.emailDelivered && (
            <a
              href={mailtoHref}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 text-sm sm:text-base font-semibold text-[#7A1724] border border-[#7A1724]/30 hover:bg-[#7A1724]/5 active:scale-[0.98] rounded-xl transition-all"
            >
              <Mail className="w-4 h-4" />
              Send Email Copy
            </a>
          )}
          <button
            type="button"
            onClick={() =>
              onNavigate(submittedProfile.gender === 'bride' ? 'brides' : 'grooms')
            }
            className="min-h-[48px] px-6 text-sm sm:text-base font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            View {submittedProfile.gender === 'bride' ? 'Bride' : 'Groom'} Directory
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmittedData(null);
            setForm(INITIAL_FORM);
          }}
          className="mt-6 min-h-[44px] px-4 text-sm font-medium text-[#10241C]/65 hover:text-[#0A2E22] underline cursor-pointer"
        >
          Register Another Family Member
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-[#0A2E22]/15 rounded-2xl p-5 sm:p-10 space-y-7 sm:space-y-8"
    >
      {/* Profile For Toggle */}
      <div>
        <span className="block text-sm font-semibold text-[#0A2E22] mb-3">
          Registering Profile For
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

      {/* Section 1: Candidate Basics */}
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
              Candidate Name / Initials *
            </label>
            <input
              id={`${idPrefix}-name`}
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({...form, fullName: e.target.value})}
              placeholder="e.g. Ayesha S. or Hamza Tariq"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-700">{errors.fullName}</p>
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
                placeholder="25"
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

          <div>
            <label
              htmlFor={`${idPrefix}-marital`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Marital Status
            </label>
            <select
              id={`${idPrefix}-marital`}
              value={form.maritalStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  maritalStatus: e.target.value as FormState['maritalStatus'],
                })
              }
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            >
              <option value="Single">Single</option>
              <option value="Divorced">Divorced</option>
              <option value="Widowed">Widowed</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${idPrefix}-city`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                City *
              </label>
              <select
                id={`${idPrefix}-city`}
                value={form.city}
                onChange={(e) => setForm({...form, city: e.target.value})}
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
              >
                {CITY_OPTIONS.filter((c) => c !== 'All Cities').map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-area`}
                className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
              >
                Locality / Sector *
              </label>
              <input
                id={`${idPrefix}-area`}
                type="text"
                value={form.area}
                onChange={(e) => setForm({...form, area: e.target.value})}
                placeholder="e.g. DHA Phase 5"
                className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
              />
              {errors.area && (
                <p className="mt-1 text-xs text-red-700">{errors.area}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Education & Profession */}
      <div className="pt-6 border-t border-[#0A2E22]/10">
        <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mb-4">
          02. Education & Career
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor={`${idPrefix}-edu-cat`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Education Level
            </label>
            <select
              id={`${idPrefix}-edu-cat`}
              value={form.educationCategory}
              onChange={(e) =>
                setForm({
                  ...form,
                  educationCategory:
                    e.target.value as MatrimonialProfile['educationCategory'],
                })
              }
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            >
              {EDUCATION_OPTIONS.filter((e) => e !== 'All Education').map(
                (edu) => (
                  <option key={edu} value={edu}>
                    {edu}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-edu`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Exact Degree / Institution *
            </label>
            <input
              id={`${idPrefix}-edu`}
              type="text"
              value={form.education}
              onChange={(e) => setForm({...form, education: e.target.value})}
              placeholder="e.g. MBBS (KEMU) or MBA (LUMS)"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.education && (
              <p className="mt-1 text-xs text-red-700">{errors.education}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-prof-cat`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Profession Field
            </label>
            <select
              id={`${idPrefix}-prof-cat`}
              value={form.professionCategory}
              onChange={(e) =>
                setForm({
                  ...form,
                  professionCategory:
                    e.target.value as MatrimonialProfile['professionCategory'],
                })
              }
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            >
              {PROFESSION_OPTIONS.filter((p) => p !== 'All Professions').map(
                (prof) => (
                  <option key={prof} value={prof}>
                    {prof}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-prof`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Current Role / Profession *
            </label>
            <input
              id={`${idPrefix}-prof`}
              type="text"
              value={form.profession}
              onChange={(e) => setForm({...form, profession: e.target.value})}
              placeholder="e.g. Medical Officer / Software Architect"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.profession && (
              <p className="mt-1 text-xs text-red-700">{errors.profession}</p>
            )}
          </div>
        </div>
      </div>

      {/* Section 3: Family Background & Contact */}
      <div className="pt-6 border-t border-[#0A2E22]/10">
        <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mb-4">
          03. Family Details & Guardian Contact
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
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
              placeholder="e.g. Syed, Arain, Sheikh, Rajput"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.caste && (
              <p className="mt-1 text-xs text-red-700">{errors.caste}</p>
            )}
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

          <div>
            <label
              htmlFor={`${idPrefix}-father`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Father’s Occupation *
            </label>
            <input
              id={`${idPrefix}-father`}
              type="text"
              value={form.fatherOccupation}
              onChange={(e) =>
                setForm({...form, fatherOccupation: e.target.value})
              }
              placeholder="e.g. Business Owner / Retired Govt Officer"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.fatherOccupation && (
              <p className="mt-1 text-xs text-red-700">
                {errors.fatherOccupation}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-phone`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Guardian Mobile / WhatsApp (Private) *
            </label>
            <input
              id={`${idPrefix}-phone`}
              type="tel"
              inputMode="tel"
              value={form.guardianPhone}
              onChange={(e) =>
                setForm({...form, guardianPhone: e.target.value})
              }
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
            <label
              htmlFor={`${idPrefix}-email`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Guardian Email (Optional, Private)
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

          <div>
            <label
              htmlFor={`${idPrefix}-siblings`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Siblings Summary
            </label>
            <input
              id={`${idPrefix}-siblings`}
              type="text"
              value={form.siblings}
              onChange={(e) => setForm({...form, siblings: e.target.value})}
              placeholder="e.g. 1 Brother, 2 Sisters"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-residence`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Residence Details
            </label>
            <input
              id={`${idPrefix}-residence`}
              type="text"
              value={form.residence}
              onChange={(e) => setForm({...form, residence: e.target.value})}
              placeholder="e.g. Own 1-Kanal Residence, Gulberg"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
          </div>
        </div>

        <div className="mt-4 sm:mt-5">
          <label
            htmlFor={`${idPrefix}-preference`}
            className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
          >
            Partner & Family Expectations *
          </label>
          <textarea
            id={`${idPrefix}-preference`}
            rows={3}
            value={form.partnerPreference}
            onChange={(e) =>
              setForm({...form, partnerPreference: e.target.value})
            }
            placeholder="Describe preferred age range, education, city, and family values..."
            className="w-full px-3.5 py-3 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
          />
          {errors.partnerPreference && (
            <p className="mt-1 text-xs text-red-700">
              {errors.partnerPreference}
            </p>
          )}
        </div>
      </div>

      {/* Consent & Submit */}
      <div className="pt-6 border-t border-[#0A2E22]/10 space-y-5">
        <label className="flex items-start gap-3 cursor-pointer py-1">
          <input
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

        {submitError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-700/25 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#10241C]/65">
            <ShieldCheck className="w-4 h-4 text-[#0A2E22] shrink-0" />
            <span>Private numbers are never published online.</span>
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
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
