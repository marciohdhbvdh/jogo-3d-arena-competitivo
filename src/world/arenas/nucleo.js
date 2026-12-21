// Núcleo Técnico — arena compacta e vertical: plataforma central elevada,
// rampas curtas, pilares e uma passarela. Combates rápidos e verticais.
import * as THREE from 'three';
import { addBox, addStrip, perimeter } from '../build.js';
import { glowMat } from '../../render/materials.js';

export function build(ctx, tema, quality, size) {
  const A = tema.acento, S = tema.estrutura;
  perimeter(ctx, size, 13, S, A);

  // Plataforma central elevada (2 níveis).
  addBox(ctx, { x: 0, y: 0, z: 0, w: 10, h: 1.2, d: 10, color: S, round: true, rough: 0.6 });
  addBox(ctx, { x: 0, y: 1.2, z: 0, w: 6, h: 1.2, d: 6, color: tema.chao, round: true, rough: 0.55 });
  addStrip(ctx, { x: 0, y: 1.25, z: 3.05, w: 6, d: 0.12, color: A });
  addStrip(ctx, { x: 0, y: 1.25, z: -3.05, w: 6, d: 0.12, color: A });

  // Rampas de acesso (blocos escalonados contam como colisor degrau).
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      addBox(ctx, { x: s * (6.5 + i * 0.0), y: i * 0.3, z: -2 + i * 1.1, w: 2.4, h: 0.3 + i * 0.3, d: 1.2, color: S, round: true, rough: 0.6 });
    }
  }

  // Pilares nos cantos + faixas verticais.
  const pillars = [];
  for (const [px, pz] of [[-14, -14], [14, -14], [-14, 14], [14, 14], [-15, 0], [15, 0]]) {
    addBox(ctx, { x: px, y: 0, z: pz, w: 2, h: 7, d: 2, color: S });
    addStrip(ctx, { x: px, y: 3.5, z: pz + 1.02, w: 1.4, h: 4, d: 0.1, color: A });
  }

  // Coberturas baixas (cobertura tática) espalhadas.
  for (const [cx, cz] of [[-9, 6], [9, -6], [-7, -9], [7, 9]]) {
    addBox(ctx, { x: cx, y: 0, z: cz, w: 3, h: 1.4, d: 1.2, color: tema.chao, round: true, rough: 0.6 });
    addStrip(ctx, { x: cx, y: 1.44, z: cz, w: 2.8, d: 0.12, color: A });
  }

  // Passarela elevada atravessando.
  addBox(ctx, { x: 0, y: 3.2, z: -12, w: 14, h: 0.5, d: 2.4, color: tema.chao, round: true, rough: 0.55 });
  addStrip(ctx, { x: 0, y: 3.46, z: -12, w: 13.8, d: 0.1, color: A });

  // Decoração animada: núcleo de energia girando no centro, acima.
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), glowMat(A, 2.2));
  core.position.set(0, 4.6, 0); ctx.group.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.08, 8, 28), glowMat(A, 1.6));
  ring.position.copy(core.position); ctx.group.add(ring);

  const light = new THREE.PointLight(A, quality.maxDynamicLights > 1 ? 1.2 : 0.6, 22, 2);
  light.position.set(0, 5, 0); ctx.group.add(light);

  const spawnPoints = ringSpawns(16, 8);

  return {
    spawnPoints,
    update(dt, t) {
      core.rotation.y += dt * 0.6; core.rotation.x += dt * 0.3;
      ring.rotation.z += dt * 0.8;
      core.position.y = 4.6 + Math.sin(t * 1.5) * 0.15;
      ring.position.y = core.position.y;
    },
    decor: [core, ring, light],
  };
}

function ringSpawns(r, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push({ pos: new THREE.Vector3(Math.cos(a) * r, 0.1, Math.sin(a) * r), yaw: a + Math.PI });
  }
  return pts;
}
