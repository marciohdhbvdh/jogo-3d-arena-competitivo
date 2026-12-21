// Device.js — constroi os MODELOS 3D dos equipamentos luminosos (viewmodel em
// 1a pessoa, modelo de mundo e prévia de inventário) e um pool de projéteis de
// luz reutilizáveis. Formas estilizadas, distintas de equipamentos reais.
import * as THREE from 'three';
import { solidMat, glowMat } from '../render/materials.js';
import { COSMETIC_BY_ID } from '../data/cosmetics.js';
import { cloneWeapon } from '../render/ModelCache.js';

function skinColor(def, skinId) {
  const sk = skinId && COSMETIC_BY_ID[skinId];
  return sk ? sk.cor : def.cor;
}

// Monta o MODELO 3D da arma. Silhuetas reconhecíveis (pistola, fuzil, SMG,
// lançador, lâmina de energia, escudo), estilizadas como equipamento de LUZ,
// com cor viva do item/skin. Original — não reproduz modelos/marcas de terceiros.
export function buildDeviceModel(def, skinId = null, { scale = 1, glow = 1 } = {}) {
  const col = skinColor(def, skinId);

  // 1) Modelo suave vindo do Blender (.glb), se disponível.
  const glb = cloneWeapon(def.model, col, glow);
  if (glb) {
    const wrap = new THREE.Group();
    glb.rotation.y = Math.PI;          // alinha o cano para +Z (convenção do jogo)
    wrap.add(glb);
    wrap.updateMatrixWorld(true);
    // Centraliza o modelo no próprio volume → pivô previsível (centro geométrico),
    // para o enquadramento no viewmodel e na vitrine ser consistente.
    const box = new THREE.Box3().setFromObject(glb);
    const c = box.getCenter(new THREE.Vector3());
    glb.position.sub(c);
    const halfZ = (box.max.z - box.min.z) / 2;
    wrap.scale.setScalar(scale);
    wrap.userData.muzzle = new THREE.Vector3(0, 0, halfZ).multiplyScalar(scale);
    wrap.userData.isGlb = true;
    return wrap;
  }

  // 2) Fallback procedural (formas em blocos) — usado se o .glb não carregar.
  const g = new THREE.Group();
  const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
  // Pintura CHAPADA e forte (estilo arena shooter): branco + cor viva + mecânica
  // escura. Quase nada de neon — só a ponta emissora brilha de leve.
  const shell = solidMat(0xeef2fb, { rough: 0.32, metal: 0.18 });   // painel branco
  const metal = solidMat(0x242c42, { rough: 0.45, metal: 0.55 });   // mecânica escura
  const grip  = solidMat(0x161c2d, { rough: 0.65, metal: 0.2 });    // cabo/pega
  const accent = solidMat(col, { rough: 0.35, metal: 0.25 });       // cor sólida viva (a "skin")
  const tip = glowMat(mix(col, 0xffffff, 0.35), 1.35 * glow);       // emissor (único brilho forte)
  const core = glowMat(col, 1.0 * glow);                            // brilho suave (lâmina)
  const mk = (w, h, d, mat, x = 0, y = 0, z = 0, rx = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (rx) m.rotation.x = rx; g.add(m); return m;
  };
  const cyl = (r1, r2, len, mat, { x = 0, y = 0, z = 0, axis = 'z', rz = 0 } = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 16), mat);
    if (axis === 'z') m.rotation.x = Math.PI / 2; else if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (rz) m.rotation.z += rz;
    m.position.set(x, y, z); g.add(m); return m;
  };
  const strip = (len, z, y = 0.055) => { mk(0.018, 0.03, len, accent, 0.052, y, z); mk(0.018, 0.03, len, accent, -0.052, y, z); };
  let frontZ = 0.4;

  switch (def.model) {
    case 'pistol':
      mk(0.1, 0.12, 0.44, shell, 0, 0.01, 0.02);          // corpo/slide
      mk(0.092, 0.05, 0.3, accent, 0, 0.08, 0.04);         // faixa de cor no slide
      mk(0.09, 0.06, 0.38, metal, 0, -0.07, 0.0);          // armação
      cyl(0.04, 0.04, 0.14, metal, { z: 0.26 });           // cano
      mk(0.075, 0.075, 0.07, tip, 0, 0.0, 0.33);           // emissor
      mk(0.1, 0.24, 0.13, grip, 0, -0.2, -0.16, 0.28);     // punho
      mk(0.03, 0.09, 0.03, metal, 0, 0.09, -0.16);         // mira traseira
      strip(0.3, 0.02, 0.07);
      frontZ = 0.36; break;

    case 'rifle':
      mk(0.09, 0.13, 0.5, shell, 0, 0, 0.02);              // corpo/receiver
      mk(0.094, 0.05, 0.34, accent, 0, 0.09, 0.04);        // faixa de cor
      cyl(0.028, 0.028, 0.46, metal, { z: 0.42 });         // cano
      cyl(0.048, 0.048, 0.09, tip, { z: 0.66 });           // freio/emissor
      mk(0.08, 0.09, 0.26, accent, 0, 0.0, 0.3);           // guarda-mão (cor)
      mk(0.05, 0.035, 0.34, metal, 0, 0.1, 0.02);          // trilho superior
      mk(0.04, 0.07, 0.04, metal, 0, 0.14, -0.1);          // alça de mira
      mk(0.08, 0.26, 0.11, metal, 0, -0.2, 0.0, -0.35);    // carregador curvo
      mk(0.08, 0.2, 0.1, grip, 0, -0.16, -0.2, 0.4);       // punho
      mk(0.07, 0.13, 0.3, shell, 0, -0.03, -0.42);         // coronha
      strip(0.44, 0.06, 0.08);
      frontZ = 0.72; break;

    case 'smg':
      mk(0.1, 0.13, 0.34, shell, 0, 0, 0.0);               // corpo compacto
      cyl(0.03, 0.03, 0.18, metal, { z: 0.3 });            // cano curto
      cyl(0.048, 0.048, 0.07, tip, { z: 0.42 });           // emissor
      mk(0.07, 0.26, 0.09, metal, 0, -0.22, -0.02, -0.1);  // carregador
      mk(0.08, 0.17, 0.09, grip, 0, -0.14, -0.14, 0.3);    // punho
      mk(0.05, 0.08, 0.16, shell, 0, 0.02, -0.26);         // coronha dobrável
      strip(0.26, 0.02, 0.07);
      frontZ = 0.46; break;

    case 'launcher':
      cyl(0.1, 0.1, 0.5, shell, { z: 0.12 });              // tubo principal
      cyl(0.14, 0.11, 0.1, metal, { z: 0.4 });             // boca larga
      { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 10, 24), tip);
        ring.position.z = 0.44; g.add(ring); }
      cyl(0.15, 0.15, 0.12, accent, { y: -0.03, z: -0.04, axis: 'x' }); // tambor (cor)
      cyl(0.11, 0.11, 0.06, metal, { y: -0.03, z: -0.04, axis: 'x' });
      mk(0.1, 0.22, 0.12, grip, 0, -0.22, -0.2, 0.3);      // punho
      frontZ = 0.49; break;

    case 'lance': // lâmina de energia (katana)
      { // lâmina
        const blade = mk(0.02, 0.14, 0.92, core, 0, 0.02, 0.46);
        blade.scale.z = 1;
        mk(0.03, 0.05, 0.9, tip, 0, 0.09, 0.46);           // fio luminoso
        mk(0.016, 0.1, 0.7, shell, 0, 0.0, 0.55);          // brilho central
        mk(0.17, 0.05, 0.08, accent, 0, 0, -0.03);         // guarda (tsuba, cor)
        cyl(0.035, 0.035, 0.26, grip, { z: -0.18 });       // cabo
        mk(0.06, 0.06, 0.05, tip, 0, 0, -0.33);            // pomo
      }
      frontZ = 0.92; break;

    case 'shield':
      { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 6), accent);
        sh.rotation.x = Math.PI / 2; g.add(sh);
        const sh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 6), shell);
        sh2.rotation.x = Math.PI / 2; sh2.position.z = -0.02; g.add(sh2);
        const emb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), tip);
        emb.position.z = 0.04; g.add(emb);
        const grp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), grip);
        grp.rotation.z = Math.PI / 2; grp.position.z = -0.08; g.add(grp); }
      frontZ = 0.1; break;

    default:
      mk(0.12, 0.13, 0.44, shell);
      mk(0.07, 0.07, 0.08, tip, 0, 0, 0.3);
      frontZ = 0.36;
  }
  g.scale.setScalar(scale);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.muzzle = new THREE.Vector3(0, 0.02, frontZ * scale); // ponta emissora
  return g;
}

