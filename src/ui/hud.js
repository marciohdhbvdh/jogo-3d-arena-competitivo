// hud.js — interface durante a partida e o treino: crosshair configurável,
// cronômetro, placar, rodada, disponibilidade dos equipamentos, marcador de
// acerto, efeitos de pontuação, contagem regressiva e banners de rodada.
import { h } from './components.js';
import { buildCrosshair } from './screens/settings.js';
import { bus } from '../core/events.js';
import { hexCss } from '../data/palette.js';
import { DEVICE_BY_ID } from '../data/devices.js';

export class HUD {
  constructor(settings, profile) {
    this.settings = settings;
    this.profile = profile;
    this.root = h('div', { class: 'hud hidden' });
    document.getElementById('ui-root').appendChild(this.root);
    this._build();
    this._bind();
  }

  _build() {
    // Crosshair + hitmarker.
    this.crossWrap = h('div', { class: 'hud-cross' });
    this.hitmarker = h('div', { class: 'hud-hitmarker' });
    this.scorePop = h('div', { class: 'hud-scorepop' });
    this._renderCrosshair();

    // Topo.
    this.timer = h('div', { class: 'hud-timer mono', text: '--' });
    this.roundLbl = h('div', { class: 'hud-round', text: '' });
    this.topCenter = h('div', { class: 'hud-top-center' }, [this.timer, this.roundLbl]);
    this.fps = h('div', { class: 'hud-fps mono hidden' });

    // Placar (esquerda).
    this.scoreboard = h('div', { class: 'hud-scoreboard panel' });

    // Equipamentos (baixo-centro).
    this.deviceBar = h('div', { class: 'hud-devices' });

    // Banner central (contagem/rodada).
    this.banner = h('div', { class: 'hud-banner hidden' });

    // Sequência de cores (treino).
    this.seq = h('div', { class: 'hud-seq hidden' });

    // Dica de pausa.
    this.pauseHint = h('div', { class: 'hud-pausehint faint', text: 'Esc: pausar' });

    // Prompt de interação (hub).
    this.prompt = h('div', { class: 'hud-prompt hidden' });

    this.crossWrap.append(this.hitmarker, this.scorePop);
    this.root.append(
      this.topCenter, this.fps, this.scoreboard, this.deviceBar,
      this.crossWrap, this.banner, this.seq, this.pauseHint, this.prompt,
    );
  }

  _renderCrosshair() {
    const c = this.settings.data.crosshair;
    [...this.crossWrap.querySelectorAll('svg')].forEach(s => s.remove());
    const svg = buildCrosshair(c);
    svg.classList.add('hud-cross-svg');
    this.crossWrap.prepend(svg);
  }

  _bind() {
    bus.on('crosshair:changed', () => this._renderCrosshair());
    bus.on('hud:match', (d) => this._updateMatch(d));
    bus.on('hud:training', (d) => this._updateTraining(d));
    bus.on('hud:countdown', (n) => this._countdown(n));
    bus.on('hud:phase', (p) => this._phase(p));
    bus.on('hud:hitmarker', () => this._hit());
    bus.on('hud:scorepop', (v) => this._pop(v));
    bus.on('hud:seq', (d) => this._seq(d));
    bus.on('hud:instructions', (d) => this._instructions(d));
    bus.on('player:device', (d) => this._devices(d));
    bus.on('player:reloading', () => {});
    bus.on('hud:prompt', (txt) => this._setPrompt(txt));
    bus.on('hud:fps', (n) => { if (this.settings.data.graphics.showFps) { this.fps.classList.remove('hidden'); this.fps.textContent = n + ' FPS'; } else this.fps.classList.add('hidden'); });
  }

  show(kind) {
    this.kind = kind;
    this.root.classList.remove('hidden');
    this.scoreboard.style.display = kind === 'match' ? '' : 'none';
    this.topCenter.style.display = (kind === 'match' || kind === 'training') ? '' : 'none';
    this.deviceBar.style.display = kind === 'hub' ? 'none' : '';
    this.pauseHint.style.display = kind === 'hub' ? 'none' : '';
    this.crossWrap.style.display = kind === 'hub' ? 'none' : '';
    this.prompt.classList.add('hidden');
    this._renderCrosshair();
  }
  hide() { this.root.classList.add('hidden'); this.banner.classList.add('hidden'); }

  _updateMatch(d) {
    if (d.hasTimer) { this.timer.textContent = fmt(d.timeLeft); this.timer.classList.toggle('low', d.timeLeft <= 10); }
    else this.timer.textContent = '∞';
    this.roundLbl.textContent = d.rounds > 1 ? `Rodada ${d.round}/${d.rounds}` : '';
    this.roundLbl.style.display = d.rounds > 1 ? '' : 'none';

    this.scoreboard.innerHTML = '';
    if (d.team) {
      this.scoreboard.append(
        teamRow('Ciano', d.teamScore.A, '#22d3ee', d.teamScore.A >= d.teamScore.B),
        teamRow('Magenta', d.teamScore.B, '#e24bbf', d.teamScore.B > d.teamScore.A),
      );
    } else {
      const top = d.standings.slice(0, 5);
      for (const s of top) {
        this.scoreboard.append(h('div', { class: `sb-row ${s.isPlayer ? 'me' : ''}` }, [
          h('span', { class: 'sb-name', text: (s.isBot ? '◆ ' : '') + s.name + (s.isBot ? '' : '') }),
          h('span', { class: 'sb-score mono', text: s.score }),
        ]));
      }
    }
  }

