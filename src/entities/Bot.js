// Bot.js — participante virtual (claramente identificado como bot). Avatar
// estilizado, navegacao basica dentro dos limites, mira com precisao conforme a
// dificuldade e disparo periodico de um emissor de luz. Sem IA complexa:
// prioridade e partidas estaveis.
import * as THREE from 'three';
import { PlayerModel } from './PlayerModel.js';
import { DEVICE_BY_ID } from '../data/devices.js';
import { CHARACTERS } from '../data/characters.js';

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();

export class Bot {
  constructor({ scene, combat, name, team, color, skill = 0.6, charId, world }) {
    this.scene = scene;
    this.combat = combat;
    this.name = name;
    this.team = team;
    this.tagColor = color;
    this.skill = skill;
    this.world = world;
    this.alive = true;
    this.shielded = false;
    this.radius = 0.7;
    this.score = 0;
    this.device = DEVICE_BY_ID['dev_pulso'];

    this.pos = new THREE.Vector3();          // CHEST (usado pelo Combat como alvo)
    this.feet = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.goal = new THREE.Vector3();
    this.goalT = 0;
    this.fireCD = 0;
    this.respawnT = 0;
    this.enabled = true;
    this._updAccum = Math.random();

    const ch = charId || CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id;
    const colorIdx = Math.floor(Math.random() * 3);
    this.model = new PlayerModel(ch, colorIdx, null);
    this.group = new THREE.Group();
    this.group.add(this.model.group);
    scene.add(this.group);

    this._buildNameplate();
    this.combat.addTarget(this);
  }

