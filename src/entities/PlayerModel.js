// PlayerModel.js — avatar esportivo estilizado com formas ARREDONDADAS (cápsulas
// e esferas), silhueta limpa e proporções atléticas. Dois tons (traje colorido +
// painéis claros), capacete liso com visor envolvente e acentos luminosos.
// Animação procedural: parado, caminhar, correr, pular, cair, aterrissar, deslizar.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { solidMat, glowMat } from '../render/materials.js';
import { CHAR_BY_ID } from '../data/characters.js';

// Fatores de porte por silhueta (multiplicam a base atlética).
const BUILD = {
  atleta:   { h: 1.0,  w: 1.0,  leg: 1.0 },
  robusto:  { h: 0.96, w: 1.18, leg: 0.92 },
  esguio:   { h: 1.05, w: 0.86, leg: 1.08 },
  compacto: { h: 0.86, w: 1.06, leg: 0.8 },
};

// Base (unidades, pés em y=0).
const BASE = {
  legLen: 0.92, torsoH: 0.66, torsoW: 0.5, torsoD: 0.34,
  headR: 0.24, armR: 0.1, legR: 0.13,
};

export class PlayerModel {
  constructor(charId = 'char_nova', colorIdx = 0, accessory = null) {
    this.group = new THREE.Group();
    this.t = Math.random() * 6;
    this.anim = { state: 'idle', speed: 0 };
    this._geos = [];
    this._build(charId, colorIdx, accessory);
  }

  _cap(r, len, mat, sx = 1, sz = 1) {
    const g = new THREE.CapsuleGeometry(r, len, 6, 14);
    this._geos.push(g);
    const m = new THREE.Mesh(g, mat);
    m.scale.set(sx, 1, sz);
    return m;
  }
  _ball(r, mat) {
    const g = new THREE.SphereGeometry(r, 16, 12);
    this._geos.push(g);
    return new THREE.Mesh(g, mat);
  }
  // Bloco ARREDONDADO (estilo Roblox/arena): cantos macios, volume cheio.
  _rbox(w, h, d, mat, radius = null) {
    const r = radius ?? Math.min(w, h, d) * 0.28;
    const g = new RoundedBoxGeometry(w, h, d, 3, r);
    this._geos.push(g);
    return new THREE.Mesh(g, mat);
  }

  _build(charId, colorIdx, accessory) {
    const char = CHAR_BY_ID[charId] || CHAR_BY_ID['char_nova'];
    const b = BUILD[char.silhueta] || BUILD.atleta;
    const P = {
      legLen: BASE.legLen * b.leg * b.h,
      torsoH: BASE.torsoH * b.h,
      torsoW: BASE.torsoW * b.w,
      torsoD: BASE.torsoD * b.w,
      headR: BASE.headR * (0.95 + b.w * 0.05),
      armR: BASE.armR * b.w,
      legR: BASE.legR * b.w,
    };
    this.P = P;

    const primary = char.cores[colorIdx] ?? char.cores[0];
    const accent = primary;
    const suit = mix(primary, 0xffffff, 0.06);
    const suitDark = mix(primary, 0x1b2440, 0.45);
    const panel = 0xeef3fc;

    const matSuit = solidMat(suit, { rough: 0.38, metal: 0.18 });
    const matDark = solidMat(suitDark, { rough: 0.5, metal: 0.25 });
    const matPanel = solidMat(panel, { rough: 0.4, metal: 0.12 });
    const matGlove = solidMat(mix(primary, 0x0d1222, 0.55), { rough: 0.45, metal: 0.3 });
    const matBoot = solidMat(mix(primary, 0x0b1020, 0.62), { rough: 0.4, metal: 0.35 });
    const matHelmet = solidMat(mix(primary, 0xf4f8ff, 0.5), { rough: 0.28, metal: 0.22 });
    const matGlass = solidMat(0x0b1020, { rough: 0.12, metal: 0.7 });
    const matGlow = glowMat(accent, 2.2);
    const matEye = glowMat(0xeafcff, 2.6);
    this._mats = { matSuit, matDark, matPanel, matGlove, matBoot, matGlow };

    const g = this.group;
    this.height = P.legLen + P.torsoH + P.headR * 2;

    // ---- Pelve (pivô inferior) ----
    const pelvis = new THREE.Group();
    pelvis.position.y = P.legLen;
    g.add(pelvis); this.pelvis = pelvis;

    // Quadril (bloco arredondado).
    const hip = this._rbox(P.torsoW * 0.92, P.torsoH * 0.34, P.torsoD * 0.92, matDark);
    hip.position.y = 0.04; pelvis.add(hip);

    // ---- Torso (cápsula larga, dois tons) ----
    const torso = new THREE.Group();
    torso.position.y = P.torsoH * 0.5 + 0.04;
    pelvis.add(torso); this.torso = torso;

    const chestCore = this._rbox(P.torsoW * 1.02, P.torsoH, P.torsoD, matSuit);
    torso.add(chestCore);
    // Peitoral claro (placa frontal).
    const plate = this._rbox(P.torsoW * 0.72, P.torsoH * 0.6, P.torsoD * 0.5, matPanel);
    plate.position.set(0, P.torsoH * 0.06, P.torsoD * 0.5); torso.add(plate);
    // Emblema luminoso.
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(P.torsoW * 0.16, 0), matGlow);
    this._geos.push(emblem.geometry);
    emblem.position.set(0, P.torsoH * 0.06, P.torsoD * 0.56); torso.add(emblem);
    // Faixa luminosa na cintura.
    const beltG = new THREE.TorusGeometry(P.torsoW * 0.5, 0.03, 8, 24);
    this._geos.push(beltG);
    const belt = new THREE.Mesh(beltG, matGlow);
    belt.rotation.x = Math.PI / 2; belt.scale.set(1.15, 0.78, 1); belt.position.y = -P.torsoH * 0.42; torso.add(belt);

