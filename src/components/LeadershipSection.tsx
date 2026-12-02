import React, {useState} from 'react';
import {IslamicCrest, IslamicDivider} from './IslamicOrnament';
import {RevealSection, StaggerGrid, StaggerItem} from './MotionPrimitives';

interface LeaderProfile {
  id: string;
  name: string;
  designation: string;
  designationUrdu: string;
  urduBio: string;
  image: string;
  initials: string;
}

const LEADERSHIP_PROFILES: readonly LeaderProfile[] = [
  {
    id: 'sufi-muhammad-shafique',
    name: 'Sufi Muhammad Shafique',
    designation: 'CEO & Founder',
    designationUrdu: 'بانی و چیف ایگزیکٹو آفیسر',
    urduBio:
      'Sufi Marriage Bureau کے بانی اور چیف ایگزیکٹو آفیسر۔ کئی سالوں سے خاندانی اور معاشرتی اقدار کو مدنظر رکھتے ہوئے مناسب رشتوں کے انتخاب اور بااعتماد میچ میکنگ کی خدمات فراہم کر رہے ہیں۔',
    image: '/src/assets/images/leader_sufi_shafique_1796207353471.jpg',
    initials: 'SS',
  },
  {
    id: 'mian-muaraj-shafique',
    name: 'Mian Muaraj Shafique',
    designation: 'Director Operations & Digital Management',
    designationUrdu: 'ڈائریکٹر آپریشنز و ڈیجیٹل مینجمنٹ',
    urduBio:
      'ویب سائٹ مینجمنٹ، آن لائن رجسٹریشن، پروفائل ویریفیکیشن، کسٹمر سپورٹ اور ڈیجیٹل آپریشنز کے نگران۔ جدید ٹیکنالوجی کے ذریعے رشتہ تلاش کرنے کے عمل کو آسان، محفوظ اور مؤثر بنانے پر کام کر رہے ہیں۔',
    image: '/src/assets/images/leader_mian_muaraj_1796207354885.jpg',
    initials: 'MS',
  },
] as const;

function LeaderPortrait({
  image,
  name,
  initials,
}: {
  image: string;
  name: string;
  initials: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full min-h-[260px] bg-gradient-to-br from-[#071D15] via-[#0A2E22] to-[#134635] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full border border-[#E8C86E]/60 flex items-center justify-center font-display text-2xl font-semibold text-[#E8C86E]">
          {initials}
        </div>
        <span className="mt-3 text-xs font-medium text-[#FAF9F5]/80">
          {name}
        </span>
      </div>
    );
  }

  return (
    <img
      src={image}
      alt={`${name} portrait`}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="w-full h-full min-h-[260px] object-cover object-top"
    />
  );
}

export function LeadershipSection({
  variant = 'home',
}: {
  variant?: 'home' | 'about';
}) {
  return (
    <section
      className={
        variant === 'home'
          ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 sm:mt-24'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-20'
      }
    >
      <RevealSection>
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs sm:text-sm font-semibold text-[#7A1724]">
            Leadership Team ·{' '}
            <span className="font-urdu text-base text-[#B88B28]">
              قیادت اور مشن
            </span>
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0A2E22] mt-1 text-balance">
            Our Leadership &amp; Mission
          </h2>
          <IslamicDivider />
        </div>

        {/* Our Mission Statement Banner */}
        <div className="mt-6 bg-[#0A2E22] text-[#FAF9F5] rounded-2xl border border-[#E8C86E]/40 p-6 sm:p-10 text-center relative overflow-hidden">
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-[#E8C86E]">
              <IslamicCrest className="w-5 h-5 text-[#E8C86E]" />
              <span>Our Mission · ہمارا مشن</span>
            </div>
            <blockquote
              dir="rtl"
              className="font-urdu text-2xl sm:text-3xl text-[#E8C86E] leading-[1.9] pt-1"
            >
              “اعتماد، رازداری اور اچھے رشتوں کے ذریعے خاندانوں کو جوڑنا”
            </blockquote>
            <p
              dir="rtl"
              className="font-urdu text-base sm:text-lg text-[#FAF9F5]/90 leading-[2.05] max-w-2xl mx-auto"
            >
              Sufi Marriage Bureau کا مقصد دیہات، قصبوں اور شہروں کے خاندانوں کو ایک قابل اعتماد پلیٹ فارم فراہم کرنا ہے جہاں مناسب رشتوں کی تلاش آسان اور محفوظ ہو۔
            </p>
          </div>
        </div>
      </RevealSection>

      {/* Leadership Cards */}
      <StaggerGrid className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
        {LEADERSHIP_PROFILES.map((leader) => (
          <StaggerItem key={leader.id}>
            <article className="h-full bg-white border border-[#D8B45A]/45 rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 shadow-[0_14px_34px_-18px_rgba(10,46,34,0.16)]">
              <div className="sm:col-span-5 aspect-[3/4] sm:aspect-auto bg-[#FAF9F5] overflow-hidden border-b sm:border-b-0 sm:border-r border-[#D8B45A]/30">
                <LeaderPortrait
                  image={leader.image}
                  name={leader.name}
                  initials={leader.initials}
                />
              </div>

              <div className="sm:col-span-7 p-6 sm:p-7 flex flex-col justify-between bg-gradient-to-b from-white to-[#FAF9F5]">
                <div>
                  <div className="text-xs font-semibold text-[#7A1724]">
                    {leader.designation}
                  </div>
                  <h3 className="font-display text-2xl sm:text-[1.7rem] font-semibold text-[#0A2E22] mt-1">
                    {leader.name}
                  </h3>
                  <p
                    dir="rtl"
                    className="font-urdu text-base text-[#B88B28] mt-1"
                  >
                    {leader.designationUrdu}
                  </p>

                  <div className="my-4 h-px bg-gradient-to-r from-[#D8B45A]/60 via-[#0A2E22]/15 to-transparent" />

                  <p
                    dir="rtl"
                    className="font-urdu text-base text-[#10241C]/90 leading-[2.05]"
                  >
                    {leader.urduBio}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#0A2E22]/10 flex items-center justify-between gap-2 text-xs text-[#0A2E22]/75">
                  <span className="font-medium">Sufi Marriage Bureau</span>
                  <span className="text-[#B88B28] font-semibold">
                    Punjab Leadership
                  </span>
                </div>
              </div>
            </article>
          </StaggerItem>
        ))}
      </StaggerGrid>
    </section>
  );
}