// Pool de projeteis de luz (reutilizados, sem alocacao por quadro).
export class ProjectilePool {
  constructor(scene, quality) {
    this.scene = scene;
    this.quality = quality;
    this.geo = new THREE.SphereGeometry(0.09, 8, 8);
    this.pool = [];
    this.active = [];
    this._mats = new Map();
  }

  _mat(color) {
    if (!this._mats.has(color)) this._mats.set(color, glowMat(color, 2.4));
    return this._mats.get(color);
  }

  spawn(pos, dir, { speed, gravity = 0, color = 0x22d3ee, life = 2.5, owner, tagValue = 1, splash = 0, range = 100 }) {
    let p = this.pool.pop();
    if (!p) {
      p = { mesh: new THREE.Mesh(this.geo, this._mat(color)), vel: new THREE.Vector3(), light: null };
      this.scene.add(p.mesh);
    }
    p.mesh.material = this._mat(color);
    p.mesh.visible = true;
    p.mesh.position.copy(pos);
    p.vel.copy(dir).multiplyScalar(speed);
    p.gravity = gravity;
    p.life = life;
    p.owner = owner;
    p.tagValue = tagValue;
    p.splash = splash;
    p.color = color;
    p.traveled = 0;
    p.range = range;
    this.active.push(p);
    return p;
  }

  _recycle(p) {
    p.mesh.visible = false;
    const i = this.active.indexOf(p);
    if (i >= 0) this.active.splice(i, 1);
    this.pool.push(p);
  }

  // onHit(p, point, target|null) -> return true se deve remover.
  update(dt, resolve) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.life -= dt;
      if (p.gravity) p.vel.y -= p.gravity * dt;
      const step = p.vel.clone().multiplyScalar(dt);
      const dist = step.length();
      p.traveled += dist;
      const from = p.mesh.position.clone();
      p.mesh.position.add(step);
      // Resolucao de colisao fornecida pelo Combat.
      const hit = resolve(p, from, p.mesh.position);
      if (hit || p.life <= 0 || p.traveled > p.range) this._recycle(p);
    }
  }

  clear() {
    for (const p of [...this.active]) this._recycle(p);
  }

  dispose() {
    this.clear();
    for (const p of this.pool) this.scene.remove(p.mesh);
    this.pool.length = 0;
    this.geo.dispose();
  }
}
