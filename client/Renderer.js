import * as THREE from 'three';
import { GRID_WIDTH, GRID_HEIGHT } from '/shared/constants.js';
import { PALETTE } from './ArtDirection.js';

export default class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.renderer = null;
    this.camera = null;
    this.shakeIntensity = 0;
    this.shakeDecay = 5;
    this.originalCameraPos = new THREE.Vector3();
  }

  async init() {
    // Try WebGPU first, fallback to WebGL
    try {
      this.renderer = new THREE.WebGPURenderer({
        canvas: this.canvas,
        antialias: true,
      });
      await this.renderer.init();
      console.log('Using WebGPU renderer');
    } catch (e) {
      console.warn('WebGPU not available, falling back to WebGL:', e.message);
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
      });
    }

    if (this.renderer.shadowMap) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(this.getPixelRatio());
    this.renderer.setClearColor(PALETTE.backdrop);
    if ('toneMapping' in this.renderer) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
    }

    // Isometric-ish camera
    const centerX = GRID_WIDTH / 2;
    const centerY = GRID_HEIGHT / 2;
    const fov = 50;
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 100);
    this.camera.position.set(centerX, 22, centerY + 8);
    this.camera.lookAt(centerX, 0, centerY);
    this.originalCameraPos.copy(this.camera.position);

    // Warm workshop lighting
    const ambientLight = new THREE.AmbientLight(0xf2e5c8, 1.15);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff1d5, 1.7);
    dirLight.position.set(centerX - 8, 21, centerY + 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 65;
    dirLight.shadow.camera.left = -24;
    dirLight.shadow.camera.right = 24;
    dirLight.shadow.camera.top = 24;
    dirLight.shadow.camera.bottom = -24;
    dirLight.shadow.bias = -0.0004;
    this.scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xc0d8ff, 0.32);
    fillLight.position.set(centerX + 14, 10, centerY - 16);
    this.scene.add(fillLight);

    const hemiLight = new THREE.HemisphereLight(0xf8efd6, 0x5a4939, 0.58);
    this.scene.add(hemiLight);

    const bounceLight = new THREE.PointLight(0xf9d98a, 0.22, 40);
    bounceLight.position.set(centerX, 4, centerY + 2);
    this.scene.add(bounceLight);

    // Handle resize
    window.addEventListener('resize', () => this.onResize());
  }

  getPixelRatio() {
    const narrowViewport = Math.min(window.innerWidth, window.innerHeight) < 640;
    const cap = narrowViewport ? 1.25 : 1.5;
    return Math.min(window.devicePixelRatio || 1, cap);
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.getPixelRatio());
  }

  shake(intensity = 0.3) {
    this.shakeIntensity = intensity;
  }

  update(dt) {
    // Camera shake
    if (this.shakeIntensity > 0) {
      this.camera.position.x = this.originalCameraPos.x + (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y = this.originalCameraPos.y + (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity -= this.shakeDecay * dt;
      if (this.shakeIntensity <= 0) {
        this.shakeIntensity = 0;
        this.camera.position.copy(this.originalCameraPos);
      }
    }
  }

  render() {
    if (this.renderer.renderAsync) {
      this.renderer.renderAsync(this.scene, this.camera);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  addToScene(obj) {
    this.scene.add(obj);
  }

  removeFromScene(obj) {
    this.scene.remove(obj);
  }
}
