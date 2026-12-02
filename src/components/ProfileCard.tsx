import React from 'react';
import {MessageCircle, ArrowUpRight} from 'lucide-react';
import {MatrimonialProfile} from '../types/marriage';
import {buildWhatsAppUrl} from '../data/profiles';
import {IslamicArchMotif, IslamicCrest} from './IslamicOrnament';

interface ProfileCardProps {
  profile: MatrimonialProfile;
  onSelect: (profile: MatrimonialProfile) => void;
}

export function ProfileCard({profile, onSelect}: ProfileCardProps) {
  const isBride = profile.gender === 'bride';
  const whatsappHref = buildWhatsAppUrl(
    `Assalam-o-Alaikum Sufi Marriage Bureau, I am interested in learning more about Profile ${profile.id} (${profile.displayName}, ${profile.tehsil}, ${profile.district}).`
  );

  return (
    <article className="group h-full bg-white border border-[#0A2E22]/12 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-[#7A1724]/45 hover:shadow-[0_14px_34px_-14px_rgba(122,23,36,0.16)]">
      <div>
        {/* Subtle Islamic Arch Crest Header */}
        <div className="bg-[#FAF9F5] border-b border-[#0A2E22]/10 px-5 sm:px-6 pt-5 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#10241C]/65 tabular-nums truncate">
              <span className="text-[#7A1724] font-semibold">{profile.id}</span>
              <span aria-hidden="true">·</span>
              <span>{isBride ? 'Bride' : 'Groom'}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{profile.tehsil}</span>
            </div>
            <IslamicCrest className="w-5 h-5 text-[#B88B28] shrink-0 transition-transform duration-200 group-hover:rotate-45" />
          </div>

          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#0A2E22] tracking-tight">
                {profile.displayName}
              </h3>
              <p className="mt-0.5 text-sm text-[#10241C]/70 tabular-nums">
                {profile.age} Years <span aria-hidden="true">·</span>{' '}
                {profile.height} <span aria-hidden="true">·</span>{' '}
                {profile.maritalStatus}
              </p>
            </div>
            <IslamicArchMotif className="w-10 h-5 text-[#B88B28]/50 shrink-0" />
          </div>
        </div>

        {/* Structured Dossier Summary */}
        <div className="px-5 sm:px-6 pt-4 pb-2">
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[#10241C]/55 shrink-0">Caste</dt>
              <dd className="text-right font-medium text-[#10241C] truncate">
                {profile.caste} · {profile.sect}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#10241C]/55 shrink-0">Education</dt>
              <dd className="text-right font-medium text-[#10241C] truncate">
                {profile.education}
                {profile.educationDetails ? ` (${profile.educationDetails})` : ''}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#10241C]/55 shrink-0">Occupation</dt>
              <dd className="text-right font-medium text-[#10241C] truncate">
                {profile.occupation}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#10241C]/55 shrink-0">Monthly Income</dt>
              <dd className="text-right font-medium text-[#10241C] truncate">
                {profile.monthlyIncome}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#10241C]/55 shrink-0">Location</dt>
              <dd className="text-right font-medium text-[#10241C] truncate">
                {profile.village}, {profile.district}
              </dd>
            </div>
          </dl>

          <p className="mt-4 pt-3 border-t border-[#0A2E22]/8 text-xs leading-relaxed text-[#10241C]/70 line-clamp-2">
            {profile.partnerPreference}
          </p>
        </div>
      </div>

      {/* Interactive Touch-Friendly Actions */}
      <div className="px-5 sm:px-6 py-4 mt-2 border-t border-[#0A2E22]/10 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onSelect(profile)}
          className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 text-xs sm:text-sm font-semibold text-[#7A1724] bg-[#FAF9F5] hover:bg-[#7A1724]/6 border border-[#7A1724]/25 active:scale-[0.98] rounded-xl transition-all duration-150 whitespace-nowrap cursor-pointer"
        >
          View Dossier
          <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-4 text-xs sm:text-sm font-semibold text-[#FAF9F5] bg-[#0A2E22] hover:bg-[#134635] active:scale-[0.98] rounded-xl transition-all duration-150 whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4 text-[#E8C86E]" />
          WhatsApp
        </a>
      </div>
    </article>
  );
}
