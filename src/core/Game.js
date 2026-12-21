// Game.js — orquestrador central e máquina de estados (menu / hub / partida /
// treino). Conecta renderização, entrada, áudio, configurações, perfil, UI e
// HUD; roda o laço principal com limite de FPS; e expõe a API de navegação
// usada pelas telas.
import * as THREE from 'three';
import { bus } from './events.js';
import { Settings } from './Settings.js';
import { Profile } from './Profile.js';
import { AudioEngine } from './Audio.js';
import { Input } from './Input.js';
import { FpsMeter, resolveQuality } from './Perf.js';
import { Renderer } from '../render/Renderer.js';
import { Preview } from '../render/Preview.js';
import { preloadModels } from '../render/ModelCache.js';
import { UI } from '../ui/UI.js';
import { HUD } from '../ui/hud.js';
import { setUiAudio } from '../ui/components.js';
import { Lobby } from '../world/Lobby.js';
import { loadArena } from '../world/ArenaLoader.js';
import { Combat } from '../game/Combat.js';
import { Player } from '../entities/Player.js';
import { PlayerModel } from '../entities/PlayerModel.js';
import { MatchManager } from '../game/MatchManager.js';
import { Training } from '../game/training.js';

import * as titleScreen from '../ui/screens/title.js';
import * as modeScreen from '../ui/screens/modeselect.js';
import * as settingsScreen from '../ui/screens/settings.js';
import * as inventoryScreen from '../ui/screens/inventory.js';
import * as profileScreen from '../ui/screens/profile.js';
import * as trainingScreen from '../ui/screens/trainingmenu.js';
import * as pauseScreen from '../ui/screens/pause.js';
import * as resultsScreen from '../ui/screens/results.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.version = '0.1.0';
    this.state = 'boot';
    this.paused = false;
    this.currentSession = null; // 'match' | 'training'
  }

  async init() {
    this.settings = new Settings();
    this.profile = new Profile();
    this.audio = new AudioEngine(this.settings);
    setUiAudio(this.audio);

    this.renderer = new Renderer(this.canvas, this.settings);
    if (this.renderer.failed) { this._showGlError(); return; }
    this.quality = resolveQuality(this.settings);

    // Pré-carrega os modelos 3D (.glb gerados no Blender). Se falharem, o jogo
    // usa os modelos procedurais como fallback — não bloqueia a inicialização.
    try { await preloadModels(); } catch (e) { console.warn('[PULSAR] modelos .glb', e); }

    this.input = new Input(this.settings, this.canvas);
    this.fps = new FpsMeter();
    this.ui = new UI(this.audio);
    this.hud = new HUD(this.settings, this.profile);
    this.preview = new Preview();

    // Câmera de menu (órbita do cenário de fundo).
    this.menuCam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);

    // Lobby persistente (serve de hub caminhável e de fundo animado dos menus).
    this.lobby = new Lobby(this.quality);
    this.lobbyCombat = new Combat(this.lobby.scene, this.quality, this.audio);

    // Jogador (câmera de 1a pessoa). Combat é trocado conforme o mundo.
    this.player = new Player({
      scene: this.lobby.scene, camera: this.renderer.camera,
      settings: this.settings, input: this.input, combat: this.lobbyCombat,
      audio: this.audio, profile: this.profile,
    });

    // Avatar do jogador em 3a pessoa (visível no hub e para os bots marcarem).
    this.playerAvatar = null;

    this._registerScreens();
    this._bindGlobal();
    this._applyQuality();

    this.state = 'menu';
    this.menuBg = this.settings.data.graphics.animatedMenu;
    this.ui.show('title');
    this._loop();
  }

  // -------- API de navegação (usada pelas telas) --------
  get app() { return this; }

  enterHub() {
    this.audio.unlock();
    this._toHub();
  }

  startMatch(cfg) {
    this.audio.unlock();
    this._disposeSession();
    this.world = loadArena(cfg.arenaId, this.quality);
    this.combat = new Combat(this.world.scene, this.quality, this.audio);
    this.player.combat = this.combat;
    this.player.allowFire = true;
    this.world.scene.add(this.renderer.camera); // viewmodel (filhos da câmera) renderiza
    this._attachAvatar(this.world.scene);
    this.match = new MatchManager({
      scene: this.world.scene, world: this.world, combat: this.combat,
      player: this.player, audio: this.audio, profile: this.profile, settings: this.settings,
    });
    this.currentSession = 'match';
    this.state = 'match';
    this.paused = false;
    this.ui.hideAll();
    this.hud.show('match');
    this.audio.stopAmbient(); this.audio.startMusic('match');
    this.match.setup(cfg);
    this._bindDeviceHud();
    this._requestPlay();
  }

  startTraining(challengeId, { arenaId = 'arena_lab', freePractice = false } = {}) {
    this.audio.unlock();
    this._disposeSession();
    this.world = loadArena(arenaId, this.quality);
    this.combat = new Combat(this.world.scene, this.quality, this.audio);
    this.player.combat = this.combat;
    this.player.allowFire = true;
    this.player.team = null; this.player.tagColor = 0x22d3ee;
    this.player.spawn(this.world.spawnPoints[0]);
    this.player.enabled = true; this.player.controllable = true;
    this.world.scene.add(this.renderer.camera);
    this._attachAvatar(this.world.scene, true);
    this.training = new Training({
      scene: this.world.scene, world: this.world, combat: this.combat,
      player: this.player, audio: this.audio, profile: this.profile,
    });
    this.currentSession = 'training';
    this._lastTrainingCfg = { challengeId, arenaId, freePractice };
    this.state = 'training';
    this.paused = false;
    this.ui.hideAll();
    this.hud.show('training');
    this.audio.stopAmbient(); this.audio.startMusic('match');
    this.training.start(challengeId, { freePractice });
    this._bindDeviceHud();
    this._requestPlay();
  }

  resume() {
    this.paused = false;
    this.ui.hideAll();
    this.hud.show(this.currentSession === 'training' ? 'training' : 'match');
    this._requestPlay();
  }

  restartSession() {
    this.ui.hideAll();
    this.paused = false;
    if (this.currentSession === 'match') { this.hud.show('match'); this.match.restart(); }
    else if (this.currentSession === 'training') { this.hud.show('training'); this.training.restart(); }
    this._requestPlay();
  }

  quitToHub() {
    this._disposeSession();
    this._toHub();
  }

  quitToMenu(name) {
    this._disposeSession();
    this.input.releaseLock();
    this.hud.hide();
    this.state = 'menu';
    this.audio.stopMusic();
    this.ui.show(name);
  }

  backToTitle() { this.quitToMenu('title'); }

  // -------- estados internos --------
  _toHub() {
    this._disposeSession();
    this.player.combat = this.lobbyCombat;
    this.player.allowFire = false;
    this.player.team = null;
    this.player.spawn(this.lobby.spawnPoints[0]);
    this.player.enabled = true;
    this.player.controllable = true;
    this.lobby.scene.add(this.renderer.camera);
    this._attachAvatar(this.lobby.scene, false, true);
    this.state = 'hub';
    this.paused = false;
    this.ui.hideAll();
    this.hud.show('hub');
    this.audio.stopMusic();
    this.audio.startAmbient();
    this._bindDeviceHud();
    this._requestPlay();
  }

  _attachAvatar(scene, visibleThird = true, hub = false) {
    // Remove avatar anterior.
    if (this.playerAvatar) { this.playerAvatar.group.parent?.remove(this.playerAvatar.group); this.playerAvatar.dispose(); this.playerAvatar = null; }
    // Em 1a pessoa o próprio avatar fica oculto (só a sombra/representação para bots).
    const lo = this.profile.data.loadout;
    this.playerAvatar = new PlayerModel(lo.character, lo.charColor, lo.accessory);
    this.playerAvatar.group.visible = false; // 1a pessoa: não desenhar o corpo do jogador
    scene.add(this.playerAvatar.group);
  }

  _requestPlay() {
    // Pede captura do cursor; se o navegador exigir clique, mostra aviso.
    this.input.requestLock();
    setTimeout(() => {
      if (!this.input.locked && (this.state === 'match' || this.state === 'training' || this.state === 'hub')) {
        bus.emit('hud:prompt', null);
        this._showClickToPlay();
      }
    }, 120);
  }

  _showClickToPlay() {
    if (this._clickHint) return;
    const hint = document.createElement('div');
    hint.className = 'click-to-play';
    hint.textContent = 'Clique para capturar o mouse e jogar';
    document.getElementById('ui-root').appendChild(hint);
    this._clickHint = hint;
    const handler = () => {
      if (this.state === 'match' || this.state === 'training' || this.state === 'hub') this.input.requestLock();
    };
    this.canvas.addEventListener('click', handler);
    this._clickHintHandler = handler;
  }
  _hideClickToPlay() {
    if (this._clickHint) { this._clickHint.remove(); this._clickHint = null; }
    if (this._clickHintHandler) { this.canvas.removeEventListener('click', this._clickHintHandler); this._clickHintHandler = null; }
  }

  _bindDeviceHud() {
    // Força atualização inicial da barra de equipamentos.
    const d = this.player.devices[this.player.cur];
    bus.emit('player:device', { index: this.player.cur, device: d, state: this.player.devState[this.player.cur] });
  }

  _disposeSession() {
    if (this.match) { this.match.cleanup(); this.match = null; }
    if (this.training) { this.training.cleanup(); this.training = null; }
    if (this.world) { this.combat?.dispose(); this.world.dispose(); this.world = null; this.combat = null; }
    this.currentSession = null;
  }

  pauseGame() {
    if (this.paused || !(this.state === 'match' || this.state === 'training')) return;
    this.paused = true;
    this.input.releaseLock();
    this.hud.hide();
    this.audio.play('back');
    this.ui.show('pause');
  }

  // -------- entrada global --------
  _bindGlobal() {
    bus.on('input:lockchange', (locked) => {
      if (locked) this._hideClickToPlay();
      else {
        // Perdeu captura (normalmente Esc).
        if (this.state === 'match' || this.state === 'training') { if (!this.paused) this.pauseGame(); }
        else if (this.state === 'hub') { this.backToTitle(); }
      }
    });

    bus.on('ui:back', () => {
      if (this.paused) { this.resume(); return; }
      if (this.state === 'menu') {
        if (this.ui.currentName && this.ui.currentName !== 'title') this.ui.show('title');
      }
    });

    bus.on('menu:bg', (v) => { this.menuBg = v; });
    bus.on('settings:applied', () => this._applyQuality());
    bus.on('camera:fov', (v) => this.renderer.setFov(v));

    // Rastro cosmético ao correr/deslizar.
    bus.on('player:trail', (on) => { /* efeito visual simples pode ser adicionado */ });

    addEventListener('resize', () => { this.menuCam.aspect = innerWidth / innerHeight; this.menuCam.updateProjectionMatrix(); });
  }

  _applyQuality() {
    this.quality = resolveQuality(this.settings);
    this.renderer.applyQuality();
    this.renderer.setFov(this.settings.data.camera.fov);
  }

  // -------- laço principal --------
  _loop() {
    let last = performance.now();
    let acc = 0;
    const frame = (now) => {
      requestAnimationFrame(frame);
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.05) dt = 0.05; // evita saltos (aba em segundo plano)

      // Limite de FPS.
      const cap = this.settings.data.graphics.fpsCap;
      if (cap > 0) {
        acc += dt;
        const target = 1 / cap;
        if (acc < target - 0.001) return;
        dt = acc; acc = 0;
        if (dt > 0.05) dt = 0.05;
      }

      this.input.update();
      this._update(dt);
      this._render();

      const fdt = this.fps.tick();
      if (this.settings.data.graphics.showFps) bus.emit('hud:fps', this.fps.fps);
    };
    requestAnimationFrame(frame);
  }

  _update(dt) {
    if (this.state === 'menu') {
      if (this.menuBg) {
        this.lobby.update(dt);
        const t = performance.now() / 1000;
        this.menuCam.position.set(Math.cos(t * 0.1) * 10, 4.5, Math.sin(t * 0.1) * 10);
        this.menuCam.lookAt(0, 3, 0);
      }
      return;
    }

    if (this.state === 'hub') {
      this.lobby.update(dt);
      this.lobbyCombat.update(dt);
      this.player.update(dt, this.lobby);
      this._hubInteraction();
      return;
    }

    if (this.paused) return;

    if (this.state === 'match') {
      this.world.update(dt);
      this.player.update(dt, this.world);
      this.combat.update(dt);
      this.match.update(dt);
    } else if (this.state === 'training') {
      this.world.update(dt);
      this.player.update(dt, this.world);
      this.combat.update(dt);
      this.training.update(dt);
      if (this.input.justPressed('recarregar') && this._reloadHoldForRestart) {}
      if (this.input.codes.has('KeyR') && !this._rLatch) { this._rLatch = true; this.training.restart(); }
      if (!this.input.codes.has('KeyR')) this._rLatch = false;
    }
  }

  _hubInteraction() {
    const st = this.lobby.nearestStation(this.player.pos);
    if (st) {
      bus.emit('hud:prompt', labelFor(st.id));
      if (this.input.justPressed('habilidade')) {
        this.audio.play('confirm');
        this.input.releaseLock();
        this.state = 'menu';
        this.hud.hide();
        this.ui.show(screenFor(st.id));
      }
    } else bus.emit('hud:prompt', null);
  }

  _render() {
    if (this.renderer.failed) return;
    if (this.state === 'menu') {
      if (this.menuBg) this.renderer.render(this.lobby.scene, this.menuCam);
      else this.renderer.gl.clear();
    } else if (this.state === 'hub') {
      this.renderer.render(this.lobby.scene, this.renderer.camera);
    } else if (this.world) {
      this.renderer.render(this.world.scene, this.renderer.camera);
    }
  }

  _showGlError() {
    const d = document.getElementById('ui-root');
    d.innerHTML = `<div style="position:fixed;inset:0;display:grid;place-items:center;text-align:center;padding:24px;color:#e8eefc">
      <div><h1>PULSAR</h1><p style="color:#9fb0d6;max-width:420px">Não foi possível iniciar o WebGL neste navegador.
      Verifique se a aceleração de hardware está ativada e tente um navegador atualizado (Chrome, Edge ou Firefox).</p></div></div>`;
  }
}

