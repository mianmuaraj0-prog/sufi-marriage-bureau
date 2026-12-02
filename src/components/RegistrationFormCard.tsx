import React, {useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  DistrictName,
  EducationLevel,
  MatrimonialProfile,
  PageId,
  ProfileGender,
  TehsilName,
} from '../types/marriage';
import {
  BUREAU_CONTACTS,
  DISTRICT_DEFAULT_TEHSIL,
  DISTRICT_VALUES,
  EDUCATION_VALUES,
  TEHSIL_VALUES,
  buildWhatsAppUrlFor,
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
  caste: string;
  age: string;
  height: string;
  maritalStatus: 'Single' | 'Divorced' | 'Widowed';
  education: EducationLevel;
  educationDetails: string;
  occupation: string;
  monthlyIncome: string;
  district: DistrictName;
  tehsil: TehsilName;
  village: string;
  sect: string;
  familyDetails: string;
  partnerPreference: string;
  guardianPhone: string;
  guardianEmail: string;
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
  district: 'Faisalabad',
  tehsil: 'Khurrianwala',
  village: '',
  sect: 'Sunni',
  familyDetails: '',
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

  const handleDistrictChange = (nextDistrict: DistrictName) => {
    setForm((prev) => ({
      ...prev,
      district: nextDistrict,
      tehsil: DISTRICT_DEFAULT_TEHSIL[nextDistrict],
    }));
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (form.fullName.trim().length < 2) {
      nextErrors.fullName =
        'Please enter candidate name (at least 2 characters).';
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
    if (!form.village.trim()) {
      nextErrors.village = 'Enter Village / Chak Name or Mohalla.';
    }
    if (form.familyDetails.trim().length < 2) {
      nextErrors.familyDetails =
        'Enter brief family details (parents, siblings, house/land).';
    }
    if (form.partnerPreference.trim().length < 2) {
      nextErrors.partnerPreference =
        'Describe desired partner expectations (at least 2 characters).';
    }
    const cleanPhone = form.guardianPhone.trim().replace(/[\s-]/g, '');
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    if (
      !/^(\+92|0092|0)?[0-9\s-]{9,18}$/.test(form.guardianPhone.trim()) ||
      digitsOnly.length < 10 ||
      digitsOnly.length > 14
    ) {
      nextErrors.guardianPhone =
        'Enter a valid Pakistani mobile number (e.g. 0341-6313726).';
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
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !validate()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const codePrefix = form.gender === 'bride' ? 'SMB-B' : 'SMB-G';
    const uniqueDigits = `${Math.floor(300 + Math.random() * 699)}${String(Date.now()).slice(-2)}`;
    const normalizedPhone = form.guardianPhone.trim().slice(0, 20);
    const trimmedEduDetails = form.educationDetails.trim().slice(0, 120);

    const newProfile: MatrimonialProfile = {
      id: `${codePrefix}${uniqueDigits}`,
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
      district: form.district,
      tehsil: form.tehsil,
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
        guardianEmail: form.guardianEmail.trim() || undefined,
      });

      onRegisterProfile(newProfile);
      setSubmittedData({
        profile: newProfile,
        guardianPhone: normalizedPhone,
        guardianEmail: form.guardianEmail.trim(),
        result,
      });
    } catch (err) {
      console.error('Registration submission error:', err);
      setSubmitError(
        'Could not complete registration right now. Please check your internet connection and try again, or send details on WhatsApp to 0341-6313726 or 0308-8402832.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedData) {
    const {
      profile: submittedProfile,
      guardianPhone,
      guardianEmail,
      result,
    } = submittedData;
    const dossierSummary = `Assalam-o-Alaikum Sufi Marriage Bureau, I have registered Profile ${submittedProfile.id} (${submittedProfile.gender === 'bride' ? 'BRIDE' : 'GROOM'}):
Name: ${submittedProfile.displayName}
Caste / Sect: ${submittedProfile.caste} (${submittedProfile.sect})
Age: ${submittedProfile.age} | Height: ${submittedProfile.height}
Marital Status: ${submittedProfile.maritalStatus}
Education: ${submittedProfile.education}${submittedProfile.educationDetails ? ` (${submittedProfile.educationDetails})` : ''}
Occupation: ${submittedProfile.occupation}
Monthly Income: ${submittedProfile.monthlyIncome}
District: ${submittedProfile.district}
Tehsil / City: ${submittedProfile.tehsil}
Village / Chak: ${submittedProfile.village}
Family Details: ${submittedProfile.familyDetails}
Expectations: ${submittedProfile.partnerPreference}
Guardian Contact: ${guardianPhone}${guardianEmail ? `\nGuardian Email: ${guardianEmail}` : ''}`;

    const mailtoHref = `mailto:${NOTIFICATION_EMAIL}?subject=${encodeURIComponent(
      `New ${submittedProfile.gender === 'bride' ? 'Bride' : 'Groom'} Registration: ${submittedProfile.id} — ${submittedProfile.displayName}`
    )}&body=${encodeURIComponent(dossierSummary)}`;

    return (
      <div className="bg-white border border-[#0A2E22]/15 rounded-2xl p-6 sm:p-10 text-center">
        <CheckCircle2 className="w-12 h-12 text-[#0A2E22] mx-auto" />
        <p className="font-urdu text-xl text-[#B88B28] mt-4">
          جزاکم اللہ خیراً — آپ کی رجسٹریشن کامیابی سے محفوظ ہو گئی ہے
        </p>
        <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-2">
          Profile Registered Successfully
        </h3>
        <p className="mt-3 text-base text-[#10241C]/75 max-w-xl mx-auto leading-relaxed">
          Your reference dossier code is{' '}
          <span className="font-semibold text-[#0A2E22] tabular-nums">
            {submittedProfile.id}
          </span>
          . Your complete form has been saved in our database and is visible in the Admin Dashboard.
        </p>

        <div className="mt-5 max-w-xl mx-auto rounded-xl border border-[#0A2E22]/12 bg-[#FAF9F5] px-4 py-3 text-xs sm:text-sm text-[#10241C]/80 flex items-center justify-center gap-2">
          <Mail className="w-4 h-4 text-[#7A1724] shrink-0" />
          {result.emailDelivered ? (
            <span>
              A copy has been sent to{' '}
              <strong className="text-[#0A2E22]">{NOTIFICATION_EMAIL}</strong>.
            </span>
          ) : (
            <span>
              Saved securely in database. Send a copy directly to our WhatsApp numbers or email{' '}
              <strong className="text-[#0A2E22]">{NOTIFICATION_EMAIL}</strong> below:
            </span>
          )}
        </div>

        {/* Dual WhatsApp Buttons for 0341-6313726 and 0308-8402832 */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
          {BUREAU_CONTACTS.map((contact) => (
            <a
              key={contact.id}
              href={buildWhatsAppUrlFor(contact.whatsappDigits, dossierSummary)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all tabular-nums"
            >
              <MessageCircle className="w-4 h-4 text-[#D8B45A] shrink-0" />
              Send WhatsApp ({contact.display})
            </a>
          ))}
        </div>

        <div className="mt-4 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
          {!result.emailDelivered && (
            <a
              href={mailtoHref}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-[#7A1724] border border-[#7A1724]/30 hover:bg-[#7A1724]/5 active:scale-[0.98] rounded-xl transition-all"
            >
              <Mail className="w-4 h-4" />
              Email Copy to {NOTIFICATION_EMAIL}
            </a>
          )}
          <button
            type="button"
            onClick={() =>
              onNavigate(submittedProfile.gender === 'bride' ? 'brides' : 'grooms')
            }
            className="min-h-[46px] px-6 text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            View {submittedProfile.gender === 'bride' ? 'Bride' : 'Groom'} Directory
          </button>
        </div>

        <div className="mt-5 pt-4 border-t border-[#0A2E22]/10 flex flex-wrap items-center justify-center gap-4 text-xs text-[#10241C]/75 tabular-nums">
          <span>Call Bureau Directly:</span>
          {BUREAU_CONTACTS.map((c) => (
            <a
              key={c.id}
              href={c.tel}
              className="inline-flex items-center gap-1 font-semibold text-[#0A2E22] hover:text-[#7A1724]"
            >
              <Phone className="w-3.5 h-3.5" />
              {c.display}
            </a>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmittedData(null);
            setForm(INITIAL_FORM);
          }}
          className="mt-5 min-h-[44px] px-4 text-sm font-medium text-[#10241C]/65 hover:text-[#0A2E22] underline cursor-pointer"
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
              Candidate Name / Initials *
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
                  {edu}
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
              placeholder="e.g. BA, B.Sc, Hifz-ul-Quran, or leave blank"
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
              placeholder="e.g. Zamindara, Factory Job, Shopkeeper, Teacher, Homemaker"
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

      {/* Section 3: Location (District, Tehsil/City, Village / Chak Name) */}
      <div className="pt-6 border-t border-[#0A2E22]/10">
        <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mb-4">
          03. Local Address (Punjab Districts &amp; Villages)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          <div>
            <label
              htmlFor={`${idPrefix}-district`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              District *
            </label>
            <select
              id={`${idPrefix}-district`}
              value={form.district}
              onChange={(e) =>
                handleDistrictChange(e.target.value as DistrictName)
              }
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            >
              {DISTRICT_VALUES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-tehsil`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Tehsil / City *
            </label>
            <select
              id={`${idPrefix}-tehsil`}
              value={form.tehsil}
              onChange={(e) =>
                setForm({...form, tehsil: e.target.value as TehsilName})
              }
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            >
              {TEHSIL_VALUES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${idPrefix}-village`}
              className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
            >
              Village / Chak Name *
            </label>
            <input
              id={`${idPrefix}-village`}
              type="text"
              value={form.village}
              onChange={(e) => setForm({...form, village: e.target.value})}
              placeholder="e.g. Chak 103 RB or Village Name"
              className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
            />
            {errors.village && (
              <p className="mt-1 text-xs text-red-700">{errors.village}</p>
            )}
          </div>
        </div>
      </div>

      {/* Section 4: Family Details, Expectations & Guardian Contact */}
      <div className="pt-6 border-t border-[#0A2E22]/10">
        <h3 className="font-display text-2xl font-semibold text-[#0A2E22] mb-4">
          04. Family Details &amp; Guardian Contact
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
              Partner &amp; Family Expectations *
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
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
          </div>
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
