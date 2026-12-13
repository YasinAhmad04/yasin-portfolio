# Yasin Ahmad Abdullah — Celestial 3D Portfolio

Interactive 3D celestial constellation portfolio built for **Yasin Ahmad Abdullah** (Undergraduate, Computer Science & Engineering at **Daffodil International University (DIU)** · AI/ML & Machine Learning Research).

## Tech Stack
- **Framework:** Next.js 14 (App Router) + TypeScript
- **3D Engine:** Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`), Postprocessing (`@react-three/postprocessing`)
- **Motion & UI:** Framer Motion + Tailwind CSS (`Space Grotesk`, `Inter`, `JetBrains Mono`)
- **Soundscape:** Pure procedural Web Audio API sound engine (`src/lib/soundEngine.ts`) — detuned deep-space ambient drone with LFO filter & algorithmic space reverb, pentatonic node hover chimes, camera fly-to air whooshes, and micro-clicks.

## Optional Voiceover Drop-in (`/intro-voice.mp3`)
- The 52-second guided story script lives in [`INTRO_SCRIPT.md`](./INTRO_SCRIPT.md).
- To add a recorded voiceover, place an MP3 file at `public/intro-voice.mp3`.
- The app automatically detects `public/intro-voice.mp3` via `/api/intro-voice-status`, syncs the 3D camera fly-through and subtitles to the audio timeline, and ducks the ambient pad volume underneath the voice. Without the file, the timed cinematic story runs seamlessly with zero console errors.

## Local Development
```bash
npm install
npm run dev
```

## Google Sites Embed Compatibility
Configured in [`next.config.mjs`](./next.config.mjs) with:
```http
Content-Security-Policy: frame-ancestors 'self' https://sites.google.com https://*.googleusercontent.com
```
(No `X-Frame-Options: DENY` header is set.)
