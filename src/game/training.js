// training.js — modo de prática separado das partidas. Exercícios com alvos
// geométricos holográficos e percursos de checkpoint (movimentação, saltos,
// deslize). Mostra pontuação, melhor recorde pessoal e permite reiniciar rápido.
// Sem punições por desempenho baixo.
import * as THREE from 'three';
import { Target } from '../entities/Target.js';
import { glowMat } from '../render/materials.js';
import { addBox } from '../world/build.js';
import { bus } from '../core/events.js';

export const CHALLENGES = [
  { id: 'tr_static',   nome: 'Alvos Estáticos', tipo: 'alvos', mode: 'static', dur: 45, unit: 'pts', higher: true,
    desc: 'Marque o máximo de alvos parados em 45s.' },
  { id: 'tr_moving',   nome: 'Alvos Móveis', tipo: 'alvos', mode: 'moving', dur: 45, unit: 'pts', higher: true,
    desc: 'Marque alvos em movimento previsível.' },
  { id: 'tr_time',     nome: 'Desafio de Tempo', tipo: 'alvos', mode: 'pop', dur: 60, unit: 'pts', higher: true,
    desc: 'Alvos aparecem e somem. Marque o máximo em 60s.' },
  { id: 'tr_sequence', nome: 'Sequência de Cores', tipo: 'sequencia', mode: 'pop', dur: 60, unit: 'pts', higher: true,
    desc: 'Marque os alvos na ordem das cores indicadas.' },
  { id: 'tr_move',     nome: 'Controle de Movimentação', tipo: 'percurso', curso: 'move', unit: 's', higher: false,
    desc: 'Passe por todos os pontos no menor tempo.' },
  { id: 'tr_jump',     nome: 'Percurso de Saltos', tipo: 'percurso', curso: 'jump', unit: 's', higher: false,
    desc: 'Suba pelos pontos saltando entre plataformas.' },
  { id: 'tr_slide',    nome: 'Percurso de Deslize', tipo: 'percurso', curso: 'slide', unit: 's', higher: false,
    desc: 'Deslize pela pista cruzando os pontos.' },
];
export const CHALLENGE_BY_ID = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));

const SEQ_COLORS = [0x22d3ee, 0xa3e635, 0xfbbf24, 0xc94bdd];

export class Training {
  constructor({ scene, world, combat, player, audio, profile }) {
    this.scene = scene; this.world = world; this.combat = combat;
    this.player = player; this.audio = audio; this.profile = profile;
    this.targets = [];
    this.checkpoints = [];
    this.platforms = [];
    this.active = false;
  }

  start(challengeId, { freePractice = false } = {}) {
    this.cleanup();
    this.ch = CHALLENGE_BY_ID[challengeId] || CHALLENGES[0];
    this.freePractice = freePractice && this.ch.tipo !== 'percurso';
    this.score = 0;
    this.timeLeft = this.ch.dur || 0;
    this.elapsed = 0;
    this.done = false;
    this.active = true;
    this.seqIndex = 0;

    if (this.ch.tipo === 'percurso') this._buildCourse();
    else this._buildTargets();

    this._emitHud();
    bus.emit('hud:instructions', { title: this.ch.nome, text: this._instr(), ms: 3500 });
    this.audio?.play('round_start');
  }

  _instr() {
    if (this.ch.tipo === 'percurso') return 'Cruze todos os pontos (brilhando). Tecla R reinicia.';
    if (this.ch.tipo === 'sequencia') return 'Marque na ordem das cores mostradas. Tecla R reinicia.';
    return (this.freePractice ? 'Prática livre (sem tempo). ' : '') + 'Marque os alvos. Tecla R reinicia.';
  }

  area() {
    const b = this.world.bounds;
    return { min: new THREE.Vector3(b.min.x + 4, 1.2, b.min.z + 4), max: new THREE.Vector3(b.max.x - 4, 4.5, b.max.z - 4) };
  }

