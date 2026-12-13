'use client';

import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  BrainCircuit,
  Github,
  GraduationCap,
  Linkedin,
  Orbit,
  Terminal,
} from 'lucide-react';
import {
  CONSTELLATION_NODES,
  CORE_SKILLS,
  FEATURED_PROJECTS,
  NodeId,
  PERSONA,
  RESEARCH_PILLARS,
  SkillCardData,
} from '@/data/portfolio';
import { soundEngine } from '@/lib/soundEngine';

interface ExploreBentoViewProps {
  open: boolean;
  onClose: () => void;
  onFlyToNode: (id: NodeId) => void;
}

function FlyToStarButton({
  label = 'Fly to it →',
  onClick,
}: {
  label?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        soundEngine.playClick();
        soundEngine.playWhoosh();
        onClick();
      }}
      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 font-sans text-xs font-medium text-zinc-300 transition-all duration-200 hover:border-white/45 hover:bg-white/[0.1] hover:text-white"
    >
      <span>{label}</span>
    </button>
  );
}

// Spotlight-hover card tracking mouse cursor coordinates
function SpotlightSkillCard({
  skill,
  onFly,
}: {
  skill: SkillCardData;
  onFly: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => soundEngine.playClick()}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
      onClick={() => {
        soundEngine.playClick();
        soundEngine.playWhoosh();
        onFly();
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onFly();
        }
      }}
      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-white/12 bg-[#07090f]/90 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/35"
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${coords.x}px ${coords.y}px, rgba(255, 255, 255, 0.09), transparent 75%)`,
        }}
      />

      <div className="relative z-10">
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] text-zinc-300">
            {skill.tag}
          </span>
          <Terminal className="h-4 w-4 text-zinc-500 transition-colors group-hover:text-white" />
        </div>

        <h3 className="mt-3.5 font-display text-xl font-medium tracking-[-0.02em] text-white">
          {skill.name}
        </h3>
        <p className="mt-0.5 font-sans text-xs text-zinc-400">{skill.category}</p>

        <p className="mt-3 text-xs leading-relaxed text-zinc-400">{skill.description}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {skill.capabilities.map((cap) => (
            <span
              key={cap}
              className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-300"
            >
              {cap}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ExploreBentoView({
  open,
  onClose,
  onFlyToNode,
}: ExploreBentoViewProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          key="explore-bento-view"
          initial={{ opacity: 0, y: 10, scale: 0.994 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.996 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Everything in my mind"
          className="custom-scrollbar fixed inset-0 z-30 overflow-y-auto bg-[#010204]/90 px-4 pb-16 pt-24 backdrop-blur-xl sm:px-8 sm:pt-28"
        >
          {/* Sticky top gradient scrim beneath floating Top HUD */}
          <div
            className="pointer-events-none fixed inset-x-0 top-0 z-30 h-24"
            style={{
              background:
                'linear-gradient(to bottom, rgba(1, 2, 4, 0.96) 0%, rgba(1, 2, 4, 0.72) 58%, rgba(1, 2, 4, 0) 100%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-6xl space-y-7">
            {/* Editorial Kerago-Inspired Index Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-sans text-3xl font-light tracking-[-0.03em] text-white sm:text-4xl">
                  Everything in my mind
                </h1>
                <p className="mt-1.5 font-sans text-sm text-zinc-400">
                  Tap a light to read it, or fly to it.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {CONSTELLATION_NODES.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      soundEngine.playWhoosh();
                      onFlyToNode(node.id);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 font-sans text-xs text-zinc-300 transition-all hover:border-white/40 hover:bg-white/[0.08] hover:text-white"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
                    <span>{node.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Top Hero Bento Row: Portrait Card + Academic & Research Summary */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Portrait Card (/profile.jpeg) */}
              <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/12 bg-[#06080e]/92 p-5 sm:flex-row sm:items-center lg:col-span-5 lg:flex-col lg:items-stretch">
                <div className="relative mx-auto aspect-[4/4.6] w-full max-w-[270px] overflow-hidden rounded-2xl bg-[#e9effd] ring-1 ring-white/20 sm:mx-0 sm:w-48 lg:w-full lg:max-w-none">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={PERSONA.photo}
                    alt={PERSONA.name}
                    className="h-full w-full object-cover object-top transition-transform duration-700 hover:scale-[1.02]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-xl border border-white/15 bg-black/75 px-3 py-1.5 backdrop-blur-md">
                    <span className="font-mono text-[10px] tracking-[0.16em] text-white">
                      {PERSONA.monogram} · CSE
                    </span>
                    <span className="font-mono text-[10px] text-zinc-300">DIU</span>
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between gap-3 sm:ml-6 sm:mt-0 lg:ml-0 lg:mt-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                      IDENTITY
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-medium tracking-[-0.02em] text-white">
                      {PERSONA.name}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">{PERSONA.program}</p>
                    <p className="text-xs text-zinc-300">{PERSONA.university}</p>
                  </div>
                  <FlyToStarButton onClick={() => onFlyToNode('yasin')} />
                </div>
              </div>

              {/* Bio, University & Direct Links Bento Card */}
              <div className="flex flex-col justify-between rounded-3xl border border-white/12 bg-[#06080e]/92 p-6 sm:p-8 lg:col-span-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[11px] text-zinc-200">
                        <GraduationCap className="h-3.5 w-3.5 text-zinc-300" />
                        <span>Daffodil International University (DIU)</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-300">
                        <BrainCircuit className="h-3.5 w-3.5 text-zinc-300" />
                        <span>AI/ML &amp; ML Research</span>
                      </span>
                    </div>

                    <FlyToStarButton
                      label="Fly to DIU · CSE →"
                      onClick={() => onFlyToNode('diu')}
                    />
                  </div>

                  <h2 className="mt-5 font-display text-2xl font-medium leading-snug tracking-[-0.025em] text-white sm:text-3xl">
                    Exploring deep learning and machine intelligence from mathematical and systems
                    first principles.
                  </h2>

                  <p className="mt-4 font-sans text-sm leading-relaxed text-zinc-300 sm:text-base">
                    {PERSONA.bio}
                  </p>

                  <blockquote className="mt-5 border-l-2 border-white/30 pl-4 font-sans text-xs italic leading-relaxed text-zinc-400 sm:text-sm">
                    “{PERSONA.philosophy}”
                  </blockquote>
                </div>

                {/* Direct Action Links */}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={PERSONA.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.07] px-4 py-2 text-xs font-medium text-white transition-all duration-300 hover:border-white/55 hover:bg-white/[0.14]"
                    >
                      <Github className="h-3.5 w-3.5 text-zinc-200" />
                      <span>GitHub ({PERSONA.githubHandle})</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-zinc-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </a>

                    <a
                      href={PERSONA.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-4 py-2 text-xs font-medium text-zinc-200 transition-all duration-300 hover:border-white/45 hover:bg-white/[0.08] hover:text-white"
                    >
                      <Linkedin className="h-3.5 w-3.5 text-zinc-300" />
                      <span>LinkedIn</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-zinc-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </a>

                    <FlyToStarButton
                      label="Fly to Connect →"
                      onClick={() => onFlyToNode('connect')}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-xs text-zinc-300 transition-colors hover:border-white/40 hover:text-white"
                  >
                    <Orbit className="h-3.5 w-3.5 text-zinc-300" />
                    <span>Constellation</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Research Focus Bento Row */}
            <div className="rounded-3xl border border-white/12 bg-[#06080e]/90 p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                    ML RESEARCH FOCUS
                  </p>
                  <h2 className="mt-1 font-display text-xl font-medium tracking-[-0.02em] text-white">
                    AI / ML &amp; Scientific Direction
                  </h2>
                </div>
                <FlyToStarButton onClick={() => onFlyToNode('research')} />
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                {RESEARCH_PILLARS.map((pillar) => (
                  <div
                    key={pillar.code}
                    className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"
                  >
                    <span className="font-mono text-[11px] tracking-[0.18em] text-zinc-400">
                      {pillar.code}
                    </span>
                    <h3 className="mt-2 font-display text-base font-medium text-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Spotlight-Hover Core Stack Cards: PyTorch, Python, C++, C */}
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                    CORE TECHNICAL STACK
                  </p>
                  <h2 className="mt-1 font-display text-xl font-medium tracking-[-0.02em] text-white">
                    C · C++ · Python · PyTorch
                  </h2>
                </div>
                <FlyToStarButton onClick={() => onFlyToNode('stack')} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {CORE_SKILLS.map((skill) => (
                  <SpotlightSkillCard
                    key={skill.name}
                    skill={skill}
                    onFly={() => onFlyToNode('stack')}
                  />
                ))}
              </div>
            </div>

            {/* Featured AI/ML & Systems Projects */}
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-400">
                    FEATURED WORK &amp; REPOSITORIES
                  </p>
                  <h2 className="mt-1 font-display text-xl font-medium tracking-[-0.02em] text-white">
                    AI/ML Implementations &amp; Algorithmic Builds
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  <FlyToStarButton onClick={() => onFlyToNode('projects')} />
                  <a
                    href={PERSONA.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-300 transition-colors hover:text-white"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {FEATURED_PROJECTS.map((project) => (
                  <a
                    key={project.title}
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-2xl border border-white/12 bg-[#06080e]/92 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/[0.04]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-zinc-400">
                          {project.domain}
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-zinc-400 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                      </div>

                      <h3 className="mt-2.5 font-display text-base font-medium leading-snug text-white">
                        {project.title}
                      </h3>

                      <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
                        {project.summary}
                      </p>

                      <p className="mt-3 border-t border-white/10 pt-2.5 font-mono text-[10px] leading-relaxed text-zinc-500">
                        {project.architectureNote}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {project.stack.map((tech) => (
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
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