function labelFor(id) {
  return { play: 'Escolher modo', customize: 'Abrir mochila', training: 'Abrir treino', profile: 'Ver perfil' }[id] || 'Interagir';
}
function screenFor(id) {
  return { play: 'modeselect', customize: 'inventory', training: 'training', profile: 'profile' }[id] || 'title';
}

// Registro de telas (fora da classe para manter init enxuto).
Game.prototype._registerScreens = function () {
  const app = this;
  this.ui.register('title', titleScreen.create(app));
  this.ui.register('modeselect', modeScreen.create(app));
  this.ui.register('settings', settingsScreen.create(app));
  this.ui.register('inventory', inventoryScreen.create(app));
  this.ui.register('profile', profileScreen.create(app));
  this.ui.register('training', trainingScreen.create(app));
  this.ui.register('pause', pauseScreen.create(app));
  this.ui.register('results', resultsScreen.create(app));

  // Resultados: ao receber eventos, mostra a tela.
  bus.on('match:results', () => { this.state = 'menu'; this.input.releaseLock(); this.hud.hide(); this.ui.show('results'); this.audio.startMusic('results'); });
  bus.on('training:done', () => { setTimeout(() => { this.state = 'menu'; this.input.releaseLock(); this.hud.hide(); this.ui.show('results'); }, 600); });
};
