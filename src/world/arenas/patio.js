// Pátio Solar — arena esportiva ampla e aberta, com arquibancadas laterais,
// coberturas e dois arcos esportivos. Trajetos longos e claros.
import * as THREE from 'three';
import { addBox, addStrip, perimeter, getBoxGeo, instance } from '../build.js';
import { solidMat, glowMat } from '../../render/materials.js';

export function build(ctx, tema, quality, size) {
  const A = tema.acento, S = tema.estrutura;
  perimeter(ctx, size, 10, S, A);

  // Linha central do campo.
  addStrip(ctx, { x: 0, y: 0.03, z: 0, w: 0.3, d: size - 2, color: A, intensity: 1.2 });
  const circle = new THREE.Mesh(new THREE.TorusGeometry(5, 0.1, 6, 40), glowMat(A, 1.2));
  circle.rotation.x = Math.PI / 2; circle.position.y = 0.03; ctx.group.add(circle);

  // Arcos esportivos nas duas pontas.
  for (const s of [-1, 1]) {
    const gz = s * (size / 2 - 4);
    addBox(ctx, { x: -4, y: 0, z: gz, w: 0.6, h: 4, d: 0.6, color: S });
    addBox(ctx, { x: 4, y: 0, z: gz, w: 0.6, h: 4, d: 0.6, color: S });
    addBox(ctx, { x: 0, y: 4, z: gz, w: 8.6, h: 0.6, d: 0.6, color: S });
    addStrip(ctx, { x: 0, y: 4, z: gz, w: 8, d: 0.12, color: A });
  }

  // Coberturas táticas baixas (blocos) espalhadas simetricamente.
  for (const [cx, cz] of [[-10, 8], [10, 8], [-10, -8], [10, -8], [0, 14], [0, -14], [-16, 0], [16, 0]]) {
    addBox(ctx, { x: cx, y: 0, z: cz, w: 3.2, h: 1.6, d: 1.4, color: S, round: true, rough: 0.6 });
    addStrip(ctx, { x: cx, y: 1.64, z: cz, w: 3, d: 0.12, color: A });
  }

  // Arquibancadas laterais (degraus instanciados — repetidos, baratos).
  const stepGeo = getBoxGeo(size - 6, 0.6, 1.2);
  const stepMat = solidMat(0x3a4a3a, { rough: 0.9 });
  for (const s of [-1, 1]) {
    const tr = [];
    for (let i = 0; i < 4; i++) {
      tr.push({ pos: new THREE.Vector3(0, 0.3 + i * 0.6, s * (size / 2 + 1 + i * 1.2)) });
    }
    instance(ctx, stepGeo, stepMat, tr);
  }

  // "Sol" — luz direcional-decorativa + domo de céu claro já no loader.
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), glowMat(0xfff1c0, 1.4));
  sun.position.set(18, 16, -18); ctx.group.add(sun);

  const spawnPoints = [];
  for (const s of [-1, 1]) for (const x of [-10, 0, 10]) {
    spawnPoints.push({ pos: new THREE.Vector3(x, 0.1, s * 18), yaw: s < 0 ? 0 : Math.PI });
  }

  return {
    spawnPoints,
    update(dt, t) { circle.material.emissiveIntensity = 1.0 + Math.sin(t * 2) * 0.3; },
    decor: [circle, sun],
  };
}
