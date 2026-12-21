// ModelCache.js — pré-carrega os modelos .glb (gerados no Blender) e entrega
// clones recoloridos conforme a cor do item/skin. Materiais nomeados no Blender:
// "white" (corpo), "accent" (cor viva), "dark" (mecânica), "emit" (emissor).
// Se um modelo não existir/carregar, o jogo cai no modelo procedural (fallback).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const WEAPONS = ['pistol', 'rifle', 'smg', 'launcher', 'lance', 'shield'];
const cache = new Map();

export async function preloadModels() {
  const base = import.meta.env.BASE_URL || '/';
  const loader = new GLTFLoader();
  await Promise.all(WEAPONS.map(async (key) => {
    try {
      const gltf = await loader.loadAsync(`${base}models/weapons/${key}.glb`);
      gltf.scene.updateMatrixWorld(true);
      cache.set(key, gltf.scene);
    } catch (e) {
      console.warn('[ModelCache] não carregou', key, e?.message || e);
    }
  }));
  return cache.size;
}

export function hasWeapon(key) { return cache.has(key); }

// Clona o modelo e recolore accent/emit para a cor do item. glow escala o
// emissor (viewmodel usa glow baixo p/ não estourar o bloom).
export function cloneWeapon(key, color, glow = 1) {
  const src = cache.get(key);
  if (!src) return null;
  const root = src.clone(true);
  const col = new THREE.Color(color);
  const recolor = (m) => {
    const c = m.clone();
    const name = (m.name || '').toLowerCase();
    if (name.includes('accent')) c.color.copy(col);
    if (name.includes('emit')) {
      c.color.copy(col);
      if (c.emissive) c.emissive.copy(col);
      c.emissiveIntensity = (c.emissiveIntensity || 1) * glow;
    }
    return c;
  };
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = false;
    o.material = Array.isArray(o.material) ? o.material.map(recolor) : recolor(o.material);
  });
  return root;
}
