'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  CONSTELLATION_NODES,
  ConstellationNodeData,
  INTRO_CAPTIONS,
  NodeId,
  ORBITAL_EDGES,
  OrbitalEdge,
  SatelliteSubStar,
} from '@/data/portfolio';
import { soundEngine } from '@/lib/soundEngine';
import IntroNebula from './IntroNebula';
import WebGLFallback from './WebGLFallback';

export type AppPhase = 'gate' | 'intro' | 'constellation';

interface CelestialCanvasProps {
  phase: AppPhase;
  introTime: number;
  activeNodeId: NodeId | null;
  exploreOpen: boolean;
  onSelectNode: (id: NodeId | null) => void;
}

// Soft radial glow texture for multi-layered misty star halos
function usePinpointStarTexture(): THREE.CanvasTexture | null {
  return useMemo(() => {
    if (typeof document === 'undefined') return null;
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.14, 'rgba(232, 240, 255, 0.78)');
    grad.addColorStop(0.36, 'rgba(155, 188, 255, 0.28)');
    grad.addColorStop(0.68, 'rgba(91, 140, 255, 0.06)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);
}

const DOME_VERTEX_SHADER = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// ~92% pitch-deep universe black (#010204 / #020306) with a barely-there <=0.065 hint of #0a1530
const DOME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uIntensity;
  uniform float uTime;
  varying vec3 vDir;

  float cosmicWave(vec3 p) {
    float a = sin(p.x * 2.1 + p.y * 1.4 + uTime * 0.015) * cos(p.z * 1.7 - p.x * 1.1);
    float b = sin(p.y * 3.3 - p.z * 2.2 - uTime * 0.012) * cos(p.x * 2.6 + p.y * 1.9);
    return 0.5 + 0.32 * a + 0.18 * b;
  }

  void main() {
    vec3 dir = normalize(vDir);

    vec3 deepUniverse  = vec3(0.0039, 0.0078, 0.0157); // #010204
    vec3 outerUniverse = vec3(0.0078, 0.0118, 0.0235); // #020306
    vec3 midnightHint  = vec3(0.0392, 0.0824, 0.1882); // #0a1530

    float centerFocus = smoothstep(-0.35, 0.9, -dir.z);
    vec3 col = mix(outerUniverse, deepUniverse, 0.5 + 0.5 * centerFocus);

    float fbm = cosmicWave(dir * 1.4);
    float swWisp = pow(smoothstep(-0.1, 0.8, -dir.x * 0.65 - dir.y * 0.55), 2.2) * smoothstep(0.0, 0.9, -dir.z);
    float neWisp = pow(smoothstep(-0.1, 0.8, dir.x * 0.65 + dir.y * 0.55), 2.2) * smoothstep(0.0, 0.9, -dir.z);

    float wispWeight = clamp((swWisp * fbm + neWisp * (1.0 - fbm)) * 0.06, 0.0, 0.065) * uIntensity;
    col = mix(col, midnightHint, wispWeight);

    // Subtle procedural dither so dark void transitions have zero banding
    float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.003;
    col = max(vec3(0.0), col + vec3(dither));

    gl_FragColor = vec4(col, 1.0);
  }
`;

// True deep-universe dark sky dome
function DeepSpaceNebulaDome({ phase }: { phase: AppPhase }) {
  const intensityRef = useRef(0.25);

  const uniforms = useMemo(
    () => ({
      uIntensity: { value: 0.25 },
      uTime: { value: 0 },
    }),
    []
  );

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const target = phase === 'gate' ? 0.25 : 1.0;
    intensityRef.current = THREE.MathUtils.damp(intensityRef.current, target, 1.8, dt);
    uniforms.uIntensity.value = intensityRef.current;
    uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh scale={[72, 72, 72]} renderOrder={-50}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        vertexShader={DOME_VERTEX_SHADER}
        fragmentShader={DOME_FRAGMENT_SHADER}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}

const STARFIELD_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSpeed;

  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = aColor;
    vTwinkle = 0.78 + 0.22 * sin(uTime * aSpeed + aPhase);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(1.0, -mvPosition.z)), 0.9, 4.2);
  }
`;

const STARFIELD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float d = length(centered) * 2.0;
    if (d > 1.0) discard;

    float alpha = (exp(-d * d * 5.6) * 0.92 + exp(-d * d * 2.0) * 0.18) * (1.0 - smoothstep(0.68, 1.0, d));
    alpha *= vTwinkle * uOpacity;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

const BOKEH_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aPhase;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha * (0.85 + 0.15 * sin(uTime * 0.4 + aPhase));

    vec3 pos = position;
    pos.x += sin(uTime * 0.1 + aPhase) * 0.18;
    pos.y += cos(uTime * 0.08 + aPhase * 1.3) * 0.14;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(aSize * uPixelRatio * (16.0 / max(2.0, -mvPosition.z)), 10.0, 26.0);
  }
`;

const BOKEH_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float d = length(centered) * 2.0;
    if (d > 1.0) discard;

    float bokeh = exp(-d * d * 2.6) * (1.0 - smoothstep(0.45, 1.0, d));
    float alpha = bokeh * vAlpha * uOpacity;
    if (alpha < 0.002) discard;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

// Crisp, delicate distant starfield (1,100 soft white/silver pinpoints + 16 whisper-faint depth motes)
function CosmicStarfield({ visRef }: { visRef: React.MutableRefObject<number> }) {
  const starGroupRef = useRef<THREE.Group>(null);

  const { starGeometry, starUniforms, bokehGeometry, bokehUniforms } = useMemo(() => {
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1.25;

    // Layer A: 1,100 crisp, delicate distant pinpoints
    const starCount = 1100;
    const sPos = new Float32Array(starCount * 3);
    const sSize = new Float32Array(starCount);
    const sCol = new Float32Array(starCount * 3);
    const sPhase = new Float32Array(starCount);
    const sSpeed = new Float32Array(starCount);

    const softWhite = new THREE.Color('#eef1f8');
    const silver = new THREE.Color('#b8c0d0');
    const coolSilverIce = new THREE.Color('#cad8f2');
    const warmStarlight = new THREE.Color('#f4ede0');

    let rng = 982451;
    const rand = () => {
      rng = (rng * 1664525 + 1013904223) % 4294967296;
      return rng / 4294967296;
    };

    for (let i = 0; i < starCount; i++) {
      const u = rand();
      const v = rand();
      const radius = 17 + rand() * 26;
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);

      sPos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      sPos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.78;
      sPos[i * 3 + 2] = radius * Math.cos(phi) - 4;

      sSize[i] = 0.85 + Math.pow(rand(), 2.8) * 1.65;

      const paletteRoll = rand();
      const chosen =
        paletteRoll < 0.44
          ? softWhite
          : paletteRoll < 0.78
          ? silver
          : paletteRoll < 0.93
          ? coolSilverIce
          : warmStarlight;
      sCol[i * 3] = chosen.r;
      sCol[i * 3 + 1] = chosen.g;
      sCol[i * 3 + 2] = chosen.b;

      sPhase[i] = rand() * Math.PI * 2;
      sSpeed[i] = 0.45 + rand() * 1.05;
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
    sGeo.setAttribute('aColor', new THREE.BufferAttribute(sCol, 3));
    sGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
    sGeo.setAttribute('aSpeed', new THREE.BufferAttribute(sSpeed, 1));

    const sUni = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uOpacity: { value: 0 },
    };

    // Layer B: 16 whisper-faint deep-space depth motes (no blue haze)
    const bokehCount = 16;
    const bPos = new Float32Array(bokehCount * 3);
    const bSize = new Float32Array(bokehCount);
    const bCol = new Float32Array(bokehCount * 3);
    const bAlpha = new Float32Array(bokehCount);
    const bPhase = new Float32Array(bokehCount);

    const slateSilver = new THREE.Color('#9fb2d8');
    const paleMist = new THREE.Color('#dce4f5');

    let placed = 0;
    let guard = 0;
    while (placed < bokehCount && guard < 600) {
      guard++;
      const x = (rand() - 0.5) * 34;
      const y = (rand() - 0.5) * 20;
      const z = -22 + rand() * 30;

      if (Math.abs(x) < 5.2 && Math.abs(y) < 3.2 && z > -2.5 && z < 2.8) {
        continue;
      }

      bPos[placed * 3] = x;
      bPos[placed * 3 + 1] = y;
      bPos[placed * 3 + 2] = z;

      bSize[placed] = 11.0 + rand() * 12.0;
      bAlpha[placed] = 0.022 + rand() * 0.026;
      bPhase[placed] = rand() * Math.PI * 2;

      const bChosen = rand() < 0.55 ? slateSilver : paleMist;
      bCol[placed * 3] = bChosen.r;
      bCol[placed * 3 + 1] = bChosen.g;
      bCol[placed * 3 + 2] = bChosen.b;

      placed++;
    }

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    bGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
    bGeo.setAttribute('aColor', new THREE.BufferAttribute(bCol, 3));
    bGeo.setAttribute('aAlpha', new THREE.BufferAttribute(bAlpha, 1));
    bGeo.setAttribute('aPhase', new THREE.BufferAttribute(bPhase, 1));

    const bUni = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uOpacity: { value: 0 },
    };

    return {
      starGeometry: sGeo,
      starUniforms: sUni,
      bokehGeometry: bGeo,
      bokehUniforms: bUni,
    };
  }, []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const vis = visRef.current;

    starUniforms.uTime.value = t;
    starUniforms.uOpacity.value = 0.68 * vis;
    bokehUniforms.uTime.value = t;
    bokehUniforms.uOpacity.value = vis;

    if (starGroupRef.current) {
      starGroupRef.current.rotation.y += dt * 0.0035;
    }
  });

  return (
    <group ref={starGroupRef}>
      <points geometry={starGeometry} frustumCulled={false}>
        <shaderMaterial
          vertexShader={STARFIELD_VERTEX_SHADER}
          fragmentShader={STARFIELD_FRAGMENT_SHADER}
          uniforms={starUniforms}
          transparent
          depthWrite={false}
          fog={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <points geometry={bokehGeometry} frustumCulled={false}>
        <shaderMaterial
          vertexShader={BOKEH_VERTEX_SHADER}
          fragmentShader={BOKEH_FRAGMENT_SHADER}
          uniforms={bokehUniforms}
          transparent
          depthWrite={false}
          fog={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

// Graceful curved 3D Bezier constellation arcs (including the glowing cobalt Connect -> Yasin arc)
function ConstellationArc({
  edge,
  nodeMap,
  starTexture,
  highlighted,
  visRef,
}: {
  edge: OrbitalEdge;
  nodeMap: Record<NodeId, ConstellationNodeData>;
  starTexture: THREE.CanvasTexture | null;
  highlighted: boolean;
  visRef: React.MutableRefObject<number>;
}) {
  const beadsGroupRef = useRef<THREE.Group>(null);
  const linePrimaryRef = useRef<{ material?: { opacity: number } } | null>(null);
  const lineGlowRef = useRef<{ material?: { opacity: number } } | null>(null);
  const opPrimaryRef = useRef(0);

  const { curve, curvePoints } = useMemo(() => {
    const fromNode = nodeMap[edge.from];
    const toNode = nodeMap[edge.to];
    const start = new THREE.Vector3(...fromNode.position);
    const end = new THREE.Vector3(...toNode.position);
    const mid = start
      .clone()
      .add(end)
      .multiplyScalar(0.5)
      .add(new THREE.Vector3(...edge.arcLift));

    const bezier = new THREE.QuadraticBezierCurve3(start, mid, end);
    const pts = bezier.getPoints(64);
    return { curve: bezier, curvePoints: pts };
  }, [edge, nodeMap]);

  const dotSeeds = useMemo(
    () => Array.from({ length: edge.dotCount }, (_, i) => i / edge.dotCount),
    [edge.dotCount]
  );

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const vis = visRef.current;

    const targetOp = edge.isCobaltArc
      ? (highlighted ? 0.68 : 0.46) * vis
      : (highlighted ? 0.3 : edge.opacity ?? 0.14) * vis;
    opPrimaryRef.current = THREE.MathUtils.damp(opPrimaryRef.current, targetOp, 5.0, dt);

    if (linePrimaryRef.current?.material) {
      linePrimaryRef.current.material.opacity = opPrimaryRef.current;
    }
    if (lineGlowRef.current?.material) {
      lineGlowRef.current.material.opacity = 0.16 * vis;
    }

    if (!beadsGroupRef.current) return;
    const t = state.clock.elapsedTime * edge.speed;
    const children = beadsGroupRef.current.children;
    for (let i = 0; i < children.length; i++) {
      const beadObj = children[i];
      const u = (dotSeeds[i] + t) % 1;
      const pt = curve.getPointAt(u);
      beadObj.position.copy(pt);
      const envelope = Math.sin(u * Math.PI);
      const baseScale = edge.isCobaltArc
        ? highlighted
          ? 0.024
          : 0.019
        : highlighted
        ? 0.016
        : 0.012;
      beadObj.scale.setScalar(
        Math.max(0.0004, baseScale * (0.45 + 0.75 * envelope) * vis)
      );
    }
  });

  if (edge.isCobaltArc) {
    return (
      <group>
        <Line
          ref={lineGlowRef as never}
          points={curvePoints}
          color="#3d6ef5"
          lineWidth={2.5}
          transparent
          opacity={0}
        />
        <Line
          ref={linePrimaryRef as never}
          points={curvePoints}
          color="#5b8cff"
          lineWidth={highlighted ? 1.5 : 1.15}
          transparent
          opacity={0}
        />

        <group ref={beadsGroupRef}>
          {dotSeeds.map((_, idx) => (
            <group key={idx}>
              <mesh>
                <sphereGeometry args={[1, 10, 10]} />
                <meshBasicMaterial color="#d6e6ff" transparent opacity={0.94} />
              </mesh>
              <sprite scale={[7.5, 7.5, 7.5]}>
                <spriteMaterial
                  map={starTexture ?? undefined}
                  color="#5b8cff"
                  transparent
                  opacity={0.6}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </sprite>
            </group>
          ))}
        </group>
      </group>
    );
  }

  return (
    <group>
      <Line
        ref={linePrimaryRef as never}
        points={curvePoints}
        color={highlighted ? '#dce4f5' : '#8f9fb8'}
        lineWidth={highlighted ? 0.85 : 0.55}
        transparent
        opacity={0}
      />

      <group ref={beadsGroupRef}>
        {dotSeeds.map((_, idx) => (
          <mesh key={idx}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial
              color="#eef3ff"
              transparent
              opacity={highlighted ? 0.88 : 0.6}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// Compact low-opacity geometric halo for Core Stack & Projects
function CompactGeometricHalo({
  radius,
  highlighted,
  visRef,
  dimmed,
}: {
  radius: number;
  highlighted: boolean;
  visRef: React.MutableRefObject<number>;
  dimmed: boolean;
}) {
  const wireRef = useRef<THREE.LineSegments>(null);
  const matRef = useRef<THREE.LineBasicMaterial>(null);

  const edgesGeometry = useMemo(() => {
    const poly = new THREE.IcosahedronGeometry(radius, 0);
    return new THREE.EdgesGeometry(poly);
  }, [radius]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (wireRef.current) {
      wireRef.current.rotation.y += dt * 0.14;
      wireRef.current.rotation.x += dt * 0.08;
    }
    if (matRef.current) {
      const target = (highlighted ? 0.38 : dimmed ? 0.08 : 0.16) * visRef.current;
      matRef.current.opacity = THREE.MathUtils.damp(matRef.current.opacity, target, 5.0, dt);
    }
  });

  return (
    <lineSegments ref={wireRef} geometry={edgesGeometry}>
      <lineBasicMaterial
        ref={matRef}
        color={highlighted ? '#e8f0ff' : '#a8bae0'}
        transparent
        opacity={0}
      />
    </lineSegments>
  );
}

// Ultra-thin low-opacity concentric ring for DIU · CSE & AI / ML & Research ONLY
function DelicateConcentricRing({
  radius,
  tilt,
  speed,
  highlighted,
  visRef,
  dimmed,
}: {
  radius: number;
  tilt: [number, number, number];
  speed: number;
  highlighted: boolean;
  visRef: React.MutableRefObject<number>;
  dimmed: boolean;
}) {
  const ringRef = useRef<THREE.Group>(null);
  const lineRef = useRef<{ material?: { opacity: number } } | null>(null);

  const circlePoints = useMemo(() => {
    const segments = 92;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(theta) * radius, Math.sin(theta) * radius * 0.9, 0));
    }
    return pts;
  }, [radius]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (ringRef.current) {
      ringRef.current.rotation.z += dt * speed;
    }
    if (lineRef.current?.material) {
      const target = (highlighted ? 0.42 : dimmed ? 0.09 : 0.18) * visRef.current;
      lineRef.current.material.opacity = THREE.MathUtils.damp(
        lineRef.current.material.opacity,
        target,
        5.0,
        dt
      );
    }
  });

  return (
    <group rotation={tilt}>
      <group ref={ringRef}>
        <Line
          ref={lineRef as never}
          points={circlePoints}
          color={highlighted ? '#eef4ff' : '#a6b8db'}
          lineWidth={highlighted ? 0.8 : 0.55}
          transparent
          opacity={0}
        />
      </group>
    </group>
  );
}

// Satellite sub-stars: dots & hair-thin branches always visible; text labels fade in ONLY on hover/focus
function NodeSatelliteCluster({
  satellites,
  starTexture,
  highlighted,
  showSatelliteText,
  labelsReady,
  visRef,
  dimmed,
  tint,
}: {
  satellites: SatelliteSubStar[];
  starTexture: THREE.CanvasTexture | null;
  highlighted: boolean;
  showSatelliteText: boolean;
  labelsReady: boolean;
  visRef: React.MutableRefObject<number>;
  dimmed: boolean;
  tint: string;
}) {
  const clusterRef = useRef<THREE.Group>(null);

  useFrame((_, rawDelta) => {
    if (!clusterRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const localFactor = (dimmed && !highlighted ? 0.42 : 1) * visRef.current;
    clusterRef.current.scale.setScalar(Math.max(0.001, localFactor > 0.01 ? 1 : 0.001));
    clusterRef.current.visible = visRef.current > 0.015;
    void dt;
  });

  return (
    <group ref={clusterRef}>
      {satellites.map((sat, idx) => (
        <group key={idx}>
          <Line
            points={[[0, 0, 0], sat.offset]}
            color={highlighted ? '#dce4f5' : '#8d9cb8'}
            lineWidth={0.45}
            transparent
            opacity={highlighted ? 0.34 : 0.14}
          />
          <mesh position={sat.offset}>
            <sphereGeometry args={[sat.label ? 0.016 : 0.011, 8, 8]} />
            <meshBasicMaterial
              color={tint}
              transparent
              opacity={highlighted ? 0.96 : 0.65}
            />
          </mesh>
          <sprite position={sat.offset} scale={[0.12, 0.12, 0.12]}>
            <spriteMaterial
              map={starTexture ?? undefined}
              color={tint}
              transparent
              opacity={highlighted ? 0.65 : 0.38}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>

          {labelsReady && sat.label && (
            <Html
              position={[
                sat.offset[0] * 1.08 + (sat.offset[0] >= 0 ? 0.08 : -0.08),
                sat.offset[1] * 1.05,
                sat.offset[2],
              ]}
              center={false}
              zIndexRange={[12, 0]}
              style={{
                pointerEvents: 'none',
                transition: 'opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                opacity: showSatelliteText ? 0.92 : 0,
              }}
            >
              <span
                style={{
                  textShadow: '0 1px 10px rgba(1, 2, 4, 0.98), 0 0 16px rgba(1, 2, 4, 0.95)',
                }}
                className={`block whitespace-nowrap font-sans text-[10.5px] font-normal tracking-[0.01em] text-[#cdd8ec] ${
                  sat.offset[0] < 0 ? '-translate-x-full ' : ''
                }`}
              >
                {sat.label}
              </span>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}

// Varied, Uncluttered Astronomical Star Node
function ConstellationStarNode({
  node,
  starTexture,
  phase,
  labelsReady,
  visRef,
  isActive,
  isHovered,
  isIntroTarget,
  anySelected,
  exploreOpen,
  onHover,
  onSelect,
}: {
  node: ConstellationNodeData;
  starTexture: THREE.CanvasTexture | null;
  phase: AppPhase;
  labelsReady: boolean;
  visRef: React.MutableRefObject<number>;
  isActive: boolean;
  isHovered: boolean;
  isIntroTarget: boolean;
  anySelected: boolean;
  exploreOpen: boolean;
  onHover: (id: NodeId | null) => void;
  onSelect: (id: NodeId) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const innerHaloRef = useRef<THREE.Sprite>(null);
  const midHaloRef = useRef<THREE.Sprite>(null);
  const outerHaloRef = useRef<THREE.Sprite>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  const highlighted = isActive || isHovered || isIntroTarget;

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const vis = visRef.current;

    if (groupRef.current) {
      groupRef.current.position.y =
        node.position[1] + Math.sin(t * 0.62 + node.chimeIndex * 1.3) * 0.04;
    }

    const pulse = 1 + Math.sin(t * 1.6 + node.chimeIndex) * 0.045;
    const hoverBoost = highlighted ? 1.24 : 1.0;

    if (innerHaloRef.current) {
      const targetScale =
        (node.geometryStyle === 'central-mist'
          ? 0.46
          : node.geometryStyle === 'cobalt-anchor'
          ? 0.45
          : 0.44) *
        pulse *
        hoverBoost;
      innerHaloRef.current.scale.setScalar(
        THREE.MathUtils.damp(innerHaloRef.current.scale.x, targetScale, 5.5, dt)
      );
      const mat = innerHaloRef.current.material as THREE.SpriteMaterial;
      const baseOp =
        node.geometryStyle === 'central-mist' || node.geometryStyle === 'cobalt-anchor'
          ? 0.9
          : 0.72;
      mat.opacity = THREE.MathUtils.damp(
        mat.opacity,
        (highlighted ? 0.98 : anySelected ? 0.45 : baseOp) * vis,
        5.5,
        dt
      );
    }

    if (midHaloRef.current) {
      const targetScale =
        (node.geometryStyle === 'central-mist' || node.geometryStyle === 'cobalt-anchor'
          ? 1.05
          : 0.66) *
        pulse *
        hoverBoost;
      midHaloRef.current.scale.setScalar(
        THREE.MathUtils.damp(midHaloRef.current.scale.x, targetScale, 5.5, dt)
      );
      const mat = midHaloRef.current.material as THREE.SpriteMaterial;
      const baseOp =
        node.geometryStyle === 'cobalt-anchor'
          ? 0.58
          : node.geometryStyle === 'central-mist'
          ? 0.42
          : 0.24;
      mat.opacity = THREE.MathUtils.damp(
        mat.opacity,
        (highlighted ? baseOp * 1.3 : anySelected ? baseOp * 0.5 : baseOp) * vis,
        5.5,
        dt
      );
    }

    if (outerHaloRef.current) {
      const targetScale =
        (node.geometryStyle === 'cobalt-anchor' ? 1.8 : 1.9) * pulse * hoverBoost;
      outerHaloRef.current.scale.setScalar(
        THREE.MathUtils.damp(outerHaloRef.current.scale.x, targetScale, 5.0, dt)
      );
      const mat = outerHaloRef.current.material as THREE.SpriteMaterial;
      const baseOp = node.geometryStyle === 'cobalt-anchor' ? 0.22 : 0.16;
      mat.opacity = THREE.MathUtils.damp(
        mat.opacity,
        (highlighted ? baseOp * 1.35 : anySelected ? baseOp * 0.45 : baseOp) * vis,
        5.0,
        dt
      );
    }

    if (coreRef.current) {
      const baseCore =
        node.geometryStyle === 'central-mist'
          ? 0.048
          : node.geometryStyle === 'cobalt-anchor'
          ? 0.042
          : 0.035;
      const targetCore = baseCore * (highlighted ? 1.25 : 1.0);
      coreRef.current.scale.setScalar(
        THREE.MathUtils.damp(coreRef.current.scale.x, targetCore, 7.0, dt)
      );
      const cMat = coreRef.current.material as THREE.MeshBasicMaterial;
      cMat.opacity = vis;
    }
  });

  const interactive = phase === 'constellation' && !exploreOpen && labelsReady;
  const showPrimaryLabel = labelsReady && !exploreOpen && !isActive;
  const showSatelliteText = labelsReady && !exploreOpen && (isHovered || isActive || isIntroTarget);
  const dimmed = anySelected && !highlighted;

  const innerColor =
    node.geometryStyle === 'cobalt-anchor'
      ? '#9ec0ff'
      : node.geometryStyle === 'central-mist'
      ? '#ffffff'
      : node.starTint;
  const midColor =
    node.geometryStyle === 'cobalt-anchor'
      ? '#5b8cff'
      : node.geometryStyle === 'central-mist'
      ? '#dce8ff'
      : '#a8c2ff';
  const outerColor = node.geometryStyle === 'cobalt-anchor' ? '#3f70ff' : '#7da4ff';

  return (
    <group ref={groupRef} position={node.position}>
      {/* Invisible hit sphere for effortless hover & click */}
      <mesh
        onPointerOver={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHover(node.id);
          soundEngine.playChime(node.chimeIndex);
        }}
        onPointerOut={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          document.body.style.cursor = 'auto';
          onHover(null);
        }}
        onClick={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          soundEngine.playClick();
          soundEngine.playWhoosh();
          onSelect(node.id);
        }}
      >
        <sphereGeometry args={[0.88, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Crisp bright star core */}
      <mesh ref={coreRef} scale={0.04}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial
          color={node.geometryStyle === 'cobalt-anchor' ? '#eef5ff' : '#ffffff'}
          transparent
          opacity={0}
        />
      </mesh>

      {/* Inner radial glow */}
      <sprite ref={innerHaloRef} scale={[0.45, 0.45, 0.45]}>
        <spriteMaterial
          map={starTexture ?? undefined}
          color={innerColor}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Soft misty mid-layer halo */}
      <sprite ref={midHaloRef} scale={[0.85, 0.85, 0.85]}>
        <spriteMaterial
          map={starTexture ?? undefined}
          color={midColor}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>

      {/* Wide atmospheric mist reserved for Central Focal Star & Cobalt Anchor Star */}
      {(node.geometryStyle === 'central-mist' || node.geometryStyle === 'cobalt-anchor') && (
        <sprite ref={outerHaloRef} scale={[1.85, 1.85, 1.85]}>
          <spriteMaterial
            map={starTexture ?? undefined}
            color={outerColor}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      )}

      {/* Ultra-thin delicate concentric rings ONLY on DIU · CSE and AI / ML & Research */}
      {node.geometryStyle === 'delicate-rings' && (
        <>
          <DelicateConcentricRing
            radius={node.coreScale * 0.34}
            tilt={[0.98, 0.28, 0.14]}
            speed={0.16}
            highlighted={highlighted}
            visRef={visRef}
            dimmed={dimmed}
          />
          <DelicateConcentricRing
            radius={node.coreScale * 0.48}
            tilt={[-0.64, 0.58, -0.22]}
            speed={-0.11}
            highlighted={highlighted}
            visRef={visRef}
            dimmed={dimmed}
          />
        </>
      )}

      {/* Tiny, compact low-opacity geometric halo ONLY on Core Stack and Projects */}
      {node.geometryStyle === 'compact-halo' && (
        <CompactGeometricHalo
          radius={node.coreScale * 0.16}
          highlighted={highlighted}
          visRef={visRef}
          dimmed={dimmed}
        />
      )}

      {/* Satellite sub-stars */}
      <NodeSatelliteCluster
        satellites={node.satellites}
        starTexture={starTexture}
        highlighted={highlighted}
        showSatelliteText={showSatelliteText}
        labelsReady={labelsReady}
        visRef={visRef}
        dimmed={dimmed}
        tint={node.geometryStyle === 'cobalt-anchor' ? '#9ec0ff' : '#e6eeff'}
      />

      {/* Clean, Uncluttered Offset Primary Label */}
      {showPrimaryLabel && (
        <Html
          position={node.labelOffset}
          center={false}
          zIndexRange={[18, 0]}
          style={{
            pointerEvents: interactive ? 'auto' : 'none',
            transition: 'opacity 500ms cubic-bezier(0.22, 1, 0.36, 1)',
            opacity: anySelected && !isActive && !isHovered ? 0.34 : 1,
          }}
        >
          <button
            type="button"
            disabled={!interactive}
            onMouseEnter={() => {
              if (!interactive) return;
              onHover(node.id);
              soundEngine.playChime(node.chimeIndex);
            }}
            onMouseLeave={() => {
              if (!interactive) return;
              onHover(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (!interactive) return;
              soundEngine.playClick();
              soundEngine.playWhoosh();
              onSelect(node.id);
            }}
            style={{
              textShadow: '0 1px 12px rgba(1, 2, 4, 0.98), 0 0 22px rgba(1, 2, 4, 0.92)',
            }}
            className={`-translate-y-1/2 whitespace-nowrap bg-transparent px-1 py-0.5 font-sans tracking-[-0.01em] transition-colors duration-300 focus:outline-none ${
              node.labelAlign === 'left' ? '-translate-x-full ' : ''
            }${
              node.id === 'yasin'
                ? 'text-[14px] font-medium text-[#f4f7ff]'
                : highlighted
                ? 'text-[13.5px] font-normal text-white'
                : 'text-[13.5px] font-normal text-[#c2cde0] hover:text-white'
            }`}
          >
            {node.label}
          </button>
        </Html>
      )}
    </group>
  );
}

// Zero-Snap Damped Cinematic Camera Rig (clamped delta + simultaneous exponential damping)
function CameraRig({
  phase,
  introTime,
  activeNode,
  controlsRef,
  returningToOverview,
}: {
  phase: AppPhase;
  introTime: number;
  activeNode: ConstellationNodeData | null;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  returningToOverview: React.MutableRefObject<boolean>;
}) {
  const { camera, pointer, size } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, 0, 5.4));
  const desiredTarget = useRef(new THREE.Vector3(0, 0, 0));
  const currentTarget = useRef(new THREE.Vector3(0, 0, 0));
  const prevPhase = useRef<AppPhase>(phase);
  const prevActiveId = useRef<NodeId | null>(null);
  const lastAspectBucket = useRef<number>(1);

  useEffect(() => {
    if (prevActiveId.current !== null && activeNode === null && phase === 'constellation') {
      returningToOverview.current = true;
    }
    if (prevPhase.current !== 'constellation' && phase === 'constellation' && !activeNode) {
      returningToOverview.current = true;
    }
    if (activeNode !== null) {
      returningToOverview.current = false;
    }
    prevActiveId.current = activeNode?.id ?? null;
    prevPhase.current = phase;
  }, [activeNode, phase, returningToOverview]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const aspect = size.height > 0 ? size.width / size.height : 1.5;
    const aspectScale = Math.min(2.25, Math.max(1, 1.48 / Math.max(0.45, aspect)));
    const aspectBucket = Math.round(aspectScale * 10);

    if (
      aspectBucket !== lastAspectBucket.current &&
      phase === 'constellation' &&
      !activeNode
    ) {
      lastAspectBucket.current = aspectBucket;
      returningToOverview.current = true;
    }

    if (phase === 'gate') {
      const alpha = 1 - Math.exp(-1.6 * dt);
      desiredPos.current.set(
        pointer.x * 0.12 + Math.sin(t * 0.2) * 0.06,
        pointer.y * 0.08,
        5.4
      );
      desiredTarget.current.set(0, 0, 0);

      camera.position.lerp(desiredPos.current, alpha);
      currentTarget.current.lerp(desiredTarget.current, alpha);
      if (controlsRef.current) {
        controlsRef.current.target.copy(currentTarget.current);
      }
      camera.lookAt(currentTarget.current);
      return;
    }

    if (phase === 'intro') {
      const alpha = 1 - Math.exp(-1.35 * dt);
      const cue =
        INTRO_CAPTIONS.find((c) => introTime >= c.startTime && introTime < c.endTime) ??
        INTRO_CAPTIONS[INTRO_CAPTIONS.length - 1];

      const isWideOverviewCue = cue.targetNode === null;
      const zScale = isWideOverviewCue ? aspectScale : Math.sqrt(aspectScale);

      desiredPos.current.set(
        cue.cameraPosition[0] + Math.sin(t * 0.28) * 0.14,
        cue.cameraPosition[1] + Math.cos(t * 0.22) * 0.09,
        cue.cameraPosition[2] * zScale
      );
      desiredTarget.current.set(...cue.cameraTarget);

      camera.position.lerp(desiredPos.current, alpha);
      currentTarget.current.lerp(desiredTarget.current, alpha);
      if (controlsRef.current) {
        controlsRef.current.target.copy(currentTarget.current);
      }
      camera.lookAt(currentTarget.current);
      return;
    }

    if (activeNode) {
      const alpha = 1 - Math.exp(-2.4 * dt);
      const isDesktopPanel = size.width >= 640;
      const panelShiftX = isDesktopPanel ? 1.35 : 0;
      desiredPos.current.set(
        activeNode.position[0] + panelShiftX * 0.55 + pointer.x * 0.14,
        activeNode.position[1] + 0.24 + pointer.y * 0.1,
        activeNode.position[2] + 4.65 * Math.sqrt(aspectScale)
      );
      desiredTarget.current.set(
        activeNode.position[0] + panelShiftX,
        activeNode.position[1] - (isDesktopPanel ? 0 : 0.55),
        activeNode.position[2]
      );

      camera.position.lerp(desiredPos.current, alpha);
      currentTarget.current.lerp(desiredTarget.current, alpha);
      if (controlsRef.current) {
        controlsRef.current.target.copy(currentTarget.current);
        controlsRef.current.update();
      } else {
        camera.lookAt(currentTarget.current);
      }
      return;
    }

    if (returningToOverview.current) {
      const alpha = 1 - Math.exp(-2.4 * dt);
      desiredPos.current.set(0.0, 0.12, 14.6 * aspectScale);
      desiredTarget.current.set(0.0, 0.05, 0.0);

      camera.position.lerp(desiredPos.current, alpha);
      currentTarget.current.lerp(desiredTarget.current, alpha);
      if (controlsRef.current) {
        controlsRef.current.target.copy(currentTarget.current);
      }
      camera.lookAt(currentTarget.current);

      if (
        camera.position.distanceTo(desiredPos.current) < 0.06 &&
        currentTarget.current.distanceTo(desiredTarget.current) < 0.04
      ) {
        controlsRef.current?.update();
        returningToOverview.current = false;
      }
    } else if (controlsRef.current) {
      controlsRef.current.update();
      currentTarget.current.copy(controlsRef.current.target);
    }
  });

  return null;
}

function ConstellationScene({
  phase,
  introTime,
  activeNodeId,
  hoveredNodeId,
  exploreOpen,
  onHoverNode,
  onSelectNode,
}: {
  phase: AppPhase;
  introTime: number;
  activeNodeId: NodeId | null;
  hoveredNodeId: NodeId | null;
  exploreOpen: boolean;
  onHoverNode: (id: NodeId | null) => void;
  onSelectNode: (id: NodeId | null) => void;
}) {
  const starTexture = usePinpointStarTexture();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const constellationGroupRef = useRef<THREE.Group>(null);
  const visRef = useRef(0);
  const returningToOverview = useRef(false);
  const [labelsReady, setLabelsReady] = useState(false);
  const labelsReadyRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const nodeMap = useMemo(() => {
    return CONSTELLATION_NODES.reduce((acc, node) => {
      acc[node.id] = node;
      return acc;
    }, {} as Record<NodeId, ConstellationNodeData>);
  }, []);

  const activeNode = activeNodeId ? nodeMap[activeNodeId] : null;

  const currentIntroTarget = useMemo<NodeId | null>(() => {
    if (phase !== 'intro') return null;
    const cue = INTRO_CAPTIONS.find((c) => introTime >= c.startTime && introTime < c.endTime);
    return cue?.targetNode ?? null;
  }, [phase, introTime]);

  // Continuously mounted constellation group — silky cross-fade & subtle scale drift with zero unmount flicker
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const target = phase === 'gate' ? 0.0 : 1.0;
    const alpha = 1 - Math.exp(-1.75 * dt);
    visRef.current += (target - visRef.current) * alpha;
    if (target === 0 && visRef.current < 0.004) visRef.current = 0;
    if (target === 1 && visRef.current > 0.996) visRef.current = 1;

    const ready = visRef.current > 0.004;
    if (ready !== labelsReadyRef.current) {
      labelsReadyRef.current = ready;
      setLabelsReady(ready);
    }

    if (constellationGroupRef.current) {
      constellationGroupRef.current.visible = ready;
      constellationGroupRef.current.scale.setScalar(0.95 + 0.05 * visRef.current);
    }
  });

  return (
    <>
      <color attach="background" args={['#010204']} />

      <ambientLight intensity={0.45} color="#dce6fa" />

      <DeepSpaceNebulaDome phase={phase} />

      <IntroNebula active={phase === 'gate'} />

      {/* Permanently mounted constellation group so WebGL shaders compile once during preloader */}
      <group ref={constellationGroupRef} visible={false}>
        <CosmicStarfield visRef={visRef} />

        {ORBITAL_EDGES.map((edge, idx) => {
          const isEdgeHighlighted =
            activeNodeId === edge.from ||
            activeNodeId === edge.to ||
            hoveredNodeId === edge.from ||
            hoveredNodeId === edge.to ||
            currentIntroTarget === edge.from ||
            currentIntroTarget === edge.to;

          return (
            <ConstellationArc
              key={`${edge.from}-${edge.to}-${idx}`}
              edge={edge}
              nodeMap={nodeMap}
              starTexture={starTexture}
              highlighted={isEdgeHighlighted}
              visRef={visRef}
            />
          );
        })}

        {CONSTELLATION_NODES.map((node) => (
          <ConstellationStarNode
            key={node.id}
            node={node}
            starTexture={starTexture}
            phase={phase}
            labelsReady={labelsReady}
            visRef={visRef}
            isActive={activeNodeId === node.id}
            isHovered={hoveredNodeId === node.id}
            isIntroTarget={currentIntroTarget === node.id}
            anySelected={activeNodeId !== null}
            exploreOpen={exploreOpen}
            onHover={onHoverNode}
            onSelect={(id) => onSelectNode(id)}
          />
        ))}
      </group>

      {/* Butter-smooth inertial OrbitControls yielding seamlessly on drag */}
      <OrbitControls
        ref={controlsRef}
        enabled={phase === 'constellation' && activeNodeId === null && !exploreOpen}
        enablePan={false}
        enableDamping={true}
        dampingFactor={0.03}
        rotateSpeed={0.5}
        zoomSpeed={0.62}
        minDistance={6.0}
        maxDistance={28.0}
        autoRotate={
          phase === 'constellation' &&
          activeNodeId === null &&
          hoveredNodeId === null &&
          !isDragging &&
          !exploreOpen
        }
        autoRotateSpeed={0.22}
        onStart={() => {
          setIsDragging(true);
          returningToOverview.current = false;
        }}
        onEnd={() => setIsDragging(false)}
      />

      <CameraRig
        phase={phase}
        introTime={introTime}
        activeNode={activeNode}
        controlsRef={controlsRef}
        returningToOverview={returningToOverview}
      />

      <EffectComposer multisampling={0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={0.74}
          luminanceSmoothing={0.34}
          intensity={0.32}
          radius={0.46}
        />
      </EffectComposer>
    </>
  );
}

export default function CelestialCanvas({
  phase,
  introTime,
  activeNodeId,
  exploreOpen,
  onSelectNode,
}: CelestialCanvasProps) {
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<NodeId | null>(null);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl');
      setWebglSupported(Boolean(gl));
    } catch {
      setWebglSupported(false);
    }
  }, []);

  const canvasDimmed = exploreOpen;
  const panelSoftDim = activeNodeId !== null && !exploreOpen;

  if (webglSupported === false) {
    return (
      <WebGLFallback
        activeNodeId={activeNodeId}
        hoveredNodeId={hoveredNodeId}
        onSelectNode={(id) => onSelectNode(id)}
        onHoverNode={setHoveredNodeId}
        dimmed={canvasDimmed || panelSoftDim}
      />
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#010204]">
      <div
        className={`h-full w-full transition-[filter,opacity,transform] duration-700 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
          canvasDimmed
            ? 'scale-[0.985] opacity-25 blur-[6px]'
            : panelSoftDim
            ? 'opacity-90'
            : 'opacity-100 blur-0'
        }`}
      >
        {webglSupported === true && (
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0, 5.4], fov: 42, near: 0.1, far: 100 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              alpha: false,
            }}
            onPointerMissed={() => {
              if (phase === 'constellation' && activeNodeId !== null && !exploreOpen) {
                soundEngine.playClick();
                onSelectNode(null);
              }
            }}
          >
            <ConstellationScene
              phase={phase}
              introTime={introTime}
              activeNodeId={activeNodeId}
              hoveredNodeId={hoveredNodeId}
              exploreOpen={exploreOpen}
              onHoverNode={setHoveredNodeId}
              onSelectNode={onSelectNode}
            />
          </Canvas>
        )}
      </div>

      {/* Subtle dark corner vignette only (no blue screen wash) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(1, 2, 4, 0) 58%, rgba(1, 2, 4, 0.72) 100%)',
        }}
      />
    </div>
  );
}
