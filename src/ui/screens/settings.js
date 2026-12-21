// settings.js — configurações em abas (Gráficos, Áudio, Câmera, Mira,
// Controles, Acessibilidade). Aplica mudanças ao vivo quando possível,
// permite restaurar padrões por categoria e remapear teclas com detecção de
// conflito. Tudo é salvo localmente.
import { h, button, tabbar, toggle, slider, select, segmented, field, confirmModal, toast } from '../components.js';
import { bus } from '../../core/events.js';
import { DEFAULT_BINDS } from '../../core/Settings.js';
import { keyLabel } from '../uihelpers.js';

const BIND_GROUPS = [
  { title: 'Movimentação', binds: [['frente', 'Andar para frente'], ['tras', 'Andar para trás'], ['esquerda', 'Esquerda'], ['direita', 'Direita'], ['pular', 'Pular'], ['correr', 'Correr'], ['deslizar', 'Deslizar']] },
  { title: 'Combate', binds: [['disparar', 'Disparar'], ['habilidade', 'Habilidade'], ['recarregar', 'Recarregar'], ['trocar', 'Trocar equipamento']] },
  { title: 'Equipar', binds: [['item1', 'Equipamento 1'], ['item2', 'Equipamento 2'], ['item3', 'Equipamento 3'], ['pausar', 'Pausar']] },
];

