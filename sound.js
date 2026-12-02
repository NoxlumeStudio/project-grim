import { assets } from './assets.js?v=20261208-1';

// Midi note number -> frequency (Hz)
function midi(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}

// 8 stage-distinct procedural high-tempo chase themes (BPM 158-176)
const THEMES = {
  tomb: {
    bpm: 158,
    leadWave: 'triangle',
    bassWave: 'sawtooth',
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
    // E Dorian tribal chase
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
    // C minor grand climax heist-chase
    lead: [72, 75, 79, 84, 83, 79, 75, 79, 72, 77, 80, 84, 82, 79, 75, 74,
           79, 84, 86, 87, 86, 84, 83, 79, 80, 79, 77, 75, 74, 79, 84, 0],
    bass: [48, 48, 55, 48, 51, 51, 55, 51, 53, 53, 56, 53, 55, 53, 51, 50],
    arp:  [60, 63, 67, 72, 67, 63, 65, 68],
    escape: [72, 76, 79, 84, 88, 84, 79, 84, 88, 86, 84, 81, 79, 84, 88, 0],
  },
};

export class Sound {
  last = new Map();
  settings = { bgmVolume: 0.72, sfxVolume: 0.85, muted: false };
  musicState = { progressPct: 0, dangerNear: false, remaining: 1, closestGap: 160 };
  bgmTimer = null;
  bgmThemeKey = null;
  bgmStep = 0;
  nextStepTime = 0;
  pursuitTimer = 0;
  noiseBuffer = null;

  unlock() {
    try {
      if (!this.context) {
        const Context = window.AudioContext ?? window.webkitAudioContext;
        if (!Context) return;
        this.context = new Context();

        // Master compressor prevents distortion during multi-kills & chain explosions
        this.compressor = this.context.createDynamicsCompressor();
        this.compressor.threshold.value = -16;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 5;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.14;

        this.masterGain = this.context.createGain();
        this.musicBus = this.context.createGain();
        this.effectBus = this.context.createGain();
        this.warnBus = this.context.createGain();
        this.ambienceBus = this.context.createGain();

        this.musicBus.connect(this.compressor);
        this.effectBus.connect(this.compressor);
        this.warnBus.connect(this.compressor);
        this.ambienceBus.connect(this.compressor);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.context.destination);

        this.createNoiseBuffer();
        this.syncVolumes();
      }
      if (this.context.state === 'suspended') {
        this.context.resume().catch(() => {});
      }
      if (this.bgmThemeKey && !this.bgmTimer && !this.track) {
        this.startProceduralBgm(this.bgmThemeKey);
      }
    } catch { /* sound is optional */ }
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
    const muteScale = this.settings.muted ? 0 : 1;
    this.masterGain.gain.setTargetAtTime(muteScale, t, 0.015);
    this.musicBus.gain.setTargetAtTime(this.settings.bgmVolume * 0.34, t, 0.02);
    this.effectBus.gain.setTargetAtTime(this.settings.sfxVolume * 0.64, t, 0.02);
    // Warning bus sits cleanly above BGM & SFX so trap telegraphs are never buried
    this.warnBus.gain.setTargetAtTime(this.settings.sfxVolume * 0.84, t, 0.02);
    this.ambienceBus.gain.setTargetAtTime(this.settings.sfxVolume * 0.28, t, 0.02);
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
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  startProceduralBgm(key) {
    this.stopProceduralBgm();
    if (!key || !this.context) return;
    this.bgmStep = 0;
    this.nextStepTime = this.context.currentTime + 0.03;
    this.bgmTimer = setInterval(() => this.pumpBgm(), 25);
  }

  pumpBgm() {
    const audio = this.context;
    if (!audio || audio.state !== 'running' || !this.bgmThemeKey) return;
    const theme = THEMES[this.bgmThemeKey] ?? THEMES.tomb;
    const lookahead = 0.11;

    while (this.nextStepTime < audio.currentTime + lookahead) {
      const st = this.musicState;
      const escapeMode = st.remaining === 0;
      const highTension = !escapeMode && (st.progressPct >= 70 || st.dangerNear || st.closestGap < 68);
      const midTension = !escapeMode && st.progressPct >= 38;
      const tempoScale = escapeMode ? 1.07 : highTension ? 1.06 : midTension ? 1.025 : 1.0;
      const stepDur = (60 / (theme.bpm * tempoScale)) / 4; // 16th note

      this.scheduleBgmStep(theme, this.bgmStep, this.nextStepTime, stepDur, {
        escapeMode,
        highTension,
        midTension,
      });

      this.nextStepTime += stepDur;
      this.bgmStep = (this.bgmStep + 1) % 32;
    }
  }

