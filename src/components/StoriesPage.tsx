import React from 'react';
import {MessageCircle} from 'lucide-react';
import {PageId} from '../types/marriage';
import {
  BUREAU_CONTACTS,
  SUCCESS_STORIES,
  buildWhatsAppUrlFor,
} from '../data/profiles';
import {IslamicDivider} from './IslamicOrnament';
import {RevealSection, StaggerGrid, StaggerItem} from './MotionPrimitives';
import {TestimonialsCarousel} from './TestimonialsCarousel';

interface StoriesPageProps {
  onNavigate: (page: PageId) => void;
}

export function StoriesPage({onNavigate}: StoriesPageProps) {
  return (
    <div className="pb-16 sm:pb-20">
      <section className="bg-[#0A2E22] text-[#FAF9F5] py-12 sm:py-16 border-b border-[#D8B45A]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-urdu text-xl sm:text-2xl text-[#D8B45A]">
            الحمد للہ — باوقار اور کامیاب رشتوں کی کہانیاں
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-3">
            Blessed Success Stories
          </h1>
          <IslamicDivider dark />
          <p className="max-w-2xl mx-auto text-base text-[#FAF9F5]/80 leading-relaxed">
            Real reflections from village and tehsil families across Faisalabad, Nankana Sahib, and Sheikhupura who trusted Sufi Marriage Bureau.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-14">
        <StaggerGrid className="space-y-8 sm:space-y-10">
          {SUCCESS_STORIES.map((story, idx) => (
            <StaggerItem key={story.id}>
              <article className="bg-white border border-[#0A2E22]/12 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch transition-all duration-200 hover:border-[#B88B28]/55">
                <div
                  className={`lg:col-span-5 bg-[#0A2E22]/10 overflow-hidden ${
                    idx % 2 === 1 ? 'lg:order-2' : ''
                  }`}
                >
                  <img
                    src={story.image}
                    alt={story.coupleTitle}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-64 sm:h-72 lg:h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </div>

                <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#10241C]/60">
                      {story.cities} · Nikah Solemnized {story.nikahDate}
                    </div>
                    <h2 className="font-display text-3xl font-semibold text-[#0A2E22] mt-2">
                      {story.coupleTitle}
                    </h2>
                    <p className="font-urdu text-lg text-[#B88B28] mt-1">
                      {story.urduTitle}
                    </p>
                    <p className="mt-4 text-base text-[#10241C]/80 leading-relaxed">
                      {story.summary}
                    </p>
                  </div>

                  <blockquote className="mt-6 pt-6 border-t border-[#0A2E22]/10">
                    <p className="text-sm sm:text-base italic text-[#10241C]/85 leading-relaxed">
                      “{story.familyQuote}”
                    </p>
                    <footer className="mt-2.5 text-xs font-semibold text-[#0A2E22]">
                      — {story.guardianAttribution}
                    </footer>
                  </blockquote>
                </div>
              </article>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-20">
        <RevealSection>
          <div className="text-center max-w-2xl mx-auto mb-8">
            <h2 className="font-display text-3xl font-semibold text-[#0A2E22]">
              Family Testimonials
            </h2>
            <IslamicDivider />
          </div>
          <TestimonialsCarousel />
        </RevealSection>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-16 text-center">
        <h2 className="font-display text-3xl font-semibold text-[#0A2E22]">
          Begin Your Family’s Chapter
        </h2>
        <p className="mt-2 text-base text-[#10241C]/75">
          Speak directly with our senior matchmaker on Call/WhatsApp or submit your registration today.
        </p>
        <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="min-h-[48px] px-6 text-sm sm:text-base font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] rounded-xl transition-colors cursor-pointer"
          >
            Register Profile
          </button>
          {BUREAU_CONTACTS.map((c) => (
            <a
              key={c.id}
              href={buildWhatsAppUrlFor(
                c.whatsappDigits,
                'Assalam-o-Alaikum Sufi Marriage Bureau, we would like to discuss suitable matches.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 text-sm font-semibold text-[#0A2E22] border border-[#0A2E22]/25 hover:bg-[#0A2E22]/5 rounded-xl transition-colors tabular-nums"
            >
              <MessageCircle className="w-4 h-4 text-[#B88B28]" />
              WhatsApp {c.display}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
