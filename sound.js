import { assets } from './assets.js?v=20261210-1';

// Midi note number -> frequency (Hz)
function midi(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}

// 8 stage-distinct procedural high-tempo chase themes (BPM 158-176)
// Each theme defines unique scale, melody, bass, arpeggio, escape fanfare, and percussion flavor.
const THEMES = {
  tomb: {
    bpm: 158,
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    percFlavor: 'darbuka',
    // D Hijaz (D Eb F# G A Bb C) - sneaky comic tomb chase
    lead: [74, 0, 75, 78, 79, 0, 78, 75, 74, 78, 81, 0, 82, 81, 79, 78,
           74, 0, 75, 78, 81, 0, 79, 78, 75, 74, 72, 74, 78, 0, 74, 0],
    bass: [50, 0, 57, 0, 50, 0, 55, 57, 50, 0, 57, 0, 53, 0, 51, 50],
    arp:  [62, 66, 69, 66, 62, 66, 69, 74],
    escape: [74, 78, 81, 0, 86, 81, 78, 81, 86, 0, 83, 81, 78, 81, 86, 0],
  },
  jungle: {
    bpm: 162,
    leadWave: 'square',
    bassWave: 'triangle',
    percFlavor: 'tribal',
    // E Dorian tribal woodblock chase
    lead: [76, 0, 79, 81, 83, 0, 81, 79, 76, 79, 81, 83, 86, 0, 83, 81,
           79, 0, 81, 79, 76, 74, 76, 79, 83, 81, 79, 76, 74, 0, 76, 0],
    bass: [52, 52, 0, 59, 52, 0, 57, 59, 52, 52, 0, 55, 57, 0, 55, 52],
    arp:  [64, 67, 71, 74, 71, 67, 64, 71],
    escape: [76, 80, 83, 0, 88, 83, 80, 83, 88, 0, 85, 83, 80, 83, 88, 0],
  },
  crypt: {
    bpm: 160,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    percFlavor: 'anvil',
    // A Harmonic minor gothic harpsichord chase
    lead: [69, 72, 76, 81, 80, 76, 72, 76, 69, 74, 77, 81, 79, 76, 72, 69,
           76, 81, 83, 84, 83, 81, 80, 76, 77, 76, 74, 72, 71, 76, 69, 0],
    bass: [45, 0, 52, 0, 44, 0, 52, 0, 45, 0, 50, 0, 48, 0, 47, 52],
    arp:  [57, 60, 64, 69, 68, 64, 60, 64],
    escape: [69, 73, 76, 0, 81, 76, 73, 76, 81, 0, 78, 76, 73, 76, 81, 0],
  },
  wreck: {
    bpm: 166,
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    percFlavor: 'pirate',
    // D minor jaunty pirate gallop
    lead: [74, 77, 81, 74, 77, 81, 82, 81, 79, 77, 76, 74, 72, 74, 76, 0,
           74, 77, 81, 86, 84, 81, 79, 77, 76, 79, 81, 79, 77, 76, 74, 0],
    bass: [50, 0, 57, 50, 53, 0, 57, 53, 48, 0, 55, 48, 50, 52, 53, 57],
    arp:  [62, 65, 69, 74, 69, 65, 60, 67],
    escape: [74, 78, 81, 86, 81, 78, 74, 78, 81, 83, 86, 83, 81, 78, 86, 0],
  },
  palace: {
    bpm: 164,
    leadWave: 'triangle',
    bassWave: 'square',
    percFlavor: 'taiko',
    // C Hirajoshi martial chase (C Db F G Ab)
    lead: [72, 0, 73, 77, 79, 0, 80, 79, 77, 0, 73, 72, 77, 79, 80, 0,
           84, 0, 80, 79, 77, 79, 80, 77, 73, 72, 73, 77, 79, 0, 72, 0],
    bass: [48, 0, 55, 0, 49, 0, 53, 0, 48, 0, 55, 56, 55, 0, 53, 48],
    arp:  [60, 65, 67, 72, 67, 65, 61, 65],
    escape: [72, 76, 79, 0, 84, 79, 76, 79, 84, 0, 81, 79, 76, 79, 84, 0],
  },
  ice: {
    bpm: 168,
    leadWave: 'sine',
    bassWave: 'triangle',
    percFlavor: 'crystal',
    // F# minor crystalline brisk chase
    lead: [78, 81, 85, 81, 78, 81, 83, 81, 76, 80, 83, 80, 76, 80, 81, 78,
           85, 88, 90, 88, 85, 83, 81, 80, 78, 81, 83, 85, 88, 85, 78, 0],
    bass: [54, 0, 61, 0, 52, 0, 59, 0, 50, 0, 57, 0, 49, 54, 56, 61],
    arp:  [66, 69, 73, 78, 73, 69, 64, 71],
    escape: [78, 82, 85, 90, 85, 82, 78, 82, 85, 87, 90, 87, 85, 82, 90, 0],
  },
  lava: {
    bpm: 172,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    percFlavor: 'volcano',
    // E Phrygian volcanic frantic chase
    lead: [76, 77, 79, 76, 83, 0, 81, 79, 77, 76, 74, 76, 77, 79, 83, 0,
           88, 84, 83, 79, 81, 79, 77, 76, 77, 79, 81, 83, 84, 83, 76, 0],
    bass: [40, 40, 41, 40, 43, 40, 45, 43, 40, 40, 41, 43, 41, 40, 38, 40],
    arp:  [64, 65, 71, 76, 71, 65, 64, 67],
    escape: [76, 80, 83, 88, 83, 80, 76, 80, 83, 85, 88, 85, 83, 80, 88, 0],
  },
  vault: {
    bpm: 176,
    leadWave: 'square',
    bassWave: 'sawtooth',
    percFlavor: 'grand',
    // C minor grand climax heist-chase
    lead: [72, 75, 79, 84, 83, 79, 75, 79, 72, 77, 80, 84, 82, 79, 75, 74,
           79, 84, 86, 87, 86, 84, 83, 79, 80, 79, 77, 75, 74, 79, 84, 0],
    bass: [48, 48, 55, 48, 51, 51, 55, 51, 53, 53, 56, 53, 55, 53, 51, 50],
    arp:  [60, 63, 67, 72, 67, 63, 65, 68],
    escape: [72, 76, 79, 84, 88, 84, 79, 84, 88, 86, 84, 81, 79, 84, 88, 0],
  },
  ending: {
    bpm: 108,
    leadWave: 'triangle',
    bassWave: 'triangle',
    percFlavor: 'ending',
    isEnding: true,
    // Warm celebratory C-major treasure swagger with a cheeky mysterious final wink (F# -> G / Eb glint)
    lead: [72, 0, 76, 79, 84, 0, 81, 79, 76, 0, 79, 76, 74, 0, 0, 0,
           77, 0, 81, 79, 76, 0, 74, 72, 74, 0, 78, 79, 75, 0, 72, 0],
    bass: [48, 0, 0, 55, 48, 0, 52, 55, 53, 0, 0, 55, 50, 0, 55, 0],
    arp:  [64, 67, 72, 76, 65, 69, 72, 75],
    escape: [72, 0, 76, 79, 84, 0, 81, 79, 76, 0, 79, 76, 74, 0, 0, 0],
  },
};

