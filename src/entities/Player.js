// Player.js — controlador de 1a pessoa: movimentacao (caminhar/correr/pular/
// deslizar), camera (FOV, sensibilidade, inversao, oscilacao, tremor de
// aterrissagem, ADS), colisao por AABB contra o cenario, e o controle dos
// equipamentos luminosos (disparo, carga, rajada, recarga, escudo).
import * as THREE from 'three';
import { buildDeviceModel } from './Device.js';
import { hasWeapon } from '../render/ModelCache.js';
import { DEVICE_BY_ID } from '../data/devices.js';
import { CHAR_BY_ID } from '../data/characters.js';
import { solidMat as solidMatLocal, glowMat as glowMatLocal } from '../render/materials.js';
import { bus } from '../core/events.js';

function mixCol(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}

// Parametros de movimento (separados dos dados de cenario).
export const MOVE = {
  walkSpeed: 5.2,
  runSpeed: 8.4,
  slideSpeed: 11.5,
  slideTime: 0.6,
  slideFriction: 6,
  accelGround: 60,
  accelAir: 10,
  friction: 9,
  gravity: 24,
  jumpVel: 9.0,
  eyeHeight: 1.56,
  crouchEye: 1.0,
  radius: 0.34,
  height: 1.7,
};

export class Player {
  constructor({ scene, camera, settings, input, combat, audio, profile }) {
    this.scene = scene;
    this.camera = camera;
    this.settings = settings;
    this.input = input;
    this.combat = combat;
    this.audio = audio;
    this.profile = profile;

    this.pos = new THREE.Vector3(0, 0, 0);     // pes
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.onGround = false;
    this.sliding = false; this.slideT = 0;
    this.crouch = false;
    this.eye = MOVE.eyeHeight;
    this.bobT = 0; this.stepDist = 0;
    this.landKick = 0; this.recoil = 0; this.recoilV = 0;
    this.ads = false; this.adsAmt = 0;
    this.enabled = false;
    this.controllable = true;
    this.allowFire = true;      // desligado no lobby (sem marcacoes)

    // Alvo marcavel (para bots marcarem o jogador).
    this.team = null;
    this.alive = true;
    this.shielded = false;
    this.tagColor = 0x22d3ee;
    this.radius = 0.6;
    this.score = 0;
    this.stunT = 0;

    // Viewmodel
    this.vm = new THREE.Group();
    this.camera.add(this.vm);
    this.vmHand = new THREE.Group();
    this.vm.add(this.vmHand);

    // Devices
    this.devices = [];
    this.devState = [];
    this.cur = 0;

    this._setupDevices();
    this._unsub = bus.on('settings:camera', () => { this.camera.fov; });
  }

  _setupDevices() {
    const lo = this.profile.data.loadout;
    this.devices = lo.devices.map(id => DEVICE_BY_ID[id]).filter(Boolean);
    if (this.devices.length === 0) this.devices = [DEVICE_BY_ID['dev_pulso']];
    this.devState = this.devices.map(d => ({
      ammo: d.mag ?? Infinity, reloading: false, reloadT: 0,
      cooldownT: 0, charge: 0, charging: false, burstLeft: 0, burstT: 0,
      fireCD: 0,
    }));
    this.cur = 0;
    this._buildViewModel();
  }

  setLoadout() { this._setupDevices(); }

