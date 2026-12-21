// ArenaLoader.js — monta a cena de uma arena: ambiente (céu, névoa, luzes,
// piso) + a geometria do builder selecionado. Carrega apenas os recursos da
// arena escolhida e libera tudo ao trocar de mapa (dispose).
import * as THREE from 'three';
import { floorMat, glowMat, solidMat } from '../render/materials.js';
import { neonEdges } from './build.js';
import { ARENA_BY_ID } from '../data/arenas.js';
import * as nucleo from './arenas/nucleo.js';
import * as patio from './arenas/patio.js';
import * as lab from './arenas/lab.js';

const BUILDERS = { nucleo, patio, lab };

export class World {
  constructor(arenaDef, quality) {
    this.def = arenaDef;
    this.quality = quality;
    this.scene = new THREE.Scene();
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.colliders = [];
    this.spawnPoints = [];
    this.t = 0;
    this._disposables = [];
    this.killY = -24;
    this._build();
  }

  _build() {
    const tema = this.def.tema;
    const size = this.def.tamanho;
    const outdoor = this.def.builder === 'patio';

    // Céu / fundo + névoa. Arenas CLARAS e vibrantes (como a referência).
    const SKY = {
      patio:  { top: 0x8fc2ff, bot: 0xdbeefe, fog: 0xcfe6fb },
      nucleo: { top: 0x7f9ad6, bot: 0xc3d2ee, fog: 0xbcccec },
      lab:    { top: 0x9d8fe0, bot: 0xcec6f2, fog: 0xc6bdee },
    }[this.def.builder] || { top: 0x8fb0e0, bot: 0xcdd9f2, fog: 0xc6d2ee };
    const skyTop = SKY.top, skyBot = SKY.bot;
    this.scene.background = new THREE.Color(skyBot);
    this.scene.fog = new THREE.Fog(SKY.fog, size * 0.85, size * 1.9);
    this._sky(skyTop, skyBot, size);

    // Luzes — equilibradas para cores legíveis sem estourar (sem branco lavado).
    // Iluminação estilizada: bem distribuída e clara (baixo contraste de sombra),
    // para superfícies legíveis como na referência (nada de faces "pretas").
    const hemi = new THREE.HemisphereLight(skyTop, 0x6b7398, 0.68);
    this.scene.add(hemi);
    const amb = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(amb);
    const sun = new THREE.DirectionalLight(0xffffff, 0.62);
    sun.position.set(size * 0.4, size * 0.9, size * 0.3);
    // Preenchimento frontal + colorido pelo tema (ilumina faces opostas ao sol).
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.3);
    fill.position.set(-size * 0.4, size * 0.4, -size * 0.5);
    this.scene.add(fill);
    const fill2 = new THREE.DirectionalLight(tema.acento, 0.16);
    fill2.position.set(size * 0.2, size * 0.3, -size * 0.4);
    this.scene.add(fill2);
    if (this.quality.shadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize);
      const s = size * 0.7;
      sun.shadow.camera.left = -s; sun.shadow.camera.right = s;
      sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
      sun.shadow.camera.far = size * 2.5;
      sun.shadow.bias = -0.0005;
    }
    this.scene.add(sun);
    this.sun = sun;

    // Piso.
    const floorGeo = new THREE.PlaneGeometry(size, size, 1, 1);
    const fmat = floorMat(tema);
    fmat.map.repeat.set(size / 4, size / 4);
    const floor = new THREE.Mesh(floorGeo, fmat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);
    this._disposables.push(floorGeo);

    // Emblema de luz no centro do piso (anéis concêntricos brilhantes).
    this._floorEmblem(tema.acento, size);

    // Geometria do builder.
    const builder = BUILDERS[this.def.builder] || nucleo;
    const ctx = { group: this.group, colliders: this.colliders, accent: tema.acento };
    const result = builder.build(ctx, tema, this.quality, size);
    this.spawnPoints = result.spawnPoints;
    this._updateFn = result.update;

    // Contorno neon automático em todas as caixas estruturais (assinatura visual).
    const edgeColor = new THREE.Color(tema.acento).lerp(new THREE.Color(0xffffff), 0.45);
    const structural = [];
    this.group.traverse(o => { if (o.isMesh && o.userData.structural && o.geometry?.parameters) structural.push(o); });
    for (const m of structural) neonEdges(ctx, m, edgeColor, 1.0);

    // Estrutura aérea (pilones + vigas + halo) — preenche o alto e dá cara de arena.
    this._overhead(tema, size);

    // Luzes de acento coloridas para dar atmosfera (altas e suaves, longe do chão
    // e dos pontos de spawn, para não criar manchas estouradas).
    if (this.quality.maxDynamicLights > 1) {
      const acc = new THREE.Color(tema.acento);
      for (const [lx, lz] of [[-size * 0.26, size * 0.02], [size * 0.02, -size * 0.26]]) {
        const pl = new THREE.PointLight(acc, 0.32, size * 0.55, 2);
        pl.position.set(lx, size * 0.28, lz); this.scene.add(pl);
      }
    }

    // Limites de jogo (um pouco acima do piso, com teto alto).
    const half = size / 2 + 1;
    this.bounds = new THREE.Box3(
      new THREE.Vector3(-half, -2, -half),
      new THREE.Vector3(half, 30, half)
    );
  }

  _brighten(hex) {
    const c = new THREE.Color(hex);
    c.offsetHSL(0, 0.1, 0.25); // mais vivo e claro para o bloom pegar
    return c;
  }

  _overhead(tema, size) {
    const col = this._brighten(tema.acento);
    const half = size / 2;
    const bodyMat = solidMat(tema.estrutura, { rough: 0.6, metal: 0.3 });
    const capMat = glowMat(col, 2.0);
    const beamMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8 });
    const wallTop = this.def.builder === 'patio' ? 10 : this.def.builder === 'lab' ? 12 : 13;
    // Pilones altos nos cantos, com topo luminoso.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const pg = new THREE.BoxGeometry(1.1, wallTop + 4, 1.1);
      this._disposables.push(pg);
      const pyl = new THREE.Mesh(pg, bodyMat);
      pyl.position.set(sx * (half - 0.5), (wallTop + 4) / 2, sz * (half - 0.5));
      this.group.add(pyl);
      const cg = new THREE.BoxGeometry(1.5, 0.6, 1.5); this._disposables.push(cg);
      const cap = new THREE.Mesh(cg, capMat);
      cap.position.set(sx * (half - 0.5), wallTop + 4, sz * (half - 0.5));
      this.group.add(cap);
    }
    // Vigas luminosas cruzando o alto (preenche o céu vazio).
    const beamY = wallTop + 3.5;
    for (let i = -1; i <= 1; i++) {
      const bg = new THREE.BoxGeometry(size * 1.4, 0.18, 0.18); this._disposables.push(bg);
      const b1 = new THREE.Mesh(bg, beamMat); b1.position.set(0, beamY, i * size * 0.3); this.group.add(b1);
      const b2 = new THREE.Mesh(bg, beamMat); b2.rotation.y = Math.PI / 2; b2.position.set(i * size * 0.3, beamY, 0); this.group.add(b2);
    }
    // Halo central alto.
    const hg = new THREE.TorusGeometry(size * 0.18, 0.12, 10, 48); this._disposables.push(hg);
    const halo = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 }));
    halo.rotation.x = Math.PI / 2; halo.position.y = beamY + 0.5; this.group.add(halo);
    this._disposables.push(beamMat, halo.material);
  }

  _floorEmblem(accent, size) {
    const col = this._brighten(accent);
    for (const r of [3.4, 5.2, 7.4]) {
      const geo = new THREE.RingGeometry(r, r + 0.14, 72);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
      this.group.add(ring); this._disposables.push(geo, mat);
    }
    // Disco central suave.
    const dgeo = new THREE.CircleGeometry(1.2, 48);
    const dmat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const disc = new THREE.Mesh(dgeo, dmat);
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.015;
    this.group.add(disc); this._disposables.push(dgeo, dmat);
  }

  _sky(top, bot, size) {
    // Domo de céu com degradê (invertido). Barato e sem textura externa.
    const geo = new THREE.SphereGeometry(size * 1.4, 16, 10);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color(top) }, bot: { value: new THREE.Color(bot) } },
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 bot; void main(){ float h = clamp((normalize(vP).y*0.5+0.5),0.0,1.0); gl_FragColor = vec4(mix(bot,top,pow(h,0.7)),1.0);} `,
    });
    const dome = new THREE.Mesh(geo, mat);
    this.scene.add(dome);
    this._disposables.push(geo, mat);
    this._dome = dome;
  }

  update(dt) {
    this.t += dt;
    this._updateFn?.(dt, this.t);
  }

  randomSpawn() { return this.spawnPoints[Math.floor(Math.random() * this.spawnPoints.length)]; }

  dispose() {
    this.scene.traverse(o => {
      if (o.isMesh || o.isLine || o.isSprite) {
        o.geometry?.dispose?.();
        // Nao descartamos materiais do cache compartilhado; apenas os exclusivos.
        if (o.material && o.material.userData?.exclusive) o.material.dispose?.();
      }
    });
    for (const d of this._disposables) d.dispose?.();
    this.scene.clear();
    this.colliders.length = 0;
    this.spawnPoints.length = 0;
  }
}

export function loadArena(arenaId, quality) {
  const def = ARENA_BY_ID[arenaId] || ARENA_BY_ID['arena_nucleo'];
  return new World(def, quality);
}
