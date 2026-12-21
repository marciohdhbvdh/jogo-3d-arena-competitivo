// pause.js — tela de pausa legível sobre a partida/treino. Continuar, reiniciar,
// ajustes, ajuda de controles e sair para o lobby.
import { h, button, confirmModal } from '../components.js';
import { keyLabel } from '../uihelpers.js';

export function create(app) {
  const body = h('div', { class: 'pause-body panel' });

  const el = h('div', { class: 'overlay pause-screen' }, [
    h('div', { class: 'pause-card panel' }, [
      h('h2', { class: 'h-screen', text: 'Pausado' }),
      body,
    ]),
  ]);

  function render() {
    body.innerHTML = '';
    const isTraining = app.currentSession === 'training';
    body.append(
      button('Continuar', () => app.resume(), { cls: 'btn-primary btn-block', icon: '▶' }),
      button('Reiniciar', () => app.restartSession(), { cls: 'btn-block', icon: '↻' }),
      button('Configurações', () => app.ui.show('settings', { return: 'pause' }), { cls: 'btn-block', icon: '⚙' }),
      button('Ajuda / Controles', () => toggleHelp(), { cls: 'btn-block', icon: '?' }),
      button(isTraining ? 'Sair do treino' : 'Sair para o Lobby', async () => {
        if (await confirmModal('Sair', 'Encerrar e voltar ao lobby?')) app.quitToHub();
      }, { cls: 'btn-ghost btn-block', icon: '⏏' }),
    );
    body.append(helpPanel());
  }

  let helpOpen = false;
  function toggleHelp() { helpOpen = !helpOpen; const p = body.querySelector('.help-panel'); if (p) p.classList.toggle('hidden', !helpOpen); }

  function helpPanel() {
    const b = app.settings.data.controls.binds;
    const rows = [
      ['Mover', `${keyLabel(b.frente)}/${keyLabel(b.esquerda)}/${keyLabel(b.tras)}/${keyLabel(b.direita)}`],
      ['Correr', keyLabel(b.correr)], ['Pular', keyLabel(b.pular)], ['Deslizar', keyLabel(b.deslizar)],
      ['Disparar', 'Mouse Esq'], ['Mira', 'Mouse Dir'], ['Trocar', keyLabel(b.trocar)],
      ['Habilidade', keyLabel(b.habilidade)], ['Recarregar', keyLabel(b.recarregar)],
      ['Equipamentos', '1 / 2 / 3'], ['Pausar', keyLabel(b.pausar)],
    ];
    return h('div', { class: 'help-panel hidden' }, [
      h('div', { class: 'h-section', text: 'Controles' }),
      ...rows.map(([k, v]) => h('div', { class: 'help-row' }, [h('span', { class: 'muted', text: k }), h('span', { class: 'kbd', text: v })])),
      h('p', { class: 'faint', text: 'Também há suporte a controle (Gamepad): analógicos para mover/olhar, A pular, B deslizar, RB disparar, Y recarregar.' }),
    ]);
  }

  return { el, onShow() { render(); } };
}
