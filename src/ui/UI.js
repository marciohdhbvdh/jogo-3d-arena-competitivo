// UI.js — gerenciador de telas (DOM) sobre a renderização 3D. Cuida das
// transições entre telas, navegação por teclado e controle (foco móvel),
// ação de "voltar" (Escape / botão B) e mensagens (toasts).
import { h, toast } from './components.js';
import { bus } from '../core/events.js';

export class UI {
  constructor(audio) {
    this.audio = audio;
    this.root = document.getElementById('ui-root');
    this.screens = new Map();
    this.current = null;
    this.params = null;
    this._bindNav();
  }

  register(name, screen) {
    screen.el.classList.add('screen');
    screen.el.dataset.screen = name;
    this.root.appendChild(screen.el);
    this.screens.set(name, screen);
  }

  show(name, params = {}) {
    const next = this.screens.get(name);
    if (!next) { console.warn('[ui] tela inexistente', name); return; }
    if (this.current === next) { next.onShow?.(params); return; }
    const prev = this.current;
    if (prev) {
      prev.el.classList.remove('active');
      prev.el.classList.add('leaving');
      prev.onHide?.();
      setTimeout(() => prev.el.classList.remove('leaving'), 240);
    }
    this.current = next;
    this.currentName = name;
    this.params = params;
    next.el.classList.add('active');
    next.onShow?.(params);
    // Foca o primeiro elemento após a transição.
    setTimeout(() => this._resetFocus(), 40);
    bus.emit('ui:screen', name);
  }

  hideAll() {
    if (this.current) { this.current.el.classList.remove('active'); this.current.onHide?.(); this.current = null; this.currentName = null; }
    this._clearFocus();
  }

  toast(msg, type, ms) { toast(msg, type, ms); }

  // -------- navegação por foco --------
  _focusables() {
    if (!this.current) return [];
    return [...this.current.el.querySelectorAll('.focusable')].filter(el =>
      el.offsetParent !== null && !el.disabled && !el.closest('.hidden'));
  }
  _resetFocus() {
    this._clearFocus();
    const list = this._focusables();
    if (list.length) this._setFocus(list[0]);
  }
  _clearFocus() { if (this._focused) { this._focused.classList.remove('focus'); this._focused = null; } }
  _setFocus(el) {
    this._clearFocus();
    this._focused = el;
    el.classList.add('focus');
    try { el.focus({ preventScroll: true }); } catch {}
    el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }
  _move(dir) {
    const list = this._focusables();
    if (!list.length) return;
    let idx = list.indexOf(this._focused);
    if (idx < 0) { this._setFocus(list[0]); return; }
    // Navegação espacial simples: usa posição na tela.
    const cur = this._focused.getBoundingClientRect();
    let best = null, bestScore = Infinity;
    for (const el of list) {
      if (el === this._focused) continue;
      const r = el.getBoundingClientRect();
      const dx = (r.left + r.width / 2) - (cur.left + cur.width / 2);
      const dy = (r.top + r.height / 2) - (cur.top + cur.height / 2);
      let ok = false, score = 0;
      if (dir === 'up') { ok = dy < -4; score = Math.abs(dy) + Math.abs(dx) * 2; }
      else if (dir === 'down') { ok = dy > 4; score = Math.abs(dy) + Math.abs(dx) * 2; }
      else if (dir === 'left') { ok = dx < -4; score = Math.abs(dx) + Math.abs(dy) * 2; }
      else if (dir === 'right') { ok = dx > 4; score = Math.abs(dx) + Math.abs(dy) * 2; }
      if (ok && score < bestScore) { bestScore = score; best = el; }
    }
    // Fallback: ordem do DOM.
    if (!best) {
      const d = (dir === 'down' || dir === 'right') ? 1 : -1;
      best = list[(idx + d + list.length) % list.length];
    }
    if (best) { this.audio?.play('hover'); this._setFocus(best); }
  }
  _activate() {
    const el = this._focused;
    if (!el) return;
    if (el.tagName === 'INPUT' && el.type === 'range') return; // sliders usam setas
    el.click();
  }

  _bindNav() {
    bus.on('pad:nav', (dir) => {
      if (!this.current) return;
      if (dir === 'confirm') this._activate();
      else if (dir === 'back' || dir === 'menu') bus.emit('ui:back');
      else if (['up', 'down', 'left', 'right'].includes(dir)) {
        // Slider focado: setas ajustam valor.
        if (this._focused?.type === 'range' && (dir === 'left' || dir === 'right')) {
          this._adjustSlider(dir === 'right' ? 1 : -1);
        } else this._move(dir);
      }
    });

    addEventListener('keydown', (e) => {
      if (!this.current || document.pointerLockElement) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' && document.activeElement.type === 'text') {
        if (e.key === 'Escape') document.activeElement.blur();
        return;
      }
      switch (e.key) {
        case 'ArrowUp': e.preventDefault(); this._move('up'); break;
        case 'ArrowDown': e.preventDefault(); this._move('down'); break;
        case 'ArrowLeft': if (this._focused?.type === 'range') { this._adjustSlider(-1); } else this._move('left'); break;
        case 'ArrowRight': if (this._focused?.type === 'range') { this._adjustSlider(1); } else this._move('right'); break;
        case 'Enter': e.preventDefault(); this._activate(); break;
        case 'Escape': e.preventDefault(); bus.emit('ui:back'); break;
        case 'Tab':
          // Mantém o foco visual sincronizado com o Tab nativo.
          setTimeout(() => { const a = document.activeElement; if (a?.classList.contains('focusable')) this._setFocus(a); }, 0);
          break;
      }
    });
  }

  _adjustSlider(dir) {
    const el = this._focused;
    if (!el || el.type !== 'range') return;
    const step = +el.step || 1;
    el.value = +el.value + dir * step;
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('change'));
  }
}
