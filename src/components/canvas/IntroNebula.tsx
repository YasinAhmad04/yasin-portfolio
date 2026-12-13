'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface IntroNebulaProps {
  active: boolean;
}

// Deterministic 3D trigonometric value/turbulence field for organic wispy stardust clumping
function organicField3D(x: number, y: number, z: number): [number, number, number] {
  const n1 =
    Math.sin(x * 2.7 + y * 1.9) * Math.cos(z * 2.3 - x * 1.4) +
    0.5 * Math.sin(y * 5.1 - z * 3.7) * Math.cos(x * 4.3 + y * 2.1);
  const n2 =
    Math.cos(y * 2.5 - z * 2.1) * Math.sin(x * 2.9 + z * 1.7) +
    0.5 * Math.cos(z * 4.9 + x * 3.4) * Math.sin(y * 4.1 - x * 2.4);
  const n3 =
    Math.sin(z * 2.8 + x * 2.2) * Math.cos(y * 2.6 + z * 1.5) +
    0.5 * Math.sin(x * 4.7 + y * 3.9) * Math.cos(z * 4.5 - y * 1.9);
  return [n1, n2, n3];
}

const NEBULA_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uExpansion;

  attribute float aSize;
  attribute float aAlpha;
  attribute float aSeed;
  attribute float aShade;

  varying float vAlpha;
  varying float vShade;

  void main() {
    vAlpha = aAlpha;
    vShade = aShade;

    vec3 pos = position;

    // Gentle organic multi-axis breathing & micro-drift
    float breath = sin(uTime * 0.85 + aSeed) * 0.018;
    float swirl = cos(uTime * 0.55 + aSeed * 1.7) * 0.014;
    pos += normalize(pos + vec3(0.0001)) * breath;
    pos.x += swirl;
    pos.y -= swirl * 0.7;

    // Smooth outward dissolve when leaving the Intro Gate
    pos *= uExpansion;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float perspectiveSize = aSize * uPixelRatio * (13.0 / max(0.5, -mvPosition.z));
    gl_PointSize = clamp(perspectiveSize, 0.65, 9.5);
  }
`;

const NEBULA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;

  varying float vAlpha;
  varying float vShade;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered) * 2.0;
    if (dist > 1.0) discard;

    // Silky Gaussian pinpoint falloff (zero hard discs)
    float core = exp(-dist * dist * 4.6);
    float edgeFade = 1.0 - smoothstep(0.62, 1.0, dist);
    float alpha = core * edgeFade * vAlpha * uOpacity;

    if (alpha < 0.003) discard;

    // Strictly monochrome silver-white palette: #8e97a8 -> #e2e6f0 -> #ffffff
    vec3 slateSilver = vec3(0.557, 0.592, 0.659);
    vec3 softSilver  = vec3(0.886, 0.902, 0.941);
    vec3 pureWhite   = vec3(1.0, 1.0, 1.0);

    vec3 col = mix(slateSilver, softSilver, smoothstep(0.0, 0.58, vShade));
    col = mix(col, pureWhite, smoothstep(0.52, 1.0, vShade));

    gl_FragColor = vec4(col, alpha);
  }
`;

const CORE_HAZE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CORE_HAZE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  uniform float uPulse;
  varying vec2 vUv;

  void main() {
    float d = length(vUv - vec2(0.5)) * 2.0;
    if (d > 1.0) discard;

    // Soft hazy white exponential core luminance + pinpoint center spark
    float innerSpark = exp(-d * 18.0) * 0.72;
    float midHaze    = exp(-d * 5.2) * 0.26;
    float outerVeil  = exp(-d * 2.6) * 0.08 * (1.0 - smoothstep(0.55, 1.0, d));

    float intensity = (innerSpark + midHaze + outerVeil) * uPulse * uOpacity;
    if (intensity < 0.002) discard;

    vec3 monochromeGlow = mix(vec3(0.886, 0.902, 0.941), vec3(1.0), smoothstep(0.45, 0.0, d));
    gl_FragColor = vec4(monochromeGlow, intensity);
  }