  _buildNameplate() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 30px Rajdhani, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(8,11,22,0.7)';
    roundRect(g, 8, 8, 240, 48, 10); g.fill();
    g.fillStyle = '#' + this.tagColor.toString(16).padStart(6, '0');
    g.fillText('◆ ' + this.name, 128, 30);
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.font = '16px Rajdhani, sans-serif';
    g.fillText('bot', 210, 46);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, depthTest: true, transparent: true });
    this.nameplate = new THREE.Sprite(mat);
    this.nameplate.scale.set(2.2, 0.55, 1);
    this.nameplate.position.y = 2.3;
    this.group.add(this.nameplate);
    this._npTex = tex;
  }

  spawn(point) {
    this.feet.set(point.pos.x, point.pos.y, point.pos.z);
    this.alive = true; this.shielded = false;
    this.vel.set(0, 0, 0);
    this._pickGoal();
    this._sync();
  }

  _pickGoal() {
    const b = this.world?.bounds;
    if (b) {
      this.goal.set(
        THREE.MathUtils.lerp(b.min.x + 2, b.max.x - 2, Math.random()),
        this.feet.y,
        THREE.MathUtils.lerp(b.min.z + 2, b.max.z - 2, Math.random())
      );
    } else this.goal.set((Math.random() - 0.5) * 20, this.feet.y, (Math.random() - 0.5) * 20);
    this.goalT = 2 + Math.random() * 3;
  }

  // enemies: array de alvos (jogador + bots). onTagScore(by) chamado quando este bot marca.
  update(dt, enemies, onScore) {
    if (!this.enabled) return;
    if (!this.alive) {
      this.respawnT -= dt;
      if (this.respawnT <= 0 && this.world) {
        const sp = this.world.spawnPoints[Math.floor(Math.random() * this.world.spawnPoints.length)];
        this.spawn(sp);
      }
      return;
    }

    // Atualizacao com menor frequencia quando distante do jogador (LOD).
    const distToCam = this._camDist;
    const interval = distToCam > 45 ? 0.1 : 0;
    this._updAccum += dt;
    const step = interval > 0 ? (this._updAccum >= interval ? this._updAccum : 0) : dt;
    if (step === 0) { this._sync(); this.model.update(dt); return; }
    this._updAccum = 0;

    this._think(step, enemies, onScore);
    this._sync();
    this.model.update(dt);
  }

  _think(dt, enemies, onScore) {
    // Escolhe alvo: inimigo vivo mais proximo e visivel.
    let tgt = null, best = Infinity;
    for (const e of enemies) {
      if (e === this || !e.alive || e.shielded) continue;
      if (e.team != null && this.team != null && e.team === this.team) continue;
      const p = e.pos || e.hitPosition;
      const d = this.pos.distanceToSquared(p);
      if (d < best) { best = d; tgt = e; }
    }

    this.goalT -= dt;
    let dir = _v.set(0, 0, 0);

    if (tgt) {
      const tp = tgt.pos || tgt.hitPosition;
      const dist = Math.sqrt(best);
      const see = !this.combat.blocked(this.pos, tp);
      // Mira.
      const look = _v2.copy(tp).sub(this.pos);
      this.yaw = Math.atan2(-look.x, -look.z) + Math.PI;
      // Posicionamento: aproxima ou mantem distancia de engajamento.
      const engage = this.device.range * 0.6;
      if (dist > engage || !see) dir.copy(tp).sub(this.feet).setY(0).normalize();
      else {
        // Reposiciona lateralmente (strafe).
        const perp = _v2.set(-look.z, 0, look.x).normalize();
        dir.copy(perp).multiplyScalar(this._strafeDir || 1);
        if (Math.random() < 0.01) this._strafeDir = -(this._strafeDir || 1);
      }
      // Disparo.
      this.fireCD -= dt;
      if (see && dist < this.device.range && this.fireCD <= 0) {
        this._fire(tp, dist, onScore);
      }
    } else {
      if (this.goalT <= 0 || this.feet.distanceToSquared(this.goal) < 2) this._pickGoal();
      dir.copy(this.goal).sub(this.feet).setY(0);
      if (dir.lengthSq() > 0.01) dir.normalize();
      this.yaw = Math.atan2(-this.vel.x, -this.vel.z) + Math.PI;
    }

    // Movimento com evitar obstaculos (checa passo a frente).
    const speed = 4.5 + this.skill * 2;
    const next = _v2.copy(this.feet).addScaledVector(dir, speed * dt + this.radius);
    next.y += 1.0;
    if (this.combat.blocked(_v.set(this.feet.x, this.feet.y + 1, this.feet.z), next)) {
      // Desvia girando o rumo.
      dir.applyAxisAngle(UP, (Math.random() < 0.5 ? 1 : -1) * 0.9);
      if (this.goalT > 0.4) this.goalT = 0.3;
    }
    this.vel.lerp(_v.copy(dir).multiplyScalar(speed), Math.min(1, 8 * dt));
    this.feet.addScaledVector(this.vel, dt);

    // Mantem dentro dos limites.
    const b = this.world?.bounds;
    if (b) {
      this.feet.x = Math.max(b.min.x + 1, Math.min(b.max.x - 1, this.feet.x));
      this.feet.z = Math.max(b.min.z + 1, Math.min(b.max.z - 1, this.feet.z));
      this.feet.y = Math.max(b.min.y, this.feet.y);
    }
    // Cola no chao (altura fixa simples; arenas sao planas com plataformas baixas).
    this.feet.y = this._groundY();
    // Modelo anda/para.
    this.model.setAnim(this.vel.length() > 1 ? 'run' : 'idle', 1);
  }

  _groundY() {
    // Amostra colisores sob o bot para subir em plataformas baixas.
    let gy = 0;
    for (const box of this.combat.colliders) {
      if (this.feet.x > box.min.x && this.feet.x < box.max.x &&
          this.feet.z > box.min.z && this.feet.z < box.max.z) {
        if (box.max.y <= this.feet.y + 1.2 && box.max.y > gy) gy = box.max.y;
      }
    }
    return gy;
  }

  _fire(targetPos, dist, onScore) {
    this.fireCD = (0.6 + Math.random() * 0.6) / (0.6 + this.skill);
    // Precisao: quanto maior skill, menor dispersao.
    const spread = (1 - this.skill) * 0.12 + 0.01;
    const dir = _v.copy(targetPos).sub(this.pos).normalize();
    dir.x += (Math.random() - 0.5) * spread;
    dir.y += (Math.random() - 0.5) * spread;
    dir.z += (Math.random() - 0.5) * spread;
    dir.normalize();
    const origin = _v2.copy(this.pos).addScaledVector(dir, 0.6);
    this.combat.fireProjectile(origin, dir, this.device, this);
  }

  // A pontuacao e contabilizada centralmente pelo MatchManager (evento combat:tag).
  // Aqui tratamos apenas o estado do alvo: atordoa e reaparece.
  onTag() {
    if (!this.alive) return;
    this.alive = false;
    this.shielded = false;
    this.respawnT = 2.2;
  }

  _sync() {
    this.pos.set(this.feet.x, this.feet.y + 1.0, this.feet.z);
    this.group.position.copy(this.feet);
    this.group.rotation.y = this.yaw;
    this.group.visible = this.alive;
    if (this.nameplate) this.nameplate.visible = this.alive;
  }

  setCamDist(d) { this._camDist = d; }

  reset() { this.score = 0; }

  dispose() {
    this.combat.removeTarget(this);
    this.scene.remove(this.group);
    this.model.dispose();
    this._npTex?.dispose();
  }
}

const UP = new THREE.Vector3(0, 1, 0);
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