export function create(app) {
  const S = app.settings;
  let active = 'graficos';
  const content = h('div', { class: 'settings-content scroll panel' });

  const tabs = tabbar([
    { id: 'graficos', label: 'Gráficos', icon: '🖥' },
    { id: 'audio', label: 'Áudio', icon: '🔊' },
    { id: 'camera', label: 'Câmera', icon: '🎥' },
    { id: 'mira', label: 'Mira', icon: '✛' },
    { id: 'controles', label: 'Controles', icon: '🎮' },
    { id: 'acess', label: 'Acessibilidade', icon: '♿' },
  ], active, (id) => { active = id; render(); });

  const el = h('div', { class: 'overlay screen-pad' }, [
    h('div', { class: 'screen-head' }, [
      button('‹ Voltar', () => app.ui.show(app.settingsReturn || 'title'), { cls: 'btn-ghost' }),
      h('h2', { class: 'h-screen', text: 'Configurações' }),
      h('div', { class: 'spacer' }),
    ]),
    tabs.el,
    content,
  ]);

  function render() {
    content.innerHTML = '';
    if (active === 'graficos') renderGraphics();
    else if (active === 'audio') renderAudio();
    else if (active === 'camera') renderCamera();
    else if (active === 'mira') renderCrosshair();
    else if (active === 'controles') renderControls();
    else if (active === 'acess') renderAccess();
    content.append(resetRow());
    setTimeout(() => app.ui._resetFocus?.(), 10);
  }

  function resetRow() {
    const cat = { graficos: 'graphics', audio: 'audio', camera: 'camera', mira: 'crosshair', controles: 'controls', acess: 'access' }[active];
    return h('div', { class: 'reset-row' }, [
      button('Restaurar padrões desta aba', async () => {
        if (await confirmModal('Restaurar', 'Restaurar os valores padrão desta categoria?')) {
          S.resetCategory(cat); render(); bus.emit('settings:applied'); toast('Padrões restaurados', 'ok');
        }
      }, { cls: 'btn-ghost' }),
    ]);
  }

  // -------- Gráficos --------
  function renderGraphics() {
    const g = S.data.graphics;
    content.append(
      field('Qualidade', segmented([{ value: 'baixo', label: 'Baixo' }, { value: 'medio', label: 'Médio' }, { value: 'alto', label: 'Alto' }], g.quality, v => { S.set('graphics.quality', v); bus.emit('settings:applied'); }), 'Perfil geral'),
      field('Escala de resolução', slider(g.resScale, 0.6, 1, 0.05, v => { S.set('graphics.resScale', v); bus.emit('settings:applied'); }, v => Math.round(v * 100) + '%')),
      field('Sombras', toggle(g.shadows, v => { S.set('graphics.shadows', v); bus.emit('settings:applied'); })),
      field('Partículas', toggle(g.particles, v => S.set('graphics.particles', v))),
      field('Pós-processamento', toggle(g.postProcessing, v => S.set('graphics.postProcessing', v))),
      field('Limite de FPS', segmented([{ value: 30, label: '30' }, { value: 60, label: '60' }, { value: 0, label: 'Livre' }], g.fpsCap, v => S.set('graphics.fpsCap', +v))),
      field('Mostrar FPS', toggle(g.showFps, v => S.set('graphics.showFps', v))),
      field('Cenário animado no menu', toggle(g.animatedMenu, v => { S.set('graphics.animatedMenu', v); bus.emit('menu:bg', v); })),
      field('Tela cheia', toggle(!!document.fullscreenElement, v => {
        if (v) document.documentElement.requestFullscreen?.().catch(() => toast('O navegador bloqueou a tela cheia', 'warn'));
        else document.exitFullscreen?.();
      }), 'Quando o navegador permitir'),
    );
  }

  // -------- Áudio --------
  function renderAudio() {
    const a = S.data.audio;
    content.append(
      field('Volume geral', slider(a.master, 0, 1, 0.05, v => { S.set('audio.master', v); app.audio.applyVolumes(); }, pct)),
      field('Efeitos', slider(a.sfx, 0, 1, 0.05, v => { S.set('audio.sfx', v); app.audio.applyVolumes(); app.audio.play('select'); }, pct)),
      field('Música', slider(a.music, 0, 1, 0.05, v => { S.set('audio.music', v); app.audio.applyVolumes(); }, pct)),
      field('Silenciar', toggle(a.muted, v => { S.set('audio.muted', v); app.audio.applyVolumes(); })),
    );
  }

  // -------- Câmera --------
  function renderCamera() {
    const c = S.data.camera;
    content.append(
      field('Campo de visão (FOV)', slider(c.fov, 70, 105, 1, v => { S.set('camera.fov', v); bus.emit('camera:fov', v); }, v => v + '°')),
      field('Sensibilidade horizontal', slider(c.sensX, 0.2, 3, 0.05, v => S.set('camera.sensX', v), x2)),
      field('Sensibilidade vertical', slider(c.sensY, 0.2, 3, 0.05, v => S.set('camera.sensY', v), x2)),
      field('Sensibilidade na mira', slider(c.adsSens, 0.3, 1, 0.05, v => S.set('camera.adsSens', v), x2)),
      field('Inverter eixo vertical', toggle(c.invertY, v => S.set('camera.invertY', v))),
      field('Oscilação da câmera', toggle(c.viewBob, v => S.set('camera.viewBob', v))),
      field('Intensidade da oscilação', slider(c.bobAmount, 0, 1.5, 0.1, v => S.set('camera.bobAmount', v), x2)),
      field('Tremor ao aterrissar', toggle(c.landingShake, v => S.set('camera.landingShake', v))),
    );
  }

  // -------- Mira / HUD --------
  function renderCrosshair() {
    const c = S.data.crosshair;
    content.append(
      field('Formato', segmented([{ value: 'dot', label: 'Ponto' }, { value: 'cross', label: 'Cruz' }, { value: 'circle', label: 'Círculo' }, { value: 'tbar', label: 'Barra T' }], c.shape, v => { S.set('crosshair.shape', v); bus.emit('crosshair:changed'); })),
      field('Tamanho', slider(c.size, 2, 30, 1, v => { S.set('crosshair.size', v); bus.emit('crosshair:changed'); })),
      field('Espessura', slider(c.thickness, 1, 6, 1, v => { S.set('crosshair.thickness', v); bus.emit('crosshair:changed'); })),
      field('Espaçamento', slider(c.gap, 0, 20, 1, v => { S.set('crosshair.gap', v); bus.emit('crosshair:changed'); })),
      field('Transparência', slider(c.opacity, 0.1, 1, 0.05, v => { S.set('crosshair.opacity', v); bus.emit('crosshair:changed'); }, pct)),
      field('Cor', colorRow(c.color, v => { S.set('crosshair.color', v); bus.emit('crosshair:changed'); })),
      field('Contorno', toggle(c.outline, v => { S.set('crosshair.outline', v); bus.emit('crosshair:changed'); })),
      field('Ponto central', toggle(c.dotCenter, v => { S.set('crosshair.dotCenter', v); bus.emit('crosshair:changed'); })),
      field('Marcador de acerto', toggle(c.hitmarker, v => S.set('crosshair.hitmarker', v))),
      field('Escala do marcador', slider(c.hitmarkerScale, 0.5, 2, 0.1, v => S.set('crosshair.hitmarkerScale', v), x2)),
      field('Efeitos de pontuação', toggle(c.scorePopups, v => S.set('crosshair.scorePopups', v))),
      crosshairPreview(),
    );
  }

  // -------- Controles --------
  function renderControls() {
    const ctrl = S.data.controls;
    content.append(
      h('div', { class: 'h-section', text: 'Opções' }),
      field('Alternar Correr', toggle(ctrl.toggleSprint, v => S.set('controls.toggleSprint', v)), 'Segurar x alternar'),
      field('Correr automaticamente', toggle(ctrl.autoRun, v => S.set('controls.autoRun', v))),
      field('Zona morta do analógico', slider(ctrl.padDeadzone, 0, 0.4, 0.02, v => S.set('controls.padDeadzone', v), pct)),
      field('Sensibilidade do analógico (câmera)', slider(ctrl.padSensCam, 0.3, 3, 0.1, v => S.set('controls.padSensCam', v), x2)),
      field('Vibração do controle', toggle(ctrl.padVibration, v => S.set('controls.padVibration', v))),
      h('div', { class: 'h-section', text: 'Teclas', style: { marginTop: '0.8em' } }),
      h('p', { class: 'faint', text: 'Clique numa tecla e pressione a nova. Conflitos são avisados.' }),
    );
    for (const grp of BIND_GROUPS) {
      content.append(h('div', { class: 'bind-group-title muted', text: grp.title }));
      for (const [action, label] of grp.binds) content.append(bindRow(action, label));
    }
  }

  function bindRow(action, label) {
    const code = S.data.controls.binds[action];
    const btn = h('button', { class: 'btn btn-ghost bind-btn focusable', text: keyLabel(code) });
    btn.addEventListener('click', () => startListen(action, btn));
    return field(label, btn);
  }

  let _listening = null;
  // Captura global de tecla/mouse enquanto remapeia.
  const onCapKey = (e) => {
    if (!_listening) return;
    e.preventDefault();
    stopListen(e.code);
  };
  const onCapMouse = (e) => {
    if (!_listening) return;
    e.preventDefault();
    stopListen('Mouse' + e.button);
  };
  function startListen(action, btn) {
    if (_listening) _listening.btn.classList.remove('listening');
    _listening = { action, btn };
    btn.classList.add('listening');
    btn.textContent = 'Pressione…';
    app.audio.play('tab');
    addEventListener('keydown', onCapKey, { capture: true, once: true });
    addEventListener('mousedown', onCapMouse, { capture: true, once: true });
  }
  function stopListen(code) {
    if (!_listening) return;
    removeEventListener('keydown', onCapKey, { capture: true });
    removeEventListener('mousedown', onCapMouse, { capture: true });
    const { action, btn } = _listening;
    // Conflito?
    const binds = S.data.controls.binds;
    const conflict = Object.entries(binds).find(([a, c]) => c === code && a !== action);
    if (conflict && code !== 'Escape') {
      toast(`Tecla já usada em "${conflict[0]}"`, 'warn');
      app.audio.play('error');
    } else {
      binds[action] = code;
      S.save();
      app.audio.play('confirm');
    }
    btn.classList.remove('listening');
    btn.textContent = keyLabel(binds[action]);
    _listening = null;
  }

  // -------- Acessibilidade --------
  function renderAccess() {
    const a = S.data.access;
    content.append(
      field('Alto contraste', toggle(a.highContrast, v => S.set('access.highContrast', v))),
      field('Reduzir movimento da interface', toggle(a.reduceMotion, v => S.set('access.reduceMotion', v))),
      field('Reduzir flashes intensos', toggle(a.reduceFlashes, v => S.set('access.reduceFlashes', v))),
      field('Tamanho da interface', slider(a.uiScale, 0.8, 1.3, 0.05, v => S.set('access.uiScale', v), pct)),
      field('Rótulos além da cor', toggle(a.colorBlindTags, v => S.set('access.colorBlindTags', v)), 'Não depender só da cor'),
    );
  }

  // helpers visuais
  function colorRow(value, onChange) {
    const colors = ['#22d3ee', '#a3e635', '#fbbf24', '#fb5a6a', '#c94bdd', '#ffffff'];
    const wrap = h('div', { class: 'row' });
    for (const col of colors) {
      const sw = h('button', {
        class: `swatch focusable ${col === value ? 'selected' : ''}`,
        style: { background: col, color: col },
        onclick: () => {
          onChange(col);
          wrap.querySelectorAll('.swatch').forEach(s => s.classList.remove('selected'));
          sw.classList.add('selected');
          app.audio.play('select');
        },
      });
      wrap.append(sw);
    }
    return wrap;
  }

  function crosshairPreview() {
    const box = h('div', { class: 'crosshair-preview' });
    const draw = () => { box.innerHTML = ''; box.appendChild(buildCrosshair(S.data.crosshair)); };
    draw();
    bus.on('crosshair:changed', draw);
    return h('div', { class: 'field' }, [h('div', { class: 'field-label', text: 'Prévia' }), h('div', { class: 'field-control' }, [box])]);
  }

  return {
    el,
    onShow(params) { app.settingsReturn = params?.return || app.settingsReturn || 'title'; tabs.setActive(active); render(); },
    onHide() { if (_listening) { _listening.btn.classList.remove('listening'); _listening = null; } },
  };
}

