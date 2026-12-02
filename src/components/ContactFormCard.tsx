import React, {useState} from 'react';
import {CheckCircle2, Loader2, MessageCircle} from 'lucide-react';
import {
  BUREAU_CONTACTS,
  DISTRICT_DEFAULT_TEHSIL,
  DISTRICT_VALUES,
  buildWhatsAppUrlFor,
  getTehsilsForDistrict,
} from '../data/profiles';
import {DistrictName} from '../types/marriage';
import {SearchableDropdown} from './LocationSelector';
import {submitFeedbackMessage} from '../services/analyticsService';

export function ContactFormCard({idPrefix = 'contact'}: {idPrefix?: string}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState<DistrictName>('Faisalabad');
  const [tehsil, setTehsil] = useState<string>('Khurrianwala');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const availableTehsils = getTehsilsForDistrict(district);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Please enter your name.';
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!/^(\+92|0092|0)?3\d{9}$/.test(cleanPhone)) {
      nextErrors.phone =
        'Enter a valid Pakistani mobile number (e.g. 0341-6313726).';
    }
    if (!message.trim()) nextErrors.message = 'Please enter your message.';
    setErrors(nextErrors);
    setSubmitError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submitFeedbackMessage({
        name: name.trim(),
        phone: phone.trim(),
        district,
        tehsil: tehsil || DISTRICT_DEFAULT_TEHSIL[district] || district,
        message: message.trim(),
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Feedback message save error:', err);
      setSubmitError(
        'Could not send message right now. Please try again or contact us on WhatsApp below.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inquiryBody = `Assalam-o-Alaikum Sufi Marriage Bureau,\nName: ${name || 'Family Inquiry'}\nPhone: ${phone || '-'}\nDistrict: ${district}\nTehsil / City: ${tehsil}\nMessage: ${message || 'I would like to schedule a rishta consultation.'}`;

  if (submitted) {
    return (
      <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-6 sm:p-10 text-center flex flex-col justify-center h-full">
        <CheckCircle2 className="w-12 h-12 text-[#0A2E22] mx-auto" />
        <h3 className="font-display text-3xl font-semibold text-[#0A2E22] mt-4">
          Inquiry &amp; Feedback Saved
        </h3>
        <p className="text-base text-[#10241C]/75 max-w-md mx-auto mt-2 leading-relaxed">
          Thank you, <span className="font-semibold">{name}</span>. Your message has been received by our administration team. For instant conversation, reach us on WhatsApp below:
        </p>
        <div className="pt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto w-full">
          {BUREAU_CONTACTS.map((c) => (
            <a
              key={c.id}
              href={buildWhatsAppUrlFor(c.whatsappDigits, inquiryBody)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 text-xs sm:text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all tabular-nums whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#D8B45A] shrink-0" />
              {c.supportsCall ? c.display : `Business WA: ${c.display}`}
            </a>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setName('');
            setPhone('');
            setMessage('');
          }}
          className="mt-4 min-h-[44px] px-6 text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer mx-auto"
        >
          Send Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-[#0A2E22]/12 rounded-2xl p-5 sm:p-10 space-y-5 h-full flex flex-col justify-center"
    >
      <div>
        <h3 className="font-display text-3xl font-semibold text-[#0A2E22]">
          Send a Confidential Inquiry
        </h3>
        <p className="mt-1 text-sm text-[#10241C]/70">
          Ask about a profile ID, village or tehsil rishta options, or private family consultation.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 pt-2">
        <div>
          <label
            htmlFor={`${idPrefix}-name`}
            className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
          >
            Your Full Name *
          </label>
          <input
            id={`${idPrefix}-name`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tariq Mehmood"
            className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-700">{errors.name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-phone`}
            className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
          >
            Mobile / WhatsApp Number *
          </label>
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03XX-XXXXXXX"
            className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22] tabular-nums"
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-red-700">{errors.phone}</p>
          )}
        </div>

        <SearchableDropdown
          id={`${idPrefix}-district`}
          label="District"
          value={district}
          placeholder="Select Punjab District..."
          searchPlaceholder="Search Punjab district..."
          options={DISTRICT_VALUES}
          onChange={(nextDistrict) => {
            setDistrict(nextDistrict);
            setTehsil(DISTRICT_DEFAULT_TEHSIL[nextDistrict] || '');
          }}
        />

        <SearchableDropdown
          id={`${idPrefix}-tehsil`}
          label="Tehsil / City"
          value={tehsil}
          placeholder="Select Tehsil / City..."
          searchPlaceholder={`Search tehsils in ${district}...`}
          options={availableTehsils}
          onChange={setTehsil}
        />
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-message`}
          className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
        >
          Message *
        </label>
        <textarea
          id={`${idPrefix}-message`}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your query, village/chak name, or mention a profile ID (e.g. SMB-B101)..."
          className="w-full px-3.5 py-3 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
        />
        {errors.message && (
          <p className="mt-1 text-xs text-red-700">{errors.message}</p>
        )}
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-700/20 px-3.5 py-2.5 text-xs text-red-800"
        >
          {submitError}
        </div>
      )}

      <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] disabled:opacity-60 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Sending...
            </>
          ) : (
            'Send Inquiry'
          )}
        </button>
        {BUREAU_CONTACTS.map((c) => (
          <a
            key={c.id}
            href={buildWhatsAppUrlFor(c.whatsappDigits, inquiryBody)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 text-xs sm:text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all tabular-nums whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 text-[#B88B28] shrink-0" />
            {c.supportsCall ? `WhatsApp ${c.display}` : `Business WA: ${c.display}`}
          </a>
        ))}
      </div>
    </form>
  );
}
