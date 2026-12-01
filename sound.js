import { assets } from './assets.js?v=20261201-2';

const tones = {
  jump:[290,475,.10,'triangle'], land:[112,59,.065,'triangle'],
  defeat:[635,172,.18,'triangle'], death:[152,46,.26,'sawtooth'],
  pulse:[133,74,.09,'square'], clear:[330,660,.3,'sine'],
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
        this.musicBus.gain.value = .18;
        this.effectBus.gain.value = .28;
        this.musicBus.connect(this.context.destination);
        this.effectBus.connect(this.context.destination);
      }
      if (this.context.state === 'suspended') this.context.resume().catch(()=>{});
    } catch { /* sound is optional */ }
  }

  sample(url, loop, bus) {
    try {
      const player = new Audio(new URL(url,import.meta.url));
      player.loop = loop;
      this.context.createMediaElementSource(player).connect(bus);
      player.play().catch(()=>{});
      return player;
    } catch { return undefined; }
  }

  music(key) {
    this.track?.pause();
    const src = assets.audio.music[key];
    this.track = this.context && src ? this.sample(src,true,this.musicBus) : undefined;
  }

  play(name) {
    const audio=this.context;
    if(!audio || audio.state!=='running') return;
    const now=audio.currentTime;
    if(now-(this.last.get(name)??-1)<.075) return;
    this.last.set(name,now);
    const src=assets.audio.effects[name];
    if(src) {
      this.sample(src,false,this.effectBus);
      return;
    }
    const [from,to,duration,type]=tones[name];
    const envelope=audio.createGain();
    const osc=audio.createOscillator();
    osc.type=type;
    osc.frequency.setValueAtTime(from,now);
    osc.frequency.exponentialRampToValueAtTime(to,now+duration);
    envelope.gain.setValueAtTime(.001,now);
    envelope.gain.exponentialRampToValueAtTime(.27,now+.016);
    envelope.gain.exponentialRampToValueAtTime(.001,now+duration);
    osc.connect(envelope);
    envelope.connect(this.effectBus);
    osc.start(now);osc.stop(now+duration);
  }
}
