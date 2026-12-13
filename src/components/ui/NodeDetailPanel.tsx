'use client';

import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Github,
  GraduationCap,
  Linkedin,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CONSTELLATION_NODES,
  CORE_SKILLS,
  FEATURED_PROJECTS,
  NodeId,
  PERSONA,
} from '@/data/portfolio';
import { soundEngine } from '@/lib/soundEngine';

interface NodeDetailPanelProps {
  activeNodeId: NodeId | null;
  onClose: () => void;
  onSelectNode: (id: NodeId) => void;
  onOpenExplore: () => void;
}

export default function NodeDetailPanel({
  activeNodeId,
  onClose,
  onSelectNode,
  onOpenExplore,
}: NodeDetailPanelProps) {
  const currentIndex = CONSTELLATION_NODES.findIndex((n) => n.id === activeNodeId);
  const activeNode = currentIndex >= 0 ? CONSTELLATION_NODES[currentIndex] : null;

  useEffect(() => {
    if (!activeNodeId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundEngine.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeNodeId, onClose]);

  const navigateStep = (delta: number) => {
    if (currentIndex < 0) return;
    const nextIdx =
      (currentIndex + delta + CONSTELLATION_NODES.length) % CONSTELLATION_NODES.length;
    soundEngine.playClick();
    soundEngine.playWhoosh();
    onSelectNode(CONSTELLATION_NODES[nextIdx].id);
  };

  return (
    <AnimatePresence>
      {activeNode && (
        <>
          {/* Sleek floating "← Pull back" button in the upper-left open canvas area */}
          <motion.button
            key="pull-back-pill"
            type="button"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              soundEngine.playClick();
              soundEngine.playWhoosh();
              onClose();
            }}
            className="fixed left-6 top-16 z-30 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/65 px-4 py-2 font-sans text-[13px] font-normal text-zinc-300 backdrop-blur-md transition-all duration-200 hover:border-white/40 hover:bg-white/[0.07] hover:text-white sm:left-10 sm:top-20"
          >
            <span>← Pull back</span>
          </motion.button>

          {/* Soft click-away backdrop tint on mobile */}
          <motion.div
            key="node-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="fixed inset-0 z-20 bg-black/40 backdrop-blur-[1px] lg:pointer-events-none lg:bg-transparent lg:backdrop-blur-0"
          />

          <motion.aside
            key={activeNode.id}
            initial={{ opacity: 0, x: 22, scale: 0.992 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 16, scale: 0.995 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            aria-label={activeNode.label}
            className="fixed inset-x-4 bottom-4 top-28 z-30 flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#05070c]/88 shadow-[0_24px_80px_-12px_rgba(0,0,0,0.95)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-20 sm:w-[450px]"
          >
            <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-white/30 to-transparent" />

            {/* Panel Header */}
            <div className="flex items-start justify-between border-b border-white/10 px-6 py-5">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                  {activeNode.shortTag}
                </p>
                <h2 className="mt-1 font-display text-xl font-medium tracking-[-0.02em] text-white">
                  {activeNode.label}
                </h2>
                <p className="mt-0.5 font-sans text-xs text-zinc-400">
                  {activeNode.subtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                aria-label="Close detail panel"
                className="rounded-full border border-white/12 bg-white/[0.04] p-2 text-zinc-400 transition-all duration-200 hover:border-white/35 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Detail Content */}
            <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {(activeNode.id === 'yasin' || activeNode.id === 'diu') && (
                <div className="flex items-center gap-4 rounded-xl border border-white/12 bg-white/[0.03] p-3.5">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-200/10 ring-1 ring-white/20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={PERSONA.photo}
                      alt={PERSONA.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-zinc-300">
                      <GraduationCap className="h-3 w-3 text-zinc-300" />
                      <span>DIU · B.Sc. in CSE</span>
                    </div>
                    <h3 className="mt-1.5 truncate font-display text-base font-medium text-white">
                      {PERSONA.name}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                      {PERSONA.university}
                    </p>
                  </div>
                </div>
              )}

              <p className="font-sans text-sm leading-relaxed text-zinc-300">
                {activeNode.summary}
              </p>

              {activeNode.id === 'stack' && (
                <div className="grid grid-cols-2 gap-2.5">
                  {CORE_SKILLS.map((skill) => (
                    <div
                      key={skill.name}
                      className="rounded-xl border border-white/12 bg-white/[0.03] p-3.5 transition-colors hover:border-white/30"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-medium text-white">
                          {skill.name}
                        </span>
                        <Cpu className="h-3.5 w-3.5 text-zinc-400" />
                      </div>
                      <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-zinc-400">
                        {skill.tag}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                        {skill.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeNode.id === 'projects' && (
                <div className="space-y-3">
                  {FEATURED_PROJECTS.map((proj) => (
                    <a
                      key={proj.title}
                      href={proj.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block rounded-xl border border-white/12 bg-white/[0.03] p-4 transition-all duration-300 hover:border-white/35 hover:bg-white/[0.06]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-zinc-400">
                            {proj.domain}
                          </p>
                          <h3 className="mt-1 font-display text-sm font-medium text-white">
                            {proj.title}
                          </h3>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                        {proj.summary}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {proj.stack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-zinc-200"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </a>
                  ))}
                </div>
              )}

              {activeNode.id === 'connect' && (
                <div className="space-y-2.5">
                  <a
                    href={PERSONA.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between rounded-xl border border-white/12 bg-white/[0.03] p-4 transition-all duration-300 hover:border-white/35 hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-white">
                        <Github className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-medium text-white">
                          GitHub Profile
                        </p>
                        <p className="font-mono text-xs text-zinc-400">
                          {PERSONA.githubHandle}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                  </a>

                  <a
                    href={PERSONA.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between rounded-xl border border-white/12 bg-white/[0.03] p-4 transition-all duration-300 hover:border-white/35 hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-white">
                        <Linkedin className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-medium text-white">
                          LinkedIn Network
                        </p>
                        <p className="font-mono text-xs text-zinc-400">
                          in/{PERSONA.linkedinHandle}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                  </a>
                </div>
              )}

              {(activeNode.id === 'yasin' ||
                activeNode.id === 'diu' ||
                activeNode.id === 'research') && (
                <div className="space-y-2.5">
                  {activeNode.highlights.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-white/10 bg-white/[0.025] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-medium text-white">
                          {item.title}
                        </h3>
                        {item.meta && (
                          <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] text-zinc-300">
                            {item.meta}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeNode.id === 'yasin' && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenExplore();
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.05] px-4 py-2.5 text-xs font-medium text-white transition-all hover:border-white/45 hover:bg-white/[0.1]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-zinc-200" />
                  <span>Open Full Index (Explore)</span>
                </button>
              )}
            </div>

            {/* Footer Node Stepper */}
            <div className="flex items-center justify-between border-t border-white/10 bg-black/50 px-6 py-3.5">
              <button
                type="button"
                onClick={() => navigateStep(-1)}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 transition-colors hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>

              <div className="flex items-center gap-1.5">
                {CONSTELLATION_NODES.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    aria-label={`Jump to ${n.label}`}
                    onClick={() => {
                      if (n.id === activeNode.id) return;
                      soundEngine.playClick();
                      soundEngine.playWhoosh();
                      onSelectNode(n.id);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      n.id === activeNode.id
                        ? 'w-5 bg-white'
                        : 'w-1.5 bg-white/25 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => navigateStep(1)}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 transition-colors hover:text-white"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
