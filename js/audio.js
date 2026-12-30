// Procedural Web Audio SFX + local compressed OGG background loop.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxMuted = false;
    this.musicMuted = false;
    this.music = new Audio('audio/neon_pulse.ogg');
    this.music.loop = true;
    this.music.preload = 'auto';
    this.music.volume = 0.32;
    this.musicWanted = false;
  }

  unlock() {
    if (!this.sfxMuted) {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    this._syncMusic();
  }

  setSfxMuted(flag) { this.sfxMuted = Boolean(flag); }
  setMusicMuted(flag) { this.musicMuted = Boolean(flag); this._syncMusic(); }
  setMusicPlaying(active) { this.musicWanted = Boolean(active); this._syncMusic(); }
  setMusicDuck(ducked) { this.music.volume = ducked ? 0.13 : 0.32; }
  setMusicRate(rate) {
    try { this.music.playbackRate = rate; } catch {}
  }

  _syncMusic() {
    if (this.musicWanted && !this.musicMuted) {
      if (this.music.paused) this.music.play().catch(() => {});
    } else if (!this.music.paused) {
      this.music.pause();
    }
  }

  _tone(type, f1, f2, dur, gainPeak = 0.14, delay = 0) {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  jump() { this._tone('triangle', 260, 560, 0.11, 0.13); }
  doubleJump() {
    this._tone('sine', 420, 920, 0.14, 0.12);
    this._tone('triangle', 280, 620, 0.12, 0.07, 0.02);
  }
  slide() { this._tone('sawtooth', 260, 110, 0.11, 0.05); }
  shard(combo = 1) {
    const base = 520 + Math.min(combo, 6) * 85;
    this._tone('sine', base, base * 1.45, 0.11, 0.11);
  }
  nearMiss() { this._tone('triangle', 740, 1080, 0.09, 0.06); }
  guideGood() {
    this._tone('sine', 523, 784, 0.12, 0.1);
    this._tone('sine', 784, 1046, 0.14, 0.1, 0.06);
  }

  powerup(type) {
    if (type === 'shield') {
      this._tone('sine', 440, 880, 0.14, 0.12);
      this._tone('triangle', 660, 1320, 0.18, 0.1, 0.07);
    } else if (type === 'slow') {
      this._tone('sine', 660, 260, 0.24, 0.12);
      this._tone('triangle', 440, 200, 0.22, 0.08, 0.05);
    } else if (type === 'double') {
      this._tone('triangle', 587, 880, 0.11, 0.12);
      this._tone('sine', 880, 1175, 0.16, 0.11, 0.06);
    } else if (type === 'heart') {
      this._tone('sine', 440, 587, 0.11, 0.12);
      this._tone('sine', 587, 880, 0.18, 0.12, 0.07);
    } else {
      this._tone('triangle', 520, 780, 0.12, 0.11);
      this._tone('sine', 780, 1170, 0.14, 0.1, 0.06);
    }
  }

  shieldBreak() {
    this._tone('sawtooth', 520, 140, 0.24, 0.16);
    this._tone('sine', 960, 260, 0.22, 0.1);
  }

  hurt() {
    this._tone('sawtooth', 220, 75, 0.22, 0.17);
    this._tone('triangle', 140, 58, 0.2, 0.11, 0.04);
  }

  buy() {
    this._tone('sine', 523, 659, 0.1, 0.11);
    this._tone('sine', 659, 1046, 0.16, 0.12, 0.08);
  }

  missionDone() {
    this._tone('triangle', 523, 523, 0.09, 0.1);
    this._tone('triangle', 659, 659, 0.09, 0.1, 0.08);
    this._tone('sine', 784, 1174, 0.22, 0.12, 0.16);
  }

  hit() {
    this._tone('sawtooth', 160, 42, 0.28, 0.2);
    this._tone('square', 95, 32, 0.22, 0.12);
  }
}
