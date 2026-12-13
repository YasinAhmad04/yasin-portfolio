'use client';

import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { CONSTELLATION_NODES, NodeId, PERSONA } from '@/data/portfolio';
import { soundEngine } from '@/lib/soundEngine';
import type { AppPhase } from '@/components/canvas/CelestialCanvas';

interface TopHudProps {
  phase: AppPhase;
  exploreOpen: boolean;
  isMuted: boolean;
  activeNodeId: NodeId | null;
  exploredNodes: NodeId[];
  onBrandClick: () => void;
  onToggleExplore: () => void;
  onSelectProgressNode: (id: NodeId) => void;
  onReplayStory: () => void;
  onToggleMute: () => void;
}

export default function TopHud({
  phase,
  exploreOpen,
  isMuted,
  activeNodeId,
  exploredNodes,
  onBrandClick,
  onToggleExplore,
  onSelectProgressNode,
  onReplayStory,
  onToggleMute,
}: TopHudProps) {
  const [bars, setBars] = useState<number[]>([0.2, 0.2, 0.2]);

  useEffect(() => {
    let rafId = 0;
    let lastTick = 0;

    const update = (now: number) => {
      if (now - lastTick > 80) {
        lastTick = now;
        setBars(soundEngine.getVisualizerBars(3));
      }
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [isMuted]);

  if (phase === 'gate') return null;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-5 sm:px-10 sm:py-7">
      {/* Top-left: subtle minimal Yasin wordmark + plain clean Explore link */}
      <div className="pointer-events-auto flex min-w-[140px] items-center gap-5">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onBrandClick();
          }}
          className="font-sans text-[14px] font-medium tracking-tight text-white/95 transition-opacity duration-200 hover:text-white"
        >
          {PERSONA.shortName}
        </button>

        {phase === 'constellation' && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onToggleExplore();
            }}
            className="font-sans text-[13px] font-normal tracking-[0.01em] text-[#9aa6bd] transition-colors duration-200 hover:text-white"
          >
            {exploreOpen ? 'Constellation' : 'Explore'}
          </button>
        )}
      </div>

      {/* Top-center: minimal story/exploration progress indicators */}
      {phase === 'constellation' && (
        <div
          className="pointer-events-auto flex items-center gap-2.5"
          aria-label={`Explored ${exploredNodes.length} of ${CONSTELLATION_NODES.length} nodes`}
        >
          {CONSTELLATION_NODES.map((node) => {
            const isExplored = exploredNodes.includes(node.id);
            const isCurrent = activeNodeId === node.id;

            return (
              <button
                key={node.id}
                type="button"
                title={node.label}
                aria-label={`${node.label}${isExplored ? ' (explored)' : ''}`}
                onClick={() => {
                  soundEngine.playClick();
                  soundEngine.playWhoosh();
                  onSelectProgressNode(node.id);
                }}
                className="group flex h-4 w-4 items-center justify-center focus:outline-none"
              >
                <span
                  className={`block h-[7px] w-[7px] rounded-full border transition-all duration-300 ${
                    isCurrent
                      ? 'scale-125 border-white bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]'
                      : isExplored
                      ? 'border-[#d8e2f8] bg-[#d8e2f8]/80'
                      : 'border-[#8b95a5]/45 bg-transparent group-hover:border-white/80'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Top-right: plain text trigger "Intro" next to minimal speaker/visualizer toggle */}
      <nav
        aria-label="Story and Audio Controls"
        className="pointer-events-auto flex min-w-[140px] items-center justify-end gap-5"
      >
        {phase === 'constellation' && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onReplayStory();
            }}
            className="font-sans text-[13px] font-normal tracking-[0.01em] text-[#9aa6bd] transition-colors duration-200 hover:text-white"
          >
            Intro
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          className="group inline-flex items-center gap-2 font-sans text-[13px] font-normal tracking-[0.01em] text-[#9aa6bd] transition-colors duration-200 hover:text-white"
        >
          {isMuted ? (
            <VolumeX className="h-3.5 w-3.5 text-[#8b95a5] transition-colors group-hover:text-white" />
          ) : (
            <span className="flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5 text-white/85" />
              <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
                {bars.map((level, idx) => (
                  <span
                    key={idx}
                    className="w-[1.5px] rounded-full bg-white/80 transition-[height] duration-100"
                    style={{ height: `${Math.max(3, Math.round(level * 11))}px` }}
                  />
                ))}
              </span>
            </span>
          )}
          <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Sound on'}</span>
        </button>
      </nav>
    </header>
  );
}
