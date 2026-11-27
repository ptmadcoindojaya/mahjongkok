/**
 * Retro Web Audio API Synthesizer + Procedural Lo-Fi Jazz / Bossa-Nova Chiptune BGM
 * Zero external audio files — works 100% offline with dynamic Tenpai tension mood!
 */

export type BgmMood = 'chill' | 'tenpai';
export type VoiceCue = 'mumble' | 'laugh' | 'nudge' | 'shock' | 'hype';

// Warm Lo-Fi Bossa-Nova / Jazz chord progression (MIDI notes):
// Fmaj7 -> Dm9 -> Gm7 -> C13 -> Am7 -> D9 -> Gm9 -> C7b9-ish cozy turnaround
const CHORD_PROGRESSION: Array<{ bass: number; chord: number[]; melody: number[] }> = [
  { bass: 41, chord: [53, 57, 60, 64], melody: [69, 72, 76, 72] }, // Fmaj7
  { bass: 38, chord: [50, 53, 57, 64], melody: [74, 72, 69, 65] }, // Dm9
  { bass: 43, chord: [55, 58, 62, 65], melody: [70, 74, 77, 74] }, // Gm7
  { bass: 48, chord: [52, 58, 62, 69], melody: [76, 74, 72, 69] }, // C13
  { bass: 45, chord: [55, 60, 64, 67], melody: [72, 76, 79, 76] }, // Am7
  { bass: 50, chord: [54, 60, 64, 69], melody: [78, 76, 74, 72] }, // D9
  { bass: 43, chord: [55, 58, 62, 69], melody: [74, 70, 69, 65] }, // Gm9
  { bass: 48, chord: [52, 58, 62, 67], melody: [72, 74, 76, 72] }, // C9
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;

  public sfxEnabled = true;
  public sfxVolume = 0.8;
  public bgmEnabled = true;
  public bgmVolume = 0.42;

  private mood: BgmMood = 'chill';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private userUnlocked = false;
  private lastVoiceAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
      this.sfxGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmEnabled ? this.bgmVolume : 0;
      this.bgmGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Call on first user click/keydown to unlock Web Audio & gently start BGM if enabled */
  public unlockAndStartBgm() {
    this.userUnlocked = true;
    this.ensureContext();
    this.syncGains();
    if (this.bgmEnabled && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  public configure(opts: {
    sfxEnabled?: boolean;
    sfxVolume?: number;
    bgmEnabled?: boolean;
    bgmVolume?: number;
  }) {
    if (opts.sfxEnabled !== undefined) this.sfxEnabled = opts.sfxEnabled;
    if (opts.sfxVolume !== undefined) this.sfxVolume = opts.sfxVolume;
    if (opts.bgmEnabled !== undefined) this.bgmEnabled = opts.bgmEnabled;
    if (opts.bgmVolume !== undefined) this.bgmVolume = opts.bgmVolume;

    this.syncGains();

    if (this.bgmEnabled && this.userUnlocked && this.bgmTimer === null) {
      this.startBgmLoop();
    } else if (!this.bgmEnabled && this.bgmTimer !== null) {
      this.stopBgmLoop();
    }
  }

  public setMood(nextMood: BgmMood) {
    if (this.mood === nextMood) return;
    this.mood = nextMood;
    // Restart loop timer to smoothly reflect tempo shift
    if (this.bgmTimer !== null) {
      this.stopBgmLoop();
      if (this.bgmEnabled && this.userUnlocked) {
        this.startBgmLoop();
      }
    }
  }

  private syncGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume : 0, now, 0.02);
    }
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(this.bgmEnabled ? this.bgmVolume : 0, now, 0.08);
    }
  }

  private startAmbience(ctx: AudioContext) {
    if (this.ambienceSource || !this.bgmGain) return;
    // Subtle cozy cafe warm vinyl/rain whisper
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.025 * white) / 1.025;
      lastOut = data[i];
      data[i] *= 1.4;
    }

    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const gain = ctx.createGain();
    gain.gain.value = 0.05;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    src.start();

    this.ambienceSource = src;
    this.ambienceGain = gain;
  }

  private stopAmbience() {
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
        this.ambienceSource.disconnect();
      } catch {
        // already stopped
      }
      this.ambienceSource = null;
    }
    if (this.ambienceGain) {
      this.ambienceGain.disconnect();
      this.ambienceGain = null;
    }
  }

  private startBgmLoop() {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    if (this.bgmTimer !== null) return;

    this.startAmbience(ctx);

    // Eighth-note step interval: Chill ~104 BPM (288ms), Tenpai ~122 BPM (246ms)
    const stepMs = this.mood === 'tenpai' ? 242 : 290;

    const tick = () => {
      if (!this.bgmEnabled || !this.ctx || !this.bgmGain) return;
      if (this.ctx.state !== 'running') return;

      const now = this.ctx.currentTime + 0.02;
      const barIndex = Math.floor(this.bgmStep / 8) % CHORD_PROGRESSION.length;
      const subStep = this.bgmStep % 8; // 8 eighth-notes per bar
      const bar = CHORD_PROGRESSION[barIndex];

      // 1. Warm Bossa-Nova Bass (beats 0, 3, 4, 7)
      if (subStep === 0 || subStep === 3 || subStep === 4) {
        const bassMidi = subStep === 4 ? bar.bass + 7 : bar.bass;
        this.playBgmVoice(
          this.ctx,
          this.bgmGain,
          midiToFreq(bassMidi),
          'triangle',
          now,
          subStep === 3 ? 0.22 : 0.42,
          0.22,
          380
        );
      }

      // 2. Cozy Lo-Fi Electric-Piano / Retro Keys Bossa Chords (syncopated beats 0, 3, 6)
      if (subStep === 0 || subStep === 3 || subStep === 6) {
        const chordDur = subStep === 0 ? 0.55 : 0.34;
        const chordVol = this.mood === 'tenpai' ? 0.068 : 0.055;
        const cutoff = this.mood === 'tenpai' ? 1650 : 1150;
        bar.chord.forEach((note, idx) => {
          this.playBgmVoice(
            this.ctx!,
            this.bgmGain!,
            midiToFreq(note),
            idx % 2 === 0 ? 'triangle' : 'sine',
            now + idx * 0.012,
            chordDur,
            chordVol,
            cutoff
          );
        });
      }

      // 3. Gentle Chiptune Lounge Melody (brighter & busier in Tenpai!)
      const playMelody =
        this.mood === 'tenpai'
          ? subStep === 0 || subStep === 2 || subStep === 4 || subStep === 5 || subStep === 7
          : subStep === 1 || subStep === 4 || subStep === 6;

      if (playMelody) {
        const mNote = bar.melody[(subStep + barIndex) % bar.melody.length];
        const octaveShift = this.mood === 'tenpai' && subStep === 5 ? 12 : 0;
        this.playBgmVoice(
          this.ctx,
          this.bgmGain,
          midiToFreq(mNote + octaveShift),
          this.mood === 'tenpai' ? 'square' : 'sine',
          now,
          this.mood === 'tenpai' ? 0.16 : 0.26,
          this.mood === 'tenpai' ? 0.042 : 0.065,
          this.mood === 'tenpai' ? 2100 : 1400
        );
      }

      // 4. Soft shaker / hi-hat pulse (subtle bossa brush, slightly crisper in Tenpai)
      if (this.mood === 'tenpai' || subStep % 2 === 0) {
        this.playSoftPerc(this.ctx, this.bgmGain, now, subStep % 4 === 0 ? 0.028 : 0.016);
      }

      this.bgmStep++;
    };

    tick();
    this.bgmTimer = window.setInterval(tick, stepMs);
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.stopAmbience();
  }

  private playBgmVoice(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
    filterHz: number
  ) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  private playSoftPerc(ctx: AudioContext, dest: AudioNode, startTime: number, level: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(this.mood === 'tenpai' ? 1850 : 1100, startTime);
    osc.frequency.exponentialRampToValueAtTime(240, startTime + 0.022);
    gain.gain.setValueAtTime(level, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.025);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + 0.03);
  }

  // ==================== SFX ====================

  private getSfxOut(): { ctx: AudioContext; out: GainNode } | null {
    if (!this.sfxEnabled) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return null;
    return { ctx, out: this.sfxGain };
  }

  /** Crisp wooden Mahjong tile clack */
  playClack(pitch = 1.0) {
    const audio = this.getSfxOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(145 * pitch, now + 0.055);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.072);
  }

  /** Soft tile draw swoosh/tick */
  playDraw() {
    const audio = this.getSfxOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.048);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Subtle UI hover / select blip */
  playTick(pitch = 1.0) {
    const audio = this.getSfxOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(680 * pitch, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  /** Balatro-style escalating pitch chime for score tally items! */
  playTallyTick(stepIndex: number) {
    const audio = this.getSfxOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    // Rising pentatonic major scale
    const semitones = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const semi = semitones[Math.min(stepIndex, semitones.length - 1)];
    const freq = 523.25 * Math.pow(2, semi / 12);

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.5, now);

    gain.gain.setValueAtTime(0.19, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    const g2 = ctx.createGain();
    g2.gain.value = 0.25;

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(out);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.17);
    osc2.stop(now + 0.17);
  }

  /** Punchy final score chip explosion chime */
  playScoreExplode() {
    const audio = this.getSfxOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, i) => {
      const start = ctx.currentTime + i * 0.03;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /** Juicy retro call chime for Pung / Chow / Kong */
  playClaim(type: 'chow' | 'pung' | 'kong') {
    const audio = this.getSfxOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const notes =
      type === 'kong'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'pung'
        ? [440, 554.37, 659.25]
        : [392, 493.88, 587.33];

    notes.forEach((freq, idx) => {
      const now = ctx.currentTime + idx * 0.052;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  /** Balatro-inspired triumphant 8-bit Mahjong / Hu fanfare! */
  playWinFanfare() {
    const audio = this.getSfxOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const melody = [
      { f: 523.25, t: 0, d: 0.1 },
      { f: 659.25, t: 0.09, d: 0.1 },
      { f: 783.99, t: 0.18, d: 0.1 },
      { f: 1046.5, t: 0.28, d: 0.24 },
      { f: 880.0, t: 0.5, d: 0.1 },
      { f: 1046.5, t: 0.62, d: 0.36 },
    ];
    for (const n of melody) {
      const start = ctx.currentTime + n.t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, start);
      gain.gain.setValueAtTime(0.22, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + n.d);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + n.d + 0.02);
    }
  }

  /**
   * Procedural Quirky Character Voices & Distraction Sounds (Web Audio API)
   * botId 1 = Pak Budi (deep warm baritone mumble)
   * botId 2 = Teh Sari (bright upbeat high chatter)
   * botId 3 = Bang Jaka (cheeky gritty mid-low swagger)
   */
  playCharacterVoice(botId: number, cue: VoiceCue = 'mumble') {
    const nowMs = Date.now();
    // Cooldown so voice clips never overlap awkwardly
    if (nowMs - this.lastVoiceAt < 650) return;

    const audio = this.getSfxOut();
    if (!audio) return;
    this.lastVoiceAt = nowMs;

    const { ctx, out } = audio;
    const t0 = ctx.currentTime + 0.01;

    // Distinct timbre & pitch profile per character
    const profile: {
      baseHz: number;
      wave: OscillatorType;
      filterHz: number;
      speed: number;
      gain: number;
    } =
      botId === 1
        ? { baseHz: 158, wave: 'triangle', filterHz: 680, speed: 0.088, gain: 0.16 } // Pak Budi: warm deep uncle
        : botId === 2
        ? { baseHz: 370, wave: 'sine', filterHz: 1850, speed: 0.064, gain: 0.14 } // Teh Sari: bright upbeat
        : { baseHz: 215, wave: 'sawtooth', filterHz: 920, speed: 0.074, gain: 0.085 }; // Bang Jaka: cheeky gritty

    const scheduleSyllable = (
      offset: number,
      startHz: number,
      endHz: number,
      dur: number,
      volMul = 1.0,
      overrideWave?: OscillatorType
    ) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = overrideWave ?? profile.wave;
      osc.frequency.setValueAtTime(startHz, t0 + offset);
      osc.frequency.exponentialRampToValueAtTime(Math.max(55, endHz), t0 + offset + dur);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(profile.filterHz, t0 + offset);
      filter.Q.setValueAtTime(1.8, t0 + offset);

      const peak = profile.gain * volMul;
      gain.gain.setValueAtTime(0.0001, t0 + offset);
      gain.gain.linearRampToValueAtTime(peak, t0 + offset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc.start(t0 + offset);
      osc.stop(t0 + offset + dur + 0.015);
    };

    if (cue === 'nudge') {
      // Cheeky cartoon distraction "boing!" + 3 quick nudging mumble blips
      scheduleSyllable(0, profile.baseHz * 0.85, profile.baseHz * 1.9, 0.12, 1.15, 'triangle');
      scheduleSyllable(0.13, profile.baseHz * 1.25, profile.baseHz * 1.05, 0.06, 0.95);
      scheduleSyllable(0.21, profile.baseHz * 1.4, profile.baseHz * 1.15, 0.06, 1.0);
      scheduleSyllable(0.29, profile.baseHz * 1.55, profile.baseHz * 1.35, 0.075, 1.05);
      return;
    }

    if (cue === 'laugh') {
      // Playful staccato "he-he-he / ha-ha-ha!" chuckle
      const pattern = [1.35, 1.22, 1.12, 1.02];
      pattern.forEach((mul, idx) => {
        scheduleSyllable(
          idx * (profile.speed * 1.05),
          profile.baseHz * mul,
          profile.baseHz * (mul * 0.86),
          profile.speed * 0.8,
          1.05
        );
      });
      return;
    }

    if (cue === 'shock') {
      // Surprised rising-falling "Waaah?!" squeak-mumble
      scheduleSyllable(0, profile.baseHz * 1.0, profile.baseHz * 1.85, 0.095, 1.15);
      scheduleSyllable(0.105, profile.baseHz * 1.75, profile.baseHz * 0.92, 0.13, 1.0);
      return;
    }

    if (cue === 'hype') {
      // Punchy 3-syllable rising exclamation (Pung / Chow / Kong / Tenpai!)
      scheduleSyllable(0, profile.baseHz * 1.0, profile.baseHz * 1.18, 0.065, 1.05);
      scheduleSyllable(0.075, profile.baseHz * 1.18, profile.baseHz * 1.36, 0.065, 1.1);
      scheduleSyllable(0.15, profile.baseHz * 1.35, profile.baseHz * 1.62, 0.1, 1.15);
      return;
    }

    // Default 'mumble': 4-5 cozy indistinct syllable blips ("wah-wah-wah")
    const ratios = [1.0, 1.18, 0.94, 1.12, 1.04];
    ratios.forEach((r, idx) => {
      const jitter = 0.96 + Math.random() * 0.09;
      scheduleSyllable(
        idx * profile.speed,
        profile.baseHz * r * jitter,
        profile.baseHz * r * 0.91 * jitter,
        profile.speed * 0.78,
        idx === ratios.length - 1 ? 0.9 : 1.0
      );
    });
  }
}

export const soundEngine = new SoundEngine();