  _updateTraining(d) {
    this.timer.textContent = d.countdown === false ? d.timer.toFixed(1) + 's' : (d.unit === 's' ? d.timer.toFixed(1) + 's' : fmt(d.timer));
    this.roundLbl.textContent = `${d.nome} • ${d.score}${d.unit && typeof d.score === 'number' ? ' ' + d.unit : ''} • recorde ${d.best}${d.free ? ' • livre' : ''}`;
    this.roundLbl.style.display = '';
  }

  _devices(d) {
    if (!d || !d.device) return;
    // Reconstrói a barra de equipamentos conforme o player.
    const idx = d.index;
    // Recebemos apenas o atual; montamos a partir do profile para a lista.
    const devices = this.profile.data.loadout.devices;
    this.deviceBar.innerHTML = '';
    devices.forEach((id, i) => {
      const active = i === idx;
      const dev = DEVICE_BY_ID[id];
      const col = dev ? hexCss(dev.cor) : '#22d3ee';
      const slot = h('div', { class: `dev-slot ${active ? 'active' : ''}`, style: { '--dev': col } }, [
        h('div', { class: 'dev-chip' }),
        h('div', { class: 'dev-key', text: (i + 1) }),
        h('div', { class: 'dev-name', text: short(id) }),
      ]);
      if (active) {
        const s = d.state, dev = d.device;
        if (dev.fireMode === 'utility') {
          const cd = s.cooldownT > 0 ? Math.ceil(s.cooldownT) + 's' : 'Pronto';
          slot.append(h('div', { class: 'dev-ammo', text: cd }));
        } else if (dev.mag) {
          slot.append(h('div', { class: 'dev-ammo mono', text: `${s.reloading ? '↻' : s.ammo}/${dev.mag}` }));
        }
      }
      this.deviceBar.append(slot);
    });
  }

  _countdown(n) {
    if (n > 0) { this.banner.textContent = n; this.banner.className = 'hud-banner count'; }
    else { this.banner.textContent = 'JÁ!'; this.banner.className = 'hud-banner go'; setTimeout(() => this.banner.classList.add('hidden'), 700); }
  }

  _phase(p) {
    if (p.phase === 'playing') this.banner.classList.add('hidden');
  }

  _hit() {
    if (!this.settings.data.crosshair.hitmarker) return;
    this.hitmarker.style.transform = `translate(-50%,-50%) scale(${this.settings.data.crosshair.hitmarkerScale})`;
    this.hitmarker.classList.remove('show'); void this.hitmarker.offsetWidth; this.hitmarker.classList.add('show');
  }

  _pop(v) {
    if (!this.settings.data.crosshair.scorePopups) return;
    if (this.settings.data.access.reduceFlashes) return;
    this.scorePop.textContent = '+' + v;
    this.scorePop.classList.remove('show'); void this.scorePop.offsetWidth; this.scorePop.classList.add('show');
  }

  _seq(d) {
    this.seq.classList.remove('hidden');
    this.seq.innerHTML = '';
    this.seq.append(h('span', { text: 'Próxima: ' }), h('span', { class: 'seq-dot', style: { background: hexCss(d.color) } }));
    clearTimeout(this._seqT); this._seqT = setTimeout(() => this.seq.classList.add('hidden'), 4000);
  }

  _instructions(d) {
    const el = h('div', { class: 'hud-instr' }, [h('div', { class: 'hud-instr-title', text: d.title }), h('div', { class: 'hud-instr-text', text: d.text })]);
    this.root.append(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 400); }, d.ms || 2500);
  }

  _setPrompt(txt) {
    if (!txt) { this.prompt.classList.add('hidden'); return; }
    this.prompt.classList.remove('hidden');
    this.prompt.innerHTML = '';
    this.prompt.append(h('span', { class: 'kbd', text: 'E' }), h('span', { text: ' ' + txt }));
  }
}

function fmt(s) {
  s = Math.max(0, Math.ceil(s));
  const m = Math.floor(s / 60), ss = s % 60;
  return m + ':' + String(ss).padStart(2, '0');
}
function teamRow(name, score, color, leading) {
  return h('div', { class: `sb-team ${leading ? 'lead' : ''}` }, [
    h('span', { class: 'sb-dot', style: { background: color } }),
    h('span', { class: 'sb-name', text: name }),
    h('span', { class: 'sb-score mono', text: score }),
  ]);
}
function short(id) {
  const map = { dev_pulso: 'Pulso', dev_rajada: 'Rajada', dev_facho: 'Facho', dev_orbe: 'Orbe', dev_lanca: 'Lança', dev_escudo: 'Escudo' };
  return map[id] || id;
}