    // ---- Pescoço + cabeça ----
    const neck = this._rbox(P.headR * 0.8, P.headR * 0.34, P.headR * 0.8, matDark);
    neck.position.y = P.torsoH * 0.5; torso.add(neck);
    const head = new THREE.Group();
    head.position.y = P.torsoH * 0.5 + P.headR * 1.05; torso.add(head); this.head = head;
    // Cabeça cúbica arredondada (estilo Roblox), um pouco mais larga que alta.
    const hW = P.headR * 1.7, hH = P.headR * 1.5, hD = P.headR * 1.6;
    const skull = this._rbox(hW, hH, hD, matHelmet, P.headR * 0.34);
    head.add(skull);
    // Faixa/visor de cor na frente.
    const band = this._rbox(hW * 0.9, hH * 0.34, hD * 0.5, matGlass, hH * 0.14);
    band.position.set(0, hH * 0.08, hD * 0.5); head.add(band);
    // Olhos luminosos sobre a faixa.
    for (const s of [-1, 1]) {
      const eye = this._rbox(hW * 0.14, hH * 0.14, 0.03, matEye, hW * 0.05);
      eye.position.set(s * hW * 0.24, hH * 0.08, hD * 0.62); head.add(eye);
    }

    // ---- Braços ----
    this.armL = this._arm(P, matSuit, matPanel, matGlove, matDark);
    this.armR = this._arm(P, matSuit, matPanel, matGlove, matDark);
    this.armL.root.position.set(+(P.torsoW * 0.62), P.torsoH * 0.34, 0);
    this.armR.root.position.set(-(P.torsoW * 0.62), P.torsoH * 0.34, 0);
    torso.add(this.armL.root, this.armR.root);

    // ---- Pernas ----
    this.legL = this._leg(P, matSuit, matPanel, matBoot, matDark, matGlow);
    this.legR = this._leg(P, matSuit, matPanel, matBoot, matDark, matGlow);
    this.legL.root.position.set(+P.torsoW * 0.28, 0, 0);
    this.legR.root.position.set(-P.torsoW * 0.28, 0, 0);
    pelvis.add(this.legL.root, this.legR.root);

