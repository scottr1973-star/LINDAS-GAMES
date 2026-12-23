// Gentle, calming Web Audio sound effects (ER-friendly with 1-tap mute)
class GentleSound {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ctx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, dur = 0.14, type = 'sine', vol = 0.11, delay = 0) {
    const ctx = this._ctx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  tap() {
    this.tone(420, 0.07, 'triangle', 0.09);
  }

  match() {
    this.tone(523.25, 0.16, 'sine', 0.11, 0);
    this.tone(659.25, 0.22, 'sine', 0.11, 0.08);
  }

  bounce() {
    const ctx = this._ctx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  jack() {
    this.tone(880, 0.12, 'triangle', 0.1, 0);
    this.tone(1174.66, 0.15, 'sine', 0.09, 0.05);
  }

  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.35, 'sine', 0.12, i * 0.11));
  }
}

export const sound = new GentleSound();

export const PAINTINGS = [
  { id: 'cottage',     name: 'Cottage',     title: 'Hydrangea Cottage',     src: './img/cottage.jpg' },
  { id: 'birds',       name: 'Songbirds',   title: 'Cardinal & Blossoms',   src: './img/birds.jpg' },
  { id: 'lighthouse',  name: 'Lighthouse',  title: 'Sunset Cove',           src: './img/lighthouse.jpg' },
  { id: 'tabby',       name: 'Tabby Cat',   title: 'Cozy Windowsill',       src: './img/tabby.jpg' },
  { id: 'butterflies', name: 'Butterflies', title: 'Lavender Meadow',       src: './img/butterflies.jpg' },
  { id: 'sunflowers',  name: 'Sunflowers',  title: 'Stained Glass Garden',  src: './img/sunflowers.jpg' }
];
