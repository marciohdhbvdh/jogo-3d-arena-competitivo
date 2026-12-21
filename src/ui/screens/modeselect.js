// modeselect.js — seleção de modo + opções (arena, duração, rodadas,
// dificuldade) antes de iniciar a partida.
import { h, button, segmented, select, confirmModal } from '../components.js';
import { MODES } from '../../data/modes.js';
import { ARENAS } from '../../data/arenas.js';
import { DIFFICULTIES } from '../../data/modes.js';
import { arenaThumb } from '../uihelpers.js';

export function create(app) {
  let state = { modeId: 'modo_duelo', arenaId: 'arena_nucleo', duration: 70, rounds: 3, difficulty: 'normal' };

  const modeCards = h('div', { class: 'mode-cards' });
  const optionsPanel = h('div', { class: 'options-panel panel scroll' });

  const header = h('div', { class: 'screen-head' }, [
    button('‹ Voltar', () => app.ui.show('title'), { cls: 'btn-ghost' }),
    h('h2', { class: 'h-screen', text: 'Escolher Modo' }),
    h('div', { class: 'spacer' }),
  ]);

  const el = h('div', { class: 'overlay screen-pad' }, [
    header,
    h('div', { class: 'modeselect-grid' }, [
      h('div', {}, [h('div', { class: 'h-section', text: 'Modos' }), modeCards]),
      optionsPanel,
    ]),
  ]);

  function renderModes() {
    modeCards.innerHTML = '';
    for (const m of MODES) {
      const card = h('div', {
        class: `card selectable mode-card ${m.id === state.modeId ? 'selected' : ''}`,
        tabindex: '0', onclick: () => { app.audio.play('select'); state.modeId = m.id; applyModeDefaults(m); renderModes(); renderOptions(); },
        onmouseenter: () => app.audio.play('hover'),
      }, [
        h('div', { class: 'mode-ico', text: m.icon }),
        h('div', {}, [
          h('div', { class: 'mode-name', text: m.nome }),
          h('div', { class: 'mode-obj muted', text: m.objetivo }),
        ]),
      ]);
      card.classList.add('focusable');
      modeCards.appendChild(card);
    }
  }

  function applyModeDefaults(m) {
    state.duration = m.duracaoPadrao || 90;
    state.rounds = m.roundsPadrao || 1;
  }

  function renderOptions() {
    const m = MODES.find(x => x.id === state.modeId);
    optionsPanel.innerHTML = '';
    optionsPanel.append(
      h('div', { class: 'h-section', text: m.nome }),
      h('p', { class: 'muted', text: m.regras, style: { marginBottom: '0.8em', lineHeight: '1.5' } }),
    );

    // Arena.
    if (m.opts.arena) {
      optionsPanel.append(h('div', { class: 'h-section', text: 'Arena' }));
      const grid = h('div', { class: 'arena-grid' });
      for (const a of ARENAS) {
        const thumb = h('div', {
          class: `arena-thumb focusable ${a.id === state.arenaId ? 'selected' : ''}`,
          tabindex: '0',
          onclick: () => { app.audio.play('select'); state.arenaId = a.id; renderOptions(); },
          onmouseenter: () => app.audio.play('hover'),
        }, [
          h('img', { src: arenaThumb(a), alt: a.nome, draggable: 'false' }),
          h('div', { class: 'arena-info' }, [
            h('div', { class: 'arena-name', text: a.nome }),
            h('div', { class: 'arena-desc muted', text: a.estilo }),
          ]),
        ]);
        grid.appendChild(thumb);
      }
      optionsPanel.append(grid);
      const aDef = ARENAS.find(x => x.id === state.arenaId);
      optionsPanel.append(h('p', { class: 'faint', text: aDef.descricao, style: { margin: '0.3em 0 0.8em' } }));
    }

    // Duração.
    if (m.opts.duration) {
      optionsPanel.append(h('div', { class: 'field' }, [
        h('div', { class: 'field-label', text: 'Duração' }),
        h('div', { class: 'field-control' }, [segmented(
          [{ value: 60, label: '60s' }, { value: 90, label: '90s' }, { value: 120, label: '120s' }, { value: 180, label: '180s' }],
          state.duration, v => state.duration = +v)]),
      ]));
    }
    // Rodadas.
    if (m.opts.rounds) {
      optionsPanel.append(h('div', { class: 'field' }, [
        h('div', { class: 'field-label', text: 'Rodadas' }),
        h('div', { class: 'field-control' }, [segmented(
          [{ value: 1, label: '1' }, { value: 3, label: '3' }, { value: 5, label: '5' }],
          state.rounds, v => state.rounds = +v)]),
      ]));
    }
    // Dificuldade.
    if (m.opts.difficulty) {
      optionsPanel.append(h('div', { class: 'field' }, [
        h('div', { class: 'field-label', text: 'Dificuldade' }),
        h('div', { class: 'field-control' }, [segmented(
          DIFFICULTIES.map(d => ({ value: d.id, label: d.nome })),
          state.difficulty, v => state.difficulty = v)]),
      ]));
    }

    optionsPanel.append(h('div', { class: 'options-foot' }, [
      button('Iniciar ' + m.icon, () => app.startMatch({ ...state }), { cls: 'btn-primary btn-lg btn-block', icon: '▶' }),
    ]));
  }

  return {
    el,
    onShow() { renderModes(); renderOptions(); },
  };
}
