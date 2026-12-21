// Lobby.js — hub 3D caminhável com estações de interação (Jogar, Mochila,
// Treino, Perfil) e um painel de informações. Estilo neon escuro. O jogador
// anda em 1a pessoa; perto de uma estação surge um prompt de interação. Também
// há atalhos de menu (sem precisar caminhar).
import * as THREE from 'three';
import { solidMat, glowMat, gridTexture } from '../render/materials.js';
import { addBox, addStrip, perimeter } from './build.js';

const STATIONS = [
  { id: 'play',      label: 'JOGAR',      cor: 0xa3e635, pos: [0, 0, -9] },
  { id: 'customize', label: 'MOCHILA',    cor: 0x22d3ee, pos: [-9, 0, 2] },
  { id: 'training',  label: 'TREINO',     cor: 0xfbbf24, pos: [9, 0, 2] },
  { id: 'profile',   label: 'PERFIL',     cor: 0xc94bdd, pos: [0, 0, 11] },
];

export class Lobby {
  constructor(quality) {
    this.quality = quality;
    this.scene = new THREE.Scene();
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.colliders = [];
    this.spawnPoints = [{ pos: new THREE.Vector3(0, 0.1, 0), yaw: Math.PI }];
    this.stations = [];
    this.killY = -24;
    this.t = 0;
    this._disposables = [];
    this._build();
  }

  _build() {
    const size = 36;
    this.scene.background = new THREE.Color(0x0c1430);
    this.scene.fog = new THREE.Fog(0x101a3c, 30, 60);

    // Domo de céu em degradê (índigo profundo -> azul/roxo) para dar ambiente.
    this._skyDome(0x1b2a63, 0x0b1128, size);

    const hemi = new THREE.HemisphereLight(0x6f82c8, 0x1a2140, 1.25);
    this.scene.add(hemi);
    const amb = new THREE.AmbientLight(0x9fb0e8, 0.6);
    this.scene.add(amb);
    const fill = new THREE.DirectionalLight(0x8a5cff, 0.4);
    fill.position.set(-12, 10, -8); this.scene.add(fill);
    const key = new THREE.DirectionalLight(0xdce8ff, 1.0);
    key.position.set(10, 20, 8);
    if (this.quality.shadows) { key.castShadow = true; key.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize); const s = 22; key.shadow.camera.left = -s; key.shadow.camera.right = s; key.shadow.camera.top = s; key.shadow.camera.bottom = -s; }
    this.scene.add(key);

    // Piso escuro reflexivo com grade neon.
    const ftex = gridTexture('#141d3a', '#2f55a8', 12, 512, 2);
    ftex.repeat.set(9, 9);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.3, metalness: 0.6 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.group.add(floor);
    this._disposables.push(floor.geometry, ftex);

    // Paredes perimetrais + letreiros neon abstratos.
    const ctx = { group: this.group, colliders: this.colliders };
    perimeter(ctx, size, 10, 0x121a30, 0x22d3ee);

    // Letreiros neon abstratos nas paredes (sem texto de marca).
    for (const [x, z, c] of [[-14, -17.4, 0x22d3ee], [14, -17.4, 0xc94bdd], [-17.4, 10, 0xa3e635]]) {
      for (let i = 0; i < 5; i++) {
        addStrip(ctx, { x: x + (Math.random() - 0.5) * 6, y: 2 + i * 1.3, z, w: 0.1 + Math.random() * 2, h: 0.14, d: 0.1, color: c, intensity: 2 });
      }
    }

    // Plataforma central (pódio) com anel de luz.
    addBox(ctx, { x: 0, y: 0, z: 0, w: 5, h: 0.3, d: 5, color: 0x141c36 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.06, 8, 48), glowMat(0x22d3ee, 1.8));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.35; this.group.add(ring);
    this._ring = ring;

