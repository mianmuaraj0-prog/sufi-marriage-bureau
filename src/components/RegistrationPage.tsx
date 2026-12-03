import React from 'react';
import {MatrimonialProfile, PageId, VillageEntry} from '../types/marriage';
import {IslamicDivider} from './IslamicOrnament';
import {RegistrationFormCard} from './RegistrationFormCard';
import {RevealSection} from './MotionPrimitives';

import type {SessionSubmittedProfile} from './ProfileDetailPage';

interface RegistrationPageProps {
  profiles?: MatrimonialProfile[];
  registeredVillages?: VillageEntry[];
  onRegisterProfile: (profile: MatrimonialProfile) => void;
  onNavigate: (page: PageId) => void;
  onViewProfile?: (
    profileId: string,
    sessionPreview?: SessionSubmittedProfile,
    options?: {autoPrint?: boolean}
  ) => void;
}

export function RegistrationPage({
  profiles = [],
  registeredVillages = [],
  onRegisterProfile,
  onNavigate,
  onViewProfile,
}: RegistrationPageProps) {
  return (
    <div className="pb-20">
      <section className="bg-[#0A2E22] text-[#FAF9F5] py-14 border-b border-[#D8B45A]/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="font-urdu text-lg sm:text-xl text-[#D8B45A]">
            آج ہی رجسٹر کریں — اعتماد، رازداری اور بہترین رشتے
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white mt-3">
            Matrimonial Registration Form
          </h1>
          <IslamicDivider dark />
          <p className="text-sm sm:text-base text-[#FAF9F5]/80 max-w-2xl mx-auto leading-relaxed">
            Submit your family rishta particulars securely. Guardian phone numbers and photos are never displayed publicly.
          </p>
          <p className="font-urdu text-lg text-[#E8C86E] mt-2 leading-loose" dir="rtl">
            نیچے دیا گیا آسان فارم پُر کریں — آپ کی تمام معلومات مکمل طور پر خفیہ رہیں گی۔
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-10">
        <RevealSection>
          <RegistrationFormCard
            idPrefix="page-reg"
            profiles={profiles}
            registeredVillages={registeredVillages}
            onRegisterProfile={onRegisterProfile}
            onNavigate={onNavigate}
            onViewProfile={onViewProfile}
          />
        </RevealSection>
      </section>
    </div>
  );
}
