// Combat.js — sistema de resolucao de marcacoes (acertos) compartilhado por
// jogador e bots. Mantem colisores estaticos, registro de alvos marcaveis,
// o pool de projeteis e os efeitos visuais abstratos de marcacao.
// A logica de pontuacao NAO vive aqui (fica no MatchManager); este modulo so
// detecta acertos e emite eventos, mantendo a logica separada das animacoes.
import * as THREE from 'three';
import { ProjectilePool } from '../entities/Device.js';
import { glowMat } from '../render/materials.js';
import { bus } from '../core/events.js';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

export class Combat {
  constructor(scene, quality, audio) {
    this.scene = scene;
    this.quality = quality;
    this.audio = audio;
    this.colliders = [];        // THREE.Box3[]
    this.targets = new Set();   // alvos marcaveis
    this.pool = new ProjectilePool(scene, quality);
    this._flashes = [];
    this._flashGeo = new THREE.SphereGeometry(0.3, 10, 10);
    this._ringGeo = new THREE.RingGeometry(0.2, 0.32, 18);
    this.enabled = true;
  }

  addCollider(box) { this.colliders.push(box); }
  addTarget(t) { this.targets.add(t); }
  removeTarget(t) { this.targets.delete(t); }
  clearTargets() { this.targets.clear(); }

  // Dispara um projetil visivel de luz.
  fireProjectile(origin, dir, def, owner) {
    this.pool.spawn(origin, dir, {
      speed: def.speed, gravity: def.gravity || 0, color: owner.tagColor || def.cor,
      owner, tagValue: def.tagValue, splash: def.splash || 0, range: def.range,
    });
  }

  // Marcacao instantanea (hitscan) — usada pela Lanca de Alcance.
  hitscan(origin, dir, def, owner) {
    const end = _v1.copy(dir).multiplyScalar(def.range).add(origin);
    let best = null, bestT = Infinity, bestTarget = null;
    // Alvos.
    for (const t of this.targets) {
      if (!this._targetable(t, owner)) continue;
      const hit = this._segSphere(origin, end, t.pos, t.radius);
      if (hit && hit.t < bestT) { bestT = hit.t; best = hit.point; bestTarget = t; }
    }
    // Paredes (bloqueiam).
    let wallT = Infinity, wallPoint = null;
    for (const box of this.colliders) {
      const hit = this._segBox(origin, end, box);
      if (hit && hit.t < wallT) { wallT = hit.t; wallPoint = hit.point; }
    }
    if (wallT < bestT) { bestTarget = null; best = wallPoint; }
    // Rastro visual.
    this._beam(origin, best || end, owner.tagColor || def.cor);
    if (bestTarget) this._tag(bestTarget, best, owner, def.tagValue);
    else if (best) this.flash(best, owner.tagColor || def.cor, 0.5);
  }

  // Marcacao em area (orbe) ao impactar.
  _splash(center, radius, owner, tagValue) {
    for (const t of this.targets) {
      if (!this._targetable(t, owner)) continue;
      if (t.pos.distanceTo(center) <= radius + t.radius) this._tag(t, t.pos, owner, tagValue);
    }
  }

  _targetable(t, owner) {
    if (!t.alive) return false;
    if (t.shielded) return false;
    if (owner && t.team != null && owner.team != null && t.team === owner.team) return false;
    if (owner && t === owner) return false;
    return true;
  }

  // Resolucao chamada pelo pool a cada passo de projetil.
  resolver = (p, from, to) => {
    // Alvos.
    for (const t of this.targets) {
      if (!this._targetable(t, p.owner)) continue;
      const hit = this._segSphere(from, to, t.pos, t.radius);
      if (hit) {
        if (p.splash) { this.flash(hit.point, p.color, 1.0); this._splash(hit.point, p.splash, p.owner, p.tagValue); }
        else this._tag(t, hit.point, p.owner, p.tagValue);
        return true;
      }
    }
    // Paredes.
    for (const box of this.colliders) {
      const hit = this._segBox(from, to, box);
      if (hit) {
        if (p.splash) { this.flash(hit.point, p.color, 1.0); this._splash(hit.point, p.splash, p.owner, p.tagValue); }
        else this.flash(hit.point, p.color, 0.5);
        return true;
      }
    }
    return false;
  };

