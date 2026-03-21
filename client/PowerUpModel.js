import * as THREE from 'three';
import {
  FLOOR_DECAL_Y,
  PALETTE,
  POWERUP_BASE_Y,
  createBasicMaterial,
  createStandardMaterial,
  createToonMaterial,
  mixColors,
} from './ArtDirection.js';

const POWERUP_VISUALS = {
  flame: {
    baseColor: PALETTE.warmBrick,
    accentColor: PALETTE.emberCore,
    accentSoft: mixColors(PALETTE.warmBrick, PALETTE.emberCore, 0.46),
    decalStyle: 'radial',
    lightColor: PALETTE.emberCore,
    lightIntensity: 0.74,
    lightDistance: 4.2,
    animationProfile: 'flame',
    hudAccentClass: 'flame',
  },
  bomb: {
    baseColor: PALETTE.slateDeep,
    accentColor: PALETTE.brass,
    accentSoft: mixColors(PALETTE.slate, PALETTE.brass, 0.3),
    decalStyle: 'dense-ring',
    lightColor: mixColors(PALETTE.brass, PALETTE.paper, 0.25),
    lightIntensity: 0.48,
    lightDistance: 3.4,
    animationProfile: 'bomb',
    hudAccentClass: 'bomb',
  },
  speed: {
    baseColor: PALETTE.cobalt,
    accentColor: PALETTE.cream,
    accentSoft: mixColors(PALETTE.cobalt, PALETTE.paper, 0.34),
    decalStyle: 'spiral',
    lightColor: mixColors(PALETTE.cobalt, PALETTE.paper, 0.44),
    lightIntensity: 0.68,
    lightDistance: 4.1,
    animationProfile: 'speed',
    hudAccentClass: 'speed',
  },
};

function setShadow(mesh, castShadow = true) {
  mesh.castShadow = castShadow;
  mesh.receiveShadow = castShadow;
  return mesh;
}

