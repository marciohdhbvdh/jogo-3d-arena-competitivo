// Preview.js — renderizador 3D independente e leve para prévias de inventário,
// personalização e resultados. Usa seu próprio canvas pequeno, roda apenas
// enquanto visível e permite girar o modelo com mouse ou controle/arraste.
import * as THREE from 'three';

export class Preview {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'preview-canvas';
    this.canvas.style.cssText = 'width:100%;height:100%;display:block;cursor:grab;touch-action:none';
    try {
      this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    } catch (e) { this.failed = true; return; }
    this.gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.camera.position.set(0, 0.4, 4);

    this.scene.add(new THREE.HemisphereLight(0x9fb0e0, 0x20283f, 1.25));
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(3, 5, 4); this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.6); fill.position.set(2, 1, 5); this.scene.add(fill);
    const rim = new THREE.DirectionalLight(0x22d3ee, 0.9); rim.position.set(-4, 2, -3); this.scene.add(rim);

    this.turntable = new THREE.Group();
    this.scene.add(this.turntable);

    // Pedestal luminoso (balcão do item), estilo vitrine.
    this.rim = rim;
    this.pedestal = new THREE.Group();
    this._pedMats = [];
    const mkRing = (ri, ro, op) => {
      const geo = new THREE.RingGeometry(ri, ro, 64);
      const mat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false });
      const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; this._pedMats.push(mat); return m;
    };
    this.pedestal.add(mkRing(0.92, 1.0, 0.95));
    this.pedestal.add(mkRing(1.08, 1.12, 0.5));
    const discGeo = new THREE.CircleGeometry(0.95, 48);
    const discMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
    const disc = new THREE.Mesh(discGeo, discMat); disc.rotation.x = -Math.PI / 2; this._pedMats.push(discMat);
    this.pedestal.add(disc);
    this.pedestal.visible = false;
    this.scene.add(this.pedestal);

    this.autoRotate = true;
    this._drag = false; this._px = 0;
    this._running = false;
    this._bindDrag();
  }

  _bindDrag() {
    const down = (x) => { this._drag = true; this._px = x; this.canvas.style.cursor = 'grabbing'; };
    const move = (x) => { if (!this._drag) return; this.turntable.rotation.y += (x - this._px) * 0.01; this._px = x; this.autoRotate = false; };
    const up = () => { this._drag = false; this.canvas.style.cursor = 'grab'; };
    this.canvas.addEventListener('pointerdown', (e) => { down(e.clientX); this.canvas.setPointerCapture?.(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => move(e.clientX));
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
  }

  setModel(obj, { frame = true } = {}) {
    this.turntable.clear();
    if (this._obj && this._obj.userData.disposeModel) this._obj.userData.disposeModel();
    this._obj = obj;
    if (!obj) { this.pedestal.visible = false; return; }
    this.turntable.add(obj);
    this.turntable.rotation.set(0, 0.4, 0);
    this.autoRotate = true;
    if (frame) this._frame(obj);
    this.pedestal.visible = true;
  }

  // Recolore o pedestal e a luz de recorte conforme a cor (raridade/item).
  setAccent(hex) {
    const c = new THREE.Color(hex);
    for (const m of this._pedMats) m.color.copy(c);
    if (this.rim) this.rim.color.copy(c);
  }

  _frame(obj) {
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    obj.position.sub(center); // centraliza
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const dist = maxDim / (2 * Math.tan((this.camera.fov * Math.PI / 180) / 2)) * 1.5;
    this.camera.position.set(0, size.y * 0.1, dist + 0.5);
    this.camera.lookAt(0, 0, 0);
    // Posiciona o pedestal sob o modelo, dimensionado ao footprint.
    const foot = Math.max(size.x, size.z) * 0.62 + 0.12;
    this.pedestal.position.y = -size.y / 2 - 0.02;
    this.pedestal.scale.setScalar(Math.max(0.5, foot));
  }

  mount(container) {
    if (this.failed) { container.appendChild(document.createTextNode('Prévia 3D indisponível')); return; }
    this._container = container;
    container.appendChild(this.canvas);
    this.resize();
    this.start();
  }
  unmount() {
    this.stop();
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }

  resize() {
    if (this.failed || !this._container) return;
    const w = this._container.clientWidth || 300, hh = this._container.clientHeight || 300;
    this.gl.setSize(w, hh, false);
    this.camera.aspect = w / hh;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.failed || this._running) return;
    this._running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this._running) return;
      const dt = (now - last) / 1000; last = now;
      if (this.autoRotate) this.turntable.rotation.y += dt * 0.6;
      if (this._obj?.userData.update) this._obj.userData.update(dt);
      this.resize();
      this.gl.render(this.scene, this.camera);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }
  stop() { this._running = false; if (this._raf) cancelAnimationFrame(this._raf); }

  dispose() { this.stop(); this.gl?.dispose?.(); }
}
