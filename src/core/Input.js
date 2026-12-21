// Input.js — teclado + mouse + Gamepad API. Mapeia acoes configuraveis para
// teclas/botoes, fornece estados continuos e de borda (justPressed), gerencia
// captura/liberacao do cursor (pointer lock) e limpa teclas ao perder foco.
import { bus } from './events.js';

const PAD_BUTTON_ACTIONS = {
  // Mapeamento padrao de botoes do gamepad (layout "standard").
  0: 'pular',       // A / cruz
  1: 'deslizar',    // B / circulo
  2: 'habilidade',  // X / quadrado
  3: 'recarregar',  // Y / triangulo
  4: 'trocar',      // LB
  5: 'disparar',    // RB
  7: 'disparar',    // RT (como botao)
  6: 'correr',      // LT
  8: 'pausar',      // select/share
  9: 'pausar',      // start/options
};

export class Input {
  constructor(settings, canvas) {
    this.settings = settings;
    this.canvas = canvas;
    this.codes = new Set();           // codigos de tecla pressionados
    this.mouseButtons = new Set();    // botoes de mouse: 'Mouse0'...
    this.mouseDX = 0; this.mouseDY = 0;
    this.wheel = 0;
    this.locked = false;
    this.lastDevice = 'keyboard';     // keyboard | gamepad
    this.padIndex = null;

    this._prevActive = new Set();     // para bordas
    this._active = new Set();
    this._padPrev = [];
    this.moveVec = { x: 0, y: 0 };    // de teclado ou analogico esquerdo
    this.lookVec = { x: 0, y: 0 };    // do analogico direito (por frame)
    this.enabled = true;

    this._bind();
  }

