import React, {useEffect} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {X} from 'lucide-react';

interface OpeningCeremonyIntroProps {
  visible: boolean;
  onComplete: () => void;
}

const GOLDEN_PARTICLES = [
  {id: 'gp-1', left: '12%', top: '18%', size: 5, delay: 0.1, duration: 4.5},
  {id: 'gp-2', left: '24%', top: '72%', size: 4, delay: 0.4, duration: 5.0},
  {id: 'gp-3', left: '38%', top: '26%', size: 6, delay: 0.2, duration: 4.2},
  {id: 'gp-4', left: '54%', top: '16%', size: 4, delay: 0.6, duration: 4.8},
  {id: 'gp-5', left: '68%', top: '68%', size: 5, delay: 0.3, duration: 5.2},
  {id: 'gp-6', left: '82%', top: '24%', size: 6, delay: 0.5, duration: 4.6},
  {id: 'gp-7', left: '88%', top: '75%', size: 4, delay: 0.2, duration: 4.9},
  {id: 'gp-8', left: '18%', top: '46%', size: 3, delay: 0.7, duration: 4.3},
  {id: 'gp-9', left: '76%', top: '48%', size: 4, delay: 0.15, duration: 4.7},
  {id: 'gp-10', left: '47%', top: '82%', size: 5, delay: 0.35, duration: 4.4},
];

const ROSE_PETALS = [
  {id: 'rp-1', left: '15%', startY: -30, driftX: 28, rotate: 140, delay: 0.0, duration: 5.0},
  {id: 'rp-2', left: '32%', startY: -40, driftX: -22, rotate: -110, delay: 0.5, duration: 5.4},
  {id: 'rp-3', left: '52%', startY: -25, driftX: 18, rotate: 95, delay: 0.2, duration: 4.8},
  {id: 'rp-4', left: '70%', startY: -35, driftX: -26, rotate: 160, delay: 0.7, duration: 5.3},
  {id: 'rp-5', left: '86%', startY: -20, driftX: -18, rotate: -140, delay: 0.3, duration: 4.9},
  {id: 'rp-6', left: '22%', startY: -50, driftX: 22, rotate: 120, delay: 1.0, duration: 5.1},
  {id: 'rp-7', left: '62%', startY: -45, driftX: 24, rotate: -90, delay: 0.85, duration: 5.2},
];

