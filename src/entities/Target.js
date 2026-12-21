// Target.js — alvo geométrico holográfico (nunca uma pessoa). Usado no treino e
// no Desafio de Tempo. Atua como alvo marcável do Combat.
import * as THREE from 'three';
import { glowMat } from '../render/materials.js';

const SHAPES = {
  cubo: () => new THREE.BoxGeometry(0.9, 0.9, 0.9),
  esfera: () => new THREE.SphereGeometry(0.55, 16, 12),
  octa: () => new THREE.OctahedronGeometry(0.6, 0),
  anel: () => new THREE.TorusGeometry(0.5, 0.16, 10, 20),
  prisma: () => new THREE.ConeGeometry(0.55, 1, 6),
};

export class Target {
  constructor({ scene, combat, shape = 'octa', color = 0x22d3ee, pos, radius = 0.7, mode = 'static', onHit, value = 1, area }) {
    this.scene = scene;
    this.combat = combat;
    this.color = color;
    this.radius = radius;
    this.mode = mode;
    this.onHit = onHit;
    this.value = value;
    this.area = area; // {min,max} para reposicionar
    this.alive = true;
    this.shielded = false;
    this.team = null;
    this.pos = new THREE.Vector3().copy(pos);
    this.base = this.pos.clone();
    this.t = Math.random() * 10;
    this.popT = 0;

    const geo = (SHAPES[shape] || SHAPES.octa)();
    this.mesh = new THREE.Mesh(geo, glowMat(color, 1.8).clone());
    this.mesh.material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6, transparent: true, opacity: 0.9, roughness: 0.3 });
    this.mesh.position.copy(this.pos);
    this.mesh.castShadow = false;
    scene.add(this.mesh);
    this._geo = geo;
    combat.addTarget(this);
  }

  setColor(color) {
    this.color = color;
    this.mesh.material.color.setHex(color);
    this.mesh.material.emissive.setHex(color);
  }

  onTag(info) {
    if (!this.alive) return;
    this.onHit?.(info, this);
    // Comportamento pós-acerto por modo.
    if (this.mode === 'pop' || this.mode === 'sequence') {
      this.alive = false; this.mesh.visible = false; this.popT = 0.6 + Math.random() * 0.6;
    } else if (this.mode === 'static' || this.mode === 'moving') {
      this._relocate();
    }
    this._hitFlash = 0.15;
  }

  _relocate() {
    if (!this.area) return;
    const a = this.area;
    this.base.set(
      THREE.MathUtils.lerp(a.min.x, a.max.x, Math.random()),
      THREE.MathUtils.lerp(a.min.y, a.max.y, Math.random()),
      THREE.MathUtils.lerp(a.min.z, a.max.z, Math.random())
    );
    this.pos.copy(this.base);
    this.mesh.position.copy(this.pos);
  }

  show() { this.alive = true; this.mesh.visible = true; }

  update(dt) {
    this.t += dt;
    this.mesh.rotation.y += dt * 1.2;
    this.mesh.rotation.x += dt * 0.4;
    if (this._hitFlash > 0) { this._hitFlash -= dt; this.mesh.scale.setScalar(1 + this._hitFlash * 2); }
    else this.mesh.scale.setScalar(1);

    if (!this.alive) {
      if (this.popT > 0) { this.popT -= dt; if (this.popT <= 0) { if (this.mode === 'pop') { this._relocate(); this.show(); } } }
      return;
    }
    if (this.mode === 'moving') {
      this.pos.x = this.base.x + Math.sin(this.t * 1.3) * 3;
      this.pos.z = this.base.z + Math.cos(this.t * 0.9) * 2;
      this.pos.y = this.base.y + Math.sin(this.t * 2) * 0.4;
      this.mesh.position.copy(this.pos);
    } else {
      this.pos.y = this.base.y + Math.sin(this.t * 1.5) * 0.15;
      this.mesh.position.y = this.pos.y;
    }
  }

  dispose() {
    this.combat.removeTarget(this);
    this.scene.remove(this.mesh);
    this._geo.dispose();
    this.mesh.material.dispose();
  }
}