  scheduleBgmStep(theme, step, when, stepDur, flags) {
    const audio = this.context;
    const { escapeMode, highTension, midTension } = flags;

    // 1. Lead melody
    const leadArr = escapeMode ? theme.escape : theme.lead;
    const leadNote = leadArr[step % leadArr.length];
    if (leadNote > 0) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const filter = audio.createBiquadFilter();
      osc.type = escapeMode ? 'triangle' : theme.leadWave;
      osc.frequency.setValueAtTime(midi(leadNote), when);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(highTension ? 3600 : 2600, when);
      const peak = theme.leadWave === 'sawtooth' ? 0.14 : theme.leadWave === 'square' ? 0.13 : 0.21;
      gain.gain.setValueAtTime(0.0008, when);
      gain.gain.linearRampToValueAtTime(peak, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + stepDur * 1.35);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + stepDur * 1.45);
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
      filter.frequency.setValueAtTime(highTension ? 950 : 680, when);
      gain.gain.setValueAtTime(0.0008, when);
      gain.gain.linearRampToValueAtTime(0.20, when + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + stepDur * 1.15);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + stepDur * 1.25);
    }

    // 3. Urgent Arpeggio pulse (kicks in from mid-stage or escape)
    if ((midTension || highTension || escapeMode) && step % 2 === 1) {
      const arpNote = theme.arp[(step >> 1) % theme.arp.length] + (escapeMode ? 4 : 0);
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midi(arpNote), when);
      gain.gain.setValueAtTime(0.0008, when);
      gain.gain.linearRampToValueAtTime(highTension ? 0.095 : 0.065, when + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0008, when + stepDur * 0.85);
      osc.connect(gain);
      gain.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + stepDur * 0.92);
    }

    // 4. Chase Percussion (Kick on 0, 4, 8, 12 + double-kick on highTension)
    const kickHit = step % 4 === 0 || (highTension && (step % 8 === 6 || step % 16 === 14));
    if (kickHit) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.085);
      gain.gain.setValueAtTime(0.001, when);
      gain.gain.linearRampToValueAtTime(0.28, when + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.095);
      osc.connect(gain);
      gain.connect(this.musicBus);
      osc.start(when);
      osc.stop(when + 0.10);
    }

    // Snare / comic rim on offbeats (4, 12 -> step % 8 === 4)
    if (step % 8 === 4 || (escapeMode && step % 8 === 6)) {
      this.noiseBurst(when, 0.068, 1950, 'bandpass', highTension ? 0.19 : 0.16, this.musicBus);
    }

    // Comical staccato woodblock & urgent low-end pulse when danger is near or final duel begins
    const finalDuel = st.remaining === 1;
    if ((highTension || finalDuel) && (step % 8 === 2 || step % 16 === 14)) {
      this.tone(when, finalDuel ? 1120 : 980, finalDuel ? 820 : 740, 0.034, 'triangle', 0.105, this.musicBus);
    }

    // Crisp hi-hat tick for relentless forward momentum
    if (step % 2 === 0 || highTension || finalDuel) {
      const hhVol = step % 4 === 2 ? 0.095 : 0.05;
      this.noiseBurst(when, 0.025, 6800, 'highpass', hhVol, this.musicBus);
    }
  }

  music(key) {
    this.track?.pause();
    this.track = undefined;
    this.stopProceduralBgm();
    this.bgmThemeKey = key || null;
    if (!key) return;
    const src = assets.audio.music[key];
    if (this.context && src) {
      this.track = this.sample(src, true, this.musicBus);
      return;
    }
    if (this.context) {
      this.startProceduralBgm(key);
    }
  }

  // Subtle dead-pursuit ambience (footsteps / bone rattle / eerie groan)
  stepPursuit({ remaining, closestGap, theme }) {
    const audio = this.context;
    if (!audio || audio.state !== 'running' || remaining <= 0) return;
    const now = audio.currentTime;
    const interval = closestGap < 72 ? 0.24 : closestGap < 120 ? 0.34 : 0.46;
    if (now < this.pursuitTimer) return;
    this.pursuitTimer = now + interval;

    // Clattering pursuit footstep / bone tick
    const proximity = Math.max(0.25, Math.min(1, 1.15 - closestGap / 260));
    const baseFreq = theme === 'crypt' || theme === 'wreck' ? 1180 : theme === 'ice' ? 1640 : 880;
    const jitter = (Math.random() - 0.5) * 260;
    this.tone(now, baseFreq + jitter, (baseFreq + jitter) * 0.52, 0.032, 'triangle', 0.16 * proximity, this.ambienceBus);
    this.noiseBurst(now, 0.026, 2200, 'bandpass', 0.11 * proximity, this.ambienceBus);

    // Occasional comical undead groan/chatter when very close
    if (closestGap < 96 && Math.random() < 0.22) {
      this.tone(now + 0.04, 175 + Math.random() * 45, 118, 0.18, 'sawtooth', 0.12 * proximity, this.ambienceBus, 520);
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
    if (!audio || audio.state !== 'running') return;
    const now = audio.currentTime;
    const minGap = name.startsWith('warn_') ? 0.13 : name.startsWith('zone_') ? 0.28 : 0.05;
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

    switch (name) {
      // --- Core Movement ---
      case 'jump':
        this.tone(now, 260, 560, 0.11, 'triangle', 0.30, fx);
        this.tone(now + 0.02, 520, 740, 0.07, 'sine', 0.14, fx);
        break;
      case 'land':
        this.tone(now, 128, 52, 0.06, 'triangle', 0.22, fx);
        this.noiseBurst(now, 0.035, 650, 'lowpass', 0.10, fx);
        break;
      case 'spring':
        this.tone(now, 190, 780, 0.18, 'sine', 0.32, fx);
        this.tone(now + 0.03, 320, 940, 0.14, 'triangle', 0.18, fx);
        break;
      case 'geyser':
        this.noiseBurst(now, 0.22, 1600, 'bandpass', 0.28, fx);
        this.tone(now, 190, 620, 0.19, 'triangle', 0.22, fx);
        break;

      // --- Combat & Exhilaration ---
      case 'hurt':
        // Snappy comic bonk + crisp crunch (climbs pitch on rapid chains)
        this.tone(now, 520 * pitchBoost, 185 * pitchBoost, 0.11, 'sawtooth', 0.28, fx, 1900);
        this.tone(now + 0.015, 300 * pitchBoost, 130 * pitchBoost, 0.09, 'square', 0.20, fx, 1300);
        this.noiseBurst(now, 0.05, 1450, 'bandpass', 0.18, fx);
        break;
      case 'defeat':
        // Exhilarating comic pop + ascending chime
        this.tone(now, 260 * pitchBoost, 780 * pitchBoost, 0.08, 'triangle', 0.28, fx);
        this.tone(now + 0.05, 587 * pitchBoost, 880 * pitchBoost, 0.14, 'sine', 0.30, fx);
        this.noiseBurst(now, 0.055, 2400, 'highpass', 0.16, fx);
        break;
      case 'multi_defeat':
        // Big multi-kill chord pop + bright cascading overtone above BGM!
        this.tone(now, 523 * pitchBoost, 659 * pitchBoost, 0.11, 'triangle', 0.32, fx);
        this.tone(now + 0.045, 659 * pitchBoost, 784 * pitchBoost, 0.13, 'triangle', 0.32, fx);
        this.tone(now + 0.09, 784 * pitchBoost, 1046 * pitchBoost, 0.19, 'sine', 0.36, fx);
        this.tone(now + 0.13, 1046 * pitchBoost, 1318 * pitchBoost, 0.16, 'sine', 0.24, fx);
        this.noiseBurst(now, 0.08, 3200, 'highpass', 0.18, fx);
        break;
      case 'chain_bonus':
        // Golden chain-reaction chime with sparkling upper harmonic
        this.tone(now, 660, 880, 0.09, 'triangle', 0.28, fx);
        this.tone(now + 0.055, 880, 1175, 0.13, 'sine', 0.30, fx);
        this.tone(now + 0.105, 1175, 1568, 0.14, 'sine', 0.20, fx);
        break;
      case 'last_one':
        // Crisp 2-note dramatic duel cue when only 1 pursuer remains
        this.tone(now, 587, 659, 0.075, 'triangle', 0.24, fx);
        this.tone(now + 0.075, 880, 932, 0.14, 'sawtooth', 0.16, fx, 2200);
        break;
      case 'allDefeated':
        // Triumphant final-blow knockout punch + "ALL DEAD CLEARED! ESCAPE!" fanfare
        this.tone(now, 240, 680, 0.07, 'triangle', 0.32, fx);
        this.noiseBurst(now, 0.07, 2600, 'highpass', 0.20, fx);
        this.tone(now + 0.04, 523, 523, 0.08, 'triangle', 0.32, fx);
        this.tone(now + 0.11, 659, 659, 0.08, 'triangle', 0.32, fx);
        this.tone(now + 0.18, 784, 784, 0.10, 'triangle', 0.34, fx);
        this.tone(now + 0.26, 1046, 1066, 0.30, 'sine', 0.38, fx);
        break;
      case 'death':
        // Comical cartoon slide-whistle fall + flat splat!
        this.tone(now, 680, 145, 0.26, 'triangle', 0.32, fx);
        this.tone(now + 0.07, 320, 72, 0.24, 'sawtooth', 0.22, fx, 900);
        this.noiseBurst(now + 0.20, 0.12, 480, 'lowpass', 0.28, fx);
        break;
      case 'hero_squash':
        // Slapstick pancake bonk + springy wobble
        this.tone(now, 240, 58, 0.16, 'sawtooth', 0.34, fx, 680);
        this.noiseBurst(now, 0.11, 520, 'lowpass', 0.30, fx);
        this.tone(now + 0.10, 140, 260, 0.12, 'triangle', 0.20, fx);
        break;
      case 'hero_blast':
        // Cartoon boom + whistling launch
        this.tone(now, 150, 34, 0.26, 'sawtooth', 0.36, fx, 500);
        this.noiseBurst(now, 0.22, 760, 'lowpass', 0.32, fx);
        this.tone(now + 0.05, 520, 980, 0.18, 'sine', 0.18, fx);
        break;
      case 'clear':
        this.tone(now, 523, 523, 0.09, 'triangle', 0.28, fx);
        this.tone(now + 0.09, 659, 659, 0.09, 'triangle', 0.28, fx);
        this.tone(now + 0.18, 784, 784, 0.11, 'triangle', 0.30, fx);
        this.tone(now + 0.28, 1046, 1046, 0.30, 'sine', 0.34, fx);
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
        // Crisp taut bowstring / zip warning (low lethal lane)
        this.tone(now, 880, 1480, 0.085, 'triangle', 0.24, warn);
        this.noiseBurst(now, 0.055, 4400, 'highpass', 0.15, warn);
        break;
      case 'warn_arrow_high':
        // Distinct higher airy whistle (overhead lane: run under or bait!)
        this.tone(now, 1320, 1760, 0.09, 'sine', 0.20, warn);
        this.tone(now + 0.04, 1560, 1280, 0.07, 'triangle', 0.14, warn);
        break;
      case 'warn_cannon':
        // Sizzling fuse + low cannon thump
        this.noiseBurst(now, 0.16, 3800, 'bandpass', 0.20, warn);
        this.tone(now + 0.06, 150, 76, 0.11, 'triangle', 0.26, warn);
        break;
      case 'warn_drop':
        // Classic falling warning whistle
        this.tone(now, 1280, 540, 0.18, 'sine', 0.22, warn);
        break;
      case 'warn_mimic':
        // Wood chest rattle clack-clack
        this.tone(now, 420, 260, 0.045, 'square', 0.22, warn, 1600);
        this.tone(now + 0.07, 460, 280, 0.045, 'square', 0.24, warn, 1600);
        break;
      case 'warn_snake':
        // Sharp hiss + rattle cue
        this.noiseBurst(now, 0.20, 5400, 'bandpass', 0.26, warn);
        this.tone(now + 0.02, 1680, 1120, 0.06, 'triangle', 0.14, warn);
        break;
      case 'warn_hand':
        // Subterranean crack + rumble + eerie ping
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
