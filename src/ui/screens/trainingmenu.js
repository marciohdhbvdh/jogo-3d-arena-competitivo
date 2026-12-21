// trainingmenu.js — menu do modo de prática: lista de exercícios com recorde,
// escolha de arena, opção "sem limite de tempo", ajuste rápido de sensibilidade
// e início. Pode ser aberto pelo lobby ou pela tela inicial.
import { h, button, toggle, slider, field } from '../components.js';
import { CHALLENGES } from '../../game/training.js';
import { ARENAS } from '../../data/arenas.js';
import { arenaThumb } from '../uihelpers.js';

export function create(app) {
  let arenaId = 'arena_lab';
  let free = false;

  const list = h('div', { class: 'train-list' });
  const side = h('div', { class: 'train-side panel scroll' });

  const el = h('div', { class: 'overlay screen-pad' }, [
    h('div', { class: 'screen-head' }, [
      button('‹ Voltar', () => app.ui.show(app.trainingReturn || 'title'), { cls: 'btn-ghost' }),
      h('h2', { class: 'h-screen', text: 'Treino' }),
      h('div', { class: 'spacer' }),
    ]),
    h('div', { class: 'train-grid' }, [
      h('div', { class: 'panel scroll' }, [h('div', { class: 'h-section', text: 'Exercícios' }), list]),
      side,
    ]),
  ]);

  function renderList() {
    list.innerHTML = '';
    for (const c of CHALLENGES) {
      const best = app.profile.data.bests[c.id];
      const card = h('div', { class: 'card selectable focusable train-card', tabindex: '0',
        onclick: () => app.startTraining(c.id, { arenaId, freePractice: free }),
        onmouseenter: () => app.audio.play('hover') }, [
        h('div', { class: 'train-ico', text: iconFor(c) }),
        h('div', { class: 'col', style: { flex: '1' } }, [
          h('div', { class: 'train-name', text: c.nome }),
          h('div', { class: 'muted', text: c.desc }),
        ]),
        h('div', { class: 'train-best mono', text: best != null ? (c.unit === 's' ? best.toFixed(1) + 's' : best + ' pts') : '—' }),
      ]);
      list.append(card);
    }
  }

  function renderSide() {
    side.innerHTML = '';
    side.append(h('div', { class: 'h-section', text: 'Arena' }));
    const grid = h('div', { class: 'arena-grid' });
    for (const a of ARENAS) {
      grid.append(h('div', { class: `arena-thumb focusable ${a.id === arenaId ? 'selected' : ''}`, tabindex: '0',
        onclick: () => { app.audio.play('select'); arenaId = a.id; renderSide(); },
        onmouseenter: () => app.audio.play('hover') }, [
        h('img', { src: arenaThumb(a), alt: a.nome, draggable: 'false' }),
        h('div', { class: 'arena-info' }, [h('div', { class: 'arena-name', text: a.nome })]),
      ]));
    }
    side.append(grid);
    side.append(h('div', { class: 'h-section', text: 'Opções', style: { marginTop: '0.8em' } }));
    side.append(field('Sem limite de tempo', toggle(free, v => free = v), 'Só alvos; não grava recorde'));
    side.append(field('Sensibilidade', slider(app.settings.data.camera.sensX, 0.2, 3, 0.05, v => { app.settings.set('camera.sensX', v); app.settings.set('camera.sensY', v); }, v => (+v).toFixed(2))));
    side.append(h('p', { class: 'faint', text: 'Dica: no treino você pode testar todos os equipamentos. R reinicia o exercício.' }));
  }

  function iconFor(c) { return { alvos: '◎', sequencia: '🎨', percurso: '⇶' }[c.tipo] || '◎'; }

  return {
    el,
    onShow(params) { app.trainingReturn = params?.return || app.trainingReturn || 'title'; renderList(); renderSide(); },
  };
}
