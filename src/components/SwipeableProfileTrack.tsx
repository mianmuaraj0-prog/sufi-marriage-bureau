import React, {useRef, useState} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {MatrimonialProfile} from '../types/marriage';
import {ProfileCard} from './ProfileCard';
import {StaggerGrid, StaggerItem} from './MotionPrimitives';

interface SwipeableProfileTrackProps {
  profiles: MatrimonialProfile[];
  onSelectProfile: (profile: MatrimonialProfile) => void;
}

export function SwipeableProfileTrack({
  profiles,
  onSelectProfile,
}: SwipeableProfileTrackProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeDot, setActiveDot] = useState(0);

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el || profiles.length === 0) return;
    const cardWidth = el.scrollWidth / profiles.length;
    if (cardWidth > 0) {
      const idx = Math.min(
        profiles.length - 1,
        Math.max(0, Math.round(el.scrollLeft / cardWidth))
      );
      setActiveDot(idx);
    }
  };

  const scrollToIndex = (index: number) => {
    const el = trackRef.current;
    if (!el || profiles.length === 0) return;
    const clamped = Math.max(0, Math.min(profiles.length - 1, index));
    const cardWidth = el.scrollWidth / profiles.length;
    el.scrollTo({left: clamped * cardWidth, behavior: 'smooth'});
    setActiveDot(clamped);
  };

  return (
    <div>
      {/* Mobile & Tablet Swipeable Snap Track */}
      <div className="lg:hidden">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 -mx-4 px-4 no-scrollbar"
        >
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className="w-[85vw] max-w-[350px] shrink-0 snap-center"
            >
              <ProfileCard profile={profile} onSelect={onSelectProfile} />
            </div>
          ))}
        </div>

        {/* Mobile Swipe Controls & Indicators */}
        {profiles.length > 1 && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-[#10241C]/60">
              Swipe to browse profiles
            </span>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 mr-1">
                {profiles.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => scrollToIndex(i)}
                    aria-label={`Go to profile ${i + 1}`}
                    className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                      i === activeDot
                        ? 'w-5 bg-[#0A2E22]'
                        : 'w-2 bg-[#0A2E22]/20'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => scrollToIndex(activeDot - 1)}
                disabled={activeDot === 0}
                aria-label="Previous profile card"
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#0A2E22]/15 bg-white flex items-center justify-center text-[#0A2E22] disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToIndex(activeDot + 1)}
                disabled={activeDot === profiles.length - 1}
                aria-label="Next profile card"
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#0A2E22]/15 bg-white flex items-center justify-center text-[#0A2E22] disabled:opacity-35 active:scale-95 transition-transform cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Desktop 3-Column Grid */}
      <StaggerGrid className="hidden lg:grid lg:grid-cols-3 gap-6">
        {profiles.map((profile) => (
          <StaggerItem key={profile.id}>
            <ProfileCard profile={profile} onSelect={onSelectProfile} />
          </StaggerItem>
        ))}
      </StaggerGrid>
    </div>
  );
}
