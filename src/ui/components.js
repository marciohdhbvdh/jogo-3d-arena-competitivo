// components.js — componentes reutilizáveis de interface (DOM). Botões, abas,
// toggles, sliders, selects, cards, swatches, modais e toasts. Todos marcam
// elementos focáveis para navegação por teclado/controle (classe .focusable).
import { bus } from '../core/events.js';

let _audio = null;
export function setUiAudio(a) { _audio = a; }
function sfx(n) { _audio?.play(n); }

// Criador de elementos enxuto.
export function h(tag, props = {}, children = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.assign(e.dataset, v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of [].concat(children)) {
    if (c == null || c === false) continue;
    e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return e;
}

export function button(label, onClick, { cls = '', icon = null, focus = true, disabled = false, title = '' } = {}) {
  const b = h('button', {
    class: `btn ${cls} ${focus ? 'focusable' : ''}`.trim(),
    title,
    onclick: (e) => { if (b.disabled) return; sfx('confirm'); onClick?.(e); },
    onmouseenter: () => { if (!b.disabled) sfx('hover'); },
  }, [icon ? h('span', { class: 'ico', text: icon }) : null, h('span', { text: label })]);
  if (disabled) b.disabled = true;
  return b;
}

export function iconButton(icon, onClick, opts = {}) {
  return button('', onClick, { ...opts, cls: `btn-icon ${opts.cls || ''}`, icon });
}

// Barra de abas; onChange(id). Retorna {el, setActive}.
export function tabbar(tabs, active, onChange) {
  const els = new Map();
  const el = h('div', { class: 'tabs', role: 'tablist' },
    tabs.map(t => {
      const b = h('button', {
        class: `tab focusable ${t.id === active ? 'active' : ''}`,
        role: 'tab',
        onclick: () => { sfx('tab'); setActive(t.id); onChange(t.id); },
        onmouseenter: () => sfx('hover'),
      }, [t.icon ? h('span', { text: t.icon }) : null, h('span', { text: t.label })]);
      els.set(t.id, b);
      return b;
    }));
  function setActive(id) { for (const [k, b] of els) b.classList.toggle('active', k === id); }
  return { el, setActive };
}

export function toggle(checked, onChange) {
  const t = h('div', {
    class: 'toggle focusable', role: 'switch', tabindex: '0',
    'aria-checked': checked ? 'true' : 'false',
    onclick: () => flip(),
    onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } },
  });
  function flip() {
    const v = t.getAttribute('aria-checked') !== 'true';
    t.setAttribute('aria-checked', v ? 'true' : 'false');
    sfx('select'); onChange(v);
  }
  t._set = (v) => t.setAttribute('aria-checked', v ? 'true' : 'false');
  return t;
}

export function slider(value, min, max, step, onChange, fmt = (v) => v) {
  const out = h('span', { class: 'slider-val', text: fmt(value) });
  const inp = h('input', {
    type: 'range', class: 'focusable', min, max, step, value,
    oninput: () => { out.textContent = fmt(+inp.value); onChange(+inp.value); },
    onchange: () => sfx('select'),
  });
  const wrap = h('div', { class: 'slider-wrap' }, [inp, out]);
  wrap._set = (v) => { inp.value = v; out.textContent = fmt(+v); };
  return wrap;
}

export function select(options, value, onChange) {
  const sel = h('select', {
    class: 'ui-select focusable',
    onchange: () => { sfx('select'); onChange(sel.value); },
  }, options.map(o => h('option', { value: o.value, text: o.label, selected: o.value === value })));
  const wrap = h('div', { class: 'select' }, [sel]);
  wrap._set = (v) => { sel.value = v; };
  return wrap;
}

export function segmented(options, value, onChange) {
  const btns = new Map();
  const el = h('div', { class: 'segmented' }, options.map(o => {
    const b = h('button', { class: `focusable ${o.value === value ? 'active' : ''}`, text: o.label,
      onclick: () => { sfx('tab'); set(o.value); onChange(o.value); } });
    btns.set(o.value, b); return b;
  }));
  function set(v) { for (const [k, b] of btns) b.classList.toggle('active', k === v); }
  el._set = set;
  return el;
}

export function swatches(colors, value, onChange) {
  const els = new Map();
  const el = h('div', { class: 'swatches' }, colors.map((c, i) => {
    const css = '#' + c.toString(16).padStart(6, '0');
    const s = h('button', {
      class: `swatch focusable ${i === value ? 'selected' : ''}`,
      style: { background: css, color: css },
      onclick: () => { sfx('select'); set(i); onChange(i); },
    });
    els.set(i, s); return s;
  }));
  function set(i) { for (const [k, s] of els) s.classList.toggle('selected', k === i); }
  el._set = set;
  return el;
}

// Linha de configuração: rótulo + controle.
export function field(label, control, hint = '') {
  return h('div', { class: 'field' }, [
    h('div', { class: 'field-label' }, [h('span', { text: label }), hint ? h('span', { class: 'hint', text: hint }) : null]),
    h('div', { class: 'field-control' }, [control]),
  ]);
}

// Modal de confirmação. Retorna Promise<boolean>.
export function confirmModal(title, message, { confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false } = {}) {
  return new Promise((resolve) => {
    const close = (v) => { scrim.remove(); resolve(v); };
    const scrim = h('div', { class: 'modal-scrim', onclick: (e) => { if (e.target === scrim) close(false); } }, [
      h('div', { class: 'panel modal' }, [
        h('h3', { text: title }),
        h('p', { text: message }),
        h('div', { class: 'modal-actions' }, [
          button(cancelLabel, () => close(false), { cls: 'btn-ghost' }),
          button(confirmLabel, () => close(true), { cls: danger ? 'btn-danger' : 'btn-accent' }),
        ]),
      ]),
    ]);
    document.getElementById('ui-root').appendChild(scrim);
    scrim.querySelector('.btn-accent, .btn-danger')?.focus();
  });
}

let _toastWrap = null;
export function toast(msg, type = '', ms = 2200) {
  if (!_toastWrap) { _toastWrap = h('div', { id: 'toasts' }); document.body.appendChild(_toastWrap); }
  const t = h('div', { class: `toast ${type}`, text: msg });
  _toastWrap.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, ms);
}

export function emptyState(msg, icon = '◍') {
  return h('div', { class: 'empty-state' }, [h('div', { style: { fontSize: '2.4em', opacity: 0.5 }, text: icon }), h('div', { text: msg })]);
}

export function sectionTitle(text) { return h('div', { class: 'h-section', text, style: { marginBottom: '0.4em' } }); }
