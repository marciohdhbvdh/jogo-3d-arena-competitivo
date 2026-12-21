// Perf.js — presets de qualidade e medidor de FPS. Centraliza as decisoes de
// desempenho usadas pelo renderizador e pelo mundo.
export const QUALITY_PRESETS = {
  baixo: {
    label: 'Baixo',
    pixelRatioCap: 1.0,
    shadows: false,
    shadowMapSize: 512,
    antialias: false,
    particles: false,
    maxDynamicLights: 1,
    envDetail: 0.5,
    drawDistance: 90,
    post: false,
  },
  medio: {
    label: 'Médio',
    pixelRatioCap: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    antialias: true,
    particles: true,
    maxDynamicLights: 2,
    envDetail: 1.0,
    drawDistance: 140,
    post: true,
  },
  alto: {
    label: 'Alto',
    pixelRatioCap: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    antialias: true,
    particles: true,
    maxDynamicLights: 3,
    envDetail: 1.0,
    drawDistance: 220,
    post: true,
  },
};

// Combina o preset com os overrides individuais do usuario.
export function resolveQuality(settings) {
  const g = settings.data.graphics;
  const base = QUALITY_PRESETS[g.quality] || QUALITY_PRESETS.medio;
  return {
    ...base,
    shadows: base.shadows && g.shadows,
    particles: base.particles && g.particles,
    post: base.post && g.postProcessing,
    resScale: g.resScale,
    fpsCap: g.fpsCap,
  };
}

export class FpsMeter {
  constructor() {
    this.frames = 0;
    this.acc = 0;
    this.fps = 0;
    this.msAvg = 0;
    this._last = performance.now();
  }
  tick() {
    const now = performance.now();
    const dt = now - this._last;
    this._last = now;
    this.frames++;
    this.acc += dt;
    this.msAvg = this.msAvg * 0.9 + dt * 0.1;
    if (this.acc >= 500) {
      this.fps = Math.round((this.frames * 1000) / this.acc);
      this.frames = 0; this.acc = 0;
    }
    return dt / 1000;
  }
}
