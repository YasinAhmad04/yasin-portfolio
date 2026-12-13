'use client';

import React from 'react';
import { CONSTELLATION_NODES, ConstellationNodeData, NodeId } from '@/data/portfolio';
import { soundEngine } from '@/lib/soundEngine';

interface WebGLFallbackProps {
  activeNodeId: NodeId | null;
  hoveredNodeId: NodeId | null;
  onSelectNode: (id: NodeId) => void;
  onHoverNode: (id: NodeId | null) => void;
  dimmed: boolean;
}

// Asymmetric organic cluster positions in 2D percentage space
const NODE_2D_POS: Record<NodeId, { x: number; y: number }> = {
  yasin: { x: 48, y: 48 },
  connect: { x: 22, y: 74 },
  diu: { x: 28, y: 28 },
  research: { x: 58, y: 24 },
  stack: { x: 77, y: 45 },
  projects: { x: 64, y: 71 },
};

export default function WebGLFallback({
  activeNodeId,
  hoveredNodeId,
  onSelectNode,
  onHoverNode,
  dimmed,
}: WebGLFallbackProps) {
  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#010204] transition-all duration-700 ${
        dimmed ? 'scale-[0.985] opacity-40 blur-[3px]' : 'opacity-100'
      }`}
      style={{
        backgroundImage: [
          'radial-gradient(ellipse 68% 54% at 22% 78%, rgba(10, 21, 48, 0.06), transparent 72%)',
          'radial-gradient(ellipse 64% 50% at 78% 24%, rgba(10, 21, 48, 0.045), transparent 70%)',
        ].join(', '),
      }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {/* Cobalt blue Connect -> Yasin arc */}
        <path
          d="M 22 74 Q 31 66 48 48"
          fill="none"
          stroke="#5b8cff"
          strokeWidth="0.28"
          strokeOpacity="0.6"
        />
        {/* Delicate cluster filaments */}
        <path
          d="M 48 48 Q 36 33 28 28"
          fill="none"
          stroke="#8f9fb8"
          strokeWidth="0.12"
          strokeOpacity="0.24"
        />
        <path
          d="M 48 48 Q 51 31 58 24"
          fill="none"
          stroke="#8f9fb8"
          strokeWidth="0.12"
          strokeOpacity="0.24"
        />
        <path
          d="M 48 48 Q 64 42 77 45"
          fill="none"
          stroke="#8f9fb8"
          strokeWidth="0.12"
          strokeOpacity="0.24"
        />
        <path
          d="M 48 48 Q 58 63 64 71"
          fill="none"
          stroke="#8f9fb8"
          strokeWidth="0.12"
          strokeOpacity="0.24"
        />
        <path
          d="M 28 28 Q 42 20 58 24"
          fill="none"
          stroke="#8f9fb8"
          strokeWidth="0.1"
          strokeOpacity="0.16"
        />
      </svg>

      {CONSTELLATION_NODES.map((node: ConstellationNodeData) => {
        const pos = NODE_2D_POS[node.id];
        const highlighted = activeNodeId === node.id || hoveredNodeId === node.id;
        const isCobalt = node.id === 'connect';

        return (
          <button
            key={node.id}
            type="button"
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            onMouseEnter={() => {
              onHoverNode(node.id);
              soundEngine.playChime(node.chimeIndex);
            }}
            onMouseLeave={() => onHoverNode(null)}
            onClick={() => {
              soundEngine.playClick();
              soundEngine.playWhoosh();
              onSelectNode(node.id);
            }}
            className="group absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
          >
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isCobalt
                  ? 'bg-[#9ec0ff] shadow-[0_0_18px_#5b8cff]'
                  : 'bg-white shadow-[0_0_12px_#ffffff]'
              }`}
            />
            <span
              className={`ml-3 whitespace-nowrap font-sans text-[13.5px] transition-colors duration-200 ${
                highlighted ? 'text-white' : 'text-[#c2cde0]'
              }`}
            >
              {node.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
