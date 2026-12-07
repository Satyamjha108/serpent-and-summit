/**
 * Procedural Web Audio synthesizer for Serpent & Summit.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('sal_muted') === 'true';
    this.musicEnabled = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    localStorage.setItem('sal_muted', String(this.muted));
    if (this.muted) this.stopMusic();
  }

  toggleMusic() {
    if (this.musicEnabled) {
      this.stopMusic();
      return false;
    }
    if (this.muted) this.setMuted(false);
    this.startMusic();
    return true;
  }

  startMusic() {
    if (this.musicTimer) return;
    this.musicEnabled = true;
    const scale = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
    const bass = [146.83, 146.83, 196.0, 164.81];
    const tick = () => {
      if (!this.musicEnabled || this.muted) return;
      const note = scale[(this.musicStep * 3 + (this.musicStep % 2)) % scale.length];
      this.playTone({ freq: note, endFreq: note * 0.996, type: 'sine', duration: 0.36, gain: 0.024 });
      if (this.musicStep % 4 === 0) {
        const b = bass[Math.floor(this.musicStep / 4) % bass.length];
        this.playTone({ freq: b, type: 'triangle', duration: 0.85, gain: 0.028 });
      }
      this.musicStep += 1;
    };
    tick();
    this.musicTimer = setInterval(tick, 460);
  }

  stopMusic() {
    this.musicEnabled = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.1, gain = 0.13, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
    }
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  diceTick() {
    const f = 220 + Math.random() * 140;
    this.playTone({ freq: f, endFreq: f * 0.7, type: 'triangle', duration: 0.045, gain: 0.07 });
  }

  diceLand(isSix) {
    this.playTone({ freq: 175, endFreq: 90, type: 'sine', duration: 0.1, gain: 0.15 });
    if (isSix) {
      this.playTone({ freq: 523.25, type: 'triangle', duration: 0.14, gain: 0.11, delay: 0.05 });
      this.playTone({ freq: 783.99, type: 'triangle', duration: 0.18, gain: 0.12, delay: 0.13 });
    }
  }

  hop(stepIndex = 0) {
    const freq = 350 + Math.min(stepIndex, 6) * 26;
    this.playTone({ freq, endFreq: freq * 1.2, type: 'sine', duration: 0.06, gain: 0.1 });
  }

  bounce() {
    this.playTone({ freq: 300, endFreq: 190, type: 'triangle', duration: 0.12, gain: 0.11 });
  }

  ladderClimb() {
    const notes = [440, 523.25, 659.25, 783.99, 987.77];
    notes.forEach((freq, i) => {
      this.playTone({ freq, type: 'triangle', duration: 0.14, gain: 0.12, delay: i * 0.075 });
    });
  }

  snakeSlide() {
    this.playTone({ freq: 620, endFreq: 115, type: 'sawtooth', duration: 0.55, gain: 0.11 });
    this.playTone({ freq: 440, endFreq: 95, type: 'sine', duration: 0.52, gain: 0.1, delay: 0.05 });
  }

  shieldBlock() {
    this.playTone({ freq: 587.33, type: 'sine', duration: 0.14, gain: 0.13 });
    this.playTone({ freq: 880, type: 'triangle', duration: 0.2, gain: 0.13, delay: 0.08 });
  }

  powerUp() {
    this.playTone({ freq: 523.25, endFreq: 1046.5, type: 'triangle', duration: 0.22, gain: 0.12 });
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      this.playTone({ freq, type: 'triangle', duration: 0.28, gain: 0.15, delay: i * 0.1 });
    });
  }
}
