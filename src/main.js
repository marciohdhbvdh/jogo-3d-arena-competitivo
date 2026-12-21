// main.js — ponto de entrada do PULSAR. Mostra uma tela de boot rápida, inicia
// o jogo e desbloqueia o áudio no primeiro gesto do usuário (política de autoplay).
import './ui/fonts.js';
import { Game } from './core/Game.js';

const canvas = document.getElementById('gl');

// Tela de boot (carrega rápido).
const boot = document.createElement('div');
boot.id = 'boot';
boot.innerHTML = `
  <div class="boot-mark">
    <svg viewBox="0 0 64 64" width="88" height="88">
      <circle cx="32" cy="32" r="10" fill="#22d3ee"><animate attributeName="r" values="8;11;8" dur="1.4s" repeatCount="indefinite"/></circle>
      <circle cx="32" cy="32" r="19" fill="none" stroke="#c94bdd" stroke-width="3"/>
    </svg>
  </div>
  <div class="boot-name">PULSAR</div>
  <div class="boot-sub">carregando…</div>`;
document.body.appendChild(boot);

async function start() {
  const game = new Game(canvas);
  window.__PULSAR = game; // acesso para depuração
  try {
    await game.init();
  } catch (e) {
    console.error('[PULSAR] falha ao iniciar', e);
    boot.querySelector('.boot-sub').textContent = 'Erro ao iniciar: ' + (e?.message || e);
    boot.querySelector('.boot-sub').style.color = '#fb5a6a';
    return;
  }

  // Desbloqueia o áudio no primeiro gesto.
  const unlock = () => { game.audio.unlock(); game.audio.applyVolumes(); };
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });

  // Remove o boot com um leve fade.
  boot.style.opacity = '0';
  setTimeout(() => boot.remove(), 400);
}

start();