function orientFloorMesh(mesh, y) {
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

function makeDecalMaterial(color, opacity) {
  return createBasicMaterial(color, {
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export default class PowerUpModel {
  constructor(renderer, type, x, y) {
    this.renderer = renderer;
    this.group = new THREE.Group();
    this.time = Math.random() * Math.PI * 2;
    this.spawnTime = 0;
    this.type = type;
    this.gridX = x;
    this.gridY = y;
    this.baseY = POWERUP_BASE_Y;
    this.itemBaseY = 0.28;
    this.config = POWERUP_VISUALS[type] || POWERUP_VISUALS.flame;
    this.decalMaterials = [];
    this.lightPulsePhase = Math.random() * Math.PI * 2;
    const floorOffsetY = FLOOR_DECAL_Y - this.baseY;

    this.buildShadow(floorOffsetY);
    this.buildFloorSeal(floorOffsetY);
    this.buildBase();

    this.itemGroup = new THREE.Group();
    this.itemGroup.position.y = this.itemBaseY;
    this.group.add(this.itemGroup);

    switch (this.type) {
      case 'bomb':
        this.buildBombPickup();
        break;
      case 'speed':
        this.buildSpeedPickup();
        break;
      case 'flame':
      default:
        this.buildFlamePickup();
        break;
    }

    this.light = new THREE.PointLight(
      this.config.lightColor,
      this.config.lightIntensity,
      this.config.lightDistance
    );
    this.light.position.y = 0.86;
    this.group.add(this.light);

    this.group.position.set(x + 0.5, this.baseY - 0.42, y + 0.5);
    renderer.addToScene(this.group);
  }

  buildShadow(floorOffsetY) {
    const shadow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.02, 20),
      createBasicMaterial(0x1f1614, { transparent: true, opacity: 0.18 })
    );
    shadow.position.y = floorOffsetY;
    shadow.scale.set(1, 1, 0.84);
    this.group.add(shadow);
  }

  buildFloorSeal(floorOffsetY) {
    this.floorSeal = new THREE.Group();
    this.floorSeal.position.y = floorOffsetY + 0.004;
    this.group.add(this.floorSeal);

    if (this.config.decalStyle === 'radial') {
      const glowMat = makeDecalMaterial(this.config.accentColor, 0.12);
      const glow = orientFloorMesh(new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), glowMat), 0);
      this.floorSeal.add(glow);
      this.decalMaterials.push(glowMat);

      const ringMat = makeDecalMaterial(this.config.baseColor, 0.3);
      const ring = orientFloorMesh(new THREE.Mesh(new THREE.RingGeometry(0.28, 0.38, 28), ringMat), 0.002);
      this.floorSeal.add(ring);
      this.decalMaterials.push(ringMat);

      this.flameSparkGroup = new THREE.Group();
      this.floorSeal.add(this.flameSparkGroup);
      for (let index = 0; index < 3; index++) {
        const sparkMat = makeDecalMaterial(this.config.accentColor, 0.18);
        const spark = orientFloorMesh(
          new THREE.Mesh(new THREE.CircleGeometry(0.06, 10), sparkMat),
          0.004
        );
        const angle = (Math.PI * 2 * index) / 3 + Math.PI / 6;
        spark.position.x = Math.cos(angle) * 0.32;
        spark.position.z = Math.sin(angle) * 0.32;
        this.flameSparkGroup.add(spark);
        this.decalMaterials.push(sparkMat);
      }
      return;
    }

    if (this.config.decalStyle === 'dense-ring') {
      const coreMat = makeDecalMaterial(mixColors(PALETTE.slateDeep, PALETTE.ink, 0.35), 0.2);
      const core = orientFloorMesh(new THREE.Mesh(new THREE.CircleGeometry(0.46, 24), coreMat), 0);
      this.floorSeal.add(core);
      this.decalMaterials.push(coreMat);

      const ringMat = makeDecalMaterial(this.config.accentColor, 0.26);
      this.bombSealRing = orientFloorMesh(
        new THREE.Mesh(new THREE.RingGeometry(0.22, 0.37, 28), ringMat),
        0.004
      );
      this.floorSeal.add(this.bombSealRing);
      this.decalMaterials.push(ringMat);

      this.bombSealTicks = new THREE.Group();
      this.floorSeal.add(this.bombSealTicks);
      for (let index = 0; index < 6; index++) {
        const tickMat = makeDecalMaterial(this.config.accentColor, 0.18);
        const tick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.03), tickMat);
        tick.position.set(0, 0.006, -0.31);
        tick.rotation.y = (Math.PI * 2 * index) / 6;
        this.bombSealTicks.add(tick);
        this.decalMaterials.push(tickMat);
      }
      return;
    }

    const discMat = makeDecalMaterial(this.config.accentSoft, 0.1);
    const disc = orientFloorMesh(new THREE.Mesh(new THREE.CircleGeometry(0.48, 24), discMat), 0);
    this.floorSeal.add(disc);
    this.decalMaterials.push(discMat);

    this.speedSealSpinner = new THREE.Group();
    this.floorSeal.add(this.speedSealSpinner);

    const ringMat = makeDecalMaterial(this.config.baseColor, 0.22);
    const ring = orientFloorMesh(new THREE.Mesh(new THREE.RingGeometry(0.24, 0.38, 26), ringMat), 0.002);
    this.speedSealSpinner.add(ring);
    this.decalMaterials.push(ringMat);

    for (let index = 0; index < 3; index++) {
      const finMat = makeDecalMaterial(this.config.accentColor, 0.18);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.08), finMat);
      fin.position.set(0.19, 0.006, 0);
      fin.rotation.y = (Math.PI * 2 * index) / 3 + Math.PI / 8;
      this.speedSealSpinner.add(fin);
      this.decalMaterials.push(finMat);
    }
  }

  buildBase() {
    const plinth = setShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.42, 0.12, 18),
        createToonMaterial(PALETTE.creamShade)
      )
    );
    plinth.position.y = 0.06;
    this.group.add(plinth);

    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.028, 6, 20),
      createStandardMaterial(PALETTE.brass, { roughness: 0.28, metalness: 0.48 })
    );
    trim.position.y = 0.13;
    trim.rotation.x = Math.PI / 2;
    this.group.add(trim);

    const riser = setShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.23, 0.17, 12),
        createToonMaterial(PALETTE.paper)
      )
    );
    riser.position.y = 0.22;
    this.group.add(riser);

    const riserRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.02, 6, 18),
      createStandardMaterial(PALETTE.brassDark, { roughness: 0.32, metalness: 0.4 })
    );
    riserRing.position.y = 0.29;
    riserRing.rotation.x = Math.PI / 2;
    this.group.add(riserRing);
  }

  buildFlamePickup() {
    const burner = setShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.21, 0.18, 12),
        createStandardMaterial(PALETTE.brassDark, { roughness: 0.24, metalness: 0.56 })
      )
    );
    burner.position.y = 0.06;
    this.itemGroup.add(burner);

    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.024, 6, 18),
      createStandardMaterial(PALETTE.brass, { roughness: 0.22, metalness: 0.58 })
    );
    lip.position.y = 0.15;
    lip.rotation.x = Math.PI / 2;
    this.itemGroup.add(lip);

    const cageMat = createStandardMaterial(PALETTE.brass, { roughness: 0.28, metalness: 0.42 });
    for (let index = 0; index < 3; index++) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.025), cageMat);
      const angle = (Math.PI * 2 * index) / 3;
      brace.position.set(Math.cos(angle) * 0.12, 0.17, Math.sin(angle) * 0.12);
      this.itemGroup.add(brace);
    }

    this.flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.17, 0.34, 7),
      createToonMaterial(this.config.baseColor)
    );
    this.flameOuter.position.y = 0.28;
    setShadow(this.flameOuter);
    this.itemGroup.add(this.flameOuter);

    this.flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.22, 7),
      createToonMaterial(this.config.accentColor)
    );
    this.flameInner.position.y = 0.34;
    setShadow(this.flameInner);
    this.itemGroup.add(this.flameInner);

    this.flameTongues = [];
    for (let index = 0; index < 3; index++) {
      const tongue = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.16, 6),
        createToonMaterial(this.config.baseColor)
      );
      const angle = (Math.PI * 2 * index) / 3 + Math.PI / 6;
      tongue.position.set(Math.cos(angle) * 0.1, 0.24, Math.sin(angle) * 0.1);
      tongue.rotation.z = 0.28;
      tongue.rotation.x = -0.22;
      tongue.rotation.y = angle;
      setShadow(tongue);
      this.itemGroup.add(tongue);
      this.flameTongues.push(tongue);
    }

    const emberMat = createBasicMaterial(this.config.accentColor, {
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.flameGlow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), emberMat);
    this.flameGlow.position.y = 0.31;
    this.itemGroup.add(this.flameGlow);

    this.flameHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.024, 6, 22),
      createBasicMaterial(this.config.accentSoft, {
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      })
    );
    this.flameHalo.rotation.x = Math.PI / 2;
    this.flameHalo.position.y = 0.46;
    this.itemGroup.add(this.flameHalo);

    this.flameSpawnFlare = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.11, 0.5, 12),
      createBasicMaterial(this.config.accentColor, {
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.flameSpawnFlare.position.y = 0.34;
    this.itemGroup.add(this.flameSpawnFlare);
  }

  buildBombPickup() {
    const rack = setShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.12, 0.28),
        createToonMaterial(PALETTE.paper)
      )
    );
    rack.position.y = 0.07;
    this.itemGroup.add(rack);

    const railMat = createStandardMaterial(PALETTE.brassDark, { roughness: 0.3, metalness: 0.46 });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.32), railMat);
      rail.position.set(side * 0.17, 0.08, 0);
      this.itemGroup.add(rail);
    }

    const shellMat = createStandardMaterial(this.config.baseColor, {
      roughness: 0.24,
      metalness: 0.16,
      emissive: mixColors(this.config.baseColor, PALETTE.brassDark, 0.24),
      emissiveIntensity: 0.12,
    });
    this.bombCanisters = [];

    const canisterPositions = [
      [-0.11, 0.16, 0.05],
      [0.11, 0.16, 0.05],
      [0, 0.16, -0.08],
    ];

    for (const [x, y, z] of canisterPositions) {
      const shell = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), shellMat));
      shell.position.set(x, y, z);
      this.itemGroup.add(shell);
      this.bombCanisters.push(shell);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.08, 8),
        createStandardMaterial(PALETTE.brass, { roughness: 0.24, metalness: 0.54 })
      );
      cap.position.set(x, y + 0.11, z);
      this.itemGroup.add(cap);
    }

    this.bombChargeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.31, 0.026, 8, 24),
      createBasicMaterial(this.config.accentColor, {
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    this.bombChargeRing.rotation.x = Math.PI / 2;
    this.bombChargeRing.position.y = 0.28;
    this.itemGroup.add(this.bombChargeRing);

    this.bombChargePips = [];
    for (let index = 0; index < 4; index++) {
      const pipMat = createBasicMaterial(this.config.accentColor, {
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
      const pip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.025), pipMat);
      const angle = (Math.PI * 2 * index) / 4 + Math.PI / 4;
      pip.position.set(Math.cos(angle) * 0.25, 0.28, Math.sin(angle) * 0.25);
      this.itemGroup.add(pip);
      this.bombChargePips.push(pip);
    }
  }

  buildSpeedPickup() {
    const housing = setShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 0.24, 12),
        createToonMaterial(this.config.baseColor)
      )
    );
    housing.position.y = 0.1;
    this.itemGroup.add(housing);

    const housingRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.024, 6, 20),
      createStandardMaterial(PALETTE.brass, { roughness: 0.26, metalness: 0.42 })
    );
    housingRing.position.y = 0.2;
    housingRing.rotation.x = Math.PI / 2;
    this.itemGroup.add(housingRing);

    this.speedRotor = new THREE.Group();
    this.speedRotor.position.y = 0.22;
    this.itemGroup.add(this.speedRotor);

    const bladeMat = createToonMaterial(this.config.accentColor);
    for (let index = 0; index < 3; index++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.08), bladeMat);
      blade.position.x = 0.12;
      blade.rotation.y = (Math.PI * 2 * index) / 3 + Math.PI / 10;
      this.speedRotor.add(blade);
    }

    const hub = setShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.08, 0.12, 12),
        createStandardMaterial(PALETTE.brassDark, { roughness: 0.24, metalness: 0.5 })
      )
    );
    hub.rotation.x = Math.PI / 2;
    this.speedRotor.add(hub);

    this.speedHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.022, 6, 24),
      createBasicMaterial(this.config.accentSoft, {
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    this.speedHalo.rotation.x = Math.PI / 2;
    this.speedHalo.position.y = 0.24;
    this.itemGroup.add(this.speedHalo);

    this.speedFlowArrows = new THREE.Group();
    this.speedFlowArrows.position.y = 0.12;
    this.itemGroup.add(this.speedFlowArrows);
    for (let index = 0; index < 3; index++) {
      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.14, 3),
        createToonMaterial(this.config.baseColor)
      );
      arrow.position.set(Math.cos(index * ((Math.PI * 2) / 3)) * 0.22, 0, Math.sin(index * ((Math.PI * 2) / 3)) * 0.22);
      arrow.rotation.z = Math.PI / 2;
      arrow.rotation.y = index * ((Math.PI * 2) / 3);
      this.speedFlowArrows.add(arrow);
    }
  }

  update(dt) {
    this.time += dt;
    this.spawnTime += dt;

    const spawnT = Math.min(this.spawnTime / 0.42, 1);
    const spawnEase = easeOutBack(spawnT);
    this.group.position.y = this.baseY - (1 - spawnEase) * 0.42;

    if (this.type === 'flame') {
      this.updateFlame(dt, spawnT, spawnEase);
    } else if (this.type === 'bomb') {
      this.updateBomb(dt, spawnT, spawnEase);
    } else {
      this.updateSpeed(dt, spawnT, spawnEase);
    }
  }

  updateFlame(dt, spawnT, spawnEase) {
    const bob = Math.sin(this.time * 2.8) * 0.04;
    const pulse = 1 + Math.sin(this.time * 7.2) * 0.12;
    this.itemGroup.position.y = this.itemBaseY + bob;
    this.itemGroup.rotation.y += dt * 0.38;

    this.flameOuter.scale.set(0.96 + pulse * 0.06, 0.92 + pulse * 0.16, 0.96 + pulse * 0.06);
    this.flameInner.scale.set(0.94 + pulse * 0.08, 0.94 + pulse * 0.2, 0.94 + pulse * 0.08);
    this.flameTongues.forEach((tongue, index) => {
      const wave = Math.sin(this.time * 6.5 + index * 1.3);
      tongue.position.y = 0.24 + wave * 0.018;
      tongue.scale.set(0.92 + wave * 0.05, 0.92 + Math.max(0, wave) * 0.18, 0.92 + wave * 0.05);
    });
    this.flameGlow.scale.setScalar(0.95 + pulse * 0.2);
    this.flameGlow.material.opacity = 0.26 + pulse * 0.1;

    this.flameHalo.rotation.z += dt * 1.4;
    const haloScale = 1 + Math.sin(this.time * 4.2) * 0.08;
    this.flameHalo.scale.set(haloScale, haloScale, 1);
    this.flameHalo.material.opacity = 0.18 + Math.sin(this.time * 4.8) * 0.08;

    if (this.flameSparkGroup) {
      this.flameSparkGroup.rotation.y -= dt * 1.2;
    }

    if (spawnT < 0.55) {
      const flareT = 1 - Math.abs(spawnT / 0.55 - 0.5) * 2;
      this.flameSpawnFlare.material.opacity = flareT * 0.45;
      this.flameSpawnFlare.scale.y = 0.6 + flareT * 1.2;
    } else {
      this.flameSpawnFlare.material.opacity = 0;
    }

    this.decalMaterials[0].opacity = 0.1 + Math.sin(this.time * 5.4) * 0.03;
    this.decalMaterials[1].opacity = 0.24 + Math.sin(this.time * 4.2) * 0.05;
    this.light.intensity = this.config.lightIntensity + Math.sin(this.time * 5.6 + this.lightPulsePhase) * 0.18;
  }

  updateBomb(dt, spawnT, spawnEase) {
    const charge = 0.5 + Math.sin(this.time * 5.8) * 0.5;
    this.itemGroup.position.y = this.itemBaseY + Math.sin(this.time * 2.2) * 0.02;
    this.itemGroup.scale.set(1 + (1 - spawnEase) * 0.16, 1 - (1 - spawnEase) * 0.18, 1 + (1 - spawnEase) * 0.16);

    this.bombChargeRing.rotation.z += dt * 0.55;
    this.bombChargeRing.material.opacity = 0.18 + charge * 0.16;
    this.bombChargeRing.scale.setScalar(0.98 + charge * 0.06);

    this.bombCanisters.forEach((shell, index) => {
      const offset = this.time * 4.8 + index * 0.9;
      const pulse = 1 + Math.sin(offset) * 0.05;
      shell.scale.setScalar(pulse);
      shell.position.y = 0.16 + Math.sin(offset) * 0.012;
    });

    this.bombChargePips.forEach((pip, index) => {
      const blink = Math.sin(this.time * 7 + index * 0.6);
      pip.material.opacity = blink > 0 ? 0.42 : 0.16;
      pip.position.y = 0.28 + Math.max(0, blink) * 0.015;
    });

    if (this.bombSealRing) {
      this.bombSealRing.material.opacity = 0.22 + charge * 0.08;
    }
    if (this.bombSealTicks) {
      this.bombSealTicks.rotation.y += dt * 0.3;
    }
    this.light.intensity = this.config.lightIntensity + charge * 0.14;
  }

  updateSpeed(dt, spawnT, spawnEase) {
    const bob = Math.sin(this.time * 3.3) * 0.035;
    const spinUp = easeOutCubic(spawnT);
    this.itemGroup.position.y = this.itemBaseY + bob;
    this.itemGroup.rotation.z = Math.sin(this.time * 2.8) * 0.03;

    this.speedRotor.rotation.y += dt * (4 + spinUp * 11);
    this.speedHalo.rotation.z -= dt * (1.2 + spinUp * 2.2);
    this.speedHalo.material.opacity = 0.16 + Math.sin(this.time * 6.5) * 0.06;
    this.speedHalo.scale.setScalar(0.96 + Math.sin(this.time * 4.4) * 0.07);

    this.speedFlowArrows.rotation.y += dt * (1.4 + spinUp * 1.8);
    this.speedFlowArrows.children.forEach((arrow, index) => {
      arrow.position.y = Math.sin(this.time * 6 + index * 1.4) * 0.02;
    });

    if (this.speedSealSpinner) {
      this.speedSealSpinner.rotation.y += dt * (1.8 + spinUp * 0.8);
    }
    this.light.intensity = this.config.lightIntensity + Math.sin(this.time * 7.2 + this.lightPulsePhase) * 0.12;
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
