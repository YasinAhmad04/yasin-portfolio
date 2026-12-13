// Cinema-grade procedural Web Audio API sound engine
// Features an isolated dry studio vocal chain (85Hz high-pass -> +2.5dB 3.2kHz presence EQ -> subtle compressor -> 1.0 gain),
// deep ambient pad ducking (~13% during narration), pentatonic starlight chimes, and smooth exponential mute ramps.

const PENTATONIC_FREQS = [
  587.33,  // D5
  659.25,  // E5
  739.99,  // F#5
  880.0,   // A5
  987.77,  // B5
  1174.66, // D6
];

const NODE_CHIME_MAP: Record<number, number> = {
  0: 587.33,  // D5  - DIU · CSE
  1: 659.25,  // E5  - Yasin Ahmad Abdullah
  2: 739.99,  // F#5 - AI / ML & Research
  3: 880.0,   // A5  - C · C++ · Python · PyTorch
  4: 987.77,  // B5  - Projects
  5: 1174.66, // D6  - Connect
};

const PAD_NORMAL_GAIN = 0.15;
const PAD_DUCKED_GAIN = 0.0165; // ~11% of normal gain during peaceful voice narration

class CelestialSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padBus: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private fxBus: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Dedicated dry studio vocal chain (strictly isolated from reverb & ambient low-pass filter)
  private voiceInputNode: BiquadFilterNode | null = null;
  private voiceGainNode: GainNode | null = null;
  private voiceAudio: HTMLAudioElement | null = null;
  private connectedElements = new WeakSet<HTMLAudioElement>();

  private isInitialized = false;
  private isMuted = true;
  private isVoiceDucked = false;
  private lastChimeTime: Record<number, number> = {};
  private freqData: Uint8Array<ArrayBuffer> | null = null;

  public get muted(): boolean {
    return this.isMuted;
  }

  public get initialized(): boolean {
    return this.isInitialized;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private buildImpulseResponse(ctx: AudioContext, duration = 2.6, decay = 2.4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const channelData = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (sampleRate * 0.03)));
        const white = Math.random() * 2 - 1;
        lp = lp * 0.84 + white * 0.16;
        channelData[i] = lp * env * 0.62;
      }
    }
    return impulse;
  }

  private buildSoftNoiseBuffer(ctx: AudioContext, seconds = 2.0): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0,
      b1 = 0,
      b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
    }
    return buffer;
  }

  private ensureVocalChain(ctx: AudioContext): BiquadFilterNode {
    if (this.voiceInputNode && this.masterGain) {
      return this.voiceInputNode;
    }
    const now = ctx.currentTime;

    // 1. High-pass filter at 80Hz to cut low-end mud cleanly
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(80, now);
    highpass.Q.setValueAtTime(0.707, now);

    // 2. Gentle warm clarity boost (+1.5dB at 2.8kHz)
    const presenceEq = ctx.createBiquadFilter();
    presenceEq.type = 'peaking';
    presenceEq.frequency.setValueAtTime(2800, now);
    presenceEq.Q.setValueAtTime(1.2, now);
    presenceEq.gain.setValueAtTime(1.5, now);

    // 3. Subtle studio vocal compressor for balanced dynamics on laptop speakers & headphones
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, now);
    compressor.knee.setValueAtTime(16, now);
    compressor.ratio.setValueAtTime(2.0, now);
    compressor.attack.setValueAtTime(0.008, now);
    compressor.release.setValueAtTime(0.24, now);

    // 4. Unity vocal output gain routed DRY straight to masterGain (zero reverb, zero pad LPF)
    const vGain = ctx.createGain();
    vGain.gain.setValueAtTime(1.0, now);

    highpass.connect(presenceEq);
    presenceEq.connect(compressor);
    compressor.connect(vGain);
    if (this.masterGain) {
      vGain.connect(this.masterGain);
    }

    this.voiceInputNode = highpass;
    this.voiceGainNode = vGain;
    return highpass;
  }

  public async init(startUnmuted = true): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser policy may block until direct gesture
      }
    }

    if (!this.isInitialized) {
      const now = ctx.currentTime;

      // Master chain: MasterGain -> Analyser -> Destination
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, now);

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.8;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

      this.masterGain.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      // Initialize dedicated dry vocal chain
      this.ensureVocalChain(ctx);

      // Algorithmic space reverb (strictly for ambient pad & chimes — NEVER voice)
      this.reverbNode = ctx.createConvolver();
      this.reverbNode.buffer = this.buildImpulseResponse(ctx, 2.7, 2.5);

      const reverbWet = ctx.createGain();
      reverbWet.gain.setValueAtTime(0.38, now);
      this.reverbNode.connect(reverbWet);
      reverbWet.connect(this.masterGain);

      // FX bus (chimes, whoosh, clicks)
      this.fxBus = ctx.createGain();
      this.fxBus.gain.setValueAtTime(0.82, now);
      this.fxBus.connect(this.masterGain);

      // Pad bus starts near-silent and glides smoothly over 1.5s into normal or ducked gain
      this.padBus = ctx.createGain();
      this.padBus.gain.setValueAtTime(0.0001, now);
      this.padBus.gain.exponentialRampToValueAtTime(
        this.isVoiceDucked ? PAD_DUCKED_GAIN : PAD_NORMAL_GAIN,
        now + 1.5
      );

      // Warm sweeping low-pass filter on ambient drone
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(this.isVoiceDucked ? 145 : 230, now);
      padFilter.Q.setValueAtTime(0.8, now);
      this.padFilter = padFilter;

      // Slow breathing LFO modulating filter cutoff
      const filterLfo = ctx.createOscillator();
      filterLfo.type = 'sine';
      filterLfo.frequency.setValueAtTime(0.05, now);

      const filterLfoDepth = ctx.createGain();
      filterLfoDepth.gain.setValueAtTime(65, now);
      filterLfo.connect(filterLfoDepth);
      filterLfoDepth.connect(padFilter.frequency);
      filterLfo.start(now);

      // Detuned warm celestial drone
      const voices: { freq: number; type: OscillatorType; detune: number; gain: number; pan: number }[] = [
        { freq: 73.42, type: 'sine', detune: 0, gain: 0.4, pan: 0 },
        { freq: 110.0, type: 'triangle', detune: -3, gain: 0.2, pan: -0.35 },
        { freq: 146.83, type: 'sine', detune: 5, gain: 0.18, pan: 0.35 },
        { freq: 146.83, type: 'triangle', detune: -6, gain: 0.12, pan: -0.2 },
        { freq: 185.0, type: 'sine', detune: 3, gain: 0.07, pan: 0.22 },
      ];

      voices.forEach((v) => {
        const osc = ctx.createOscillator();
        osc.type = v.type;
        osc.frequency.setValueAtTime(v.freq, now);
        osc.detune.setValueAtTime(v.detune, now);

        const vGain = ctx.createGain();
        vGain.gain.setValueAtTime(v.gain, now);

        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(v.pan, now);
          osc.connect(vGain);
          vGain.connect(panner);
          panner.connect(padFilter);
        } else {
          osc.connect(vGain);
          vGain.connect(padFilter);
        }
        osc.start(now);
      });

      padFilter.connect(this.padBus);
      this.padBus.connect(this.masterGain);
      this.padBus.connect(this.reverbNode);

      this.noiseBuffer = this.buildSoftNoiseBuffer(ctx, 2.2);
      this.isInitialized = true;
    }

    if (startUnmuted) {
      await this.setMuted(false, 0.45);
    }
  }

  public async setMuted(muted: boolean, rampSeconds = 1.2): Promise<void> {
    this.isMuted = muted;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.isInitialized && !muted) {
      await this.init(true);
      return;
    }

    if (!muted && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }

    if (this.masterGain) {
      const now = ctx.currentTime;
      const current = Math.max(0.0001, this.masterGain.gain.value);
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(current, now);
      this.masterGain.gain.exponentialRampToValueAtTime(
        muted ? 0.0001 : 1.0,
        now + rampSeconds
      );
    }

    // Keep voiceAudio unmuted when routed through MediaElementAudioSourceNode -> masterGain
    // so masterGain's 1.2s exponential ramp fades both voice and ambient pad smoothly.
    if (this.voiceAudio && !this.connectedElements.has(this.voiceAudio)) {
      this.voiceAudio.muted = muted;
    }
  }

  public async toggleMute(): Promise<boolean> {
    const next = !this.isMuted;
    await this.setMuted(next, 1.2);
    return next;
  }

  public duckForVoice(active: boolean): void {
    this.isVoiceDucked = active;
    if (!this.ctx || !this.padBus) return;
    const now = this.ctx.currentTime;
    const current = Math.max(0.0001, this.padBus.gain.value);
    const target = active ? PAD_DUCKED_GAIN : PAD_NORMAL_GAIN;
    const rampTime = active ? 1.25 : 1.6;

    this.padBus.gain.cancelScheduledValues(now);
    this.padBus.gain.setValueAtTime(current, now);
    this.padBus.gain.exponentialRampToValueAtTime(target, now + rampTime);

    // Tuck ambient low-pass cutoff down while voice speaks so zero mid-band drone frequencies compete with speech
    if (this.padFilter) {
      const currFreq = Math.max(80, this.padFilter.frequency.value);
      this.padFilter.frequency.cancelScheduledValues(now);
      this.padFilter.frequency.setValueAtTime(currFreq, now);
      this.padFilter.frequency.exponentialRampToValueAtTime(
        active ? 145 : 230,
        now + rampTime
      );
    }
  }

  public attachVoiceElement(audio: HTMLAudioElement): void {
    this.voiceAudio = audio;
    audio.muted = this.isMuted;
    audio.volume = 1.0;

    if (!this.ctx || !this.masterGain) return;
    try {
      const vocalEntry = this.ensureVocalChain(this.ctx);
      if (this.voiceGainNode) {
        this.voiceGainNode.gain.setValueAtTime(1.0, this.ctx.currentTime);
      }
      if (!this.connectedElements.has(audio)) {
        const srcNode = this.ctx.createMediaElementSource(audio);
        srcNode.connect(vocalEntry);
        this.connectedElements.add(audio);
      }
    } catch {
      // Element may already be connected; native playback still works cleanly
    }
  }

  public playChime(nodeIndex = 0): void {
    if (this.isMuted || !this.isInitialized || !this.ctx || !this.fxBus || !this.reverbNode) return;

    const nowMs = performance.now();
    const last = this.lastChimeTime[nodeIndex] || 0;
    if (nowMs - last < 190) return;
    this.lastChimeTime[nodeIndex] = nowMs;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const baseFreq =
      NODE_CHIME_MAP[nodeIndex] ?? PENTATONIC_FREQS[nodeIndex % PENTATONIC_FREQS.length];

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 2.0, now);
    osc2.detune.setValueAtTime(4, now);

    const env1 = ctx.createGain();
    env1.gain.setValueAtTime(0.0001, now);
    env1.gain.exponentialRampToValueAtTime(0.07, now + 0.016);
    env1.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

    const env2 = ctx.createGain();
    env2.gain.setValueAtTime(0.0001, now);
    env2.gain.exponentialRampToValueAtTime(0.02, now + 0.012);
    env2.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    osc1.connect(env1);
    osc2.connect(env2);

    env1.connect(this.fxBus);
    env1.connect(this.reverbNode);
    env2.connect(this.reverbNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.45);
    osc2.stop(now + 0.75);
  }

  public playWhoosh(): void {
    // Suppress mid-band noise whooshes while voice narration is speaking so speech stays 100% unmasked
    if (
      this.isMuted ||
      this.isVoiceDucked ||
      !this.isInitialized ||
      !this.ctx ||
      !this.fxBus ||
      !this.noiseBuffer
    ) {
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.5, now);
    filter.frequency.setValueAtTime(170, now);
    filter.frequency.exponentialRampToValueAtTime(580, now + 0.32);
    filter.frequency.exponentialRampToValueAtTime(150, now + 0.88);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.095, now + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.fxBus);
    if (this.reverbNode) {
      env.connect(this.reverbNode);
    }

    src.start(now);
    src.stop(now + 0.92);
  }

  public playClick(): void {
    if (this.isMuted || !this.isInitialized || !this.ctx || !this.fxBus) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.03);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.042, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);

    osc.connect(env);
    env.connect(this.fxBus);

    osc.start(now);
    osc.stop(now + 0.038);
  }

  public getVisualizerBars(barCount = 3): number[] {
    if (this.isMuted || !this.isInitialized || !this.analyser || !this.freqData) {
      return Array(barCount).fill(0.18);
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const result: number[] = [];
    const bins = [2, 5, 9, 13];
    const t = performance.now() * 0.0025;
    for (let i = 0; i < barCount; i++) {
      const bin = bins[i % bins.length];
      const raw = (this.freqData[bin] || 0) / 255;
      const idleBreath = 0.2 + 0.1 * Math.sin(t + i * 1.15);
      result.push(Math.min(1, Math.max(0.18, raw * 1.15 + idleBreath)));
    }
    return result;
  }
}

export const soundEngine = new CelestialSoundEngine();
