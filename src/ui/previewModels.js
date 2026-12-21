// previewModels.js — monta objetos 3D para as prévias de inventário/personalização.
import * as THREE from 'three';
import { buildDeviceModel } from '../entities/Device.js';
import { PlayerModel } from '../entities/PlayerModel.js';
import { glowMat, solidMat } from '../render/materials.js';

export function deviceModel(def, skinId) {
  const m = buildDeviceModel(def, skinId, { scale: 2.4 });
  m.userData.update = (dt) => {}; // o turntable já gira
  return m;
}

export function characterModel(charId, colorIdx, accessory) {
  const pm = new PlayerModel(charId, colorIdx, accessory);
  const g = new THREE.Group();
  g.add(pm.group);
  pm.setAnim('idle');
  g.userData.update = (dt) => pm.update(dt);
  g.userData.disposeModel = () => pm.dispose();
  return g;
}

export function trailModel(cos) {
  const g = new THREE.Group();
  const col = cos.cor;
  // Representa um rastro: esferas em arco.
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.18 - i * 0.012, 10, 10), glowMat(col, 2));
    s.position.set(-1 + i * 0.22, Math.sin(i * 0.5) * 0.3, 0);
    s.material = glowMat(col, 2.2 - i * 0.15);
    g.add(s);
  }
  return g;
}

export function shieldModel(cos) {
  const g = new THREE.Group();
  const col = cos.cor;
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 6), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2, transparent: true, opacity: 0.5 }));
  sh.rotation.x = Math.PI / 2; g.add(sh);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 24), glowMat(col, 2));
  g.add(rim);
  return g;
}

export function accessoryModel(cos) {
  // Mostra o acessório sobre um avatar neutro.
  return characterModel('char_nova', 0, cos.id);
}
