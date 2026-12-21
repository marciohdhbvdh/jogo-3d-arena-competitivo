// inventory.js — "Mochila": personagem, equipamentos, skins, rastros, escudos
// e acessórios. Grade de cartões com raridade/cadeado, prévia 3D central
// giratória, descrição e ações (equipar/favoritar). Salva entre sessões.
import { h, button, tabbar, toast, emptyState } from '../components.js';
import { DEVICES, DEVICE_BY_ID } from '../../data/devices.js';
import { COSMETICS, COSMETIC_BY_ID } from '../../data/cosmetics.js';
import { CHARACTERS, CHAR_BY_ID } from '../../data/characters.js';
import { rarityInfo } from '../uihelpers.js';
import { deviceModel, characterModel, trailModel, shieldModel, accessoryModel } from '../previewModels.js';

export function create(app) {
  const P = app.profile;
  let active = 'personagem';
  let sel = null; // item selecionado atual
  let search = '';

  const grid = h('div', { class: 'inv-grid scroll' });
  const previewBox = h('div', { class: 'inv-preview' });
  const details = h('div', { class: 'inv-details' });
  const searchBox = h('input', { type: 'text', class: 'ui-input focusable', placeholder: 'Buscar…', style: { display: 'none', marginBottom: '0.5em' },
    oninput: () => { search = searchBox.value.toLowerCase(); renderGrid(); } });

  const tabs = tabbar([
    { id: 'personagem', label: 'Personagem', icon: '👤' },
    { id: 'equip', label: 'Equipamentos', icon: '✦' },
    { id: 'skin', label: 'Skins', icon: '🎨' },
    { id: 'trail', label: 'Rastros', icon: '✧' },
    { id: 'shield', label: 'Escudos', icon: '🛡' },
    { id: 'accessory', label: 'Acessórios', icon: '★' },
  ], active, (id) => { active = id; sel = null; search = ''; searchBox.value = ''; render(); });

  const el = h('div', { class: 'overlay screen-pad' }, [
    h('div', { class: 'screen-head' }, [
      button('‹ Voltar', () => app.ui.show('title'), { cls: 'btn-ghost' }),
      h('h2', { class: 'h-screen', text: 'Mochila' }),
      h('div', { class: 'spacer' }),
      h('div', { class: 'pill', html: '✦ ' + P.data.sparks }),
    ]),
    tabs.el,
    h('div', { class: 'inv-layout' }, [
      h('div', { class: 'inv-left panel' }, [searchBox, grid]),
      h('div', { class: 'inv-center panel' }, [previewBox]),
      h('div', { class: 'inv-right panel scroll' }, [details]),
    ]),
  ]);

  function render() {
    tabs.setActive(active);
    searchBox.style.display = (active === 'skin') ? 'block' : 'none';
    renderGrid();
  }

  function items() {
    if (active === 'personagem') return CHARACTERS.map(c => ({ id: c.id, nome: c.nome, rarity: c.rarity, kind: 'char', ref: c }));
    if (active === 'equip') return DEVICES.map(d => ({ id: d.id, nome: d.nome, rarity: d.rarity, kind: 'device', ref: d }));
    const type = active; // skin|trail|shield|accessory
    return COSMETICS.filter(c => c.tipo === type)
      .filter(c => !search || c.nome.toLowerCase().includes(search))
      .map(c => ({ id: c.id, nome: c.nome, rarity: c.rarity, kind: type, ref: c }));
  }

  function renderGrid() {
    const list = items();
    grid.innerHTML = '';
    if (!list.length) { grid.append(emptyState('Nenhum item nesta categoria.')); return; }
    if (!sel) sel = list[0];
    for (const it of list) {
      const unlocked = isUnlocked(it);
      const equipped = isEquipped(it);
      const rar = rarityInfo(it.rarity);
      const card = h('div', {
        class: `inv-card focusable ${sel?.id === it.id ? 'selected' : ''} ${!unlocked ? 'locked' : ''}`,
        tabindex: '0',
        style: { '--rar': rar.css },
        onclick: () => { app.audio.play('select'); sel = it; renderGrid(); renderPreview(); renderDetails(); },
        onmouseenter: () => app.audio.play('hover'),
      }, [
        h('div', { class: 'inv-card-ico', style: { color: '#' + (it.ref.cor || rar.cor).toString(16).padStart(6, '0') }, text: iconFor(it) }),
        h('div', { class: 'inv-card-name', text: it.nome }),
        h('div', { class: 'rar-chip', style: { background: rar.css }, text: rar.nome }),
        !unlocked ? h('div', { class: 'lock', text: '🔒' }) : null,
        equipped ? h('div', { class: 'equipped-chip', text: '✓' }) : null,
        P.isFavorite(it.id) ? h('div', { class: 'fav-chip', text: '♥' }) : null,
      ]);
      grid.append(card);
    }
    renderPreview(); renderDetails();
  }

  function renderPreview() {
    if (!app.preview || app.preview.failed) { previewBox.textContent = 'Prévia 3D indisponível'; return; }
    if (previewBox._mounted !== app.preview) { previewBox.innerHTML = ''; app.preview.mount(previewBox); previewBox._mounted = app.preview; }
    const it = sel; if (!it) return;
    let model = null;
    if (it.kind === 'char') model = characterModel(it.id, P.data.loadout.character === it.id ? P.data.loadout.charColor : 0, P.data.loadout.accessory);
    else if (it.kind === 'device') model = deviceModel(it.ref, P.data.loadout.skins[it.id]);
    else if (it.kind === 'skin') model = deviceModel(DEVICE_BY_ID[it.ref.deviceId], it.id);
    else if (it.kind === 'trail') model = trailModel(it.ref);
    else if (it.kind === 'shield') model = shieldModel(it.ref);
    else if (it.kind === 'accessory') model = accessoryModel(it.ref);
    app.preview.setModel(model);
    // Cor de acento: cor do item quando houver, senão a da raridade.
    const rar = rarityInfo(it.rarity);
    const accent = (it.ref && it.ref.cor) ? it.ref.cor : rar.cor;
    app.preview.setAccent && app.preview.setAccent(accent);
    previewBox.style.setProperty('--rar', rar.css);
  }

  function renderDetails() {
    const it = sel; details.innerHTML = '';
    if (!it) return;
    const unlocked = isUnlocked(it);
    const rar = rarityInfo(it.rarity);
    details.append(
      h('div', { class: 'det-name', text: it.nome }),
      h('div', { class: 'rar-line', style: { color: rar.css }, text: '◆ ' + rar.nome + categoriaLabel(it) }),
      h('p', { class: 'det-desc muted', text: it.ref.descricao || '' }),
    );
    if (!unlocked) {
      details.append(h('div', { class: 'unlock-note warn-box' }, ['🔒 Bloqueado — ', it.ref.unlock || 'Desbloqueável por desafios locais.']));
    }

    // Ações específicas por categoria.
    if (it.kind === 'char') {
      const char = it.ref;
      const colorsWrap = h('div', { class: 'swatches', style: { margin: '0.6em 0' } });
      char.cores.forEach((col, i) => {
        const chosen = P.data.loadout.character === it.id && P.data.loadout.charColor === i;
        const sw = h('button', { class: `swatch focusable ${chosen ? 'selected' : ''}`, style: { background: '#' + col.toString(16).padStart(6, '0'), color: '#' + col.toString(16).padStart(6, '0') },
          onclick: () => { P.equip('character', it.id); P.equip('charColor', i); app.audio.play('confirm'); renderGrid(); renderPreview(); renderDetails(); } });
        colorsWrap.append(sw);
      });
      details.append(h('div', { class: 'h-section', text: 'Cores' }), colorsWrap);
      details.append(equipButton(it, () => { P.equip('character', it.id); }));
    } else if (it.kind === 'device') {
      details.append(deviceStats(it.ref));
      details.append(loadoutControls(it));
    } else if (it.kind === 'skin') {
      const dev = DEVICE_BY_ID[it.ref.deviceId];
      details.append(h('p', { class: 'faint', text: 'Para: ' + dev.nome }));
      details.append(equipButton(it, () => { P.equipSkin(it.ref.deviceId, it.id); }, unlocked));
    } else if (it.kind === 'trail') {
      details.append(equipButton(it, () => P.equip('trail', it.id), unlocked));
    } else if (it.kind === 'shield') {
      details.append(equipButton(it, () => P.equip('shield', it.id), unlocked));
    } else if (it.kind === 'accessory') {
      details.append(accessoryControls(it, unlocked));
    }

    // Favoritar.
    details.append(h('div', { class: 'row', style: { marginTop: '0.8em' } }, [
      button(P.isFavorite(it.id) ? '♥ Favoritado' : '♡ Favoritar', () => { P.toggleFavorite(it.id); app.audio.play('select'); renderGrid(); renderDetails(); }, { cls: 'btn-ghost' }),
    ]));
  }

  function equipButton(it, doEquip, unlocked = true) {
    if (!unlocked) return button('Bloqueado', () => app.audio.play('error'), { cls: 'btn-ghost', disabled: true });
    const equipped = isEquipped(it);
    return button(equipped ? '✓ Equipado' : 'Equipar', () => {
      doEquip(); app.audio.play('confirm'); toast('Equipado: ' + it.nome, 'ok'); renderGrid(); renderPreview(); renderDetails();
    }, { cls: equipped ? 'btn-ghost' : 'btn-accent', disabled: equipped });
  }

  function loadoutControls(it) {
    const slots = P.data.loadout.devices;
    const inLoadout = slots.includes(it.id);
    const unlocked = P.isUnlocked(it.id);
    const wrap = h('div', { class: 'col', style: { gap: '0.5em' } });
    wrap.append(h('div', { class: 'faint', text: `Carregados: ${slots.length}/3` }));
    if (!unlocked) { wrap.append(button('Bloqueado', () => app.audio.play('error'), { cls: 'btn-ghost', disabled: true })); return wrap; }
    if (inLoadout) {
      wrap.append(button('Remover do loadout', () => {
        if (slots.length <= 1) { toast('Mantenha ao menos 1 equipamento', 'warn'); return; }
        P.equip('devices', slots.filter(x => x !== it.id)); app.audio.play('back'); renderGrid(); renderDetails();
      }, { cls: 'btn-ghost' }));
    } else {
      wrap.append(button('Adicionar ao loadout', () => {
        if (slots.length >= 3) { toast('Loadout cheio (3). Remova um antes.', 'warn'); app.audio.play('error'); return; }
        P.equip('devices', [...slots, it.id]); app.audio.play('confirm'); toast('Adicionado', 'ok'); renderGrid(); renderDetails();
      }, { cls: 'btn-accent' }));
    }
    return wrap;
  }

  function accessoryControls(it, unlocked) {
    const wrap = h('div', { class: 'col', style: { gap: '0.5em' } });
    if (!unlocked) { wrap.append(button('Bloqueado', () => {}, { cls: 'btn-ghost', disabled: true })); return wrap; }
    const equipped = P.data.loadout.accessory === it.id;
    wrap.append(button(equipped ? 'Remover' : 'Equipar', () => {
      P.equip('accessory', equipped ? null : it.id); app.audio.play('confirm'); renderGrid(); renderPreview(); renderDetails();
    }, { cls: equipped ? 'btn-ghost' : 'btn-accent' }));
    return wrap;
  }

  function deviceStats(d) {
    const row = (k, v) => h('div', { class: 'stat-row' }, [h('span', { class: 'muted', text: k }), h('span', { class: 'mono', text: v })]);
    const box = h('div', { class: 'stat-box' });
    if (d.fireMode !== 'utility') {
      box.append(row('Marcação', d.tagValue + ' pt'));
      box.append(row('Alcance', d.range + ' u'));
      if (d.mag) box.append(row('Carga', d.mag));
      box.append(row('Modo', { single: 'Único', burst: 'Rajada', auto: 'Contínuo', lob: 'Arco', charge: 'Precisão' }[d.fireMode] || d.fireMode));
    } else {
      box.append(row('Tipo', 'Utilidade'));
      box.append(row('Recarga', d.cooldown + 's'));
      box.append(row('Duração', d.duration + 's'));
    }
    return box;
  }

  function isUnlocked(it) { return P.isUnlocked(it.id); }
  function isEquipped(it) {
    const lo = P.data.loadout;
    if (it.kind === 'char') return lo.character === it.id;
    if (it.kind === 'device') return lo.devices.includes(it.id);
    if (it.kind === 'skin') return lo.skins[it.ref.deviceId] === it.id;
    if (it.kind === 'trail') return lo.trail === it.id;
    if (it.kind === 'shield') return lo.shield === it.id;
    if (it.kind === 'accessory') return lo.accessory === it.id;
    return false;
  }
  function categoriaLabel(it) {
    if (it.kind === 'device') return ' • Equipamento';
    if (it.kind === 'char') return ' • Personagem';
    return '';
  }
  function iconFor(it) {
    if (it.kind === 'char') return '◆';
    if (it.kind === 'device') return { pistol: '⌁', rifle: '≣', smg: '⋮', launcher: '◉', lance: '➤', shield: '🛡' }[it.ref.model] || '✦';
    return { skin: '🎨', trail: '✧', shield: '🛡', accessory: '★' }[it.kind] || '✦';
  }

  return {
    el,
    onShow() { render(); },
    onHide() { if (app.preview && previewBox._mounted) { app.preview.unmount(); previewBox._mounted = null; } },
  };
}
