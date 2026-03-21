import * as THREE from 'three';
import { BOMB_FUSE_TIME } from '/shared/constants.js';
import {
  BOMB_BASE_Y,
  FLOOR_DECAL_Y,
  PALETTE,
  createBasicMaterial,
  createStandardMaterial,
  createToonMaterial,
  mixColors,
} from './ArtDirection.js';

const FUSE_TIME_S = BOMB_FUSE_TIME / 1000;

export default class BombModel {
  constructor(renderer, gx, gy) {
    this.renderer = renderer;
    this.group = new THREE.Group();
    this.time = 0;
    this.spawnTime = 0;
    this.gx = gx;
    this.gy = gy;
    this.baseY = BOMB_BASE_Y;
    const floorOffsetY = FLOOR_DECAL_Y - this.baseY;

    const shadow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.46, 0.02, 18),
      createBasicMaterial(0x1d1620, { transparent: true, opacity: 0.26 })
    );
    shadow.position.y = floorOffsetY;
    shadow.scale.set(1, 1, 0.84);
    this.group.add(shadow);

    this.floorMark = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 22),
      createBasicMaterial(PALETTE.cream, {
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.floorMark.rotation.x = -Math.PI / 2;
    this.floorMark.position.y = floorOffsetY + 0.002;
    this.group.add(this.floorMark);

    this.floorRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.03, 8, 22),
      createBasicMaterial(PALETTE.brass, {
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    this.floorRing.rotation.x = Math.PI / 2;
    this.floorRing.position.y = floorOffsetY + 0.008;
    this.group.add(this.floorRing);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.4, 0.12, 16),
      createToonMaterial(PALETTE.creamShade)
    );
    plinth.position.y = 0.07;
    this.group.add(plinth);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.042, 8, 22),
      createStandardMaterial(PALETTE.brass, { roughness: 0.28, metalness: 0.48 })
    );
    collar.position.y = 0.27;
    collar.rotation.x = Math.PI / 2;
    this.group.add(collar);

    this.bodyMat = createStandardMaterial(PALETTE.slateDeep, {
      roughness: 0.24,
      metalness: 0.18,
      emissive: mixColors(PALETTE.slateDeep, PALETTE.warmBrick, 0.08),
      emissiveIntensity: 0.18,
    });
    this.body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 18), this.bodyMat);
    this.body.position.y = 0.46;
    this.body.castShadow = true;
    this.group.add(this.body);

    const topDial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14),
      createToonMaterial(PALETTE.cream)
    );
    topDial.position.y = 0.72;
    this.group.add(topDial);

    const topDialRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.024, 6, 20),
      createStandardMaterial(PALETTE.brassDark, { roughness: 0.26, metalness: 0.42 })
    );
    topDialRing.position.y = 0.75;
    topDialRing.rotation.x = Math.PI / 2;
    this.group.add(topDialRing);

    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.23, 0.03, 0.05),
        createToonMaterial(i % 2 === 0 ? PALETTE.warmBrick : PALETTE.brass)
      );
      spoke.position.y = 0.75;
      spoke.rotation.y = (Math.PI / 4) + i * (Math.PI / 2);
      this.group.add(spoke);
    }

    const pointer = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.22, 3),
      createToonMaterial(PALETTE.emberCore)
    );
    pointer.position.set(0.08, 0.78, -0.03);
    pointer.rotation.x = Math.PI / 2;
    pointer.rotation.z = -0.45;
    this.group.add(pointer);

    const crestBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.09, 8),
      createStandardMaterial(PALETTE.brass, { roughness: 0.26, metalness: 0.46 })
    );
    crestBolt.position.y = 0.83;
    this.group.add(crestBolt);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.13, 0.12, 12),
      createStandardMaterial(PALETTE.brassDark, { roughness: 0.3, metalness: 0.42 })
    );
    cap.position.y = 0.95;
    this.group.add(cap);

    this.keyPivot = new THREE.Group();
    this.keyPivot.position.set(0, 0.66, 0.1);
    this.group.add(this.keyPivot);

    const keyShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8),
      createStandardMaterial(PALETTE.brass, { roughness: 0.24, metalness: 0.45 })
    );
    keyShaft.rotation.x = Math.PI / 2;
    this.keyPivot.add(keyShaft);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.026, 0.07),
        createStandardMaterial(PALETTE.brass, { roughness: 0.24, metalness: 0.45 })
      );
      wing.position.set(side * 0.08, 0, 0.02);
      this.keyPivot.add(wing);
    }

    const keyLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.045, 0.012, 6, 12),
      createStandardMaterial(PALETTE.brassDark, { roughness: 0.28, metalness: 0.4 })
    );
    keyLoop.position.z = -0.12;
    keyLoop.rotation.y = Math.PI / 2;
    this.keyPivot.add(keyLoop);

    this.fuse = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.024, 0.34, 6),
      createToonMaterial(PALETTE.warmBrick)
    );
    this.fuse.position.set(0.04, 1.12, 0);
    this.fuse.rotation.z = 0.32;
    this.group.add(this.fuse);

    const tassel = new THREE.Mesh(
      new THREE.ConeGeometry(0.03, 0.08, 5),
      createToonMaterial(PALETTE.cream)
    );
    tassel.position.set(0.14, 1.28, 0);
    tassel.rotation.z = 0.32;
    this.group.add(tassel);

    this.sparkMat = createBasicMaterial(PALETTE.ember, {
      transparent: true,
      opacity: 0.92,
    });
    this.spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), this.sparkMat);
    this.spark.position.set(0.14, 1.28, 0);
    this.group.add(this.spark);

    this.sparkLight = new THREE.PointLight(PALETTE.ember, 0.8, 3.6);
    this.sparkLight.position.copy(this.spark.position);
    this.group.add(this.sparkLight);

    this.group.position.set(gx + 0.5, this.baseY, gy + 0.5);
    renderer.addToScene(this.group);
  }

  update(dt) {
    this.time += dt;
    this.spawnTime += dt;

    const life = Math.min(1, this.spawnTime / FUSE_TIME_S);

    if (this.spawnTime < 0.3) {
      const t = this.spawnTime / 0.3;
      const bounce = 1 + Math.sin(t * Math.PI) * 0.3 * (1 - t);
      const squash = 1 - Math.sin(t * Math.PI) * 0.15 * (1 - t);
      this.group.scale.set(bounce, squash, bounce);
    } else {
      this.group.scale.set(1, 1, 1);
    }

    const pulseFreq = 7 + life * 13;
    const pulseAmp = 0.05 + life * 0.08;
    const pulse = 1 + Math.sin(this.time * pulseFreq) * pulseAmp;
    this.body.scale.set(pulse, 1 - pulseAmp * 0.2, pulse);
    this.keyPivot.rotation.z = Math.sin(this.time * (2 + life * 4)) * (0.18 + life * 0.1);
    this.floorRing.scale.set(1 + pulseAmp * 0.4 + life * 0.08, 1 + pulseAmp * 0.4 + life * 0.08, 1);
    this.floorMark.material.opacity = 0.14 + life * 0.1 + Math.sin(this.time * 6) * 0.03;
    this.floorRing.material.opacity = 0.4 + life * 0.2;

    if (life > 0.7) {
      const redMix = (life - 0.7) / 0.3;
      this.bodyMat.color.setHex(mixColors(PALETTE.slateDeep, PALETTE.warmBrick, redMix * 0.8));
      this.bodyMat.emissive.setHex(mixColors(PALETTE.slateDeep, PALETTE.ember, redMix * 0.7));
      this.floorRing.material.color.setHex(mixColors(PALETTE.brass, PALETTE.warmBrick, redMix * 0.9));
    }

    this.fuse.scale.y = Math.max(0.1, 1 - life * 0.88);
    this.fuse.position.y = 1.12 - (1 - this.fuse.scale.y) * 0.17;

    const sparkScale = 1 + life * 1.2;
    this.spark.scale.set(sparkScale, sparkScale, sparkScale);
    this.spark.position.y = this.fuse.position.y + this.fuse.scale.y * 0.16;
    this.spark.rotation.y += dt * (3 + life * 5);

    const flicker = Math.sin(this.time * (18 + life * 24)) > 0 ? PALETTE.ember : PALETTE.emberCore;
    this.sparkMat.color.setHex(flicker);
    this.sparkLight.intensity = 0.45 + life * 0.9 + Math.random() * 0.2;
    this.sparkLight.position.copy(this.spark.position);
  }

  destroy() {
    this.renderer.removeFromScene(this.group);
    this.group.traverse((child) => {
      if (child.isMesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
  }
}
