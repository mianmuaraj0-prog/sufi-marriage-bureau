import React, {useState} from 'react';
import {CheckCircle2, MessageCircle} from 'lucide-react';
import {
  BUREAU_PHONE_DISPLAY,
  CITY_OPTIONS,
  buildWhatsAppUrl,
} from '../data/profiles';

export function ContactFormCard({idPrefix = 'contact'}: {idPrefix?: string}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Lahore');
  const [subject, setSubject] = useState('Proposal Inquiry');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Please enter your name.';
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!/^(\+92|0)?3\d{9}$/.test(cleanPhone)) {
      nextErrors.phone =
        'Enter a valid Pakistani mobile number (e.g. 0341-6313726).';
    }
    if (!message.trim()) nextErrors.message = 'Please enter your message.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) {
      setSubmitted(true);
    }
  };

  const whatsappDirectUrl = buildWhatsAppUrl(
    `Assalam-o-Alaikum Sufi Marriage Bureau,\nName: ${name || 'Family Inquiry'}\nCity: ${city}\nSubject: ${subject}\nMessage: ${message || 'I would like to schedule a rishta consultation.'}`
  );

  if (submitted) {
    return (
      <div className="bg-white border border-[#0A2E22]/12 rounded-2xl p-6 sm:p-10 text-center flex flex-col justify-center h-full">
        <CheckCircle2 className="w-12 h-12 text-[#0A2E22] mx-auto" />
        <h3 className="font-display text-3xl font-semibold text-[#0A2E22] mt-4">
          Message Received
        </h3>
        <p className="text-base text-[#10241C]/75 max-w-md mx-auto mt-2 leading-relaxed">
          Thank you, <span className="font-semibold">{name}</span>. Our consultation team will reach out on{' '}
          <span className="font-semibold tabular-nums">{phone}</span> shortly.
        </p>
        <div className="pt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <a
            href={whatsappDirectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all"
          >
            <MessageCircle className="w-4 h-4 text-[#D8B45A]" />
            Send via WhatsApp ({BUREAU_PHONE_DISPLAY})
          </a>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setName('');
              setPhone('');
              setMessage('');
            }}
            className="min-h-[48px] px-6 text-sm sm:text-base font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all cursor-pointer"
          >
            Send Another Inquiry
          </button>
        </div>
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
          Ask about a specific profile ID, consultation appointment, or private matchmaking package.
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

        <div>
          <label
            htmlFor={`${idPrefix}-city`}
            className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
          >
            City
          </label>
          <select
            id={`${idPrefix}-city`}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
          >
            {CITY_OPTIONS.filter((c) => c !== 'All Cities').map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-subject`}
            className="block text-xs font-semibold text-[#0A2E22] mb-1.5"
          >
            Inquiry Type
          </label>
          <select
            id={`${idPrefix}-subject`}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full min-h-[46px] px-3.5 py-2.5 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
          >
            <option value="Proposal Inquiry">Proposal Inquiry</option>
            <option value="Private Consultation Appointment">
              Private Consultation Appointment
            </option>
            <option value="Overseas Pakistani Rishta">
              Overseas Pakistani Rishta
            </option>
            <option value="General Support">General Support</option>
          </select>
        </div>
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
          placeholder="Share your query or mention a profile ID (e.g. SMB-B101)..."
          className="w-full px-3.5 py-3 text-base sm:text-sm bg-[#FAF9F5] border border-[#0A2E22]/15 rounded-xl focus:outline-none focus:border-[#0A2E22]"
        />
        {errors.message && (
          <p className="mt-1 text-xs text-red-700">{errors.message}</p>
        )}
      </div>

      <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <button
          type="submit"
          className="min-h-[48px] px-7 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all cursor-pointer"
        >
          Submit Message
        </button>
        <a
          href={whatsappDirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 text-sm sm:text-base font-semibold text-[#0A2E22] border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 active:scale-[0.98] rounded-xl transition-all"
        >
          <MessageCircle className="w-4 h-4 text-[#B88B28]" />
          Message on WhatsApp
        </a>
      </div>
    </form>
  );
}
