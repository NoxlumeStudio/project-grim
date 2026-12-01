import { assets } from './assets.js?v=20261203-1';

const tones = {
  jump: [290, 485, 0.10, 'triangle'],
  land: [112, 59, 0.065, 'triangle'],
  hurt: [420, 195, 0.12, 'sawtooth'],
  defeat: [660, 165, 0.21, 'triangle'],
  death: [152, 46, 0.28, 'sawtooth'],
  pulse: [133, 74, 0.09, 'square'],
  spring: [220, 680, 0.16, 'sine'],
  geyser: [180, 520, 0.18, 'triangle'],
  switch: [520, 780, 0.09, 'square'],
  domino: [145, 58, 0.14, 'triangle'],
  explosion: [130, 34, 0.28, 'sawtooth'],
  crack: [240, 95, 0.10, 'square'],
  collapse: [120, 42, 0.18, 'sawtooth'],
  bounce: [185, 92, 0.08, 'triangle'],
  recover: [260, 410, 0.14, 'sine'],
  clear: [330, 660, 0.30, 'sine'],
};

export class Sound {
  last = new Map();

  unlock() {
    try {
      if (!this.context) {
        const Context = window.AudioContext ?? window.webkitAudioContext;
        if (!Context) return;
        this.context = new Context();
        this.musicBus = this.context.createGain();
        this.effectBus = this.context.createGain();
        this.musicBus.gain.value = 0.18;
        this.effectBus.gain.value = 0.28;
        this.musicBus.connect(this.context.destination);
        this.effectBus.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
    } catch { /* sound is optional */ }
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

  music(key) {
    this.track?.pause();
    const src = assets.audio.music[key];
    this.track = this.context && src ? this.sample(src, true, this.musicBus) : undefined;
  }

  play(name) {
    const audio = this.context;
    if (!audio || audio.state !== 'running') return;
    const now = audio.currentTime;
    if (now - (this.last.get(name) ?? -1) < 0.065) return;
    this.last.set(name, now);
    const src = assets.audio.effects[name];
    if (src) {
      this.sample(src, false, this.effectBus);
      return;
    }
    const spec = tones[name];
    if (!spec) return;
    const [from, to, duration, type] = spec;
    const envelope = audio.createGain();
    const osc = audio.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), now + duration);
    envelope.gain.setValueAtTime(0.001, now);
    envelope.gain.exponentialRampToValueAtTime(0.26, now + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(envelope);
    envelope.connect(this.effectBus);
    osc.start(now);
    osc.stop(now + duration);
  }
}