  _buildViewModel() {
    this.vmHand.clear();
    const d = this.devices[this.cur];
    const skin = this.profile.data.loadout.skins[d.id] || null;
    const isGlb0 = hasWeapon(d.model);
    const model = buildDeviceModel(d, skin, { scale: isGlb0 ? 0.62 : 1.45, glow: isGlb0 ? 0.28 : 0.42 });
    // Pose de arena shooter: abaixo-direita, cano para frente (-Z) e leve giro
    // para mostrar o PERFIL. Modelos .glb são centralizados no volume, então
    // usam uma pose um pouco diferente dos procedurais (mais recuada/menor).
    if (model.userData.isGlb) {
      model.position.set(0.30, -0.42, -0.74);
      model.rotation.set(0.05, Math.PI + 0.22, 0.02);
    } else {
      model.position.set(0.34, -0.46, -0.78);
      model.rotation.set(0.06, Math.PI + 0.32, 0.02);
    }
    this.vmHand.add(model);
    this.curModel = model;

    // Antebraços estilizados segurando o dispositivo (cor do personagem).
    const lo = this.profile.data.loadout;
    const char = CHAR_BY_ID[lo.character] || CHAR_BY_ID['char_nova'];
    const col = char.cores[lo.charColor] ?? char.cores[0];
    const suit = mixCol(col, 0xffffff, 0.12);        // manga clara com a cor do personagem
    const cuff = mixCol(col, 0x101830, 0.25);         // punho mais escuro
    const glowC = mixCol(col, 0xffffff, 0.35);        // acento emissivo
    const arm = (x, rotZ) => {
      const g = new THREE.Group();
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.52), solidMatLocal(suit, { rough: 0.5, metal: 0.25 }));
      fore.position.set(0, 0, 0.15);
      // Faixa emissiva ao longo do antebraço (assinatura de luz).
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.05, 0.4), glowMatLocal(glowC, 0.7));
      band.position.set(0, 0.08, 0.16);
      // Luva tecnológica.
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), solidMatLocal(0x2a3350, { rough: 0.6, metal: 0.3 }));
      hand.position.set(0, 0, 0.44);
      const knuck = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.06, 0.12), glowMatLocal(glowC, 0.6));
      knuck.position.set(0, 0.08, 0.46);
      g.add(fore, band, hand, knuck);
      g.position.set(x, -0.5, -0.5);
      g.rotation.set(-0.5, 0, rotZ);
      return g;
    };
    this.vmHand.add(arm(0.26, -0.15));
    this.vmHand.add(arm(0.02, 0.2));
    this.vmHand.traverse(o => { if (o.isMesh) o.castShadow = false; });

    // Luz dedicada ao viewmodel: garante que o equipamento e os braços
    // fiquem sempre bem iluminados, independentemente da arena.
    if (!this._vmLight) {
      this._vmLight = new THREE.PointLight(0xdfe8ff, 0.32, 0.9, 2);
      this._vmLight.position.set(0.15, -0.05, -0.45);
      this.vm.add(this._vmLight);
    }

    bus.emit('player:device', { index: this.cur, device: d, state: this.devState[this.cur] });
  }

  switchDevice(dir = 1) {
    if (this.devices.length < 2) return;
    this.cur = (this.cur + dir + this.devices.length) % this.devices.length;
    this.audio?.play('tab');
    this._buildViewModel();
  }
  selectDevice(i) {
    if (i < 0 || i >= this.devices.length || i === this.cur) return;
    this.cur = i; this.audio?.play('tab'); this._buildViewModel();
  }

  spawn(point) {
    this.pos.set(point.pos.x, point.pos.y, point.pos.z);
    this.vel.set(0, 0, 0);
    this.yaw = point.yaw || 0; this.pitch = 0;
    this.sliding = false; this.slideT = 0; this.crouch = false;
    this.alive = true; this.stunT = 0; this.shielded = false;
    this.eye = MOVE.eyeHeight;
    this._syncCamera();
  }

  // ----- loop principal -----
  update(dt, world) {
    if (!this.enabled) return;
    const st = this.stunT > 0;
    if (st) { this.stunT -= dt; }

    this._look(dt);
    if (this.controllable && !st) this._move(dt, world);
    else this._applyFriction(dt);
    this._collide(dt, world);
    this._postMove(dt, world);
    this._weapons(dt);
    this._syncCamera();
    this._viewmodel(dt);
    // Alvo marcavel: centro no peito.
    this._hitPos = this._hitPos || new THREE.Vector3();
    this._hitPos.set(this.pos.x, this.pos.y + 1.0, this.pos.z);
  }

  get hitPosition() { return this._hitPos || this.pos; }
  // Para o Combat (alvo), expomos .pos como posicao de acerto:
  get posForTag() { return this.hitPosition; }

  _look(dt) {
    const cam = this.settings.data.camera;
    const sensScale = 0.0022 * (this.ads ? cam.adsSens : 1);
    const m = this.input.consumeMouse();
    this.yaw -= m.x * sensScale * cam.sensX;
    this.pitch -= m.y * sensScale * cam.sensY * (cam.invertY ? -1 : 1);
    // Gamepad look.
    const lk = this.input.lookVec;
    const padScale = 2.6 * dt * (this.ads ? cam.adsSens : 1);
    this.yaw -= lk.x * padScale * cam.sensX;
    this.pitch -= lk.y * padScale * cam.sensY * (cam.invertY ? -1 : 1);
    const lim = Math.PI / 2 - 0.05;
    this.pitch = Math.max(-lim, Math.min(lim, this.pitch));
  }

  _move(dt, world) {
    const input = this.input;
    const cam = this.settings.data.camera;
    const ctrl = this.settings.data.controls;

    // Direcao desejada no plano XZ.
    const mv = input.moveVec;
    const forward = _tmp1.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = _tmp2.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let wish = _tmp3.set(0, 0, 0);
    wish.addScaledVector(forward, -mv.y);
    wish.addScaledVector(right, mv.x);
    if (wish.lengthSq() > 1) wish.normalize();

    // Correr (sprint): toggle ou segurar; autoRun.
    let running = ctrl.autoRun && wish.lengthSq() > 0.01;
    if (ctrl.toggleSprint) {
      if (input.justPressed('correr')) this._sprintToggle = !this._sprintToggle;
      running = running || this._sprintToggle;
    } else {
      running = running || input.isDown('correr');
    }
    running = running && mv.y < -0.1; // so corre indo para frente

    // Deslizar (slide): inicia correndo + comando.
    if (!this.sliding && this.onGround && input.justPressed('deslizar') && (running || this.vel.length() > MOVE.walkSpeed * 0.8)) {
      this._startSlide();
    }

    // Pular.
    if (input.justPressed('pular') && this.onGround && !this.sliding) {
      this.vel.y = MOVE.jumpVel;
      this.onGround = false;
      this.audio?.play('jump');
      bus.emit('player:anim', 'jump');
    }

    // ADS (mira) — botao direito do mouse (mira aproximada, reduz sensibilidade).
    this.ads = input.mouseButtons.has('Mouse2');

    if (this.sliding) {
      this.slideT -= dt;
      // Atrito do deslize.
      const sp = this.vel.clone(); sp.y = 0;
      const dec = Math.max(0, 1 - MOVE.slideFriction * dt * 0.1);
      sp.multiplyScalar(dec);
      this.vel.x = sp.x; this.vel.z = sp.z;
      if (this.slideT <= 0 || sp.length() < MOVE.walkSpeed * 0.5) this._endSlide();
    } else {
      const speed = running ? MOVE.runSpeed : MOVE.walkSpeed;
      const accel = this.onGround ? MOVE.accelGround : MOVE.accelAir;
      const target = wish.clone().multiplyScalar(speed);
      const cur = _tmp4.set(this.vel.x, 0, this.vel.z);
      cur.x += (target.x - cur.x) * Math.min(1, accel * dt / speed);
      cur.z += (target.z - cur.z) * Math.min(1, accel * dt / speed);
      // Atrito ao soltar.
      if (wish.lengthSq() < 0.01 && this.onGround) {
        const f = Math.max(0, 1 - MOVE.friction * dt);
        cur.x *= f; cur.z *= f;
      }
      this.vel.x = cur.x; this.vel.z = cur.z;
      this.running = running;
    }

    this.vel.y -= MOVE.gravity * dt;
  }

  _applyFriction(dt) {
    const f = Math.max(0, 1 - MOVE.friction * dt);
    this.vel.x *= f; this.vel.z *= f;
    this.vel.y -= MOVE.gravity * dt;
  }

  _startSlide() {
    this.sliding = true; this.slideT = MOVE.slideTime;
    const dir = _tmp1.set(this.vel.x, 0, this.vel.z);
    if (dir.lengthSq() < 0.1) dir.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    dir.normalize().multiplyScalar(MOVE.slideSpeed);
    this.vel.x = dir.x; this.vel.z = dir.z;
    this.audio?.play('slide');
    bus.emit('player:anim', 'slide');
    bus.emit('player:trail', true);
  }
  _endSlide() { this.sliding = false; bus.emit('player:trail', false); }

  _collide(dt, world) {
    const colliders = world?.colliders || [];
    const r = MOVE.radius, h = MOVE.height;
    // Integra por eixo e resolve contra AABBs.
    const move = this.vel.clone().multiplyScalar(dt);

    // X
    this.pos.x += move.x;
    this._resolveAxis('x', move.x, colliders, r, h);
    // Z
    this.pos.z += move.z;
    this._resolveAxis('z', move.z, colliders, r, h);
    // Y
    const wasGround = this.onGround;
    this.onGround = false;
    this.pos.y += move.y;
    this._resolveAxis('y', move.y, colliders, r, h, wasGround);
  }

  _playerBox(r, h) {
    return _box.set(
      _tmp1.set(this.pos.x - r, this.pos.y, this.pos.z - r),
      _tmp2.set(this.pos.x + r, this.pos.y + h, this.pos.z + r)
    );
  }

  _resolveAxis(axis, delta, colliders, r, h) {
    if (delta === 0 && axis !== 'y') return;
    const pb = this._playerBox(r, h);
    for (const b of colliders) {
      if (!pb.intersectsBox(b)) continue;
      if (axis === 'x') {
        if (delta > 0) this.pos.x = b.min.x - r - 1e-3;
        else this.pos.x = b.max.x + r + 1e-3;
        this.vel.x = 0;
      } else if (axis === 'z') {
        if (delta > 0) this.pos.z = b.min.z - r - 1e-3;
        else this.pos.z = b.max.z + r + 1e-3;
        this.vel.z = 0;
      } else {
        if (delta <= 0) { // descendo -> pousa no topo
          this.pos.y = b.max.y + 1e-3;
          if (!this.onGround && this.vel.y < -6) this._land();
          this.onGround = true;
          this.vel.y = 0;
        } else { // subindo -> bate a cabeca
          this.pos.y = b.min.y - h - 1e-3;
          this.vel.y = 0;
        }
      }
      pb.copy(this._playerBox(r, h));
    }
  }

  _land() {
    if (this.settings.data.camera.landingShake) this.landKick = Math.min(0.25, Math.abs(this.vel.y) * 0.02);
    this.audio?.play('land');
    bus.emit('player:anim', 'land');
  }

  _postMove(dt, world) {
    // Limites / queda fora do mapa.
    if (world) {
      if (this.pos.y < (world.killY ?? -30)) { this._respawn(world); return; }
      if (world.bounds && !world.bounds.containsPoint(_tmp1.set(this.pos.x, this.pos.y + 0.5, this.pos.z))) {
        // Empurra de volta suavemente.
        const b = world.bounds;
        this.pos.x = Math.max(b.min.x + 1, Math.min(b.max.x - 1, this.pos.x));
        this.pos.z = Math.max(b.min.z + 1, Math.min(b.max.z - 1, this.pos.z));
      }
    }

    // Altura dos olhos (postura) com transicao suave.
    const targetEye = this.sliding ? MOVE.crouchEye : MOVE.eyeHeight;
    this.eye += (targetEye - this.eye) * Math.min(1, 12 * dt);

    // Passos / oscilacao.
    if (this.onGround && !this.sliding) {
      const hv = Math.hypot(this.vel.x, this.vel.z);
      this.stepDist += hv * dt;
      const stride = this.running ? 2.0 : 2.6;
      if (this.stepDist > stride) {
        this.stepDist = 0;
        if (hv > 0.5) this.audio?.play('step', { vol: this.running ? 1 : 0.7 });
      }
      if (this.settings.data.camera.viewBob && hv > 0.5) this.bobT += hv * dt * 2;
    }

    this.landKick *= Math.max(0, 1 - 10 * dt);
    this.recoilV += -this.recoil * 60 * dt;
    this.recoilV *= Math.max(0, 1 - 12 * dt);
    this.recoil += this.recoilV * dt;
    this.recoil *= Math.max(0, 1 - 8 * dt);

    const targetAds = this.ads ? 1 : 0;
    this.adsAmt += (targetAds - this.adsAmt) * Math.min(1, 14 * dt);

    bus.emit('player:anim', this._animState());
    bus.emit('player:pos', this.pos);
  }

  _animState() {
    if (this.sliding) return 'slide';
    if (!this.onGround) return this.vel.y > 0.5 ? 'jump' : 'fall';
    const hv = Math.hypot(this.vel.x, this.vel.z);
    if (hv > MOVE.walkSpeed + 0.5) return 'run';
    if (hv > 0.6) return 'walk';
    return 'idle';
  }

  _respawn(world) {
    const sp = world.spawnPoints?.[0] || { pos: new THREE.Vector3(0, 1, 0), yaw: 0 };
    this.spawn(sp);
    bus.emit('player:respawn');
  }

  // ----- equipamentos -----
  _weapons(dt) {
    const d = this.devices[this.cur];
    const s = this.devState[this.cur];
    s.fireCD -= dt;
    if (s.cooldownT > 0) s.cooldownT -= dt;

    // troca de dispositivo
    if (this.input.justPressed('trocar')) this.switchDevice(1);
    const w = this.input.consumeWheel();
    if (w) this.switchDevice(w > 0 ? 1 : -1);
    if (this.input.justPressed('item1')) this.selectDevice(0);
    if (this.input.justPressed('item2')) this.selectDevice(1);
    if (this.input.justPressed('item3')) this.selectDevice(2);

    if (!this.allowFire) return; // lobby: apenas troca de dispositivo

    if (s.reloading) {
      s.reloadT -= dt;
      if (s.reloadT <= 0) { s.reloading = false; s.ammo = d.mag; bus.emit('player:device', { index: this.cur, device: d, state: s }); }
      return;
    }

    // Recarga manual.
    if (this.input.justPressed('recarregar') && d.mag && s.ammo < d.mag) { this._reload(d, s); return; }

    const fire = this.input.isDown('disparar');
    const firePressed = this.input.justPressed('disparar');

    if (d.fireMode === 'utility') {
      if (this.input.justPressed('disparar') || this.input.justPressed('habilidade')) this._useUtility(d, s);
      return;
    }

    // Rajada em andamento.
    if (s.burstLeft > 0) {
      s.burstT -= dt;
      if (s.burstT <= 0 && s.ammo > 0) { this._emit(d, s); s.burstLeft--; s.burstT = d.burstDelay; }
      return;
    }

    // Carga (lanca).
    if (d.fireMode === 'charge') {
      if (fire && s.ammo > 0) { s.charging = true; s.charge = Math.min(1, s.charge + dt / d.chargeTime); bus.emit('player:charge', s.charge); }
      else if (s.charging) {
        if (s.charge >= 1 && s.fireCD <= 0) this._emit(d, s);
        s.charging = false; s.charge = 0; bus.emit('player:charge', 0);
      }
      return;
    }

    const wantFire = d.fireMode === 'auto' ? fire : firePressed;
    if (wantFire && s.fireCD <= 0) {
      if (s.ammo <= 0) { this.audio?.play('empty'); s.fireCD = 0.25; if (d.mag) this._reload(d, s); return; }
      if (d.fireMode === 'burst') { s.burstLeft = d.burst; s.burstT = 0; this._emit(d, s); s.burstLeft--; s.burstT = d.burstDelay; }
      else this._emit(d, s);
    }
  }

  _reload(d, s) {
    if (!d.mag) return;
    s.reloading = true; s.reloadT = d.reload;
    this.audio?.play('reload');
    bus.emit('player:reloading', true);
  }

  _emit(d, s) {
    s.fireCD = 1 / d.fireRate;
    if (d.mag) s.ammo = Math.max(0, s.ammo - 1);
    this.recoilV += 2.2;
    this.audio?.play('fire_' + (d.model === 'rifle' ? 'rajada' : d.model === 'smg' ? 'facho' : d.model === 'launcher' ? 'orbe' : d.model === 'lance' ? 'lanca' : 'pulso'));

    const origin = this._muzzleWorld();
    const dir = this._aimDir(d.spread);
    if (d.fireMode === 'charge' || d.speed === 0) this.combat.hitscan(origin, dir, d, this);
    else this.combat.fireProjectile(origin, dir, d, this);

    bus.emit('player:fired', { device: d, state: s });
    bus.emit('player:device', { index: this.cur, device: d, state: s });
  }

  _useUtility(d, s) {
    if (s.cooldownT > 0) return;
    s.cooldownT = d.cooldown;
    this.shielded = true;
    this.audio?.play('shield');
    bus.emit('player:shield', { active: true, duration: d.duration });
    setTimeout(() => { this.shielded = false; bus.emit('player:shield', { active: false }); }, d.duration * 1000);
    bus.emit('player:device', { index: this.cur, device: d, state: s });
  }

  _muzzleWorld() {
    const o = _tmp1.set(0, this.pos.y + this.eye - 0.1, 0);
    o.x = this.pos.x; o.z = this.pos.z;
    const dir = this._aimDir(0);
    return o.add(dir.clone().multiplyScalar(0.6));
  }

  _aimDir(spread = 0) {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    if (spread) {
      dir.x += (Math.random() - 0.5) * spread * 2;
      dir.y += (Math.random() - 0.5) * spread * 2;
      dir.z += (Math.random() - 0.5) * spread * 2;
      dir.normalize();
    }
    return dir;
  }

  // Chamado quando o jogador e marcado por um bot.
  onTag({ by, value }) {
    if (this.shielded || !this.alive) return;
    this.stunT = 0.6;
    this.landKick = 0.15;
    this.audio?.play('tagged');
    bus.emit('player:tagged', { by });
  }
  get pos3() { return this.pos; }

  _syncCamera() {
    const c = this.camera;
    let bob = 0, bobX = 0;
    if (this.settings.data.camera.viewBob) {
      const amt = this.settings.data.camera.bobAmount * (1 - this.adsAmt * 0.7);
      bob = Math.sin(this.bobT * Math.PI) * 0.045 * amt;
      bobX = Math.cos(this.bobT * Math.PI * 0.5) * 0.03 * amt;
    }
    c.position.set(this.pos.x + bobX, this.pos.y + this.eye + bob - this.landKick, this.pos.z);
    c.rotation.order = 'YXZ';
    c.rotation.y = this.yaw;
    c.rotation.x = this.pitch - this.recoil * 0.04 - this.landKick * 0.5;
    c.rotation.z = bobX * 0.3;
  }

  _viewmodel(dt) {
    // Sway + bob + recoil + ADS no viewmodel.
    const vm = this.vm;
    const ads = this.adsAmt;
    const bob = this.settings.data.camera.viewBob ? Math.sin(this.bobT * Math.PI) * 0.01 : 0;
    const targetX = THREE.MathUtils.lerp(0, -0.28, ads);
    const targetY = THREE.MathUtils.lerp(0, 0.12, ads) + bob;
    const targetZ = THREE.MathUtils.lerp(0, 0.18, ads);
    vm.position.x += (targetX - vm.position.x) * Math.min(1, 12 * dt);
    vm.position.y += (targetY - vm.position.y) * Math.min(1, 12 * dt);
    vm.position.z += (targetZ - vm.position.z) * Math.min(1, 12 * dt);
    if (this.curModel) this.curModel.position.z = -0.6 + this.recoil * 0.15;
  }

  setVisible(v) { this.vm.visible = v; }

  dispose() {
    this._unsub?.();
    this.camera.remove(this.vm);
  }
}

const _tmp1 = new THREE.Vector3();
const _tmp2 = new THREE.Vector3();
const _tmp3 = new THREE.Vector3();
const _tmp4 = new THREE.Vector3();
const _box = new THREE.Box3();