export function OpeningCeremonyIntro({
  visible,
  onComplete,
}: OpeningCeremonyIntroProps) {
  useEffect(() => {
    if (!visible) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      onComplete();
      return;
    }
    const timer = window.setTimeout(onComplete, 5300);
    return () => window.clearTimeout(timer);
  }, [visible, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="opening-ceremony-overlay"
          initial={{opacity: 1}}
          exit={{opacity: 0, scale: 1.02}}
          transition={{duration: 0.85, ease: [0.16, 1, 0.3, 1]}}
          className="fixed inset-0 z-50 overflow-hidden bg-[#061A13] text-[#FAF9F5] flex flex-col items-center justify-center px-6 select-none"
          role="dialog"
          aria-label="Sufi Marriage Bureau welcome ceremony"
        >
          {/* Ambient Deep Green & Royal Red Radial Glows */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(122, 23, 36, 0.34) 0%, rgba(10, 46, 34, 0.72) 48%, rgba(6, 26, 19, 0.98) 100%)',
            }}
            aria-hidden="true"
          />

          {/* Soft Golden Halo behind Center Arch */}
          <motion.div
            initial={{opacity: 0, scale: 0.75}}
            animate={{opacity: [0, 0.42, 0.3], scale: [0.75, 1.05, 1]}}
            transition={{duration: 2.2, ease: [0.16, 1, 0.3, 1]}}
            className="absolute w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(232,200,110,0.28) 0%, rgba(150,34,49,0.12) 45%, transparent 72%)',
            }}
            aria-hidden="true"
          />

          {/* 3. Floating Golden Particles */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {GOLDEN_PARTICLES.map((p) => (
              <motion.span
                key={p.id}
                initial={{opacity: 0, y: 18, scale: 0.5}}
                animate={{
                  opacity: [0, 0.9, 0.4, 0.85, 0],
                  y: [-10, -48],
                  scale: [0.6, 1.1, 0.8],
                }}
                transition={{
                  duration: p.duration,
                  delay: p.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                style={{
                  left: p.left,
                  top: p.top,
                  width: p.size,
                  height: p.size,
                }}
                className="absolute rounded-full bg-[#E8C86E] shadow-[0_0_10px_rgba(232,200,110,0.8)]"
              />
            ))}

            {/* 3. Floating Rose Petals */}
            {ROSE_PETALS.map((petal) => (
              <motion.svg
                key={petal.id}
                viewBox="0 0 24 24"
                initial={{opacity: 0, y: petal.startY, x: 0, rotate: 0}}
                animate={{
                  opacity: [0, 0.85, 0.75, 0],
                  y: ['0vh', '105vh'],
                  x: [0, petal.driftX, -petal.driftX * 0.5],
                  rotate: [0, petal.rotate],
                }}
                transition={{
                  duration: petal.duration,
                  delay: petal.delay,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                style={{left: petal.left, top: '-5%'}}
                className="absolute w-4 h-4 sm:w-5 sm:h-5 text-[#962231]"
              >
                <path
                  d="M12 2C16.5 4.5 20 9.5 18 15.5C16.5 19.5 12 22 12 22C12 22 7.5 19.5 6 15.5C4 9.5 7.5 4.5 12 2Z"
                  fill="currentColor"
                />
              </motion.svg>
            ))}
          </div>

          {/* Skip Intro Button */}
          <button
            type="button"
            onClick={onComplete}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 min-h-[44px] px-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#FAF9F5]/80 hover:text-white bg-white/8 hover:bg-white/15 border border-[#E8C86E]/30 rounded-full backdrop-blur-sm transition-colors cursor-pointer"
          >
            <span>Skip Intro</span>
            <X className="w-3.5 h-3.5" />
          </button>

          {/* Center Choreographed Stage */}
          <div className="relative z-10 w-full max-w-xl flex flex-col items-center text-center">
            {/* 2. Bride and Groom Silhouette Slowly Appearing Beneath Mughal Arch */}
            <motion.div
              initial={{opacity: 0, y: 16, scale: 0.94}}
              animate={{opacity: 1, y: 0, scale: 1}}
              transition={{duration: 1.2, ease: [0.16, 1, 0.3, 1]}}
              className="w-56 sm:w-64 h-44 sm:h-52 relative flex items-end justify-center"
            >
              <svg
                viewBox="0 0 260 200"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full"
                aria-hidden="true"
              >
                {/* Mughal Arch Frame */}
                <motion.path
                  d="M28 194V92C28 52 72 26 130 14C188 26 232 52 232 92V194"
                  stroke="#E8C86E"
                  strokeOpacity="0.55"
                  strokeWidth="1.4"
                  initial={{pathLength: 0, opacity: 0}}
                  animate={{pathLength: 1, opacity: 1}}
                  transition={{duration: 1.3, ease: [0.16, 1, 0.3, 1]}}
                />
                <motion.path
                  d="M42 194V96C42 64 80 40 130 28C180 40 218 64 218 96V194"
                  stroke="#962231"
                  strokeOpacity="0.65"
                  strokeWidth="1.1"
                  initial={{pathLength: 0, opacity: 0}}
                  animate={{pathLength: 1, opacity: 1}}
                  transition={{duration: 1.4, delay: 0.15, ease: [0.16, 1, 0.3, 1]}}
                />

                {/* Bride Silhouette (Left) */}
                <motion.g
                  initial={{opacity: 0, x: -8}}
                  animate={{opacity: 1, x: 0}}
                  transition={{duration: 1.1, delay: 0.35, ease: [0.16, 1, 0.3, 1]}}
                >
                  {/* Bridal Head & Dupatta Veil */}
                  <circle cx="101" cy="76" r="11" fill="#0B2219" stroke="#E8C86E" strokeOpacity="0.45" strokeWidth="1" />
                  <path
                    d="M90 73C86 84 78 112 72 188H126L117 116C116 101 112 91 107 87C104 85 96 85 92 88L90 73Z"
                    fill="#0B2219"
                    stroke="#E8C86E"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                  {/* Subtle Crimson Bridal Sash */}
                  <path
                    d="M93 96C98 118 106 144 114 184"
                    stroke="#962231"
                    strokeOpacity="0.7"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </motion.g>

                {/* Groom Silhouette (Right) */}
                <motion.g
                  initial={{opacity: 0, x: 8}}
                  animate={{opacity: 1, x: 0}}
                  transition={{duration: 1.1, delay: 0.35, ease: [0.16, 1, 0.3, 1]}}
                >
                  {/* Turban / Kullah & Head */}
                  <path
                    d="M148 64C148 56 155 51 162 51C169 51 174 56 174 64C174 67 171 69 162 69C152 69 148 67 148 64Z"
                    fill="#0B2219"
                    stroke="#E8C86E"
                    strokeOpacity="0.55"
                    strokeWidth="1"
                  />
                  <circle cx="161" cy="73" r="10.5" fill="#0B2219" stroke="#E8C86E" strokeOpacity="0.45" strokeWidth="1" />
                  {/* Sherwani */}
                  <path
                    d="M144 92C146 86 153 84 161 84C169 84 176 86 178 92L184 188H138L144 92Z"
                    fill="#0B2219"
                    stroke="#E8C86E"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                </motion.g>
              </svg>
            </motion.div>

            {/* 4, 5, 6. Two Hands Coming Together + Rings Sliding & Connecting with Sparkle */}
            <div className="relative w-full max-w-xs sm:max-w-sm h-24 mt-1 flex items-center justify-center">
              <svg
                viewBox="0 0 320 96"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full overflow-visible"
                aria-hidden="true"
              >
                {/* Left Hand (Bride's Hand Reaching In) */}
                <motion.g
                  initial={{x: -55, opacity: 0}}
                  animate={{x: 0, opacity: 1}}
                  transition={{duration: 1.0, delay: 1.05, ease: [0.16, 1, 0.3, 1]}}
                >
                  <path
                    d="M12 66C44 62 72 56 96 52C108 50 122 50 132 54C138 56 141 61 134 63C124 66 110 66 96 67C74 69 44 74 12 78"
                    stroke="#E8C86E"
                    strokeOpacity="0.75"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  {/* Delicate Mehndi Accent */}
                  <circle cx="88" cy="60" r="2.2" fill="#962231" />
                  <circle cx="76" cy="62" r="1.6" fill="#E8C86E" fillOpacity="0.75" />
                </motion.g>

                {/* Right Hand (Groom's Hand Reaching In) */}
                <motion.g
                  initial={{x: 55, opacity: 0}}
                  animate={{x: 0, opacity: 1}}
                  transition={{duration: 1.0, delay: 1.05, ease: [0.16, 1, 0.3, 1]}}
                >
                  <path
                    d="M308 66C276 62 248 56 224 52C212 50 198 50 188 54C182 56 179 61 186 63C196 66 210 66 224 67C246 69 276 74 308 78"
                    stroke="#E8C86E"
                    strokeOpacity="0.75"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </motion.g>

                {/* 5. Left Engagement Ring Sliding Toward Center */}
                <motion.g
                  initial={{x: -74, opacity: 0, scale: 0.85}}
                  animate={{x: 0, opacity: 1, scale: 1}}
                  transition={{duration: 1.05, delay: 1.9, ease: [0.16, 1, 0.3, 1]}}
                >
                  <circle
                    cx="151"
                    cy="34"
                    r="14"
                    stroke="#E8C86E"
                    strokeWidth="2.8"
                  />
                  <circle
                    cx="151"
                    cy="34"
                    r="11.2"
                    stroke="#FFF7DF"
                    strokeOpacity="0.55"
                    strokeWidth="0.9"
                  />
                </motion.g>

                {/* 5. Right Engagement Ring Sliding Toward Center */}
                <motion.g
                  initial={{x: 74, opacity: 0, scale: 0.85}}
                  animate={{x: 0, opacity: 1, scale: 1}}
                  transition={{duration: 1.05, delay: 1.9, ease: [0.16, 1, 0.3, 1]}}
                >
                  <circle
                    cx="169"
                    cy="34"
                    r="14"
                    stroke="#E8C86E"
                    strokeWidth="2.8"
                  />
                  <circle
                    cx="169"
                    cy="34"
                    r="11.2"
                    stroke="#FFF7DF"
                    strokeOpacity="0.55"
                    strokeWidth="0.9"
                  />
                </motion.g>

                {/* 6. Sparkle Effect When Rings Connect */}
                <motion.g
                  initial={{opacity: 0, scale: 0}}
                  animate={{
                    opacity: [0, 1, 0.85, 0],
                    scale: [0.3, 1.3, 1.05, 0.8],
                    rotate: [0, 22, 45],
                  }}
                  transition={{duration: 1.35, delay: 2.75, ease: 'easeOut'}}
                  style={{transformOrigin: '160px 26px'}}
                >
                  <path
                    d="M160 8L163 22L177 25L163 28L160 42L157 28L143 25L157 22L160 8Z"
                    fill="#FFF7DF"
                  />
                  <circle
                    cx="160"
                    cy="25"
                    r="18"
                    fill="#E8C86E"
                    fillOpacity="0.24"
                  />
                </motion.g>
              </svg>
            </div>

            {/* 7. Official Urdu Brand Title & Tagline */}
            <motion.div
              initial={{opacity: 0, y: 14}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.9, delay: 2.85, ease: [0.16, 1, 0.3, 1]}}
              className="mt-2 space-y-2"
            >
              <h2 className="font-urdu text-4xl sm:text-5xl font-bold text-[#E8C86E] drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
                صوفی میرج بیورو
              </h2>

              <div className="flex items-center justify-center gap-3 py-1" aria-hidden="true">
                <span className="h-px w-12 bg-[#E8C86E]/45" />
                <span className="w-2 h-2 rotate-45 bg-[#962231] border border-[#E8C86E]" />
                <span className="h-px w-12 bg-[#E8C86E]/45" />
              </div>

              <p className="font-urdu text-2xl sm:text-3xl text-white">
                رشتے اعتماد کے ساتھ
              </p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