`;

export default function IntroNebula({ active }: IntroNebulaProps) {
  const groupRef = useRef<THREE.Group>(null);
  const hazeBillboardRef = useRef<THREE.Mesh>(null);
  const opacityRef = useRef(1);
  const expansionRef = useRef(1);

  const { geometry, uniforms, hazeUniforms } = useMemo(() => {
    const count = 4200;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    const seeds = new Float32Array(count);
    const shades = new Float32Array(count);

    const baseRadius = 0.86;

    // Deterministic LCG PRNG for reproducible organic nebula structure
    let rng = 133742;
    const rand = () => {
      rng = (rng * 1664525 + 1013904223) % 4294967296;
      return rng / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      // Uniform random spherical direction
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);

      const dirX = Math.sin(phi) * Math.cos(theta);
      const dirY = Math.sin(phi) * Math.sin(theta);
      const dirZ = Math.cos(phi);

      // Gaussian / power-law radial falloff: dense wispy core tapering to delicate outer specks
      const rNorm = Math.pow(rand(), 2.2);
      const r = rNorm * baseRadius;

      // Apply 3D turbulence clumping so stardust forms wispy organic filaments rather than a uniform ball
      const [nx, ny, nz] = organicField3D(dirX * 1.65, dirY * 1.65, dirZ * 1.65);
      const clumpScale = 0.14 + rNorm * 0.24;

      // Slight organic oblate sculpting so the nebula feels natural in upper-center framing
      const px = dirX * r * 1.08 + nx * clumpScale;
      const py = dirY * r * 0.94 + ny * clumpScale * 0.88;
      const pz = dirZ * r * 1.04 + nz * clumpScale;

      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      const actualDist = Math.min(1, Math.sqrt(px * px + py * py + pz * pz) / (baseRadius * 1.25));
      const clumpDensity = Math.max(0, Math.min(1, 0.5 + 0.35 * (nx + ny) * 0.5));

      // Ultra-fine dust specks at outer wisps, slightly brighter micro-stars inside core filaments
      const coreFactor = 1.0 - actualDist;
      sizes[i] = 0.58 + Math.pow(rand(), 2.6) * 1.45 + coreFactor * 0.55;
      alphas[i] = (0.14 + coreFactor * 0.58) * (0.55 + 0.45 * clumpDensity) * (0.65 + 0.35 * rand());
      seeds[i] = rand() * Math.PI * 2;
      shades[i] = Math.min(1, Math.max(0, coreFactor * 0.72 + rand() * 0.38));
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aShade', new THREE.BufferAttribute(shades, 1));

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1.25;

    const uMat = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uOpacity: { value: 1 },
      uExpansion: { value: 1 },
    };

    const uHaze = {
      uOpacity: { value: 1 },
      uPulse: { value: 1 },
    };

    return { geometry: geo, uniforms: uMat, hazeUniforms: uHaze };
  }, []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    const targetOpacity = active ? 1.0 : 0.0;
    const targetExpansion = active ? 1.0 : 2.35;

    opacityRef.current = THREE.MathUtils.damp(opacityRef.current, targetOpacity, 1.9, dt);
    expansionRef.current = THREE.MathUtils.damp(expansionRef.current, targetExpansion, 1.5, dt);

    uniforms.uTime.value = t;
    uniforms.uOpacity.value = opacityRef.current;
    uniforms.uExpansion.value = expansionRef.current;

    hazeUniforms.uOpacity.value = opacityRef.current;
    hazeUniforms.uPulse.value = 0.94 + Math.sin(t * 1.15) * 0.08;

    if (groupRef.current) {
      groupRef.current.visible = opacityRef.current > 0.008;
      // Gentle multi-axis breathing rotation
      groupRef.current.rotation.y = t * 0.068;
      groupRef.current.rotation.x = Math.sin(t * 0.17) * 0.13;
      groupRef.current.rotation.z = Math.cos(t * 0.13) * 0.08;
    }

    if (hazeBillboardRef.current) {
      hazeBillboardRef.current.quaternion.copy(state.camera.quaternion);
    }
  });

  // Positioned at y = +0.94 so with camera looking at [0, 0, 0] (z = 5.4, fov = 42),
  // the nebula sits cleanly centered in the upper ~27-30% of the 100vh viewport, strictly above all text.
  return (
    <group position={[0, 0.94, 0]}>
      <group ref={groupRef}>
        <points geometry={geometry}>
          <shaderMaterial
            vertexShader={NEBULA_VERTEX_SHADER}
            fragmentShader={NEBULA_FRAGMENT_SHADER}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>

      {/* Soft hazy white exponential center glow */}
      <mesh ref={hazeBillboardRef}>
        <planeGeometry args={[1.45, 1.45]} />
        <shaderMaterial
          vertexShader={CORE_HAZE_VERTEX_SHADER}
          fragmentShader={CORE_HAZE_FRAGMENT_SHADER}
          uniforms={hazeUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}