    this._accessory(accessory, head, torso, matGlow, P);

    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  }

  _arm(P, matSuit, matPanel, matGlove, matDark) {
    const root = new THREE.Group();
    const aw = P.armR * 2.1, ad = P.armR * 2.1;        // braços encorpados
    const shoulder = this._rbox(aw * 1.1, aw * 0.6, ad * 1.1, matPanel, aw * 0.3);
    shoulder.position.y = P.armR * 0.1; root.add(shoulder);
    const upLen = P.torsoH * 0.56;
    const upper = this._rbox(aw, upLen, ad, matSuit); upper.position.y = -upLen * 0.5 - P.armR * 0.3; root.add(upper);
    const elbow = new THREE.Group(); elbow.position.y = -(upLen + P.armR * 0.4); root.add(elbow);
    const loLen = P.torsoH * 0.5;
    const lower = this._rbox(aw * 0.92, loLen, ad * 0.92, matPanel); lower.position.y = -loLen * 0.5; elbow.add(lower);
    const hand = this._rbox(aw * 1.02, aw * 0.8, ad * 1.05, matGlove, aw * 0.32);
    hand.position.y = -(loLen + aw * 0.3); elbow.add(hand);
    return { root, upper, elbow, lower };
  }

  _leg(P, matSuit, matPanel, matBoot, matDark, matGlow) {
    const root = new THREE.Group();
    const lw = P.legR * 2.2, ld = P.legR * 2.2;        // pernas encorpadas
    const upLen = P.legLen * 0.52;
    const upper = this._rbox(lw, upLen, ld, matSuit); upper.position.y = -upLen * 0.5; root.add(upper);
    const knee = new THREE.Group(); knee.position.y = -(upLen + P.legR * 0.2); root.add(knee);
    const loLen = P.legLen * 0.46;
    const lower = this._rbox(lw * 0.94, loLen, ld * 0.94, matSuit); lower.position.y = -loLen * 0.5; knee.add(lower);
    // Bota: bloco arredondado que avança à frente + faixa luminosa.
    const boot = this._rbox(lw * 1.02, lw * 0.7, ld * 1.5, matBoot, lw * 0.3);
    boot.position.set(0, -(loLen + lw * 0.25), ld * 0.35); knee.add(boot);
    const stripe = this._rbox(lw * 1.04, lw * 0.14, ld * 1.0, matGlow, lw * 0.06);
    stripe.position.set(0, -(loLen * 0.55), 0); knee.add(stripe);
    return { root, upper, knee, lower };
  }

  _accessory(acc, head, torso, matGlow, P) {
    if (!acc) return;
    if (acc === 'acc_visor') {
      const g = new THREE.TorusGeometry(P.headR * 0.8, 0.03, 8, 24, Math.PI);
      this._geos.push(g);
      const v = new THREE.Mesh(g, matGlow); v.rotation.set(Math.PI * 0.5, 0, 0);
      v.position.set(0, P.headR * 0.3, P.headR * 0.7); v.scale.set(1, 0.6, 1); head.add(v);
    } else if (acc === 'acc_coroa') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sg = new THREE.ConeGeometry(0.04, 0.16, 6); this._geos.push(sg);
        const spike = new THREE.Mesh(sg, matGlow);
        spike.position.set(Math.cos(a) * P.headR * 0.7, P.headR * 0.95, Math.sin(a) * P.headR * 0.7);
        head.add(spike);
      }
    } else if (acc === 'acc_asas') {
      for (const s of [-1, 1]) {
        const wg = new THREE.ConeGeometry(0.16, 0.7, 4); this._geos.push(wg);
        const w = new THREE.Mesh(wg, matGlow);
        w.position.set(s * (P.torsoW * 0.6), 0, -P.torsoD * 0.6);
        w.rotation.set(Math.PI / 2, 0, s * 0.6); torso.add(w);
      }
    }
  }

  setAnim(state, speed = 0) { this.anim.state = state; this.anim.speed = speed; }

  update(dt) {
    this.t += dt;
    const { state } = this.anim;
    const s = this;
    const set = (limb, x) => { if (limb) limb.root.rotation.x = x; };
    const legLen = this.P.legLen;

    if (state === 'walk' || state === 'run') {
      const freq = state === 'run' ? 11 : 7;
      const amp = state === 'run' ? 0.95 : 0.55;
      const ph = this.t * freq;
      set(s.legL, Math.sin(ph) * amp);
      set(s.legR, Math.sin(ph + Math.PI) * amp);
      s.legL.knee.rotation.x = Math.max(0, -Math.sin(ph)) * 0.9;
      s.legR.knee.rotation.x = Math.max(0, -Math.sin(ph + Math.PI)) * 0.9;
      set(s.armL, Math.sin(ph + Math.PI) * amp * 0.7);
      set(s.armR, Math.sin(ph) * amp * 0.7);
      s.armL.elbow.rotation.x = 0.4; s.armR.elbow.rotation.x = 0.4;
      s.pelvis.position.y = legLen + Math.abs(Math.sin(ph)) * 0.05;
      s.torso.rotation.y = Math.sin(ph) * 0.07;
      s.head.rotation.z = Math.sin(ph) * 0.03;
    } else if (state === 'jump') {
      set(s.legL, -0.5); set(s.legR, -0.7); s.legR.knee.rotation.x = 0.9;
      set(s.armL, -1.6); set(s.armR, -1.4);
    } else if (state === 'fall') {
      set(s.legL, 0.25); set(s.legR, 0.45);
      set(s.armL, -2.1); set(s.armR, -2.1);
    } else if (state === 'land') {
      set(s.legL, 0.55); set(s.legR, 0.55);
      s.legL.knee.rotation.x = 1.0; s.legR.knee.rotation.x = 1.0;
      set(s.armL, -0.7); set(s.armR, -0.7);
      s.pelvis.position.y = legLen - 0.14;
    } else if (state === 'slide') {
      s.group.rotation.x = -0.25;
      set(s.legL, -0.4); set(s.legR, 1.0); s.legR.knee.rotation.x = 1.3;
      set(s.armL, -0.5); set(s.armR, 0.7);
      s.pelvis.position.y = legLen - 0.28;
    } else { // idle
      const br = Math.sin(this.t * 2) * 0.04;
      set(s.legL, lerp(s.legL.root.rotation.x, 0, 0.2));
      set(s.legR, lerp(s.legR.root.rotation.x, 0, 0.2));
      set(s.armL, 0.1 + br); set(s.armR, 0.1 - br);
      s.armL.elbow.rotation.x = 0.2; s.armR.elbow.rotation.x = 0.2;
      s.legL.knee.rotation.x = 0; s.legR.knee.rotation.x = 0;
      s.pelvis.position.y = legLen + br * 0.4;
      s.torso.rotation.y = 0;
      s.head.rotation.z = 0;
      s.head.rotation.y = Math.sin(this.t * 0.7) * 0.15;
    }
    if (state !== 'slide') s.group.rotation.x = lerp(s.group.rotation.x, 0, 0.2);
  }

  dispose() {
    for (const g of this._geos) g.dispose?.();
    this._geos.length = 0;
  }
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}
