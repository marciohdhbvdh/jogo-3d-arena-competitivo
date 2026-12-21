// MatchManager.js — lógica de partida: fases (preparação/contagem, jogo, fim de
// rodada, resultados), rodadas, pontuação por marcação e participantes virtuais.
// A pontuação é independente das animações: tudo é contabilizado pelo evento
// central combat:tag. Suporta 4 modos: tempo, duelo, equipes e prática.
import * as THREE from 'three';
import { Bot } from '../entities/Bot.js';
import { Target } from '../entities/Target.js';
import { MODE_BY_ID, DIFF_BY_ID } from '../data/modes.js';
import { COLORS } from '../data/palette.js';
import { BOT_NAMES } from '../data/characters.js';
import { bus } from '../core/events.js';

export class MatchManager {
  constructor({ scene, world, combat, player, audio, profile, settings }) {
    this.scene = scene; this.world = world; this.combat = combat;
    this.player = player; this.audio = audio; this.profile = profile; this.settings = settings;
    this.bots = [];
    this.targets = [];
    this.phase = 'idle';
    this.phaseT = 0;
    this.round = 1;
    this.scores = new Map();     // entidade -> total da partida
    this.roundScores = new Map();
    this.teamScore = { A: 0, B: 0 };
    this.playerTagsMatch = 0;
    this._unsub = [];
  }

  setup(cfg) {
    this.cfg = cfg;
    this.mode = MODE_BY_ID[cfg.modeId];
    this.diff = DIFF_BY_ID[cfg.difficulty] || DIFF_BY_ID.normal;
    this.rounds = this.mode.opts.rounds ? (cfg.rounds || 1) : 1;
    this.duration = this.mode.opts.duration ? (cfg.duration || this.mode.duracaoPadrao) : 0;
    this.round = 1;
    this.scores.clear(); this.roundScores.clear();
    this.teamScore = { A: 0, B: 0 };
    this.playerTagsMatch = 0;

    // Equipe do jogador.
    this.player.team = this.mode.team ? 0 : null;
    this.player.tagColor = this.mode.team ? COLORS.teamA : (this.profile ? COLORS.cyan : COLORS.cyan);
    this.player.score = 0;
    this.player.allowFire = this.mode.id !== 'modo_pratica' ? true : true;
    this.scores.set(this.player, 0);

    // Alvo marcável do jogador (para bots).
    this.playerTarget = {
      isPlayer: true,
      get pos() { return this.ref.hitPosition; },
      ref: this.player,
      radius: 0.6,
      get alive() { return this.ref.alive; },
      get shielded() { return this.ref.shielded; },
      get team() { return this.ref.team; },
      onTag: (info) => this.player.onTag(info),
    };
    // Faz o 'by' de projéteis do jogador ser o próprio player: já é (owner=player).
    // Registra o alvo do jogador apenas quando houver oponentes.

    this._spawnParticipants();
    this._bind();
    this._startRound();
  }

  _spawnParticipants() {
    this._clearEntities();
    const sp = this.world.spawnPoints;
    // Jogador.
    this.player.spawn(sp[0]);
    if (!this.mode.solo || this.mode.bots > 0) this.combat.addTarget(this.playerTarget);

    if (this.mode.id === 'modo_tempo') {
      this._spawnTargets(8);
      return;
    }
    if (this.mode.id === 'modo_pratica') {
      this._spawnTargets(5);
      return;
    }

    // Bots.
    const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    const count = this.mode.bots;
    for (let i = 0; i < count; i++) {
      let team = null, color = COLORS.magenta;
      if (this.mode.team) {
        // metade no time A (com o jogador), metade no B.
        team = i < Math.floor(count / 2) ? 0 : 1;
        color = team === 0 ? COLORS.teamA : COLORS.teamB;
      } else {
        team = 1; color = COLORS.teamB; // adversário em duelo
      }
      const bot = new Bot({
        scene: this.scene, combat: this.combat, name: names[i % names.length],
        team, color, skill: this.diff.botSkill, world: this.world,
      });
      bot.spawn(sp[(i + 1) % sp.length]);
      this.bots.push(bot);
      this.scores.set(bot, 0);
    }
  }

