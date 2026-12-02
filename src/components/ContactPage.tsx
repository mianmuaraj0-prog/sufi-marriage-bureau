import React from 'react';
import {Phone, MessageCircle, MapPin, Clock} from 'lucide-react';
import {BUREAU_CONTACTS, buildWhatsAppUrlFor} from '../data/profiles';
import {IslamicDivider} from './IslamicOrnament';
import {ContactFormCard} from './ContactFormCard';
import {RevealSection} from './MotionPrimitives';

export function ContactPage() {
  return (
    <div className="pb-16 sm:pb-20">
      <section className="bg-[#0A2E22] text-[#FAF9F5] py-12 sm:py-16 border-b border-[#D8B45A]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-urdu text-xl sm:text-2xl text-[#D8B45A]">
            براہِ راست رابطہ اور فیملی مشاورت
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-3">
            Contact Sufi Marriage Bureau
          </h1>
          <IslamicDivider dark />
          <p className="max-w-2xl mx-auto text-base text-[#FAF9F5]/80 leading-relaxed">
            Reach our Punjab matrimonial desk directly by Call or WhatsApp for Faisalabad, Nankana Sahib, Sheikhupura, and surrounding villages/tehsils.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-14">
        <RevealSection>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#0A2E22]/12 rounded-2xl overflow-hidden">
              <div className="aspect-[4/3] bg-[#0A2E22]/10">
                <img
                  src="/src/assets/images/contact_hospitality_lounge_1796147345552.jpg"
                  alt="Private family consultation lounge at Sufi Marriage Bureau"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#0A2E22]">
                  Direct Family Desk (Call &amp; WhatsApp)
                </h2>
                <div className="space-y-3 text-sm text-[#10241C]/80">
                  {BUREAU_CONTACTS.map((c, idx) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-[#0A2E22]/10 bg-[#FAF9F5] p-3.5 space-y-2.5"
                    >
                      <div className="text-xs font-semibold text-[#B88B28]">
                        {c.supportsCall
                          ? `Official Line ${idx + 1} · Call + WhatsApp`
                          : 'Business WhatsApp · WhatsApp Only'}
                      </div>
                      <div className="text-lg font-semibold text-[#0A2E22] tabular-nums">
                        {c.display}
                      </div>
                      <div
                        className={`grid gap-2 ${
                          c.supportsCall && c.tel ? 'grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        {c.supportsCall && c.tel && (
                          <a
                            href={c.tel}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold text-[#0A2E22] bg-white border border-[#0A2E22]/20 hover:bg-[#0A2E22]/5 rounded-lg"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#7A1724]" />
                            Call Now
                          </a>
                        )}
                        {c.supportsWhatsApp && (
                          <a
                            href={buildWhatsAppUrlFor(
                              c.whatsappDigits,
                              'Assalam-o-Alaikum, I would like to connect with Sufi Marriage Bureau.'
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] rounded-lg"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#D8B45A]" />
                            {c.supportsCall ? 'WhatsApp' : 'WhatsApp Only'}
                          </a>
                        )}
                      </div>
                    </div>
                  ))}

                  <div className="flex items-start gap-3 pt-1">
                    <MapPin className="w-4 h-4 text-[#B88B28] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        Primary Service Districts &amp; Tehsils
                      </span>
                      <span className="font-medium text-[#10241C]">
                        Faisalabad, Nankana Sahib, Sheikhupura (Khurrianwala, Manawala, Shahkot, Sangla Hill, Safdarabad, Muridke, Ferozewala &amp; Villages)
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#B88B28] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        Consultation Hours
                      </span>
                      <span className="font-medium text-[#10241C]">
                        Monday – Saturday · 10:00 AM – 8:00 PM PKT
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactFormCard idPrefix="page-contact" />
            </div>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
