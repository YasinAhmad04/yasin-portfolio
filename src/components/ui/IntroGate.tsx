'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2 } from 'lucide-react';

interface IntroGateProps {
  onStartWithSound: () => void;
  onSkipStory: () => void;
}

export default function IntroGate({ onStartWithSound, onSkipStory }: IntroGateProps) {
  const [waking, setWaking] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setWaking(false);
    }, 1150);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <motion.div
      key="intro-gate-root"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.012, transition: { duration: 0.95, ease: [0.22, 1, 0.36, 1] } }}
      className="fixed inset-0 z-30 h-screen w-screen overflow-hidden"
    >
      <AnimatePresence mode="wait">
        {waking ? (
          <motion.div
            key="waking-preloader"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] } }}
            className="flex h-screen w-screen items-center justify-center bg-[#010204]"
          >
            <p className="font-sans text-[13px] font-normal tracking-[0.02em] text-zinc-400">
              Waking the mind…
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="intro-gate-content"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-screen w-screen flex-col items-center justify-end overflow-hidden px-6 pb-[9vh]"
          >
            <p className="mb-2.5 text-center font-sans text-[13px] font-normal text-zinc-400">
              Yasin Ahmad Abdullah · CSE Undergraduate at DIU
            </p>

            <h1 className="whitespace-nowrap text-center font-sans text-[clamp(2rem,3.8vw,3.35rem)] font-light leading-[1.1] tracking-[-0.03em] text-white">
              Step inside my mind.
            </h1>

            <p className="mt-4 max-w-xs text-center font-sans text-[14px] leading-[1.6] text-zinc-400">
              A short story in an AI voice,
              <br />
              just under a minute. Then explore
              <br />
              my research, stack, and work.
            </p>

            <button
              type="button"
              onClick={onStartWithSound}
              className="mt-6 inline-flex items-center justify-center gap-2.5 rounded-full border border-white/25 bg-black/40 px-6 py-3 font-sans text-[14px] font-medium text-white transition-all duration-300 hover:border-indigo-300/60 hover:shadow-[0_0_24px_rgba(120,145,255,0.28)]"
            >
              <Volume2 className="h-4 w-4 text-white/90" />
              <span>Step inside, sound on</span>
            </button>

            <button
              type="button"
              onClick={onSkipStory}
              className="mt-4 font-sans text-[13px] text-zinc-400 underline underline-offset-4 transition-colors duration-200 hover:text-white"
            >
              Skip the story
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
