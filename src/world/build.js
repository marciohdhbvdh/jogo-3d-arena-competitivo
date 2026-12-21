// build.js — utilitarios de construcao de cenario (caixas com colisor, rampas,
// faixas de luz). Mantem a geometria dos mapas separada dos objetos instanciados.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { solidMat, glowMat } from '../render/materials.js';

// Caixa solida que opcionalmente registra um colisor AABB.
// `neon`: cor das arestas brilhantes (contorno neon). Se true, usa ctx.accent.
// `round`: cantos arredondados (bloco macio, estilo arena) — sem contorno neon.
export function addBox(ctx, { x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, color = 0x2b3a5e, mat, collide = true, emissive = 0, rough = 0.8, metal = 0.1, receive = true, neon = false, round = false }) {
  const material = mat || (emissive ? glowMat(color, emissive) : solidMat(color, { rough, metal }));
  const geo = round ? _roundGeo(w, h, d) : getBoxGeo(w, h, d);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = receive;
  mesh.userData.structural = !emissive && !mat && !round; // caixa reta sólida -> ganha contorno neon
  ctx.group.add(mesh);
  if (neon) neonEdges(ctx, mesh, neon === true ? (ctx.accent || 0x22d3ee) : neon);
  if (collide) {
    const box = new THREE.Box3(
      new THREE.Vector3(x - w / 2, y, z - d / 2),
      new THREE.Vector3(x + w / 2, y + h, z + d / 2)
    );
    ctx.colliders.push(box);
  }
  return mesh;
}

// Contorno neon (arestas brilhantes) para um mesh de caixa. Barato e casa com
// o bloom. Reaproveita a geometria de arestas por tamanho (cache).
const _edgeCache = new Map();
export function neonEdges(ctx, mesh, color = 0x22d3ee, opacity = 0.95) {
  const p = mesh.geometry.parameters || {};
  const key = `${p.width}:${p.height}:${p.depth}`;
  let eg = _edgeCache.get(key);
  if (!eg) { eg = new THREE.EdgesGeometry(mesh.geometry); _edgeCache.set(key, eg); }
  const lm = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const lines = new THREE.LineSegments(eg, lm);
  lines.position.copy(mesh.position);
  lines.quaternion.copy(mesh.quaternion);
  lines.scale.copy(mesh.scale);
  lines.renderOrder = 2;
  ctx.group.add(lines);
  return lines;
}
export function clearEdgeCache() {
  for (const g of _edgeCache.values()) g.dispose();
  _edgeCache.clear();
}

// Faixa de luz emissiva (sem colisor) para orientar o jogador.
export function addStrip(ctx, { x, y, z, w, h = 0.08, d, color = 0x22d3ee, intensity = 2 }) {
  const mesh = new THREE.Mesh(getBoxGeo(w, h, d), glowMat(color, intensity));
  mesh.position.set(x, y, z);
  ctx.group.add(mesh);
  return mesh;
}

// Instanciamento de elementos repetidos (ex.: pilares, arquibancada).
export function instance(ctx, geo, mat, transforms, { collide = false } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, transforms.length);
  im.castShadow = true; im.receiveShadow = true;
  const m = new THREE.Matrix4();
  transforms.forEach((t, i) => {
    m.compose(t.pos, t.quat || new THREE.Quaternion(), t.scale || ONE);
    im.setMatrixAt(i, m);
    if (collide && t.box) ctx.colliders.push(t.box);
  });
  im.instanceMatrix.needsUpdate = true;
  ctx.group.add(im);
  return im;
}

const _geoCache = new Map();
export function getBoxGeo(w, h, d) {
  const key = `${w.toFixed(2)}:${h.toFixed(2)}:${d.toFixed(2)}`;
  if (!_geoCache.has(key)) _geoCache.set(key, new THREE.BoxGeometry(w, h, d));
  return _geoCache.get(key);
}
export function clearGeoCache() {
  for (const g of _geoCache.values()) g.dispose();
  _geoCache.clear();
  for (const g of _roundCache.values()) g.dispose();
  _roundCache.clear();
}

// Geometria de caixa ARREDONDADA (cache por tamanho).
const _roundCache = new Map();
function _roundGeo(w, h, d) {
  const key = `r${w.toFixed(2)}:${h.toFixed(2)}:${d.toFixed(2)}`;
  if (!_roundCache.has(key)) {
    const r = Math.min(w, h, d) * 0.16;
    _roundCache.set(key, new RoundedBoxGeometry(w, h, d, 3, r));
  }
  return _roundCache.get(key);
}

const ONE = new THREE.Vector3(1, 1, 1);

// Parede perimetral fechando a arena (4 lados) com altura alta (limite claro).
export function perimeter(ctx, size, h = 8, color = 0x2b3a5e, accent = 0x22d3ee) {
  const t = 1;
  const half = size / 2;
  for (const [x, z, w, d] of [
    [0, -half, size + t * 2, t],
    [0, half, size + t * 2, t],
    [-half, 0, t, size],
    [half, 0, t, size],
  ]) {
    addBox(ctx, { x, y: 0, z, w, h, d, color, rough: 0.9 });
  }
  // Faixa de acento no topo das paredes.
  for (const [x, z, w, d] of [[0, -half, size, 0.2], [0, half, size, 0.2]]) {
    addStrip(ctx, { x, y: h - 0.2, z, w, d, color: accent });
  }
}
