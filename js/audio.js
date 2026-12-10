/**
 * ============================================================================
 * MOTOR DE AUDIO (Música en bucle + Efectos de sonido Web Audio API)
 * ============================================================================
 * Optimizado para navegadores móviles (iOS Safari / Android Chrome):
 * desbloquea el contexto de audio con el primer toque del usuario.
 */

class AudioEngine {
  constructor(config) {
    this.config = config;
    this.ctx = null;
    this.bgm = null;
    this.muted = false;
    this.volume = config.audio.volumenInicial ?? 0.55;
    this.musicPlaying = false;
    this.unlocked = false;
    this.listeners = new Set();

    this._initBGM();
  }

  _initBGM() {
    const audio = new Audio();
    audio.src = encodeURI(this.config.audio.cancionPrincipal.src);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = this.volume;

    audio.addEventListener("play", () => {
      this.musicPlaying = true;
      this._emit();
    });
    audio.addEventListener("pause", () => {
      this.musicPlaying = false;
      this._emit();
    });
    audio.addEventListener("timeupdate", () => this._emit());
    audio.addEventListener("loadedmetadata", () => this._emit());
    audio.addEventListener("error", () => {
      // Silencioso si el usuario aún no coloca su archivo de audio
      this.musicPlaying = false;
      this._emit();
    });

    this.bgm = audio;
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  getState() {
    return {
      muted: this.muted,
      volume: this.volume,
      playing: this.musicPlaying && !this.bgm.paused,
      currentTime: this.bgm ? this.bgm.currentTime || 0 : 0,
      duration: this.bgm && isFinite(this.bgm.duration) ? this.bgm.duration : 0,
    };
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  async playMusic() {
    this.unlock();
    if (!this.bgm) return false;
    this.muted = false;
    this.bgm.muted = false;
    this.bgm.volume = this.volume;
    try {
      await this.bgm.play();
      this.musicPlaying = true;
      this._emit();
      return true;
    } catch {
      this._emit();
      return false;
    }
  }

  pauseMusic() {
    if (!this.bgm) return;
    this.bgm.pause();
    this.musicPlaying = false;
    this._emit();
  }

  toggleMusic() {
    if (this.bgm && !this.bgm.paused && !this.muted) {
      this.pauseMusic();
    } else {
      this.playMusic();
    }
  }

  toggleMute() {
    this.unlock();
    this.muted = !this.muted;
    if (this.bgm) {
      this.bgm.muted = this.muted;
    }
    this._emit();
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.bgm) {
      this.bgm.volume = this.volume;
      if (this.volume > 0 && this.muted) {
        this.muted = false;
        this.bgm.muted = false;
      }
    }
    this._emit();
  }

  seek(seconds) {
    if (this.bgm && isFinite(this.bgm.duration) && this.bgm.duration > 0) {
      this.bgm.currentTime = Math.max(0, Math.min(this.bgm.duration, seconds));
      this._emit();
    }
  }

  // ---- Generador de efectos de sonido suaves con Web Audio API ----
  _playTone(freq, duration, type = "sine", gainPeak = 0.12, delay = 0, slideTo = null) {
    if (this.muted || this.volume <= 0.01) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    const vol = gainPeak * Math.max(0.25, this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._playTone(660, 0.09, "triangle", 0.09, 0, 880);
  }

  playHeart() {
    // Arpegio mágico romántico (Do - Mi - Sol - Do agudo)
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this._playTone(n, 0.32, "sine", 0.11, i * 0.07);
      this._playTone(n * 2, 0.22, "triangle", 0.035, i * 0.07 + 0.02);
    });
  }

  playWish() {
    // Sonido de moneda en el agua + brillo mágico
    this._playTone(1350, 0.11, "sine", 0.09, 0, 1850);
    this._playTone(340, 0.16, "sine", 0.1, 0.12, 620);
    const sparkle = [880, 1108.73, 1318.5, 1760];
    sparkle.forEach((f, i) => this._playTone(f, 0.28, "triangle", 0.07, 0.24 + i * 0.06));
  }

  playCorrect() {
    this._playTone(587.33, 0.14, "triangle", 0.11, 0);
    this._playTone(880, 0.28, "sine", 0.12, 0.1);
  }

  playWrong() {
    this._playTone(330, 0.16, "sine", 0.09, 0, 270);
  }

  playBench() {
    this._playTone(440, 0.2, "sine", 0.08, 0);
    this._playTone(554.37, 0.26, "sine", 0.08, 0.09);
  }

  playOpenGift() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
    chord.forEach((n, i) => {
      this._playTone(n, 0.5, "sine", 0.1, i * 0.075);
      this._playTone(n * 0.5, 0.55, "triangle", 0.05, i * 0.075);
    });
  }

  playFirework() {
    if (this.muted || this.volume <= 0.01) return;
    this.unlock();
    if (!this.ctx) return;

    // Estallido suave brillante tipo fuegos artificiales
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.24);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(900 + Math.random() * 900, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08 * Math.max(0.3, this.volume), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);

    this._playTone(1100 + Math.random() * 700, 0.16, "sine", 0.04, 0.03, 1800);
  }
}

window.AudioEngine = AudioEngine;
