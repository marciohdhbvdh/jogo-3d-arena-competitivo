// Settings.js — modelo central de configuracoes com persistencia local.
// Cobre: graficos, audio, controles (teclas + sensibilidade), camera,
// crosshair/hitmarker e acessibilidade. Emite eventos ao mudar.
import { bus } from './events.js';

const KEY = 'pulsar.settings';
const SCHEMA = 3;

export const DEFAULT_BINDS = {
  frente: 'KeyW',
  tras: 'KeyS',
  esquerda: 'KeyA',
  direita: 'KeyD',
  pular: 'Space',
  correr: 'ShiftLeft',
  deslizar: 'ControlLeft',
  disparar: 'Mouse0',
  habilidade: 'KeyE',
  trocar: 'KeyQ',
  recarregar: 'KeyR',
  pausar: 'Escape',
  item1: 'Digit1',
  item2: 'Digit2',
  item3: 'Digit3',
};

export const DEFAULTS = {
  schema: SCHEMA,
  // --- Graficos ---
  graphics: {
    quality: 'medio',        // baixo | medio | alto
    resScale: 1.0,           // 0.6..1.0
    shadows: true,
    particles: true,
    postProcessing: true,
    fpsCap: 60,              // 30 | 60 | 0 (sem limite)
    showFps: false,
    animatedMenu: true,      // cenario 3D animado nos menus
    fullscreen: false,
  },
  // --- Audio ---
  audio: {
    master: 0.8,
    sfx: 0.9,
    music: 0.5,
    muted: false,
  },
  // --- Camera ---
  camera: {
    fov: 85,                 // 70..105
    sensX: 1.0,              // 0.2..3.0
    sensY: 1.0,
    invertY: false,
    viewBob: true,
    bobAmount: 1.0,
    landingShake: true,
    adsSens: 0.7,            // multiplicador de sensibilidade em mira
  },
  // --- Controles ---
  controls: {
    binds: { ...DEFAULT_BINDS },
    toggleSprint: false,
    toggleCrouch: false,
    autoRun: false,
    padDeadzone: 0.14,
    padSensCam: 1.0,
    padVibration: true,
  },
  // --- Crosshair / HUD de partida ---
  crosshair: {
    shape: 'cross',          // dot | cross | circle | tbar
    size: 10,                // 2..30
    thickness: 2,            // 1..6
    gap: 5,                  // 0..20
    opacity: 0.9,            // 0..1
    color: '#22d3ee',
    outline: true,
    dotCenter: true,
    hitmarker: true,
    hitmarkerScale: 1.0,
    scorePopups: true,       // efeitos visuais de pontuacao
  },
  // --- Acessibilidade ---
  access: {
    highContrast: false,
    reduceMotion: false,
    reduceFlashes: false,
    uiScale: 1.0,            // 0.8..1.3
    colorBlindTags: true,    // nao depender so de cor (adiciona formas/rotulos)
  },
};

function deepMerge(base, over) {
  if (Array.isArray(base)) return Array.isArray(over) ? over.slice() : base.slice();
  if (typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = {};
  for (const k of Object.keys(base)) {
    out[k] = (over && k in over) ? deepMerge(base[k], over[k]) : base[k];
  }
  return out;
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export class Settings {
  constructor() {
    this.data = deepMerge(DEFAULTS, {});
    this.load();
    this.apply();
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      let parsed = JSON.parse(raw);
      parsed = this._migrate(parsed);
      // Validacao defensiva: mescla sobre os padroes (descarta chaves invalidas).
      this.data = deepMerge(DEFAULTS, parsed);
      this._sanitize();
    } catch (e) {
      console.warn('[settings] arquivo invalido, usando padroes', e);
      this.data = deepMerge(DEFAULTS, {});
    }
  }

  _migrate(obj) {
    if (!obj || typeof obj !== 'object') return {};
    let v = obj.schema || 1;
    // Migracoes incrementais entre versoes de esquema.
    while (v < SCHEMA) {
      // Cada versao apenas confia no deepMerge para preencher novos campos.
      v++;
    }
    obj.schema = SCHEMA;
    return obj;
  }

  _sanitize() {
    const d = this.data;
    d.graphics.resScale = clamp(+d.graphics.resScale || 1, 0.6, 1);
    d.camera.fov = clamp(+d.camera.fov || 85, 70, 105);
    d.camera.sensX = clamp(+d.camera.sensX || 1, 0.2, 3);
    d.camera.sensY = clamp(+d.camera.sensY || 1, 0.2, 3);
    d.audio.master = clamp(+d.audio.master, 0, 1);
    d.audio.sfx = clamp(+d.audio.sfx, 0, 1);
    d.audio.music = clamp(+d.audio.music, 0, 1);
    d.access.uiScale = clamp(+d.access.uiScale || 1, 0.8, 1.3);
    d.crosshair.size = clamp(+d.crosshair.size || 10, 2, 30);
    if (!['baixo', 'medio', 'alto'].includes(d.graphics.quality)) d.graphics.quality = 'medio';
  }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); }
    catch (e) { console.warn('[settings] falha ao salvar', e); }
  }

  // Aplica efeitos imediatos ao documento (acessibilidade / escala de UI).
  apply() {
    const root = document.documentElement;
    root.dataset.contrast = this.data.access.highContrast ? 'high' : 'normal';
    root.dataset.reduceMotion = this.data.access.reduceMotion ? 'true' : 'false';
    root.style.setProperty('--ui-scale', String(this.data.access.uiScale));
  }

  // Define um valor por caminho ("camera.fov") e persiste.
  set(path, value) {
    const parts = path.split('.');
    let o = this.data;
    for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = value;
    this._sanitize();
    this.apply();
    this.save();
    bus.emit('settings:changed', { path, value, data: this.data });
    bus.emit('settings:' + parts[0], this.data[parts[0]]);
  }

  get(path) {
    return path.split('.').reduce((o, k) => (o ? o[k] : undefined), this.data);
  }

  resetCategory(cat) {
    this.data[cat] = deepMerge(DEFAULTS[cat], {});
    this._sanitize();
    this.apply();
    this.save();
    bus.emit('settings:changed', { path: cat, data: this.data });
    bus.emit('settings:' + cat, this.data[cat]);
  }

  resetAll() {
    this.data = deepMerge(DEFAULTS, {});
    this.apply();
    this.save();
    bus.emit('settings:changed', { path: '*', data: this.data });
  }
}