  _buildTargets() {
    const area = this.area();
    const n = this.ch.tipo === 'sequencia' ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(area.min.x, area.max.x, Math.random()),
        THREE.MathUtils.lerp(area.min.y, area.max.y, Math.random()),
        THREE.MathUtils.lerp(area.min.z, area.max.z, Math.random()));
      const color = this.ch.tipo === 'sequencia' ? SEQ_COLORS[i % SEQ_COLORS.length] : 0x22d3ee;
      const t = new Target({
        scene: this.scene, combat: this.combat, shape: this.ch.tipo === 'sequencia' ? 'cubo' : 'octa',
        color, pos, mode: this.ch.mode, area,
        onHit: (info, tgt) => this._onTargetHit(tgt),
      });
      t.seqColor = color;
      this.targets.push(t);
    }
    if (this.ch.tipo === 'sequencia') this._updateSequenceHint();
  }

  _onTargetHit(tgt) {
    if (this.done) return;
    if (this.ch.tipo === 'sequencia') {
      const want = SEQ_COLORS[this.seqIndex % SEQ_COLORS.length];
      if (tgt.seqColor === want) { this.score += 2; this.seqIndex++; this.audio?.play('score'); this._updateSequenceHint(); }
      else { this.score = Math.max(0, this.score - 1); this.audio?.play('error'); }
    } else {
      this.score += 1;
      this.audio?.play('tag');
    }
    bus.emit('hud:hitmarker');
    this._emitHud();
  }

  _updateSequenceHint() {
    const next = SEQ_COLORS[this.seqIndex % SEQ_COLORS.length];
    bus.emit('hud:seq', { color: next });
    // Destaca o próximo alvo da cor certa (leve pulsar via escala já no update).
  }

  _buildCourse() {
    const ctx = { group: this.world.group, colliders: this.world.colliders };
    const pts = [];
    if (this.ch.curso === 'jump') {
      // Plataformas escalonadas + checkpoints no alto de cada uma.
      let x = -10, y = 0, z = -8;
      for (let i = 0; i < 7; i++) {
        y = i * 1.0; x += 2.4 * (i % 2 ? 1 : 1); z += 1.6 * (i % 2 ? 1 : -1);
        const p = addBox(ctx, { x, y, z, w: 2.4, h: 0.5, d: 2.4, color: 0x2a3860, collide: true });
        this.platforms.push(p);
        pts.push(new THREE.Vector3(x, y + 1.0, z));
      }
    } else if (this.ch.curso === 'slide') {
      // Pista reta com pontos baixos (incentiva deslizar) e um obstáculo alto.
      for (let i = 0; i < 6; i++) {
        const z = -12 + i * 4.5;
        pts.push(new THREE.Vector3(0, 0.6, z));
        if (i % 2 === 1) addBox(ctx, { x: 2.5, y: 0, z, w: 1, h: 1.6, d: 1, color: 0x2a3860 });
      }
    } else { // move — pontos espalhados pelo plano
      const coords = [[-10, -8], [8, -6], [10, 6], [-8, 8], [0, 0], [-12, 0], [12, -2]];
      for (const [x, z] of coords) pts.push(new THREE.Vector3(x, 1.0, z));
    }
    // Cria checkpoints visuais (anéis).
    pts.forEach((pos, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 24), glowMat(i === 0 ? 0xa3e635 : 0x334063, i === 0 ? 2.2 : 0.8));
      ring.position.copy(pos); ring.rotation.x = Math.PI / 2;
      this.scene.add(ring);
      this.checkpoints.push({ pos, radius: 1.6, passed: false, ring });
    });
    this.nextCp = 0;
  }

  update(dt) {
    if (!this.active) return;
    this.elapsed += dt;
    for (const t of this.targets) t.update(dt);

    if (this.ch.tipo === 'percurso') {
      // Detecta passagem pelo próximo checkpoint.
      const cp = this.checkpoints[this.nextCp];
      if (cp && this.player.pos.distanceTo(cp.pos) < cp.radius) {
        cp.passed = true; cp.ring.material.emissiveIntensity = 0.3; cp.ring.material.color.setHex(0x334063);
        this.audio?.play('score');
        this.nextCp++;
        const nxt = this.checkpoints[this.nextCp];
        if (nxt) { nxt.ring.material.color.setHex(0xa3e635); nxt.ring.material.emissiveIntensity = 2.2; }
        if (this.nextCp >= this.checkpoints.length) this._finish(this.elapsed);
      }
      for (const c of this.checkpoints) c.ring.rotation.z += dt;
      bus.emit('hud:training', { nome: this.ch.nome, timer: this.elapsed, score: `${this.nextCp}/${this.checkpoints.length}`, unit: 's', best: this._bestText() });
    } else {
      if (!this.freePractice) {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) { this.timeLeft = 0; this._finish(this.score); }
      }
      this._emitHud();
    }
  }

  _emitHud() {
    bus.emit('hud:training', {
      nome: this.ch.nome,
      timer: this.ch.tipo === 'percurso' ? this.elapsed : this.timeLeft,
      countdown: this.ch.tipo !== 'percurso',
      score: this.score,
      unit: this.ch.unit,
      best: this._bestText(),
      free: this.freePractice,
    });
  }

  _bestText() {
    const b = this.profile.data.bests[this.ch.id];
    if (b == null) return '—';
    return this.ch.unit === 's' ? b.toFixed(1) + 's' : b + '';
  }

  _finish(value) {
    if (this.done) return;
    this.done = true; this.active = false;
    const v = this.ch.unit === 's' ? +value.toFixed(2) : value;
    let isRecord = false;
    if (!this.freePractice) isRecord = this.profile.recordBest(this.ch.id, v, this.ch.higher);
    // Conquistas.
    if (this.ch.id === 'tr_time' && v >= 40) this.profile.grantAchievement('ach_sharp');
    const allDone = CHALLENGES.every(c => this.profile.data.bests[c.id] != null);
    if (allDone) this.profile.grantAchievement('ach_train_all');
    this.audio?.play(isRecord ? 'win' : 'round_end');
    bus.emit('training:done', { challenge: this.ch, value: v, isRecord, unit: this.ch.unit, free: this.freePractice });
  }

  restart() { if (this.ch) this.start(this.ch.id, { freePractice: this.freePractice }); }

  cleanup() {
    for (const t of this.targets) t.dispose();
    this.targets.length = 0;
    for (const c of this.checkpoints) { this.scene.remove(c.ring); c.ring.geometry.dispose(); c.ring.material.dispose(); }
    this.checkpoints.length = 0;
    this.platforms.length = 0; // geometria fica no grupo da arena (liberada no dispose do mundo)
    this.active = false;
  }
}
