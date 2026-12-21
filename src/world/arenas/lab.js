// Laboratório Holográfico — arena média e modular, com pilares chanfrados,
// painéis holográficos semitransparentes e anéis holográficos animados.
import * as THREE from 'three';
import { addBox, addStrip, perimeter } from '../build.js';
import { glowMat, solidMat } from '../../render/materials.js';

export function build(ctx, tema, quality, size) {
  const A = tema.acento, S = tema.estrutura;
  perimeter(ctx, size, 12, S, A);

  // Blocos modulares com cantos chanfrados (cilindros de 8 lados = octógono).
  const chamfer = (x, z, r, h, color) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), solidMat(color, { rough: 0.6, metal: 0.3 }));
    m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true;
    ctx.group.add(m);
    ctx.colliders.push(new THREE.Box3(
      new THREE.Vector3(x - r * 0.8, 0, z - r * 0.8),
      new THREE.Vector3(x + r * 0.8, h, z + r * 0.8)
    ));
    return m;
  };

  for (const [x, z] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) {
    chamfer(x, z, 1.6, 5, S);
    addStrip(ctx, { x, y: 5.05, z, w: 2.6, d: 2.6, h: 0.1, color: A });
  }

  // Plataformas modulares escalonadas no centro.
  addBox(ctx, { x: 0, y: 0, z: 0, w: 8, h: 0.8, d: 8, color: S, round: true, rough: 0.6 });
  addBox(ctx, { x: 0, y: 0.8, z: -3, w: 4, h: 0.8, d: 2, color: tema.chao, round: true, rough: 0.55 });
  addBox(ctx, { x: 0, y: 0.8, z: 3, w: 4, h: 0.8, d: 2, color: tema.chao, round: true, rough: 0.55 });
  addStrip(ctx, { x: 0, y: 0.05, z: 0, w: 7.8, d: 0.1, color: A });

  // Paredes holográficas semitransparentes (sem colisor — passáveis? Não:
  // marcamos como colisor para não parecerem sólidas e atravessáveis).
  const holoMat = new THREE.MeshStandardMaterial({ color: A, emissive: A, emissiveIntensity: 0.8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, roughness: 0.3 });
  for (const [x, z, rot] of [[-6, 0, Math.PI / 2], [6, 0, Math.PI / 2]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), holoMat);
    panel.position.set(x, 2, z); panel.rotation.y = rot; ctx.group.add(panel);
    ctx.colliders.push(new THREE.Box3(
      new THREE.Vector3(x - 0.3, 0, z - 3), new THREE.Vector3(x + 0.3, 4, z + 3)
    ));
  }

  // Anéis holográficos animados (decoração).
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2 + i * 0.5, 0.05, 6, 32), glowMat(A, 1.6));
    ring.position.set(0, 5 + i * 0.6, 0); ctx.group.add(ring); rings.push(ring);
  }
  const light = new THREE.PointLight(A, quality.maxDynamicLights > 1 ? 1.0 : 0.5, 25, 2);
  light.position.set(0, 6, 0); ctx.group.add(light);

  const spawnPoints = [];
  for (const [x, z] of [[-14, 0], [14, 0], [0, -14], [0, 14], [-12, -12], [12, 12], [12, -12], [-12, 12]]) {
    spawnPoints.push({ pos: new THREE.Vector3(x, 0.1, z), yaw: Math.atan2(-x, -z) + Math.PI });
  }

  return {
    spawnPoints,
    update(dt, t) {
      rings.forEach((r, i) => { r.rotation.z += dt * (0.4 + i * 0.2); r.position.y = 5 + i * 0.6 + Math.sin(t + i) * 0.1; });
      holoMat.opacity = 0.18 + Math.sin(t * 3) * 0.06;
    },
    decor: [...rings, light],
  };
}
