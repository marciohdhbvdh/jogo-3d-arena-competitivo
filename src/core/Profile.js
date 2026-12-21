// Profile.js — perfil local do jogador: nome, cosmeticos desbloqueados,
// loadout equipado, recordes, estatisticas e conquistas. Persistencia local,
// com versao de esquema, migracao e validacao defensiva.
import { bus } from './events.js';
import { DEVICES } from '../data/devices.js';
import { COSMETICS } from '../data/cosmetics.js';
import { CHARACTERS } from '../data/characters.js';

const KEY = 'pulsar.profile';
const SCHEMA = 2;

function defaultProfile() {
  return {
    schema: SCHEMA,
    name: 'Atleta',
    created: Date.now(),
    // Itens desbloqueados por padrao (ids). Os demais sao desbloqueaveis.
    unlocked: [
      'dev_pulso', 'dev_rajada', 'dev_facho',
      'skin_pulso_padrao', 'skin_rajada_padrao', 'skin_facho_padrao',
      'char_nova', 'trail_ciano', 'shield_basico',
    ],
    // Loadout equipado.
    loadout: {
      character: 'char_nova',
      charColor: 0,
      accessory: null,
      devices: ['dev_pulso', 'dev_rajada', 'dev_lanca'],
      skins: {},            // deviceId -> skinId
      trail: 'trail_ciano',
      shield: 'shield_basico',
    },
    // Recordes por desafio de treino (id -> melhor pontuacao).
    bests: {},
    // Estatisticas.
    stats: {
      matches: 0,
      wins: 0,
      tags: 0,          // marcacoes totais
      playSeconds: 0,
    },
    // Conquistas concluidas (ids).
    achievements: [],
    // Itens favoritados (ids).
    favorites: [],
    // Moeda local (nao compravel, so por desafios).
    sparks: 0,
  };
}

function deepMerge(base, over) {
  if (Array.isArray(base)) return Array.isArray(over) ? over.slice() : base.slice();
  if (typeof base !== 'object' || base === null) return over === undefined ? base : over;
  const out = {};
  const keys = new Set([...Object.keys(base), ...(over ? Object.keys(over) : [])]);
  for (const k of keys) {
    if (k in base) out[k] = (over && k in over) ? deepMerge(base[k], over[k]) : base[k];
    else out[k] = over[k];
  }
  return out;
}

export class Profile {
  constructor() {
    this.data = defaultProfile();
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) { this.save(); return; }
      let p = JSON.parse(raw);
      p = this._migrate(p);
      this.data = deepMerge(defaultProfile(), p);
      this._validate();
    } catch (e) {
      console.warn('[perfil] dados invalidos, recriando', e);
      this.data = defaultProfile();
      this.save();
    }
  }

  _migrate(p) {
    if (!p || typeof p !== 'object') return {};
    let v = p.schema || 1;
    while (v < SCHEMA) { v++; }
    p.schema = SCHEMA;
    return p;
  }

  // Garante que loadout referencia apenas itens validos e desbloqueados.
  _validate() {
    const d = this.data;
    if (typeof d.name !== 'string' || !d.name.trim()) d.name = 'Atleta';
    d.name = d.name.slice(0, 18);
    if (!Array.isArray(d.unlocked)) d.unlocked = [];
    const validDevice = (id) => DEVICES.some(x => x.id === id);
    const isUnlocked = (id) => d.unlocked.includes(id);

    if (!CHARACTERS.some(c => c.id === d.loadout.character)) d.loadout.character = 'char_nova';
    if (!Array.isArray(d.loadout.devices)) d.loadout.devices = ['dev_pulso'];
    d.loadout.devices = d.loadout.devices.filter(validDevice).filter(isUnlocked);
    if (d.loadout.devices.length === 0) d.loadout.devices = ['dev_pulso'];
    d.loadout.devices = d.loadout.devices.slice(0, 3);

    if (typeof d.bests !== 'object' || d.bests === null) d.bests = {};
    if (typeof d.stats !== 'object' || d.stats === null) d.stats = defaultProfile().stats;
    if (typeof d.sparks !== 'number' || d.sparks < 0) d.sparks = 0;
  }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); }
    catch (e) { console.warn('[perfil] falha ao salvar', e); }
    bus.emit('profile:changed', this.data);
  }

  setName(name) {
    this.data.name = String(name || '').slice(0, 18) || 'Atleta';
    this.save();
  }

  isUnlocked(id) { return this.data.unlocked.includes(id); }

  unlock(id) {
    if (!this.data.unlocked.includes(id)) {
      this.data.unlocked.push(id);
      this.save();
      bus.emit('profile:unlock', id);
      return true;
    }
    return false;
  }

  equip(slot, value) {
    this.data.loadout[slot] = value;
    this._validate();
    this.save();
  }

  equipSkin(deviceId, skinId) {
    this.data.loadout.skins[deviceId] = skinId;
    this.save();
  }

  toggleFavorite(id) {
    if (!Array.isArray(this.data.favorites)) this.data.favorites = [];
    const i = this.data.favorites.indexOf(id);
    if (i >= 0) this.data.favorites.splice(i, 1); else this.data.favorites.push(id);
    this.save();
    return this.data.favorites.includes(id);
  }
  isFavorite(id) { return this.data.favorites?.includes(id); }

  // Registra recorde de desafio; retorna true se foi um novo recorde.
  recordBest(challengeId, score, higherIsBetter = true) {
    const prev = this.data.bests[challengeId];
    const better = prev === undefined || (higherIsBetter ? score > prev : score < prev);
    if (better) { this.data.bests[challengeId] = score; this.save(); }
    return better;
  }

  addStats({ tags = 0, win = false, match = false, seconds = 0 } = {}) {
    this.data.stats.tags += tags;
    this.data.stats.playSeconds += seconds;
    if (match) this.data.stats.matches += 1;
    if (win) this.data.stats.wins += 1;
    this.save();
  }

  addSparks(n) { this.data.sparks = Math.max(0, this.data.sparks + n); this.save(); }

  grantAchievement(id) {
    if (!this.data.achievements.includes(id)) {
      this.data.achievements.push(id);
      this.save();
      bus.emit('profile:achievement', id);
    }
  }

  reset() {
    this.data = defaultProfile();
    this.save();
  }

  // Exporta um backup legivel (string JSON).
  exportBackup() {
    return JSON.stringify(this.data, null, 2);
  }
}
