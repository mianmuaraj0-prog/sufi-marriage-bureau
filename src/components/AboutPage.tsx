import React from 'react';
import {ShieldCheck, Users, HeartHandshake, Lock} from 'lucide-react';
import {PageId} from '../types/marriage';
import {
  BUREAU_CONTACTS,
  BUREAU_STATISTICS,
  buildWhatsAppUrlFor,
} from '../data/profiles';
import {IslamicDivider} from './IslamicOrnament';
import {AnimatedStatNumber, RevealSection} from './MotionPrimitives';
import {LeadershipSection} from './LeadershipSection';

interface AboutPageProps {
  onNavigate: (page: PageId) => void;
}

export function AboutPage({onNavigate}: AboutPageProps) {
  return (
    <div className="pb-16 sm:pb-20">
      <section className="bg-[#0A2E22] text-[#FAF9F5] py-12 sm:py-16 border-b border-[#D8B45A]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-urdu text-xl sm:text-2xl text-[#D8B45A]">
            اعتماد، رازداری اور بہترین رشتے
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-3">
            About Sufi Marriage Bureau
          </h1>
          <IslamicDivider dark />
          <p className="max-w-2xl mx-auto text-base text-[#FAF9F5]/80 leading-relaxed">
            Serving all Punjab districts, local rural Chaks, villages, and tehsil towns with traditional Punjabi family values and Islamic modesty.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-14">
        <RevealSection>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-5 bg-[#0A2E22]/10 rounded-2xl overflow-hidden border border-[#0A2E22]/12">
              <img
                src="/src/assets/images/about_heritage_arch_1796147344776.jpg"
                alt="Mughal inspired emerald and marble Islamic architectural archway"
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="w-full h-72 sm:h-80 lg:h-full object-cover"
              />
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-[#B88B28]">
                  Our Local Heritage &amp; Charter
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1">
                  Trusted Matchmaking for Villages, Tehsils &amp; Nearby Cities
                </h2>
              </div>

              <p className="text-base text-[#10241C]/80 leading-relaxed">
                Most big-city websites overlook local Punjabi families living in villages, Chaks, and tehsil towns. Sufi Marriage Bureau focuses directly on honest, family-verified matches across Faisalabad, Nankana Sahib, and Sheikhupura districts — including Khurrianwala, Manawala, Shahkot, Sangla Hill, Safdarabad, Muridke, and Ferozewala.
              </p>
              <p className="text-base text-[#10241C]/80 leading-relaxed">
                Sufi Marriage Bureau was established with one enduring promise:{' '}
                <span className="font-urdu text-lg text-[#0A2E22] font-semibold">
                  اعتماد، رازداری اور بہترین رشتے
                </span>{' '}
                — Trust, Privacy, and the Finest Proposals. Every candidate profile is verified with parents or elders before any family visit is arranged.
              </p>

              {/* Statistics Row */}
              <div className="bg-[#0A2E22] text-[#FAF9F5] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
                {BUREAU_STATISTICS.map((stat) => (
                  <div
                    key={stat.id}
                    className="pb-4 sm:pb-0 border-b sm:border-b-0 border-white/10 last:border-b-0 last:pb-0"
                  >
                    <div className="font-display text-3xl font-semibold text-[#D8B45A]">
                      <AnimatedStatNumber
                        target={stat.target}
                        suffix={stat.suffix}
                      />
                    </div>
                    <div className="text-sm font-semibold text-white mt-0.5">
                      {stat.label}
                    </div>
                    <div className="font-urdu text-base text-[#D8B45A]/90 mt-1">
                      {stat.urduLabel}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="bg-white border border-[#0A2E22]/12 rounded-xl p-5">
                  <Lock className="w-5 h-5 text-[#B88B28]" />
                  <h3 className="font-display text-xl font-semibold text-[#0A2E22] mt-3">
                    Strict Confidentiality
                  </h3>
                  <p className="mt-1.5 text-sm text-[#10241C]/75 leading-relaxed">
                    Private photos, home addresses, and phone numbers are never shared publicly online.
                  </p>
                </div>
                <div className="bg-white border border-[#0A2E22]/12 rounded-xl p-5">
                  <ShieldCheck className="w-5 h-5 text-[#B88B28]" />
                  <h3 className="font-display text-xl font-semibold text-[#0A2E22] mt-3">
                    Local Verification
                  </h3>
                  <p className="mt-1.5 text-sm text-[#10241C]/75 leading-relaxed">
                    Caste, occupation, monthly income, and family reputation are verified directly with elders.
                  </p>
                </div>
                <div className="bg-white border border-[#0A2E22]/12 rounded-xl p-5">
                  <Users className="w-5 h-5 text-[#B88B28]" />
                  <h3 className="font-display text-xl font-semibold text-[#0A2E22] mt-3">
                    Villages, Chaks &amp; Tehsils
                  </h3>
                  <p className="mt-1.5 text-sm text-[#10241C]/75 leading-relaxed">
                    Serving Faisalabad, Nankana Sahib, Sheikhupura, Khurrianwala, Manawala, Shahkot, Sangla Hill, Safdarabad, Muridke &amp; Ferozewala.
                  </p>
                </div>
                <div className="bg-white border border-[#0A2E22]/12 rounded-xl p-5">
                  <HeartHandshake className="w-5 h-5 text-[#B88B28]" />
                  <h3 className="font-display text-xl font-semibold text-[#0A2E22] mt-3">
                    Equal Respect for All
                  </h3>
                  <p className="mt-1.5 text-sm text-[#10241C]/75 leading-relaxed">
                    Whether uneducated, matric, graduate, farmer, worker, or business family—every proposal is handled with dignity.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="min-h-[48px] px-6 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] rounded-xl transition-colors cursor-pointer"
                >
                  Register Family Profile
                </button>
                {BUREAU_CONTACTS.map((c) => (
                  <a
                    key={c.id}
                    href={buildWhatsAppUrlFor(
                      c.whatsappDigits,
                      'Assalam-o-Alaikum, I would like to learn more about Sufi Marriage Bureau services.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] inline-flex items-center justify-center px-5 text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl transition-colors tabular-nums"
                  >
                    {c.id === 'business'
                      ? `Business WhatsApp: ${c.display}`
                      : `WhatsApp ${c.display}`}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </RevealSection>
      </section>

      <LeadershipSection variant="about" />
    </div>
  );
}
