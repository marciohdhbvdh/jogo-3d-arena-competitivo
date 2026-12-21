// Renderer.js — encapsula o WebGLRenderer, a câmera principal e o pipeline de
// pós-processamento (brilho/bloom para o neon). Aplica o perfil de qualidade
// (pixel ratio, sombras, escala de resolução) e trata redimensionamento.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { resolveQuality } from '../core/Perf.js';

export class Renderer {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;
    this.q = resolveQuality(settings);

    let gl;
    try {
      gl = new THREE.WebGLRenderer({
        canvas,
        antialias: this.q.antialias,
        powerPreference: 'high-performance',
        stencil: false,
      });
    } catch (e) {
      this.failed = true;
      this.error = e;
      return;
    }
    this.gl = gl;
    gl.setClearColor(0x05070f, 1);
    gl.shadowMap.enabled = this.q.shadows;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 0.8;

    this.camera = new THREE.PerspectiveCamera(settings.data.camera.fov, 1, 0.1, this.q.drawDistance);

    this._buildComposer();
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  _buildComposer() {
    if (this.failed) return;
    this.composer = null;
    if (!this.q.post) return;
    const composer = new EffectComposer(this.gl);
    const rp = new RenderPass(new THREE.Scene(), this.camera);
    composer.addPass(rp);
    const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight),
      this.q.label === 'Alto' ? 0.5 : 0.4,     // força
      0.5,                                      // raio
      0.92);                                    // limiar alto: só emissivos neon brilham (piso claro não estoura)
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    this.composer = composer;
    this.renderPass = rp;
    this.bloomPass = bloom;
  }

  applyQuality() {
    this.q = resolveQuality(this.settings);
    if (this.failed) return;
    this.gl.shadowMap.enabled = this.q.shadows;
    this.camera.far = this.q.drawDistance;
    this.camera.updateProjectionMatrix();
    this._buildComposer();
    this.resize();
  }

  setFov(fov) {
    if (this.failed) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }

  resize() {
    if (this.failed) return;
    const w = innerWidth, h = innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, this.q.pixelRatioCap) * this.q.resScale;
    this.gl.setPixelRatio(dpr);
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
      this.bloomPass?.setSize(w, h);
    }
  }

  render(scene, camera = this.camera) {
    if (this.failed) return;
    if (this.composer) {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
      this.composer.render();
    } else {
      this.gl.render(scene, camera);
    }
  }

  dispose() { if (!this.failed) this.gl.dispose(); }
}
