// uihelpers.js — utilidades visuais para a interface: miniaturas de arena
// (procedurais), cores de raridade e rótulos de controles.
import { RARITY } from '../data/palette.js';

export function rarityInfo(key) { return RARITY[key] || RARITY.comum; }
export function rarityCss(key) { return rarityInfo(key).css; }

// Miniatura original de arena (canvas estilizado — representa o tema).
export function arenaThumb(def) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 180;
  const g = c.getContext('2d');
  const t = def.tema;
  const chao = '#' + t.chao.toString(16).padStart(6, '0');
  const grade = '#' + t.grade.toString(16).padStart(6, '0');
  const acento = '#' + t.acento.toString(16).padStart(6, '0');
  const estrut = '#' + t.estrutura.toString(16).padStart(6, '0');
  // Fundo degradê.
  const bg = g.createLinearGradient(0, 0, 0, 180);
  bg.addColorStop(0, shade(chao, 0.6)); bg.addColorStop(1, chao);
  g.fillStyle = bg; g.fillRect(0, 0, 320, 180);
  // Grade em perspectiva.
  g.strokeStyle = grade; g.globalAlpha = 0.5; g.lineWidth = 1;
  for (let i = 0; i <= 10; i++) { const y = 70 + i * 11; g.beginPath(); g.moveTo(0, y); g.lineTo(320, y); g.stroke(); }
  for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(160 + i * 24, 70); g.lineTo(160 + i * 70, 180); g.stroke(); }
  g.globalAlpha = 1;
  // Estruturas conforme o builder.
  g.fillStyle = estrut;
  if (def.builder === 'nucleo') {
    g.fillRect(130, 95, 60, 50); g.fillRect(145, 80, 30, 20);
    g.fillStyle = acento; g.fillRect(150, 60, 20, 20);
  } else if (def.builder === 'patio') {
    g.fillRect(40, 90, 10, 50); g.fillRect(270, 90, 10, 50);
    g.strokeStyle = acento; g.lineWidth = 3; g.beginPath(); g.ellipse(160, 130, 70, 24, 0, 0, Math.PI * 2); g.stroke();
  } else {
    for (const [x, y] of [[70, 100], [250, 100], [110, 130], [210, 130]]) { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = acento; g.lineWidth = 2; g.beginPath(); g.arc(160, 110, 30, 0, Math.PI * 2); g.stroke();
  }
  // Brilho de acento no topo.
  g.fillStyle = acento; g.globalAlpha = 0.25; g.fillRect(0, 0, 320, 6); g.globalAlpha = 1;
  return c.toDataURL('image/png');
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
  r = Math.round(r * f); gg = Math.round(gg * f); b = Math.round(b * f);
  return `rgb(${r},${gg},${b})`;
}

// Rótulos legíveis para códigos de tecla.
export function keyLabel(code) {
  if (!code) return '—';
  const map = {
    Space: 'Espaço', ShiftLeft: 'Shift Esq', ShiftRight: 'Shift Dir',
    ControlLeft: 'Ctrl Esq', ControlRight: 'Ctrl Dir', AltLeft: 'Alt', Escape: 'Esc',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    Mouse0: 'Mouse Esq', Mouse1: 'Mouse Meio', Mouse2: 'Mouse Dir',
    Enter: 'Enter', Tab: 'Tab',
  };
  if (map[code]) return map[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}
