// materials.js — materiais e texturas PROCEDURAIS compartilhados (originais,
// gerados por canvas; sem arquivos de imagem externos). Materiais sao
// compartilhados/cacheados para economizar memoria no notebook alvo.
import * as THREE from 'three';

const _texCache = new Map();
const _matCache = new Map();

export function disposeCaches() {
  for (const t of _texCache.values()) t.dispose?.();
  for (const m of _matCache.values()) m.dispose?.();
  _texCache.clear();
  _matCache.clear();
}

// Textura de grade clara (piso/paredes) — estilo arena legivel.
export function gridTexture(base = '#e8edf6', line = '#9fb0d6', cells = 8, size = 512, thick = 2) {
  const key = `grid:${base}:${line}:${cells}:${size}:${thick}`;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  // Sutil variacao de material: ruido leve.
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 8;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const step = size / cells;
  g.strokeStyle = line; g.lineWidth = thick;
  g.globalAlpha = 0.5;
  for (let i = 0; i <= cells; i++) {
    const p = Math.round(i * step) + 0.5;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, size); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(size, p); g.stroke();
  }
  // Marcas de canto (detalhe discreto).
  g.globalAlpha = 0.35;
  g.lineWidth = thick + 1;
  for (let x = 0; x <= cells; x++) for (let y = 0; y <= cells; y++) {
    const px = x * step, py = y * step, r = 5;
    g.beginPath(); g.moveTo(px - r, py); g.lineTo(px + r, py);
    g.moveTo(px, py - r); g.lineTo(px, py + r); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  _texCache.set(key, tex);
  return tex;
}

// Textura hexagonal holografica (laboratorio).
export function hexTexture(base = '#dfe6f2', line = '#8e7fc0', size = 512) {
  const key = `hex:${base}:${line}:${size}`;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  g.strokeStyle = line; g.lineWidth = 2; g.globalAlpha = 0.4;
  const r = size / 10;
  const h = Math.sqrt(3) / 2 * r;
  for (let row = -1, y = 0; y < size + r; row++, y = row * h) {
    const off = (row % 2) * (r * 1.5);
    for (let x = -r; x < size + r; x += r * 3) {
      hexPath(g, x + off, y, r);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  _texCache.set(key, tex);
  return tex;
}
function hexPath(g, cx, cy, r) {
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 180 * (60 * i - 30);
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath(); g.stroke();
}

// Material standard compartilhado por cor.
export function solidMat(color, opts = {}) {
  const key = `solid:${color}:${opts.rough ?? 0.7}:${opts.metal ?? 0.1}:${opts.emissive ?? 0}:${opts.emissiveI ?? 0}`;
  if (_matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.rough ?? 0.7,
    metalness: opts.metal ?? 0.1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveI ?? 0,
  });
  _matCache.set(key, m);
  return m;
}

// Material emissivo (neon / luz).
export function glowMat(color, intensity = 1.6) {
  const key = `glow:${color}:${intensity}`;
  if (_matCache.has(key)) return _matCache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.4,
    metalness: 0,
  });
  _matCache.set(key, m);
  return m;
}

// Material de piso texturizado.
export function floorMat(tema) {
  const key = `floor:${tema.chao}:${tema.grade}`;
  if (_matCache.has(key)) return _matCache.get(key);
  const tex = gridTexture('#' + tema.chao.toString(16).padStart(6, '0'), '#' + tema.grade.toString(16).padStart(6, '0'), 8);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05 });
  _matCache.set(key, m);
  return m;
}