export class Sound {
  last = new Map();
  settings = { bgmVolume: 0.45, sfxVolume: 0.55, muted: false };
  musicState = { progressPct: 0, dangerNear: false, remaining: 1, closestGap: 160 };
  barFlags = { escapeMode: false, highTension: false, midTension: false, crowdMode: false, finalDuel: false };
  bgmTimer = null;
  bgmDelayTimer = null;
  bgmThemeKey = null;
  bgmStep = 0;
  nextStepTime = 0;
  pursuitTimer = 0;
  ambienceTimer = 0;
  noiseBuffer = null;
  duckUntil = 0;
  paused = false;

  unlock() {
    try {
      if (!this.context) {
        const Context = window.AudioContext ?? window.webkitAudioContext;
        if (!Context) return;
        this.context = new Context();

        // Master compressor prevents distortion during multi-kills & chain explosions
        this.compressor = this.context.createDynamicsCompressor();
        this.compressor.threshold.value = -15;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 5.5;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.14;

        this.masterGain = this.context.createGain();
        this.musicBus = this.context.createGain();
        this.musicDuck = this.context.createGain();
        this.musicDuck.gain.value = 1;
        this.effectBus = this.context.createGain();
        this.warnBus = this.context.createGain();
        this.ambienceBus = this.context.createGain();

        // Shared lightweight slapback room echo (adds warmth without per-note reverb bloat)
        this.roomDelay = this.context.createDelay(0.25);
        this.roomDelay.delayTime.value = 0.085;
        this.roomFilter = this.context.createBiquadFilter();
        this.roomFilter.type = 'lowpass';
        this.roomFilter.frequency.value = 1600;
        this.roomWet = this.context.createGain();
        this.roomWet.gain.value = 0.14;
        this.roomDelay.connect(this.roomFilter);
        this.roomFilter.connect(this.roomWet);
        this.roomWet.connect(this.compressor);

        this.musicBus.connect(this.musicDuck);
        this.musicDuck.connect(this.compressor);
        this.musicDuck.connect(this.roomDelay);

        this.effectBus.connect(this.compressor);
        this.effectBus.connect(this.roomDelay);
        this.warnBus.connect(this.compressor);
        this.ambienceBus.connect(this.compressor);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.context.destination);

        this.masterGain.gain.value = this.settings.muted ? 0 : 0.46;
        this.musicBus.gain.value = this.settings.bgmVolume * 0.28;
        this.effectBus.gain.value = this.settings.sfxVolume * 0.52;
        this.warnBus.gain.value = this.settings.sfxVolume * 0.64;
        this.ambienceBus.gain.value = this.settings.sfxVolume * 0.18;

        this.createNoiseBuffer();
        this.syncVolumes();
      }
      if (this.context.state === 'suspended' && !this.paused) {
        this.context.resume().catch(() => {});
      }
      if (this.bgmThemeKey && !this.bgmTimer && !this.track && !this.paused) {
        this.startProceduralBgm(this.bgmThemeKey);
      }
    } catch { /* sound is optional */ }
  }

  setPaused(isPaused) {
    this.paused = Boolean(isPaused);
    if (!this.context) return;
    if (this.paused) {
      this.stopProceduralBgm();
      this.track?.pause();
      if (this.context.state === 'running') {
        this.context.suspend().catch(() => {});
      }
    } else {
      if (this.context.state === 'suspended') {
        this.context.resume().catch(() => {});
      }
      if (this.track) {
        this.track.play().catch(() => {});
      } else if (this.bgmThemeKey && !this.bgmTimer) {
        this.startProceduralBgm(this.bgmThemeKey);
      }
    }
  }

  duckMusic(amount = 0.66, duration = 0.24) {
    if (!this.context || !this.musicDuck) return;
    const t = this.context.currentTime;
    this.musicDuck.gain.cancelScheduledValues(t);
    this.musicDuck.gain.setTargetAtTime(amount, t, 0.012);
    this.musicDuck.gain.setTargetAtTime(1.0, t + duration, 0.075);
  }

  createNoiseBuffer() {
    if (!this.context) return;
    const rate = this.context.sampleRate;
    const len = Math.floor(rate * 1.2);
    const buf = this.context.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  applySettings(next) {
    if (!next) return;
    this.settings = {
      bgmVolume: typeof next.bgmVolume === 'number' ? Math.max(0, Math.min(1, next.bgmVolume)) : this.settings.bgmVolume,
      sfxVolume: typeof next.sfxVolume === 'number' ? Math.max(0, Math.min(1, next.sfxVolume)) : this.settings.sfxVolume,
      muted: Boolean(next.muted),
    };
    this.syncVolumes();
  }

  syncVolumes() {
    if (!this.context) return;
    const t = this.context.currentTime;
    const masterLevel = this.settings.muted ? 0 : 0.46;
    this.masterGain.gain.setTargetAtTime(masterLevel, t, 0.015);
    this.musicBus.gain.setTargetAtTime(this.settings.bgmVolume * 0.28, t, 0.02);
    this.effectBus.gain.setTargetAtTime(this.settings.sfxVolume * 0.52, t, 0.02);
    // Warning bus sits cleanly above BGM & SFX so trap telegraphs are never buried
    this.warnBus.gain.setTargetAtTime(this.settings.sfxVolume * 0.64, t, 0.02);
    this.ambienceBus.gain.setTargetAtTime(this.settings.sfxVolume * 0.18, t, 0.02);
  }

  setMusicState(next) {
    if (!next) return;
    this.musicState = {
      progressPct: next.progressPct ?? this.musicState.progressPct,
      dangerNear: Boolean(next.dangerNear),
      remaining: next.remaining ?? this.musicState.remaining,
      closestGap: next.closestGap ?? this.musicState.closestGap,
    };
  }

  sample(url, loop, bus) {
    try {
      const player = new Audio(new URL(url, import.meta.url));
      player.loop = loop;
      this.context.createMediaElementSource(player).connect(bus);
      player.play().catch(() => {});
      return player;
    } catch {
      return undefined;
    }
  }

  stopProceduralBgm() {
    if (this.bgmDelayTimer) {
      clearTimeout(this.bgmDelayTimer);
      this.bgmDelayTimer = null;
    }
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  startProceduralBgm(key) {
    this.stopProceduralBgm();
    if (!key || !this.context || this.paused) return;
    this.bgmStep = 0;
    this.nextStepTime = this.context.currentTime + 0.03;
    this.refreshBarFlags();
    this.bgmTimer = setInterval(() => this.pumpBgm(), 25);
  }

  refreshBarFlags() {
    const theme = THEMES[this.bgmThemeKey];
    if (theme?.isEnding) {
      this.barFlags = { escapeMode: false, highTension: false, midTension: false, crowdMode: false, finalDuel: false };
      return;
    }
    const st = this.musicState;
    const escapeMode = st.remaining === 0;
    const finalDuel = st.remaining === 1;
    const crowdMode = st.remaining >= 4;
    const highTension = !escapeMode && (st.progressPct >= 70 || st.dangerNear || st.closestGap < 68 || finalDuel);
    const midTension = !escapeMode && (st.progressPct >= 36 || crowdMode);
    this.barFlags = { escapeMode, highTension, midTension, crowdMode, finalDuel };
  }

  pumpBgm() {
    const audio = this.context;
    if (!audio || audio.state !== 'running' || !this.bgmThemeKey || this.paused) return;
    const theme = THEMES[this.bgmThemeKey] ?? THEMES.tomb;
    const lookahead = 0.11;

    while (this.nextStepTime < audio.currentTime + lookahead) {
      // Transition musical layers cleanly on 2-beat phrase boundaries (or immediately on escape!)
      if (this.bgmStep % 8 === 0 || (!theme.isEnding && this.musicState.remaining === 0 && !this.barFlags.escapeMode)) {
        this.refreshBarFlags();
      }
      const { escapeMode, highTension, midTension } = this.barFlags;
      const tempoScale = theme.isEnding ? 1.0 : escapeMode ? 1.06 : highTension ? 1.045 : midTension ? 1.02 : 1.0;
      const stepDur = (60 / (theme.bpm * tempoScale)) / 4; // 16th note

      this.scheduleBgmStep(theme, this.bgmStep, this.nextStepTime, stepDur, this.barFlags);

      this.nextStepTime += stepDur;
      this.bgmStep = (this.bgmStep + 1) % 32;
    }
  }

  scheduleBgmStep(theme, step, when, stepDur, flags) {
    const audio = this.context;
    const { escapeMode, highTension, midTension, crowdMode, finalDuel } = flags;

    // 1. Lead melody (stage-flavored timbre)
    const leadArr = escapeMode ? theme.escape : theme.lead;
    const leadNote = leadArr[step % leadArr.length];
    if (leadNote > 0) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const filter = audio.createBiquadFilter();
      osc.type = escapeMode ? 'triangle' : theme.leadWave;
      osc.frequency.setValueAtTime(midi(leadNote), when);
      // Slight comic grace-note slide on tomb/palace/wreck accents
      if ((theme.percFlavor === 'darbuka' || theme.percFlavor === 'taiko') && step % 8 === 0) {
        osc.frequency.setValueAtTime(midi(leadNote - 1), when);
        osc.frequency.exponentialRampToValueAtTime(midi(leadNote), when + 0.025);
      }
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(highTension ? 3600 : theme.percFlavor === 'crystal' ? 4200 : 2600, when);
      const peak = theme.leadWave === 'sawtooth' ? 0.135 : theme.leadWave === 'square' ? 0.125 : 0.21;
      const decayMul = theme.percFlavor === 'crystal' || theme.percFlavor === 'taiko' ? 1.1 : 1.35;
      gain.gain.setValueAtTime(0.0008, when);
      gain.gain.linearRampToValueAtTime(peak, when + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + stepDur * decayMul);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + stepDur * (decayMul + 0.1));

      // Shimmering crystal overtone in Stage 6 (ice) or triumphant harmony in FINAL / escape
      if (theme.percFlavor === 'crystal' || (theme.percFlavor === 'grand' && step % 4 === 0)) {
        this.tone(when, midi(leadNote + 12), midi(leadNote + 12), stepDur * 0.85, 'sine', 0.055, this.musicBus);
      }
    }

    // 2. Driving Bass
    const bassNote = theme.bass[step % theme.bass.length];
    if (bassNote > 0) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const filter = audio.createBiquadFilter();
      osc.type = theme.bassWave;
      osc.frequency.setValueAtTime(midi(bassNote + (escapeMode ? 2 : 0)), when);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(highTension ? 980 : theme.percFlavor === 'volcano' ? 840 : 680, when);
      gain.gain.setValueAtTime(0.0008, when);
      gain.gain.linearRampToValueAtTime(crowdMode ? 0.22 : 0.19, when + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + stepDur * 1.15);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + stepDur * 1.25);
    }

    // 3. Urgent Arpeggio / Chime pulse (mid-stage, crowd, final duel, or escape)
    if ((midTension || highTension || escapeMode) && step % 2 === 1) {
      const arpNote = theme.arp[(step >> 1) % theme.arp.length] + (escapeMode ? 4 : finalDuel ? 12 : 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = finalDuel ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(midi(arpNote), when);
      gain.gain.setValueAtTime(0.0008, when);
      gain.gain.linearRampToValueAtTime(highTension ? 0.088 : 0.062, when + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + stepDur * 0.82);
      osc.connect(gain);
      gain.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + stepDur * 0.90);
    }

    // Gentle celebratory chime & brush rhythm for Ending theme (no frantic chase drums)
    if (theme.isEnding) {
      if (step % 4 === 2) {
        const arpNote = theme.arp[(step >> 2) % theme.arp.length];
        const eerie = step === 28;
        this.tone(when, midi(eerie ? 75 : arpNote), midi(eerie ? 74 : arpNote), stepDur * 1.4, 'sine', eerie ? 0.08 : 0.055, this.musicBus);
      }
      if (step % 8 === 0) {
        this.tone(when, 120, 52, 0.08, 'sine', 0.16, this.musicBus);
      } else if (step % 4 === 2) {
        this.noiseBurst(when, 0.025, 5800, 'highpass', 0.04, this.musicBus);
      }
      return;
    }

    // 4. Stage-distinct Chase Percussion
    const kickHit = step % 4 === 0 || ((highTension || crowdMode) && (step % 8 === 6 || step % 16 === 14));
    if (kickHit) {
      const kickStart = theme.percFlavor === 'taiko' || theme.percFlavor === 'volcano' ? 125 : 150;
      const kickEnd = theme.percFlavor === 'taiko' ? 38 : 44;
      this.tone(when, kickStart, kickEnd, 0.09, 'sine', crowdMode ? 0.30 : 0.27, this.musicBus);
    }

    // Offbeat snare / stage percussion flavor
    if (step % 8 === 4 || (escapeMode && step % 8 === 6)) {
      if (theme.percFlavor === 'tribal' || theme.percFlavor === 'darbuka') {
        // Bongo / Darbuka slap
        this.tone(when, 320, 195, 0.055, 'triangle', 0.16, this.musicBus);
        this.noiseBurst(when, 0.05, 2200, 'bandpass', 0.14, this.musicBus);
      } else if (theme.percFlavor === 'anvil') {
        // Metallic crypt clang
        this.tone(when, 860, 520, 0.065, 'square', 0.09, this.musicBus, 2400);
        this.noiseBurst(when, 0.06, 2600, 'bandpass', 0.16, this.musicBus);
      } else if (theme.percFlavor === 'taiko') {
        // Crisp wooden hyoshigi clack
        this.tone(when, 1480, 1280, 0.032, 'triangle', 0.16, this.musicBus);
        this.noiseBurst(when, 0.04, 2900, 'bandpass', 0.12, this.musicBus);
      } else {
        this.noiseBurst(when, 0.068, 1950, 'bandpass', highTension ? 0.19 : 0.16, this.musicBus);
      }
    }

    // Comical staccato woodblock & urgent accent when danger is near or final duel begins
    if ((highTension || finalDuel) && (step % 8 === 2 || step % 16 === 14)) {
      this.tone(when, finalDuel ? 1140 : 980, finalDuel ? 840 : 740, 0.034, 'triangle', 0.10, this.musicBus);
    }

    // Crisp hi-hat / sleigh-tick / tambourine for forward momentum
    if (step % 2 === 0 || highTension || finalDuel || escapeMode) {
      const hhFreq = theme.percFlavor === 'crystal' || escapeMode ? 8400 : 6800;
      const hhVol = step % 4 === 2 ? 0.09 : 0.048;
      this.noiseBurst(when, 0.024, hhFreq, 'highpass', hhVol, this.musicBus);
    }
  }

  music(key, delayMs = 0) {
    this.track?.pause();
    this.track = undefined;
    this.stopProceduralBgm();
    this.bgmThemeKey = key || null;
    if (!key) return;
    const launch = () => {
      if (this.bgmThemeKey !== key) return;
      const src = assets.audio.music[key];
      if (this.context && src) {
        this.track = this.sample(src, true, this.musicBus);
        return;
      }
      if (this.context && !this.paused) {
        this.startProceduralBgm(key);
      }
    };
    if (delayMs > 0) {
      this.bgmDelayTimer = setTimeout(() => {
        this.bgmDelayTimer = null;
        launch();
      }, delayMs);
    } else {
      launch();
    }
  }

  // Subtle dead-pursuit & stage environmental ambience (low volume, never obscures warnings!)
  stepPursuit({ remaining, closestGap, theme }) {
    const audio = this.context;
    if (!audio || audio.state !== 'running' || this.paused) return;
    const now = audio.currentTime;

    // 1) Dead pursuit clatter (only while dead remain)
    if (remaining > 0 && now >= this.pursuitTimer) {
      const interval = closestGap < 72 ? 0.24 : closestGap < 120 ? 0.34 : 0.46;
      this.pursuitTimer = now + interval;

      const proximity = Math.max(0.24, Math.min(1, 1.15 - closestGap / 260));
      const baseFreq = theme === 'crypt' || theme === 'wreck' ? 1180 : theme === 'ice' ? 1640 : 880;
      const jitter = (Math.random() - 0.5) * 260;
      this.tone(now, baseFreq + jitter, (baseFreq + jitter) * 0.52, 0.032, 'triangle', 0.15 * proximity, this.ambienceBus);
      this.noiseBurst(now, 0.025, 2200, 'bandpass', 0.10 * proximity, this.ambienceBus);

      if (closestGap < 96 && Math.random() < 0.20) {
        this.tone(now + 0.04, 175 + Math.random() * 45, 118, 0.18, 'sawtooth', 0.11 * proximity, this.ambienceBus, 520);
      }
    }

    // 2) Restrained stage environmental texture (~1.4–2.2s intervals, very gentle)
    if (now >= this.ambienceTimer) {
      this.ambienceTimer = now + 1.55 + Math.random() * 0.85;
      switch (theme) {
        case 'tomb':
          // Soft torch crackle + desert draft
          this.noiseBurst(now, 0.24, 950, 'bandpass', 0.075, this.ambienceBus);
          break;
        case 'jungle':
          // Distant bird/insect chirp
          this.tone(now, 2100 + Math.random() * 450, 1680, 0.065, 'sine', 0.055, this.ambienceBus);
          break;
        case 'crypt':
          // Hollow stone draft
          this.noiseBurst(now, 0.30, 520, 'bandpass', 0.08, this.ambienceBus);
          break;
        case 'wreck':
          // Ocean wash + subtle wood creak
          this.noiseBurst(now, 0.36, 780, 'lowpass', 0.10, this.ambienceBus);
          this.tone(now + 0.06, 210, 155, 0.14, 'triangle', 0.05, this.ambienceBus);
          break;
        case 'palace':
          // Delicate wind chime glint
          this.tone(now, 1568, 1560, 0.18, 'sine', 0.045, this.ambienceBus);
          break;
        case 'ice':
          // Cold whistling breeze
          this.noiseBurst(now, 0.32, 2300, 'bandpass', 0.075, this.ambienceBus);
          break;
        case 'lava':
          // Low magma bubble rumble
          this.tone(now, 105, 165, 0.12, 'sine', 0.09, this.ambienceBus);
          break;
        case 'vault':
          // Subtle mystical gold hum
          this.tone(now, 1175, 1318, 0.16, 'sine', 0.045, this.ambienceBus);
          break;
      }
    }
  }

  tone(when, from, to, duration, type, volume, bus, lowpassHz = null) {
    const audio = this.context;
    if (!audio) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, from), when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), when + duration);
    gain.gain.setValueAtTime(0.0008, when);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, volume), when + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0008, when + duration);

    if (lowpassHz) {
      const f = audio.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(lowpassHz, when);
      osc.connect(f);
      f.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(bus);
    osc.start(when);
    osc.stop(when + duration + 0.01);
  }

  noiseBurst(when, duration, freq, filterType, volume, bus) {
    const audio = this.context;
    if (!audio || !this.noiseBuffer) return;
    const src = audio.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, when);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0008, when);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, volume), when + Math.min(0.008, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, when + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(when);
    src.stop(when + duration + 0.01);
  }

  play(name, comboStep = 0) {
    const audio = this.context;
    if (!audio || audio.state !== 'running' || this.paused) return;
    const now = audio.currentTime;
    const minGap = name.startsWith('warn_') ? 0.13 : name.startsWith('zone_') ? 0.28 : 0.045;
    if (now - (this.last.get(name) ?? -1) < minGap) return;
    this.last.set(name, now);

    const src = assets.audio.effects[name];
    if (src) {
      this.sample(src, false, this.effectBus);
      return;
    }

    const fx = this.effectBus;
    const warn = this.warnBus;
    const pitchBoost = Math.pow(1.07, Math.min(5, Math.max(0, comboStep)));

    // Brief gentle BGM duck on critical warning or triumphant final defeat
    if (name === 'allDefeated') {
      this.duckMusic(0.55, 0.34);
    } else if (name.startsWith('warn_')) {
      this.duckMusic(0.78, 0.14);
    }

    switch (name) {
      // --- UI & Stage Flow ---
      case 'ui_click':
        this.tone(now, 520, 780, 0.055, 'triangle', 0.18, fx);
        break;
      case 'stage_start':
        this.tone(now, 392, 523, 0.08, 'triangle', 0.22, fx);
        this.tone(now + 0.06, 523, 784, 0.14, 'triangle', 0.24, fx);
        break;
      case 'ending_fanfare':
        this.tone(now, 523, 523, 0.10, 'triangle', 0.30, fx);
        this.tone(now + 0.10, 659, 659, 0.10, 'triangle', 0.30, fx);
        this.tone(now + 0.20, 784, 784, 0.11, 'triangle', 0.32, fx);
        this.tone(now + 0.31, 1046, 1046, 0.16, 'triangle', 0.34, fx);
        this.tone(now + 0.45, 784, 1318, 0.38, 'sine', 0.38, fx);
        this.tone(now + 0.45, 1046, 1568, 0.38, 'triangle', 0.22, fx);
        break;

      // --- Core Movement ---
      case 'jump':
        // Snappy cartoon boing-hop!
        this.tone(now, 255, 580, 0.105, 'triangle', 0.30, fx);
        this.tone(now + 0.018, 520, 770, 0.07, 'sine', 0.15, fx);
        break;
      case 'land':
        this.tone(now, 130, 50, 0.06, 'triangle', 0.22, fx);
        this.noiseBurst(now, 0.036, 650, 'lowpass', 0.11, fx);
        break;
      case 'spring':
        // Classic cartoon boioioing!
        this.tone(now, 175, 820, 0.19, 'sine', 0.32, fx);
        this.tone(now + 0.03, 310, 960, 0.15, 'triangle', 0.19, fx);
        this.tone(now + 0.08, 620, 440, 0.08, 'sine', 0.11, fx);
        break;
      case 'geyser':
        this.noiseBurst(now, 0.24, 1650, 'bandpass', 0.28, fx);
        this.tone(now, 190, 640, 0.20, 'triangle', 0.22, fx);
        break;

      // --- Combat & Cause-Specific Comical Knockouts ---
      case 'hurt':
        this.tone(now, 520 * pitchBoost, 185 * pitchBoost, 0.11, 'sawtooth', 0.27, fx, 1900);
        this.tone(now + 0.015, 300 * pitchBoost, 130 * pitchBoost, 0.09, 'square', 0.19, fx, 1300);
        this.noiseBurst(now, 0.05, 1450, 'bandpass', 0.18, fx);
        break;
      case 'defeat':
        this.tone(now, 260 * pitchBoost, 790 * pitchBoost, 0.08, 'triangle', 0.28, fx);
        this.tone(now + 0.05, 587 * pitchBoost, 880 * pitchBoost, 0.14, 'sine', 0.30, fx);
        this.noiseBurst(now, 0.055, 2400, 'highpass', 0.16, fx);
        break;
      case 'defeat_squash':
        // Slapstick pancake bonk + spring rebound!
        this.tone(now, 240, 62, 0.12, 'sawtooth', 0.32, fx, 760);
        this.tone(now + 0.06, 180 * pitchBoost, 480 * pitchBoost, 0.11, 'triangle', 0.22, fx);
        this.noiseBurst(now, 0.08, 540, 'lowpass', 0.24, fx);
        break;
      case 'defeat_pit':
        // Classic cartoon descending slide whistle!
        this.tone(now, 920 * pitchBoost, 210, 0.24, 'sine', 0.26, fx);
        this.tone(now + 0.04, 620, 880, 0.09, 'triangle', 0.16, fx);
        break;
      case 'defeat_spin':
        // High-speed cartoon pinwheel zip!
        this.tone(now, 360 * pitchBoost, 1180 * pitchBoost, 0.13, 'triangle', 0.26, fx);
        this.noiseBurst(now, 0.09, 3400, 'bandpass', 0.18, fx);
        break;
      case 'defeat_ice':
        // Crisp crystal shatter chime!
        this.tone(now, 1480 * pitchBoost, 2240 * pitchBoost, 0.08, 'sine', 0.26, fx);
        this.tone(now + 0.04, 1860 * pitchBoost, 1240 * pitchBoost, 0.11, 'triangle', 0.20, fx);
        this.noiseBurst(now, 0.07, 5200, 'highpass', 0.18, fx);
        break;
      case 'defeat_fire':
        // Comic sizzle + puff!
        this.noiseBurst(now, 0.13, 2100, 'bandpass', 0.24, fx);
        this.tone(now, 320 * pitchBoost, 760 * pitchBoost, 0.11, 'triangle', 0.24, fx);
        break;
      case 'multi_defeat':
        this.tone(now, 523 * pitchBoost, 659 * pitchBoost, 0.11, 'triangle', 0.32, fx);
        this.tone(now + 0.045, 659 * pitchBoost, 784 * pitchBoost, 0.13, 'triangle', 0.32, fx);
        this.tone(now + 0.09, 784 * pitchBoost, 1046 * pitchBoost, 0.19, 'sine', 0.36, fx);
        this.tone(now + 0.13, 1046 * pitchBoost, 1318 * pitchBoost, 0.16, 'sine', 0.24, fx);
        this.noiseBurst(now, 0.08, 3200, 'highpass', 0.18, fx);
        break;
      case 'chain_bonus':
        this.tone(now, 660, 880, 0.09, 'triangle', 0.28, fx);
        this.tone(now + 0.055, 880, 1175, 0.13, 'sine', 0.30, fx);
        this.tone(now + 0.105, 1175, 1568, 0.14, 'sine', 0.20, fx);
        break;
      case 'last_one':
        this.tone(now, 587, 659, 0.075, 'triangle', 0.25, fx);
        this.tone(now + 0.075, 880, 932, 0.14, 'sawtooth', 0.16, fx, 2200);
        break;
      case 'allDefeated':
        this.tone(now, 240, 680, 0.07, 'triangle', 0.32, fx);
        this.noiseBurst(now, 0.07, 2600, 'highpass', 0.20, fx);
        this.tone(now + 0.04, 523, 523, 0.08, 'triangle', 0.32, fx);
        this.tone(now + 0.11, 659, 659, 0.08, 'triangle', 0.32, fx);
        this.tone(now + 0.18, 784, 784, 0.10, 'triangle', 0.34, fx);
        this.tone(now + 0.26, 1046, 1066, 0.32, 'sine', 0.38, fx);
        break;
      case 'death':
        this.tone(now, 680, 145, 0.26, 'triangle', 0.32, fx);
        this.tone(now + 0.07, 320, 72, 0.24, 'sawtooth', 0.22, fx, 900);
        this.noiseBurst(now + 0.20, 0.12, 480, 'lowpass', 0.28, fx);
        break;
      case 'hero_pit':
        // Classic cartoon falling whistle for pit death!
        this.tone(now, 1040, 185, 0.32, 'sine', 0.30, fx);
        this.noiseBurst(now + 0.26, 0.10, 420, 'lowpass', 0.22, fx);
        break;
      case 'hero_squash':
        this.tone(now, 240, 58, 0.16, 'sawtooth', 0.34, fx, 680);
        this.noiseBurst(now, 0.11, 520, 'lowpass', 0.30, fx);
        this.tone(now + 0.10, 140, 260, 0.12, 'triangle', 0.20, fx);
        break;
      case 'hero_blast':
        this.tone(now, 150, 34, 0.26, 'sawtooth', 0.36, fx, 500);
        this.noiseBurst(now, 0.22, 760, 'lowpass', 0.32, fx);
        this.tone(now + 0.05, 520, 980, 0.18, 'sine', 0.18, fx);
        break;
      case 'clear':
        this.tone(now, 523, 523, 0.09, 'triangle', 0.28, fx);
        this.tone(now + 0.09, 659, 659, 0.09, 'triangle', 0.28, fx);
        this.tone(now + 0.18, 784, 784, 0.11, 'triangle', 0.30, fx);
        this.tone(now + 0.28, 1046, 1046, 0.32, 'sine', 0.35, fx);
        this.tone(now + 0.28, 1318, 1318, 0.30, 'triangle', 0.16, fx);
        break;

      // --- Mechanism & Trap Action SFX ---
      case 'switch':
        this.tone(now, 540, 880, 0.07, 'square', 0.22, fx, 2200);
        this.tone(now + 0.045, 880, 1180, 0.09, 'triangle', 0.24, fx);
        break;
      case 'domino':
        this.tone(now, 165, 58, 0.15, 'triangle', 0.34, fx);
        this.noiseBurst(now, 0.09, 900, 'lowpass', 0.24, fx);
        break;
      case 'explosion':
        this.tone(now, 138, 30, 0.30, 'sawtooth', 0.36, fx, 460);
        this.noiseBurst(now, 0.28, 720, 'lowpass', 0.34, fx);
        break;
      case 'chain_explosion':
        this.tone(now, 160, 28, 0.36, 'sawtooth', 0.40, fx, 520);
        this.noiseBurst(now, 0.34, 860, 'lowpass', 0.38, fx);
        this.tone(now + 0.04, 740, 1180, 0.12, 'triangle', 0.20, fx);
        break;
      case 'crack':
        this.noiseBurst(now, 0.06, 2600, 'bandpass', 0.22, fx);
        this.tone(now, 310, 120, 0.08, 'square', 0.16, fx, 1400);
        break;
      case 'collapse':
        this.noiseBurst(now, 0.22, 620, 'lowpass', 0.30, fx);
        this.tone(now, 135, 44, 0.20, 'sawtooth', 0.22, fx, 600);
        break;
      case 'bounce':
        this.tone(now, 210, 95, 0.085, 'triangle', 0.24, fx);
        this.tone(now + 0.01, 480, 290, 0.06, 'sine', 0.12, fx);
        break;
      case 'pulse':
        this.tone(now, 170, 82, 0.09, 'square', 0.18, fx, 1400);
        this.noiseBurst(now, 0.05, 3200, 'highpass', 0.12, fx);
        break;
      case 'recover':
        this.tone(now, 280, 560, 0.16, 'sine', 0.20, fx);
        this.tone(now + 0.04, 420, 740, 0.14, 'triangle', 0.14, fx);
        break;

      // --- Trap Telegraph / Warning SFX (routed to dedicated warnBus!) ---
      case 'warn_boulder':
        this.tone(now, 92, 62, 0.22, 'sawtooth', 0.24, warn, 340);
        this.noiseBurst(now, 0.20, 420, 'lowpass', 0.22, warn);
        break;
      case 'warn_arrow':
        this.tone(now, 880, 1480, 0.085, 'triangle', 0.24, warn);
        this.noiseBurst(now, 0.055, 4400, 'highpass', 0.15, warn);
        break;
      case 'warn_arrow_high':
        this.tone(now, 1320, 1760, 0.09, 'sine', 0.20, warn);
        this.tone(now + 0.04, 1560, 1280, 0.07, 'triangle', 0.14, warn);
        break;
      case 'warn_cannon':
        this.noiseBurst(now, 0.16, 3800, 'bandpass', 0.20, warn);
        this.tone(now + 0.06, 150, 76, 0.11, 'triangle', 0.26, warn);
        break;
      case 'warn_drop':
        this.tone(now, 1280, 540, 0.18, 'sine', 0.22, warn);
        break;
      case 'warn_mimic':
        this.tone(now, 420, 260, 0.045, 'square', 0.22, warn, 1600);
        this.tone(now + 0.07, 460, 280, 0.045, 'square', 0.24, warn, 1600);
        break;
      case 'warn_snake':
        this.noiseBurst(now, 0.20, 5400, 'bandpass', 0.26, warn);
        this.tone(now + 0.02, 1680, 1120, 0.06, 'triangle', 0.14, warn);
        break;
      case 'warn_hand':
        this.tone(now, 118, 62, 0.20, 'sawtooth', 0.25, warn, 420);
        this.noiseBurst(now, 0.16, 620, 'lowpass', 0.22, warn);
        this.tone(now + 0.05, 620, 440, 0.09, 'sine', 0.15, warn);
        break;
      case 'warn_geyser':
        this.noiseBurst(now, 0.16, 2400, 'bandpass', 0.20, warn);
        this.tone(now, 320, 460, 0.12, 'sine', 0.14, warn);
        break;
      case 'warn_flame':
        this.noiseBurst(now, 0.18, 1200, 'bandpass', 0.24, warn);
        this.tone(now, 180, 320, 0.14, 'sawtooth', 0.16, warn, 900);
        break;
      case 'warn_boomerang':
        this.tone(now, 420, 760, 0.09, 'triangle', 0.20, warn);
        this.tone(now + 0.08, 760, 420, 0.09, 'triangle', 0.20, warn);
        break;
      case 'warn_ghost':
        this.tone(now, 640, 880, 0.10, 'sine', 0.18, warn);
        this.tone(now + 0.09, 880, 560, 0.14, 'sine', 0.18, warn);
        break;
      case 'warn_press':
        this.tone(now, 145, 92, 0.16, 'square', 0.22, warn, 520);
        break;

      // --- Environmental Gimmick Entry Cues ---
      case 'zone_conveyor_fast':
        this.tone(now, 340, 680, 0.11, 'triangle', 0.18, fx);
        break;
      case 'zone_conveyor_slow':
        this.tone(now, 320, 165, 0.13, 'sawtooth', 0.16, fx, 780);
        break;
      case 'zone_quicksand':
        this.noiseBurst(now, 0.12, 950, 'bandpass', 0.18, fx);
        this.tone(now, 190, 115, 0.11, 'sine', 0.16, fx);
        break;
      case 'zone_ice':
        this.tone(now, 980, 1520, 0.11, 'sine', 0.15, fx);
        break;
      case 'zone_wind':
        this.noiseBurst(now, 0.20, 1800, 'bandpass', 0.20, fx);
        break;
    }
  }
}
