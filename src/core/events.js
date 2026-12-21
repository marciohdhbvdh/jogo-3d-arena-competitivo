// Barramento de eventos minimalista (observador). Usado para desacoplar modulos.
export class Emitter {
  constructor() { this._h = new Map(); }
  on(type, fn) {
    if (!this._h.has(type)) this._h.set(type, new Set());
    this._h.get(type).add(fn);
    return () => this.off(type, fn);
  }
  off(type, fn) { this._h.get(type)?.delete(fn); }
  emit(type, payload) {
    const set = this._h.get(type);
    if (!set) return;
    for (const fn of [...set]) {
      try { fn(payload); } catch (e) { console.error(`[evento ${type}]`, e); }
    }
  }
  clear() { this._h.clear(); }
}

// Barramento global compartilhado entre sistemas.
export const bus = new Emitter();
