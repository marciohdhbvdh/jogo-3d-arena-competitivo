// title.js — tela inicial. Nome do projeto em destaque, ação de jogar fácil de
// achar, acessos a perfil/inventário/treino/configurações, versão discreta.
import { h, button, toast } from '../components.js';
import { bus } from '../../core/events.js';

export function create(app) {
  const logo = h('div', { class: 'brand' }, [
    h('div', { class: 'brand-mark', html: markSvg() }),
    h('div', { class: 'brand-text' }, [
      h('div', { class: 'brand-name', text: 'PULSAR' }),
      h('div', { class: 'brand-tag', text: 'ARENA DE LUZ' }),
    ]),
  ]);

  const play = button('JOGAR', () => app.ui.show('modeselect'), { cls: 'btn-primary btn-lg play-btn', icon: '▶' });
  const hub = button('Entrar no Lobby 3D', () => app.enterHub(), { cls: 'btn-accent', icon: '◎' });

  const nav = h('div', { class: 'bottom-nav' }, [
    navItem('🎒', 'Mochila', () => app.ui.show('inventory')),
    navItem('◎', 'Treino', () => app.ui.show('training')),
    navItem('👤', 'Perfil', () => app.ui.show('profile')),
    navItem('⚙', 'Ajustes', () => app.ui.show('settings')),
  ]);

  const sparks = h('span', { class: 'mono', text: '0' });
  const topbar = h('div', { class: 'topbar' }, [
    h('div', { class: 'pill', html: `✦ <span id="t-sparks"></span>` }),
    h('div', { class: 'spacer' }),
    h('div', { class: 'pill faint', text: 'Local • Sem conexão necessária' }),
  ]);

  const menuToggleHint = h('button', {
    class: 'bg-toggle focusable', title: 'Ligar/desligar cenário animado do menu',
    onclick: () => {
      const v = !app.settings.get('graphics.animatedMenu');
      app.settings.set('graphics.animatedMenu', v);
      toast(v ? 'Cenário do menu ligado' : 'Cenário do menu desligado', 'ok');
      bus.emit('menu:bg', v);
    },
  }, [h('span', { text: '🎞' })]);

  const el = h('div', { class: 'overlay title-screen' }, [
    topbar,
    h('div', { class: 'title-center' }, [
      logo,
      h('div', { class: 'title-actions' }, [play, hub]),
      h('div', { class: 'title-hint muted', text: 'Dica: no Lobby 3D, caminhe até uma estação e pressione E.' }),
    ]),
    nav,
    h('div', { class: 'version' }, [menuToggleHint, h('span', { text: 'v' + app.version })]),
  ]);

  return {
    el,
    onShow() {
      el.querySelector('#t-sparks').textContent = app.profile.data.sparks;
      el.querySelector('.brand-sub')?.remove();
    },
  };

  function navItem(icon, label, onClick) {
    return h('button', { class: 'nav-item focusable', onclick: () => { app.audio.play('confirm'); onClick(); }, onmouseenter: () => app.audio.play('hover') }, [
      h('span', { class: 'nav-ico', text: icon }),
      h('span', { class: 'nav-label', text: label }),
    ]);
  }
}

function markSvg() {
  return `<svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true">
    <circle cx="32" cy="32" r="10" fill="#22d3ee"/>
    <circle cx="32" cy="32" r="19" fill="none" stroke="#c94bdd" stroke-width="3"/>
    <circle cx="32" cy="32" r="27" fill="none" stroke="#22d3ee" stroke-width="2" stroke-dasharray="6 8" opacity="0.7"/>
  </svg>`;
}