  _spawnTargets(n) {
    const b = this.world.bounds;
    const area = { min: new THREE.Vector3(b.min.x + 4, 1.2, b.min.z + 4), max: new THREE.Vector3(b.max.x - 4, 4.5, b.max.z - 4) };
    const mode = this.mode.id === 'modo_pratica' ? 'static' : 'pop';
    for (let i = 0; i < n; i++) {
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(area.min.x, area.max.x, Math.random()),
        THREE.MathUtils.lerp(area.min.y, area.max.y, Math.random()),
        THREE.MathUtils.lerp(area.min.z, area.max.z, Math.random()));
      const t = new Target({ scene: this.scene, combat: this.combat, color: COLORS.cyan, pos, mode, area,
        onHit: () => { this.audio?.play('tag'); } });
      this.targets.push(t);
    }
  }

  _bind() {
    this._unsub.push(bus.on('combat:tag', ({ by, value }) => this._onTag(by, value)));
  }

  _onTag(by, value) {
    if (this.phase !== 'playing') return; // preparação não pontua
    if (by == null) return;
    // Evita contagem dupla: o evento já é único por acerto.
    const prev = this.scores.get(by) || 0;
    this.scores.set(by, prev + value);
    this.roundScores.set(by, (this.roundScores.get(by) || 0) + value);
    if (by === this.player) {
      this.player.score += value;
      this.playerTagsMatch += value;
      bus.emit('hud:hitmarker');
      bus.emit('hud:scorepop', value);
    }
    if (this.mode.team && by.team != null) {
      this.teamScore[by.team === 0 ? 'A' : 'B'] += value;
    }
    this._emitHud();
  }

  _startRound() {
    this.roundScores.clear();
    this.phase = 'countdown';
    this.phaseT = 3.0;
    this.player.controllable = false;
    this.player.enabled = true;
    for (const b of this.bots) b.enabled = false;
    bus.emit('hud:phase', { phase: 'countdown', round: this.round, rounds: this.rounds });
    this._emitHud();
  }

  _beginPlay() {
    this.phase = 'playing';
    this.timeLeft = this.duration;
    this.player.controllable = true;
    for (const b of this.bots) b.enabled = true;
    this.audio?.play('round_start');
    bus.emit('hud:phase', { phase: 'playing', round: this.round, rounds: this.rounds });
    bus.emit('hud:instructions', { title: 'Rodada ' + this.round, text: this.mode.objetivo, ms: 2500 });
  }

  _endRound() {
    this.phase = 'roundend';
    this.phaseT = 4.0;
    this.player.controllable = false;
    for (const b of this.bots) b.enabled = false;
    this.audio?.play('round_end');
    const summary = this._standings(this.roundScores);
    bus.emit('hud:phase', { phase: 'roundend', round: this.round, rounds: this.rounds });
    bus.emit('match:roundsummary', { round: this.round, rounds: this.rounds, standings: summary, team: this.mode.team, teamScore: { ...this.teamScore } });
  }

  _nextOrResults() {
    if (this.round < this.rounds) { this.round++; this._startRound(); }
    else this._results();
  }

  _results() {
    this.phase = 'results';
    this.player.controllable = false;
    this.player.enabled = false;
    for (const b of this.bots) b.enabled = false;

    const standings = this._standings(this.scores);
    let win = false, outcome = 'fim';
    if (this.mode.team) {
      if (this.teamScore.A > this.teamScore.B) { win = true; outcome = 'Vitória da equipe Ciano'; }
      else if (this.teamScore.A < this.teamScore.B) { outcome = 'Vitória da equipe Magenta'; }
      else outcome = 'Empate';
    } else if (this.mode.id === 'modo_duelo') {
      const top = standings[0];
      win = top && top.entity === this.player;
      const tie = standings.length > 1 && standings[0].score === standings[1].score;
      outcome = tie ? 'Empate' : (win ? 'Você venceu!' : 'Você perdeu');
    } else { // tempo / pratica
      outcome = `Marcações: ${this.player.score}`;
      win = true;
    }

    // Persistência de estatísticas e conquistas.
    this.profile?.addStats({ tags: this.playerTagsMatch, win, match: true, seconds: this.duration * this.rounds });
    this.profile?.grantAchievement('ach_first_match');
    if (win && this.mode.id === 'modo_duelo') this.profile?.grantAchievement('ach_win_duel');
    if (win && this.mode.team) this.profile?.grantAchievement('ach_team_win');
    if (this.mode.id === 'modo_tempo' && this.player.score >= 40) this.profile?.grantAchievement('ach_sharp');
    // Faíscas (recompensa por desafio, sem compras).
    const sparks = Math.round(this.player.score * (win ? 2 : 1));
    this.profile?.addSparks(sparks);

    this.audio?.play(win ? 'win' : (outcome === 'Empate' ? 'round_end' : 'lose'));
    bus.emit('match:results', {
      mode: this.mode, outcome, win, standings,
      team: this.mode.team, teamScore: { ...this.teamScore },
      playerScore: this.player.score, sparks,
    });
  }

  _standings(map) {
    const arr = [];
    arr.push({ entity: this.player, name: this.profile?.data.name || 'Você', score: map.get(this.player) || 0, isPlayer: true, team: this.player.team });
    for (const b of this.bots) arr.push({ entity: b, name: b.name, score: map.get(b) || 0, isBot: true, team: b.team });
    arr.sort((a, b) => b.score - a.score);
    return arr;
  }

  _emitHud() {
    const data = {
      mode: this.mode,
      round: this.round, rounds: this.rounds,
      timeLeft: this.phase === 'playing' ? this.timeLeft : this.duration,
      hasTimer: this.duration > 0,
      playerScore: this.player.score,
      team: this.mode.team,
      teamScore: this.teamScore,
      standings: this._standings(this.scores),
      phase: this.phase,
    };
    bus.emit('hud:match', data);
  }

  update(dt) {
    if (this.phase === 'countdown') {
      const before = Math.ceil(this.phaseT);
      this.phaseT -= dt;
      const after = Math.ceil(this.phaseT);
      if (after !== before && after >= 1) this.audio?.play('countdown');
      bus.emit('hud:countdown', Math.max(0, after));
      if (this.phaseT <= 0) { this.audio?.play('countdown', { go: true }); bus.emit('hud:countdown', 0); this._beginPlay(); }
    } else if (this.phase === 'playing') {
      for (const b of this.bots) {
        b.setCamDist(b.feet.distanceTo(this.player.pos));
        b.update(dt, [this.playerTarget, ...this.bots], null);
      }
      for (const t of this.targets) t.update(dt);
      if (this.duration > 0) {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) { this.timeLeft = 0; this._endRound(); }
      }
      this._emitHud();
    } else if (this.phase === 'roundend') {
      this.phaseT -= dt;
      if (this.phaseT <= 0) this._nextOrResults();
    }
  }

  // Bots devem marcar o jogador via playerTarget; mas o 'by' de um bot é o bot,
  // e o alvo é playerTarget cujo onTag chama player.onTag. OK.

  restart() { this.cleanup(); this.setup(this.cfg); }

  _clearEntities() {
    for (const b of this.bots) b.dispose();
    this.bots.length = 0;
    for (const t of this.targets) t.dispose();
    this.targets.length = 0;
  }

  cleanup() {
    for (const u of this._unsub) u();
    this._unsub.length = 0;
    this._clearEntities();
    this.combat.removeTarget(this.playerTarget);
    this.phase = 'idle';
  }
}
