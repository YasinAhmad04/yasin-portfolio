'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence } from 'framer-motion';
import { INTRO_CAPTIONS, INTRO_TOTAL_DURATION, NodeId } from '@/data/portfolio';
import { soundEngine } from '@/lib/soundEngine';
import type { AppPhase } from '@/components/canvas/CelestialCanvas';
import IntroGate from '@/components/ui/IntroGate';
import IntroStoryOverlay from '@/components/ui/IntroStoryOverlay';
import TopHud from '@/components/ui/TopHud';
import NodeDetailPanel from '@/components/ui/NodeDetailPanel';
import ExploreBentoView from '@/components/ui/ExploreBentoView';

const CelestialCanvas = dynamic(() => import('@/components/canvas/CelestialCanvas'), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#010204]" />,
});

export default function PortfolioExperience() {
  const [phase, setPhase] = useState<AppPhase>('gate');
  const [introTime, setIntroTime] = useState(0);
  const [introDuration, setIntroDuration] = useState(INTRO_TOTAL_DURATION);
  const [activeNodeId, setActiveNodeId] = useState<NodeId | null>(null);
  const [exploredNodes, setExploredNodes] = useState<NodeId[]>([]);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const usingSpeechFallbackRef = useRef(false);
  const introRafRef = useRef<number>(0);
  const lastCueTargetRef = useRef<NodeId | null>(null);

  const handleSelectNode = useCallback((id: NodeId | null) => {
    setActiveNodeId(id);
    if (id) {
      setExploredNodes((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
  }, []);

  const stopVoiceAndLoop = useCallback(() => {
    if (introRafRef.current) {
      cancelAnimationFrame(introRafRef.current);
      introRafRef.current = 0;
    }
    if (voiceAudioRef.current) {
      try {
        voiceAudioRef.current.pause();
        voiceAudioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      voiceAudioRef.current = null;
    }
    if (
      usingSpeechFallbackRef.current &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      usingSpeechFallbackRef.current = false;
    }
    soundEngine.duckForVoice(false);
  }, []);

  const finishIntro = useCallback(() => {
    stopVoiceAndLoop();
    setPhase('constellation');
    soundEngine.playWhoosh();
  }, [stopVoiceAndLoop]);

  // Web Speech API male voice fallback ONLY if /intro-voice.mp3 fails to load or play
  const startWebSpeechFallback = useCallback((muted: boolean) => {
    if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const fullNarration = INTRO_CAPTIONS.map((c) => c.text).join(' ');
      const utterance = new SpeechSynthesisUtterance(fullNarration);
      utterance.lang = 'en-US';
      utterance.rate = 0.96;
      utterance.pitch = 0.98;

      const voices = window.speechSynthesis.getVoices();
      const maleVoice =
        voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            /Brian|Andrew|Guy|David|Mark|Daniel|Christopher|Eric|Male/i.test(v.name)
        ) ?? voices.find((v) => v.lang.startsWith('en'));

      if (maleVoice) {
        utterance.voice = maleVoice;
      }

      usingSpeechFallbackRef.current = true;
      soundEngine.duckForVoice(true);
      utterance.onend = () => {
        soundEngine.duckForVoice(false);
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      usingSpeechFallbackRef.current = false;
    }
  }, []);

  const startGuidedStory = useCallback(
    async (forceUnmute: boolean) => {
      stopVoiceAndLoop();
      setActiveNodeId(null);
      setExploreOpen(false);
      setIntroTime(0);
      setIntroDuration(INTRO_TOTAL_DURATION);
      lastCueTargetRef.current = null;

      let currentlyMuted = isMuted;
      if (forceUnmute) {
        await soundEngine.init(true);
        setIsMuted(false);
        currentlyMuted = false;
      } else if (!soundEngine.initialized && !currentlyMuted) {
        await soundEngine.init(true);
      }

      soundEngine.playClick();
      setPhase('intro');

      // Primary path: play studio-mastered neural male voiceover directly from /intro-voice.mp3
      let usingAudioClock = false;
      try {
        soundEngine.duckForVoice(true);

        const audio = new Audio('/intro-voice.mp3?v=andrewPeaceful');
        audio.preload = 'auto';
        audio.volume = 1.0;
        audio.playbackRate = 1.0;
        voiceAudioRef.current = audio;

        audio.addEventListener('loadedmetadata', () => {
          if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 1) {
            setIntroDuration(audio.duration);
          }
        });

        audio.addEventListener('ended', () => {
          finishIntro();
        });

        soundEngine.attachVoiceElement(audio);
        await audio.play();
        usingAudioClock = true;
      } catch {
        voiceAudioRef.current = null;
        soundEngine.duckForVoice(false);
        usingAudioClock = false;
        startWebSpeechFallback(currentlyMuted);
      }

      const startWall = performance.now();

      const tick = (now: number) => {
        let elapsed = (now - startWall) / 1000;
        let duration = INTRO_TOTAL_DURATION;

        if (usingAudioClock && voiceAudioRef.current) {
          elapsed = voiceAudioRef.current.currentTime;
          if (
            voiceAudioRef.current.duration &&
            Number.isFinite(voiceAudioRef.current.duration) &&
            voiceAudioRef.current.duration > 1
          ) {
            duration = voiceAudioRef.current.duration;
          }
        }

        setIntroTime(elapsed);

        const scriptMappedTime = (Math.min(elapsed, duration) / duration) * INTRO_TOTAL_DURATION;
        const cue = INTRO_CAPTIONS.find(
          (c) => scriptMappedTime >= c.startTime && scriptMappedTime < c.endTime
        );
        if (cue && cue.targetNode !== lastCueTargetRef.current) {
          lastCueTargetRef.current = cue.targetNode;
          soundEngine.playWhoosh();
        }

        if (!usingAudioClock && elapsed >= INTRO_TOTAL_DURATION) {
          finishIntro();
          return;
        }

        introRafRef.current = requestAnimationFrame(tick);
      };

      introRafRef.current = requestAnimationFrame(tick);
    },
    [finishIntro, isMuted, startWebSpeechFallback, stopVoiceAndLoop]
  );

  useEffect(() => {
    return () => {
      stopVoiceAndLoop();
    };
  }, [stopVoiceAndLoop]);

  const handleSkipFromGate = useCallback(() => {
    stopVoiceAndLoop();
    setPhase('constellation');
  }, [stopVoiceAndLoop]);

  const handleSkipDuringIntro = useCallback(() => {
    soundEngine.playClick();
    finishIntro();
  }, [finishIntro]);

  const handleToggleMute = useCallback(async () => {
    const nextMuted = await soundEngine.toggleMute();
    setIsMuted(nextMuted);
    if (
      nextMuted &&
      usingSpeechFallbackRef.current &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
    }
    if (!nextMuted) {
      soundEngine.playClick();
    }
  }, []);

  const handleToggleExplore = useCallback(() => {
    setExploreOpen((prev) => {
      const next = !prev;
      if (next) {
        setActiveNodeId(null);
      }
      return next;
    });
  }, []);

  const handleFlyToNodeFromExplore = useCallback(
    (id: NodeId) => {
      setExploreOpen(false);
      handleSelectNode(id);
    },
    [handleSelectNode]
  );

  const handleBrandClick = useCallback(() => {
    if (phase === 'intro') {
      finishIntro();
      return;
    }
    setExploreOpen(false);
    if (activeNodeId !== null) {
      soundEngine.playWhoosh();
      setActiveNodeId(null);
    }
  }, [activeNodeId, finishIntro, phase]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#010204] select-none">
      {/* Full-viewport 3D Celestial Constellation & Intro Nebula */}
      <div className="absolute inset-0 z-0">
        <CelestialCanvas
          phase={phase}
          introTime={
            introDuration > 0
              ? (Math.min(introTime, introDuration) / introDuration) * INTRO_TOTAL_DURATION
              : introTime
          }
          activeNodeId={activeNodeId}
          exploreOpen={exploreOpen}
          onSelectNode={handleSelectNode}
        />
      </div>

      {/* Ultra-Minimal Borderless Top HUD */}
      <TopHud
        phase={phase}
        exploreOpen={exploreOpen}
        isMuted={isMuted}
        activeNodeId={activeNodeId}
        exploredNodes={exploredNodes}
        onBrandClick={handleBrandClick}
        onToggleExplore={handleToggleExplore}
        onSelectProgressNode={handleFlyToNodeFromExplore}
        onReplayStory={() => startGuidedStory(true)}
        onToggleMute={handleToggleMute}
      />

      {/* Phase Overlays */}
      <AnimatePresence mode="wait">
        {phase === 'gate' && (
          <IntroGate
            onStartWithSound={() => startGuidedStory(true)}
            onSkipStory={handleSkipFromGate}
          />
        )}

        {phase === 'intro' && (
          <IntroStoryOverlay
            introTime={introTime}
            totalDuration={introDuration}
            onSkipIntro={handleSkipDuringIntro}
          />
        )}
      </AnimatePresence>

      {/* Focused Node Detail Drawer + "← Pull back" Control */}
      {phase === 'constellation' && !exploreOpen && (
        <NodeDetailPanel
          activeNodeId={activeNodeId}
          onClose={() => {
            soundEngine.playWhoosh();
            setActiveNodeId(null);
          }}
          onSelectNode={handleSelectNode}
          onOpenExplore={() => {
            setActiveNodeId(null);
            setExploreOpen(true);
          }}
        />
      )}

      {/* Academic & Recruiter Index ("Explore" Mode) with "Fly to it →" actions */}
      {phase === 'constellation' && (
        <ExploreBentoView
          open={exploreOpen}
          onClose={() => setExploreOpen(false)}
          onFlyToNode={handleFlyToNodeFromExplore}
        />
      )}
    </main>
  );
}
