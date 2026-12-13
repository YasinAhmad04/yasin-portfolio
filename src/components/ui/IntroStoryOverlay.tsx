'use client';

import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { INTRO_CAPTIONS, INTRO_TOTAL_DURATION } from '@/data/portfolio';

interface IntroStoryOverlayProps {
  introTime: number;
  totalDuration: number;
  onSkipIntro: () => void;
}

export default function IntroStoryOverlay({
  introTime,
  totalDuration,
  onSkipIntro,
}: IntroStoryOverlayProps) {
  const effectiveDuration = totalDuration > 0 ? totalDuration : INTRO_TOTAL_DURATION;
  const normalizedScriptTime =
    (Math.min(introTime, effectiveDuration) / effectiveDuration) * INTRO_TOTAL_DURATION;

  const activeCue = useMemo(() => {
    return (
      INTRO_CAPTIONS.find(
        (c) => normalizedScriptTime >= c.startTime && normalizedScriptTime < c.endTime
      ) ?? INTRO_CAPTIONS[INTRO_CAPTIONS.length - 1]
    );
  }, [normalizedScriptTime]);

  const progressPct = Math.min(100, Math.max(0, (introTime / effectiveDuration) * 100));

  return (
    <motion.div
      key="intro-story-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } }}
      exit={{ opacity: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } }}
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end px-6 pb-8 sm:px-10 sm:pb-11"
    >
      {/* Pitch-black gradient veil keeping borderless subtitles effortless to read */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64"
        style={{
          background:
            'linear-gradient(to top, rgba(1, 2, 4, 0.96) 0%, rgba(1, 2, 4, 0.68) 50%, rgba(1, 2, 4, 0) 100%)',
        }}
      />

      {/* Minimal Centered Cinematic Subtitles */}
      <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center">
        <div className="flex min-h-[4.5rem] items-center justify-center text-center sm:min-h-[5rem]">
          <AnimatePresence mode="wait">
            <motion.p
              key={activeCue.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl font-display text-xl font-normal leading-snug tracking-[-0.02em] text-white drop-shadow-[0_2px_18px_rgba(1,2,4,0.98)] sm:text-[26px]"
            >
              {activeCue.text}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Razor-thin minimal progress hairline */}
        <div className="mt-5 h-[1px] w-full max-w-md overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-white/70 transition-[width] duration-150 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Bottom-right plain minimal "Skip intro" trigger */}
      <div className="relative mt-2 flex justify-end">
        <button
          type="button"
          onClick={onSkipIntro}
          className="pointer-events-auto font-sans text-[13px] font-normal text-[#8b95a5] transition-colors duration-200 hover:text-white"
        >
          Skip intro
        </button>
      </div>
    </motion.div>
  );
}