  _bind() {
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      // Evita rolagem com Espaco/setas durante o jogo.
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && this.locked) e.preventDefault();
      this.codes.add(e.code);
      this.lastDevice = 'keyboard';
    });
    addEventListener('keyup', (e) => this.codes.delete(e.code));

    this.canvas.addEventListener('mousedown', (e) => {
      this.mouseButtons.add('Mouse' + e.button);
      this.lastDevice = 'keyboard';
    });
    addEventListener('mouseup', (e) => this.mouseButtons.delete('Mouse' + e.button));
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    addEventListener('mousemove', (e) => {
      if (this.locked) { this.mouseDX += e.movementX || 0; this.mouseDY += e.movementY || 0; }
    });
    addEventListener('wheel', (e) => { if (this.locked) this.wheel += Math.sign(e.deltaY); }, { passive: true });

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      bus.emit('input:lockchange', this.locked);
    });

    // Limpa teclas ao perder foco (evita "tecla presa").
    addEventListener('blur', () => this.clearHeld());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clearHeld(); });

    addEventListener('gamepadconnected', (e) => {
      this.padIndex = e.gamepad.index;
      bus.emit('input:gamepad', { connected: true, id: e.gamepad.id });
    });
    addEventListener('gamepaddisconnected', (e) => {
      if (this.padIndex === e.gamepad.index) this.padIndex = null;
      bus.emit('input:gamepad', { connected: false });
    });
  }

  clearHeld() {
    this.codes.clear();
    this.mouseButtons.clear();
    this._active.clear();
    this.moveVec.x = this.moveVec.y = 0;
  }

  requestLock() { if (!this.locked) this.canvas.requestPointerLock?.(); }
  releaseLock() { if (this.locked) document.exitPointerLock?.(); }

  _codeFor(action) { return this.settings.data.controls.binds[action]; }

  _rawDown(code) {
    if (!code) return false;
    if (code.startsWith('Mouse')) return this.mouseButtons.has(code);
    return this.codes.has(code);
  }

  // Atualiza estados por frame (ler no inicio do loop).
  update() {
    this._prevActive = this._active;
    this._active = new Set();
    this.lookVec.x = 0; this.lookVec.y = 0;

    const binds = this.settings.data.controls.binds;
    for (const action of Object.keys(binds)) {
      if (this._rawDown(binds[action])) this._active.add(action);
    }

    // Vetor de movimento por teclado.
    let mx = 0, my = 0;
    if (this.isDown('frente')) my -= 1;
    if (this.isDown('tras')) my += 1;
    if (this.isDown('esquerda')) mx -= 1;
    if (this.isDown('direita')) mx += 1;

    // Gamepad.
    this._pollGamepad();
    if (this._padMove) {
      if (Math.abs(this._padMove.x) > 0.01 || Math.abs(this._padMove.y) > 0.01) {
        mx = this._padMove.x; my = this._padMove.y;
      }
    }
    // Normaliza para evitar vantagem na diagonal.
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    this.moveVec.x = mx; this.moveVec.y = my;
  }

  _pollGamepad() {
    this._padMove = null;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let pad = null;
    if (this.padIndex != null && pads[this.padIndex]) pad = pads[this.padIndex];
    else { for (const p of pads) if (p) { pad = p; this.padIndex = p.index; break; } }
    if (!pad) { this._padPrev = []; return; }

    const dz = this.settings.data.controls.padDeadzone;
    const applyDz = (v) => (Math.abs(v) < dz ? 0 : (v - Math.sign(v) * dz) / (1 - dz));

    const lx = applyDz(pad.axes[0] || 0), ly = applyDz(pad.axes[1] || 0);
    const rx = applyDz(pad.axes[2] || 0), ry = applyDz(pad.axes[3] || 0);
    if (lx || ly) { this._padMove = { x: lx, y: ly }; this.lastDevice = 'gamepad'; }

    const camSens = this.settings.data.controls.padSensCam;
    if (rx || ry) {
      this.lookVec.x = rx * camSens; this.lookVec.y = ry * camSens;
      this.lastDevice = 'gamepad';
    }

    // Botoes -> acoes (com bordas).
    for (let i = 0; i < pad.buttons.length; i++) {
      const pressed = pad.buttons[i].pressed || pad.buttons[i].value > 0.5;
      const action = PAD_BUTTON_ACTIONS[i];
      if (pressed) { this.lastDevice = 'gamepad'; if (action) this._active.add(action); }
      // Navegacao de menus via d-pad / sticks emite eventos.
      if (pressed && !this._padPrev[i]) this._emitPadNav(i, pad);
    }
    this._padPrev = pad.buttons.map(b => b.pressed || b.value > 0.5);
    // D-pad como navegacao de menu.
    this._padAxisNav(ly, lx);
  }

  _emitPadNav(i, pad) {
    const map = { 12: 'up', 13: 'down', 14: 'left', 15: 'right', 0: 'confirm', 1: 'back', 9: 'menu', 8: 'menu' };
    if (map[i]) bus.emit('pad:nav', map[i]);
  }

  _padAxisNav(ly, lx) {
    const now = performance.now();
    this._navCooldown = this._navCooldown || 0;
    if (now < this._navCooldown) return;
    let dir = null;
    if (ly < -0.6) dir = 'up'; else if (ly > 0.6) dir = 'down';
    else if (lx < -0.6) dir = 'left'; else if (lx > 0.6) dir = 'right';
    if (dir && !this.locked) { bus.emit('pad:nav', dir); this._navCooldown = now + 180; }
  }

  isDown(action) { return this._active.has(action); }
  justPressed(action) { return this._active.has(action) && !this._prevActive.has(action); }
  justReleased(action) { return !this._active.has(action) && this._prevActive.has(action); }

  // Consome o delta do mouse acumulado (para a camera).
  consumeMouse() {
    const d = { x: this.mouseDX, y: this.mouseDY };
    this.mouseDX = 0; this.mouseDY = 0;
    return d;
  }
  consumeWheel() { const w = this.wheel; this.wheel = 0; return w; }
}