    // Logo flutuante PULSAR (núcleo + anéis).
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), glowMat(0x22d3ee, 2.2));
    core.position.set(0, 5.5, 0); this.group.add(core); this._core = core;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.05, 8, 32), glowMat(0xc94bdd, 1.8));
    r2.position.copy(core.position); this.group.add(r2); this._logoRing = r2;

    // Estações.
    for (const st of STATIONS) {
      this._station(ctx, st);
    }

    // Luz de acento central.
    const pl = new THREE.PointLight(0x22d3ee, 1.2, 20, 2); pl.position.set(0, 4, 0); this.group.add(pl);

    const half = size / 2 - 0.5;
    this.bounds = new THREE.Box3(new THREE.Vector3(-half, -2, -half), new THREE.Vector3(half, 20, half));
  }

  _skyDome(top, bot, size) {
    const geo = new THREE.SphereGeometry(size * 1.5, 16, 10);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color(top) }, bot: { value: new THREE.Color(bot) } },
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 bot; void main(){ float h = clamp((normalize(vP).y*0.5+0.5),0.0,1.0); gl_FragColor = vec4(mix(bot,top,pow(h,0.8)),1.0);} `,
    });
    const dome = new THREE.Mesh(geo, mat);
    this.scene.add(dome);
    this._disposables.push(geo, mat);
  }

  _station(ctx, st) {
    const [x, , z] = st.pos;
    // Pedestal.
    addBox(ctx, { x, y: 0, z, w: 2, h: 1, d: 2, color: 0x16203c });
    addStrip(ctx, { x, y: 1.02, z, w: 1.8, d: 1.8, h: 0.08, color: st.cor });
    // Ícone flutuante (forma distinta por estação).
    const icon = this._icon(st);
    icon.position.set(x, 2.2, z);
    this.group.add(icon);
    // Placa com rótulo.
    const sign = this._sign(st.label, st.cor);
    sign.position.set(x, 3.2, z);
    this.group.add(sign);
    // Luz da estação.
    if (this.quality.maxDynamicLights > 1) {
      const l = new THREE.PointLight(st.cor, 0.5, 8, 2); l.position.set(x, 2, z); this.group.add(l);
    }
    this.stations.push({ ...st, worldPos: new THREE.Vector3(x, 0, z), icon, radius: 2.6 });
  }

  _icon(st) {
    const mat = glowMat(st.cor, 1.8);
    let geo;
    if (st.id === 'play') geo = new THREE.ConeGeometry(0.5, 0.9, 3);
    else if (st.id === 'customize') geo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
    else if (st.id === 'training') geo = new THREE.TorusGeometry(0.4, 0.14, 8, 20);
    else geo = new THREE.OctahedronGeometry(0.55, 0);
    const m = new THREE.Mesh(geo, mat);
    m.userData.spin = true;
    return m;
  }

  _sign(label, cor) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(8,11,22,0.55)';
    g.fillRect(0, 0, 256, 64);
    g.font = 'bold 34px Rajdhani, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#' + cor.toString(16).padStart(6, '0');
    g.fillText(label, 128, 34);
    const tex = new THREE.CanvasTexture(c);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    spr.scale.set(2.6, 0.65, 1);
    this._disposables.push(tex);
    return spr;
  }

  // Retorna a estação dentro do raio da posição (ou null).
  nearestStation(pos) {
    for (const st of this.stations) {
      if (pos.distanceTo(st.worldPos) < st.radius) return st;
    }
    return null;
  }

  update(dt) {
    this.t += dt;
    if (this._core) { this._core.rotation.y += dt * 0.5; this._core.position.y = 5.5 + Math.sin(this.t) * 0.15; }
    if (this._logoRing) { this._logoRing.rotation.z += dt * 0.7; this._logoRing.position.y = this._core.position.y; this._logoRing.rotation.x += dt * 0.3; }
    if (this._ring) this._ring.material.emissiveIntensity = 1.4 + Math.sin(this.t * 2) * 0.4;
    for (const st of this.stations) {
      st.icon.rotation.y += dt * 1.2;
      st.icon.position.y = 2.2 + Math.sin(this.t * 1.5 + st.worldPos.x) * 0.12;
    }
  }

  dispose() {
    this.scene.traverse(o => { if (o.isMesh || o.isSprite) o.geometry?.dispose?.(); });
    for (const d of this._disposables) d.dispose?.();
    this.scene.clear();
    this.colliders.length = 0;
  }
}