  _tag(target, point, owner, value) {
    this.flash(point || target.pos, owner?.tagColor || 0x22d3ee, 1.0);
    this.audio?.play('tag');
    target.onTag?.({ by: owner, value, point });
    bus.emit('combat:tag', { target, by: owner, value });
  }

  // ---- efeitos visuais (pooled) ----
  flash(pos, color, scale = 1) {
    if (!this.quality.particles) { return; }
    let f = this._flashes.find(x => !x.active);
    if (!f) {
      const mesh = new THREE.Mesh(this._flashGeo, glowMat(color, 3).clone());
      mesh.material = new THREE.MeshBasicMaterial({ color, transparent: true });
      this.scene.add(mesh);
      f = { mesh, active: false, t: 0 };
      this._flashes.push(f);
    }
    f.mesh.material.color.setHex(color);
    f.mesh.material.opacity = 0.9;
    f.mesh.position.copy(pos);
    f.mesh.scale.setScalar(0.4 * scale);
    f.mesh.visible = true;
    f.active = true; f.t = 0; f.scale = scale;
  }

  _beam(a, b, color) {
    if (!this.quality.particles) return;
    const geo = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    let t = 0;
    const anim = { update: (dt) => { t += dt; mat.opacity = 0.8 * (1 - t / 0.18); if (t > 0.18) { this.scene.remove(line); geo.dispose(); mat.dispose(); return true; } return false; } };
    (this._beams ||= []).push(anim);
  }

  update(dt) {
    this.pool.update(dt, this.resolver);
    for (const f of this._flashes) {
      if (!f.active) continue;
      f.t += dt;
      const k = f.t / 0.3;
      f.mesh.scale.setScalar((0.4 + k * 1.2) * f.scale);
      f.mesh.material.opacity = Math.max(0, 0.9 * (1 - k));
      if (k >= 1) { f.active = false; f.mesh.visible = false; }
    }
    if (this._beams) {
      for (let i = this._beams.length - 1; i >= 0; i--) if (this._beams[i].update(dt)) this._beams.splice(i, 1);
    }
  }

  // ---- geometria ----
  _segSphere(a, b, center, r) {
    const d = _v1.copy(b).sub(a);
    const len = d.length();
    if (len < 1e-6) return null;
    d.multiplyScalar(1 / len);
    const m = _v2.copy(a).sub(center);
    const bq = m.dot(d);
    const c = m.lengthSq() - r * r;
    if (c > 0 && bq > 0) return null;
    const disc = bq * bq - c;
    if (disc < 0) return null;
    let t = -bq - Math.sqrt(disc);
    if (t < 0) t = 0;
    if (t > len) return null;
    return { t: t / len, point: a.clone().add(d.clone().multiplyScalar(t)) };
  }

  _segBox(a, b, box) {
    const dir = _v1.copy(b).sub(a);
    const len = dir.length();
    if (len < 1e-6) return null;
    dir.multiplyScalar(1 / len);
    let tmin = 0, tmax = len;
    for (const ax of ['x', 'y', 'z']) {
      const o = a[ax], dd = dir[ax];
      const mn = box.min[ax], mx = box.max[ax];
      if (Math.abs(dd) < 1e-8) { if (o < mn || o > mx) return null; }
      else {
        let t1 = (mn - o) / dd, t2 = (mx - o) / dd;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return { t: tmin / len, point: a.clone().add(dir.clone().multiplyScalar(tmin)) };
  }

  // Linha de visao bloqueada por parede entre a e b?
  blocked(a, b) {
    for (const box of this.colliders) if (this._segBox(a, b, box)) return true;
    return false;
  }

  dispose() {
    this.pool.dispose();
    for (const f of this._flashes) { this.scene.remove(f.mesh); f.mesh.material.dispose?.(); }
    this._flashes.length = 0;
    this._flashGeo.dispose(); this._ringGeo.dispose();
    if (this._beams) for (const b of this._beams) {}
    this.colliders.length = 0; this.targets.clear();
  }
}
