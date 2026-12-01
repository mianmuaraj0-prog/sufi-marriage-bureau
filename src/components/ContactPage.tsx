import React from 'react';
import {Phone, MessageCircle, MapPin, Clock} from 'lucide-react';
import {
  BUREAU_CALL_NUMBERS,
  BUREAU_PHONE_TEL,
  BUREAU_WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
} from '../data/profiles';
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
            Reach our senior matrimonial desk directly by phone, WhatsApp, or private family appointment.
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
                  Direct Family Desk
                </h2>
                <div className="space-y-3 text-sm text-[#10241C]/80">
                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-[#B88B28] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        Official Call Lines
                      </span>
                      <div className="flex flex-col gap-1 mt-0.5 tabular-nums">
                        {BUREAU_CALL_NUMBERS.map((num) => (
                          <a
                            key={num.display}
                            href={num.tel}
                            className="font-semibold text-[#0A2E22] hover:text-[#B88B28]"
                          >
                            {num.display}
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MessageCircle className="w-4 h-4 text-[#B88B28] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        WhatsApp Matchmaking Desk
                      </span>
                      <a
                        href={buildWhatsAppUrl(
                          'Assalam-o-Alaikum, I would like to connect with Sufi Marriage Bureau.'
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#0A2E22] hover:text-[#B88B28] tabular-nums"
                      >
                        {BUREAU_WHATSAPP_DISPLAY} (Chat on WhatsApp)
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#B88B28] mt-1 shrink-0" />
                    <div>
                      <span className="block text-xs text-[#10241C]/55">
                        Head Office & Nationwide Service
                      </span>
                      <span className="font-medium text-[#10241C]">
                        Gulberg III, Lahore · Serving All Pakistan & Overseas Families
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

                <div className="pt-3 grid grid-cols-2 gap-3">
                  <a
                    href={BUREAU_PHONE_TEL}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Phone className="w-4 h-4" />
                    Call Now
                  </a>
                  <a
                    href={buildWhatsAppUrl(
                      'Assalam-o-Alaikum Sufi Marriage Bureau, I would like to inquire about your services.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] rounded-xl transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 text-[#D8B45A]" />
                    WhatsApp
                  </a>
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
