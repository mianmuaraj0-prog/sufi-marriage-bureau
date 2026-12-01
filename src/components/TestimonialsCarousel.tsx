import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion, PanInfo} from 'motion/react';
import {ChevronLeft, ChevronRight, Quote} from 'lucide-react';
import {TESTIMONIALS} from '../data/profiles';
import {IslamicCrest} from './IslamicOrnament';

export function TestimonialsCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const current = TESTIMONIALS[activeIndex];

  const handlePrev = () => {
    setDirection(-1);
    setActiveIndex(
      (prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length
    );
  };

  const handleNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % TESTIMONIALS.length);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -45 || info.velocity.x < -300) {
      handleNext();
    } else if (info.offset.x > 45 || info.velocity.x > 300) {
      handlePrev();
    }
  };

  return (
    <div
      className="bg-white border border-[#0A2E22]/12 rounded-2xl p-5 sm:p-10 lg:p-12 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#0A2E22]/10">
        <div className="flex items-center gap-2.5">
          <IslamicCrest className="w-5 h-5 sm:w-6 sm:h-6 text-[#B88B28] shrink-0" />
          <span className="text-xs font-semibold text-[#0A2E22] tabular-nums">
            Endorsement {activeIndex + 1} of {TESTIMONIALS.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous testimonial"
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#0A2E22]/15 flex items-center justify-center text-[#0A2E22] hover:bg-[#0A2E22] hover:text-[#FAF9F5] active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next testimonial"
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#0A2E22]/15 flex items-center justify-center text-[#0A2E22] hover:bg-[#0A2E22] hover:text-[#FAF9F5] active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Swipeable Touch Slider Body */}
      <div className="pt-6 sm:pt-8 min-h-[250px] flex flex-col justify-between touch-pan-y">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            drag="x"
            dragConstraints={{left: 0, right: 0}}
            dragElastic={0.22}
            onDragEnd={handleDragEnd}
            initial={{opacity: 0, x: direction * 28}}
            animate={{opacity: 1, x: 0}}
            exit={{opacity: 0, x: direction * -28}}
            transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
            className="cursor-grab active:cursor-grabbing select-none"
          >
            <Quote
              className="w-6 h-6 sm:w-7 sm:h-7 text-[#B88B28]/60 mb-3"
              aria-hidden="true"
            />
            <p className="font-urdu text-xl sm:text-2xl text-[#B88B28] mb-2">
              {current.urduNote}
            </p>
            <blockquote className="font-display text-xl sm:text-3xl font-medium text-[#0A2E22] leading-snug">
              “{current.quote}”
            </blockquote>
            <div className="mt-7 pt-5 border-t border-[#0A2E22]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <div className="text-base font-semibold text-[#0A2E22]">
                  {current.guardianName}
                </div>
                <div className="text-xs text-[#10241C]/65 mt-0.5">
                  {current.role} · {current.city}
                </div>
              </div>
              <div className="text-xs font-medium text-[#0A2E22]/80">
                {current.outcome}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Swipe Hint & Indicator Dots */}
      <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <span className="text-[11px] text-[#10241C]/50 sm:hidden">
          Swipe left or right to read more endorsements
        </span>
        <div className="flex items-center justify-center gap-2 sm:mx-auto">
          {TESTIMONIALS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setDirection(index > activeIndex ? 1 : -1);
                setActiveIndex(index);
              }}
              aria-label={`View testimonial from ${item.guardianName}`}
              className="p-1.5 cursor-pointer"
            >
              <span
                className={`block h-2 rounded-full transition-all duration-200 ${
                  index === activeIndex
                    ? 'w-7 bg-[#0A2E22]'
                    : 'w-2 bg-[#0A2E22]/20 hover:bg-[#B88B28]'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