const pct = (v) => Math.round(v * 100) + '%';
const x2 = (v) => (+v).toFixed(2);

// Desenha a mira conforme as configurações (usado na prévia e no HUD).
export function buildCrosshair(c) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '64'); svg.setAttribute('height', '64'); svg.setAttribute('viewBox', '-32 -32 64 64');
  svg.style.opacity = c.opacity;
  const col = c.color;
  const addLine = (x1, y1, x2, y2) => {
    const l = document.createElementNS(svg.namespaceURI, 'line');
    l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2);
    l.setAttribute('stroke', col); l.setAttribute('stroke-width', c.thickness);
    if (c.outline) { l.setAttribute('stroke-linecap', 'round'); }
    svg.appendChild(l);
  };
  const g = c.gap, s = c.size;
  if (c.shape === 'cross' || c.shape === 'tbar') {
    addLine(-g - s, 0, -g, 0); addLine(g, 0, g + s, 0);
    addLine(0, -g - s, 0, -g);
    if (c.shape !== 'tbar') addLine(0, g, 0, g + s);
  } else if (c.shape === 'circle') {
    const circ = document.createElementNS(svg.namespaceURI, 'circle');
    circ.setAttribute('r', s); circ.setAttribute('fill', 'none'); circ.setAttribute('stroke', col); circ.setAttribute('stroke-width', c.thickness);
    svg.appendChild(circ);
  }
  if (c.dotCenter || c.shape === 'dot') {
    const dot = document.createElementNS(svg.namespaceURI, 'circle');
    dot.setAttribute('r', Math.max(1, c.thickness * 0.8)); dot.setAttribute('fill', col);
    svg.appendChild(dot);
  }
  if (c.outline) svg.style.filter = 'drop-shadow(0 0 1px rgba(0,0,0,0.9))';
  return svg;
}
