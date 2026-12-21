// Audio.js — camada de audio separada da renderizacao. Todos os efeitos sao
// SINTETIZADOS via WebAudio (originais, sem arquivos externos). Respeita a
// politica de autoplay (so inicia apos interacao), tem volumes separados
// (master/efeitos/musica), limite de vozes simultaneas e pausa em segundo plano.
export class AudioEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.ready = false;
    this.started = false;
    this.voices = 0;
    this.maxVoices = 16;
    this._musicTimer = null;
    this._ambient = null;
    this._applyBound = () => this.applyVolumes();
  }

  // Deve ser chamado a partir de um gesto do usuario (clique/tecla).
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch (e) { console.warn('[audio] WebAudio indisponivel', e); return; }

    this.master = this.ctx.createGain();
    this.sfxBus = this.ctx.createGain();
    this.musicBus = this.ctx.createGain();
    // Compressor suave para evitar estouros com muitas vozes.
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -16; this.comp.ratio.value = 4;
    this.sfxBus.connect(this.master);
    this.musicBus.connect(this.master);
    this.master.connect(this.comp);
    this.comp.connect(this.ctx.destination);
    this.ready = true;
    this.started = true;
    this.applyVolumes();

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend?.();
      else if (!this.settings.get('audio.muted')) this.ctx.resume?.();
    });
  }

  applyVolumes() {
    if (!this.ready) return;
    const a = this.settings.data.audio;
    const m = a.muted ? 0 : a.master;
    this.master.gain.setTargetAtTime(m, this.ctx.currentTime, 0.02);
    this.sfxBus.gain.setTargetAtTime(a.sfx, this.ctx.currentTime, 0.02);
    this.musicBus.gain.setTargetAtTime(a.music, this.ctx.currentTime, 0.02);
  }

  _env(dur) {
    // Cria um ganho com envelope padrao e contabiliza vozes.
    if (this.voices >= this.maxVoices) return null;
    this.voices++;
    const g = this.ctx.createGain();
    setTimeout(() => { this.voices = Math.max(0, this.voices - 1); }, dur * 1000 + 60);
    return g;
  }

  _tone(freq, dur, type = 'sine', vol = 0.3, bus = this.sfxBus, slideTo = null, delay = 0) {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime + delay;
    const g = this._env(dur + delay);
    if (!g) return;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol = 0.2, filterFreq = 1200, bus = this.sfxBus) {
    if (!this.ready) return;
    const t0 = this.ctx.currentTime;
    const g = this._env(dur);
    if (!g) return;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(bus);
    src.start(t0); src.stop(t0 + dur);
  }

  // ---- Biblioteca de efeitos (sintetizados) ----
  play(name, opt = {}) {
    if (!this.ready) return;
    switch (name) {
      case 'hover':   this._tone(520, 0.05, 'sine', 0.12); break;
      case 'select':  this._tone(680, 0.08, 'triangle', 0.18); break;
      case 'confirm': this._tone(520, 0.08, 'triangle', 0.2); this._tone(780, 0.12, 'triangle', 0.18, this.sfxBus, null, 0.05); break;
      case 'back':    this._tone(420, 0.09, 'triangle', 0.16, this.sfxBus, 300); break;
      case 'tab':     this._tone(600, 0.05, 'square', 0.1); break;
      case 'error':   this._tone(200, 0.18, 'sawtooth', 0.18, this.sfxBus, 150); break;
      case 'unlock':  [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.14, 'triangle', 0.18, this.sfxBus, null, i * 0.07)); break;
      case 'step':    this._noise(0.05, 0.05 * (opt.vol ?? 1), 420); break;
      case 'jump':    this._tone(300, 0.12, 'sine', 0.16, this.sfxBus, 600); break;
      case 'land':    this._noise(0.08, 0.14, 260); this._tone(160, 0.1, 'sine', 0.12, this.sfxBus, 90); break;
      case 'slide':   this._noise(0.35, 0.1, 900); break;
      case 'fire_pulso':  this._tone(880, 0.09, 'square', 0.14, this.sfxBus, 320); break;
      case 'fire_rajada': this._tone(760, 0.06, 'square', 0.1, this.sfxBus, 400); break;
      case 'fire_facho':  this._tone(1040, 0.04, 'sawtooth', 0.07, this.sfxBus, 820); break;
      case 'fire_orbe':   this._tone(300, 0.18, 'sine', 0.16, this.sfxBus, 520); break;
      case 'fire_lanca':  this._tone(180, 0.22, 'sawtooth', 0.16, this.sfxBus, 1200); break;
      case 'charge':      this._tone(300, 0.33, 'sine', 0.1, this.sfxBus, 900); break;
      case 'shield':      this._tone(240, 0.25, 'sine', 0.14, this.sfxBus, 480); break;
      case 'empty':       this._tone(180, 0.06, 'square', 0.08); break;
      case 'reload':      this._tone(360, 0.1, 'triangle', 0.1, this.sfxBus, 520, 0); this._tone(520, 0.1, 'triangle', 0.1, this.sfxBus, 360, 0.12); break;
      case 'tag':         this._tone(1200, 0.08, 'sine', 0.2); this._tone(1600, 0.1, 'sine', 0.16, this.sfxBus, null, 0.04); break;
      case 'tagged':      this._tone(380, 0.2, 'sawtooth', 0.18, this.sfxBus, 160); break;
      case 'score':       [784, 988, 1319].forEach((f, i) => this._tone(f, 0.12, 'triangle', 0.16, this.sfxBus, null, i * 0.05)); break;
      case 'round_start': [440, 554, 659].forEach((f, i) => this._tone(f, 0.16, 'triangle', 0.2, this.sfxBus, null, i * 0.12)); break;
      case 'round_end':   [659, 554, 440].forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.2, this.sfxBus, null, i * 0.12)); break;
      case 'win':         [523, 659, 784, 1047, 1319].forEach((f, i) => this._tone(f, 0.22, 'triangle', 0.2, this.sfxBus, null, i * 0.11)); break;
      case 'lose':        [440, 392, 349, 294].forEach((f, i) => this._tone(f, 0.26, 'sine', 0.18, this.sfxBus, null, i * 0.13)); break;
      case 'countdown':   this._tone(opt.go ? 880 : 520, opt.go ? 0.3 : 0.12, 'triangle', 0.2); break;
      default: break;
    }
  }

  // Musica de fundo simples e nao repetitiva (arpejo gerado).
  startMusic(mood = 'lobby') {
    if (!this.ready) return;
    this.stopMusic();
    const scales = {
      lobby: [220, 277, 330, 370, 440, 494],
      match: [196, 247, 294, 330, 392, 494],
      results: [262, 330, 392, 523],
    };
    const scale = scales[mood] || scales.lobby;
    let step = 0;
    const tick = () => {
      if (!this.ready || this.settings.get('audio.muted')) return;
      const base = scale[Math.floor(Math.random() * scale.length)];
      this._tone(base, 0.5, 'sine', 0.06, this.musicBus);
      if (step % 4 === 0) this._tone(base / 2, 1.2, 'triangle', 0.05, this.musicBus);
      step++;
    };
    tick();
    this._musicTimer = setInterval(tick, mood === 'match' ? 420 : 620);
  }

  stopMusic() { if (this._musicTimer) { clearInterval(this._musicTimer); this._musicTimer = null; } }

  // Ambiente leve do lobby (zumbido suave).
  startAmbient() {
    if (!this.ready || this._ambient) return;
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 55;
    const o2 = this.ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 110;
    const g = this.ctx.createGain(); g.gain.value = 0.03;
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.08;
    const lfoG = this.ctx.createGain(); lfoG.gain.value = 0.015;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    o.connect(g); o2.connect(g); g.connect(this.musicBus);
    o.start(); o2.start(); lfo.start();
    this._ambient = { o, o2, lfo, g };
  }

  stopAmbient() {
    if (!this._ambient) return;
    const { o, o2, lfo } = this._ambient;
    try { o.stop(); o2.stop(); lfo.stop(); } catch {}
    this._ambient = null;
  }
}
