import * as THREE from 'three';
import { PLAYER_COLORS } from '/shared/constants.js';
import { FLOOR_DECAL_Y, PLAYER_BASE_Y } from './ArtDirection.js';

function makeToonGradient() {
  const c = new Uint8Array([60, 140, 255]);
  const t = new THREE.DataTexture(c, 3, 1, THREE.RedFormat);
  t.needsUpdate = true;
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  return t;
}

const sharedGradient = makeToonGradient();
const sharedDustGeo = new THREE.SphereGeometry(0.04, 4, 3);

export default class PlayerModel {
  constructor(renderer, playerIndex) {
    this.renderer = renderer;
    this.group = new THREE.Group();
    this.color = PLAYER_COLORS[playerIndex] || 0xffffff;
    this.alive = true;
    this.walkTime = 0;
    this.currentX = 0;
    this.currentY = 0;
    this.prevX = 0;
    this.prevY = 0;
    this.hasPosition = false;
    this.baseY = PLAYER_BASE_Y;
    this.deathParticles = null;
    this.deathTime = 0;
    this.facingAngle = 0;

    // Dust particles system
    this.dustParticles = [];
    this.dustCooldown = 0;

    // Bomb arm raise animation
    this.bombArmTime = -1; // -1 = inactive

    // Death flash
    this.deathFlashTime = 0;
    this.deathFlashPhase = 0; // 0=flashing, 1=explode particles

    this.buildCharacter();
    this.group.position.y = this.baseY;
    renderer.addToScene(this.group);
  }

  buildCharacter() {
    const grad = sharedGradient;
    const color = this.color;

    const bodyMat = new THREE.MeshToonMaterial({ color: 0xeeeeff, gradientMap: grad });
    const colorMat = new THREE.MeshToonMaterial({ color, gradientMap: grad });
    const darkColorMat = new THREE.MeshToonMaterial({
      color: new THREE.Color(color).multiplyScalar(0.7),
      gradientMap: grad,
    });
    const skinMat = new THREE.MeshToonMaterial({ color: 0xffcc99, gradientMap: grad });
    const goldMat = new THREE.MeshToonMaterial({ color: 0xffaa00, gradientMap: grad });
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const pupilMat = new THREE.MeshToonMaterial({ color: 0x111133 });

    // Store materials for death flash
    this.bodyMaterials = [bodyMat, colorMat, darkColorMat, skinMat, goldMat];
    this.originalColors = this.bodyMaterials.map((m) => m.color.clone());

    // === BODY ===
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), bodyMat);
    body.scale.set(1, 1.05, 0.9);
    body.position.y = 0.42;
    body.castShadow = true;
    this.group.add(body);

    // Collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.035, 6, 16),
      colorMat
    );
    collar.position.y = 0.62;
    collar.rotation.x = Math.PI / 2;
    this.group.add(collar);

    // Belt
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.03, 6, 16),
      goldMat
    );
    belt.position.y = 0.32;
    belt.rotation.x = Math.PI / 2;
    this.group.add(belt);

    // Buckle
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.05), goldMat);
    buckle.position.set(0, 0.32, 0.3);
    this.group.add(buckle);

    // === HEAD ===
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 0.82;
    this.group.add(this.headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), skinMat);
    head.castShadow = true;
    this.headGroup.add(head);

    // Helmet
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      colorMat
    );
    this.headGroup.add(helmet);

    // Helmet rim
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.23, 0.025, 6, 20),
      darkColorMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    this.headGroup.add(rim);

    // Antenna
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.025, 0.14, 5),
      colorMat
    );
    stem.position.y = 0.28;
    this.headGroup.add(stem);

    this.antBall = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), goldMat);
    this.antBall.position.y = 0.38;
    this.headGroup.add(this.antBall);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.055, 8, 6);
    const pupilGeo = new THREE.SphereGeometry(0.032, 6, 4);
    const shineGeo = new THREE.SphereGeometry(0.012, 4, 3);
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, whiteMat);
      eye.position.set(side * 0.09, -0.02, 0.19);
      this.headGroup.add(eye);

      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(side * 0.09, -0.03, 0.23);
      this.headGroup.add(pupil);

      const shine = new THREE.Mesh(shineGeo, shineMat);
      shine.position.set(side * 0.09 + 0.02, 0.0, 0.25);
      this.headGroup.add(shine);
    }

    // Mouth
    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.04, 0.01, 4, 8, Math.PI),
      pupilMat
    );
    mouth.position.set(0, -0.09, 0.2);
    mouth.rotation.z = Math.PI;
    this.headGroup.add(mouth);

    // Cheeks
    const blushGeo = new THREE.SphereGeometry(0.03, 6, 4);
    const blushMat = new THREE.MeshToonMaterial({
      color: 0xff9999,
      transparent: true,
      opacity: 0.5,
    });
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(blushGeo, blushMat);
      blush.position.set(side * 0.16, -0.06, 0.16);
      this.headGroup.add(blush);
    }

    // === ARMS (pivot-based) ===
    this.armL = new THREE.Group();
    this.armL.position.set(-0.32, 0.52, 0);
    this.group.add(this.armL);

    const armMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 4, 8), bodyMat);
    armMeshL.position.y = -0.12;
    this.armL.add(armMeshL);
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skinMat);
    handL.position.y = -0.24;
    this.armL.add(handL);

    this.armR = new THREE.Group();
    this.armR.position.set(0.32, 0.52, 0);
    this.group.add(this.armR);

    const armMeshR = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 4, 8), bodyMat);
    armMeshR.position.y = -0.12;
    this.armR.add(armMeshR);
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skinMat);
    handR.position.y = -0.24;
    this.armR.add(handR);

    // === LEGS (pivot-based) ===
    this.legL = new THREE.Group();
    this.legL.position.set(-0.1, 0.18, 0);
    this.group.add(this.legL);

    const legMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.1, 4, 8), colorMat);
    legMeshL.position.y = -0.07;
    this.legL.add(legMeshL);
    const footL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.16), darkColorMat);
    footL.position.set(0, -0.16, 0.02);
    this.legL.add(footL);

    this.legR = new THREE.Group();
    this.legR.position.set(0.1, 0.18, 0);
    this.group.add(this.legR);

    const legMeshR = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.1, 4, 8), colorMat);
    legMeshR.position.y = -0.07;
    this.legR.add(legMeshR);
    const footR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.16), darkColorMat);
    footR.position.set(0, -0.16, 0.02);
    this.legR.add(footR);
  }

  setPosition(x, y, snap = false) {
    if (!this.hasPosition || snap) {
      this.prevX = x;
      this.prevY = y;
    } else {
      this.prevX = this.currentX;
      this.prevY = this.currentY;
    }

    this.currentX = x;
    this.currentY = y;
    this.group.position.x = x;
    this.group.position.z = y;
    this.hasPosition = true;
  }

  // Trigger bomb placement arm raise
  triggerBombArm() {
    this.bombArmTime = 0;
  }

  update(dt) {
    if (!this.alive) {
      this.updateDeathAnimation(dt);
      return;
    }

    // Update dust particles
    this.updateDust(dt);

    // Update bomb arm animation
    if (this.bombArmTime >= 0) {
      this.bombArmTime += dt;
      if (this.bombArmTime > 0.35) {
        this.bombArmTime = -1;
      }
    }

    // Detect movement from the render positions pushed by Game each frame.
    const dx = this.currentX - this.prevX;
    const dy = this.currentY - this.prevY;
    const moving = Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001;

    if (moving) {
      // Walk cycle speed proportional to movement; keeps the animation tied to motion.
      this.walkTime += dt * 14;
      const w = Math.sin(this.walkTime);

      // Reset scale from idle breathing
      this.group.scale.set(1, 1, 1);

      // Body bob
      this.group.position.y = this.baseY + Math.abs(w) * 0.06;

      // Head bob
      this.headGroup.rotation.z = w * 0.06;
      this.headGroup.position.y = 0.82 + Math.abs(w) * 0.025;

      // Antenna wobble
      this.antBall.position.x = Math.sin(this.walkTime * 1.5) * 0.025;

      // Arm swing
      if (this.bombArmTime >= 0) {
        const bt = this.bombArmTime / 0.35;
        const raise = bt < 0.4 ? bt / 0.4 : 1 - (bt - 0.4) / 0.6;
        this.armL.rotation.x = -raise * 2.2;
        this.armR.rotation.x = -raise * 2.2;
      } else {
        this.armL.rotation.x = w * 0.8;
        this.armR.rotation.x = -w * 0.8;
      }

      // Leg swing
      this.legL.rotation.x = -w * 0.7;
      this.legR.rotation.x = w * 0.7;

      // Face direction
      const targetAngle = Math.atan2(dx, dy);
      let angleDiff = targetAngle - this.facingAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      this.facingAngle += angleDiff * Math.min(1, 15 * dt);
      this.group.rotation.y = this.facingAngle;

      // Spawn dust particles while walking
      this.dustCooldown -= dt;
      if (this.dustCooldown <= 0) {
        this.spawnDust();
        this.dustCooldown = 0.12;
      }
    } else {
      // Idle: breathing + smooth return limbs
      this.group.position.y = this.baseY;

      const breath = 1 + Math.sin(performance.now() * 0.002) * 0.012;
      this.group.scale.set(breath, breath, breath);

      this.headGroup.rotation.z *= 0.9;
      this.headGroup.position.y = 0.82;
      this.antBall.position.x *= 0.9;

      if (this.bombArmTime >= 0) {
        const bt = this.bombArmTime / 0.35;
        const raise = bt < 0.4 ? bt / 0.4 : 1 - (bt - 0.4) / 0.6;
        this.armL.rotation.x = -raise * 2.2;
        this.armR.rotation.x = -raise * 2.2;
      } else {
        this.armL.rotation.x *= 0.85;
        this.armR.rotation.x *= 0.85;
      }
      this.legL.rotation.x *= 0.85;
      this.legR.rotation.x *= 0.85;
    }
  }

  spawnDust() {
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xccbb99,
      transparent: true,
      opacity: 0.5,
    });
    const dust = new THREE.Mesh(sharedDustGeo, dustMat);
    dust.position.set(
      this.group.position.x + (Math.random() - 0.5) * 0.15,
      FLOOR_DECAL_Y + 0.01,
      this.group.position.z + (Math.random() - 0.5) * 0.15
    );
    dust.scale.set(0.6, 0.6, 0.6);
    this.renderer.addToScene(dust);
    this.dustParticles.push({
      mesh: dust,
      life: 0,
      maxLife: 0.3 + Math.random() * 0.15,
      vy: 0.3 + Math.random() * 0.2,
    });
  }

  updateDust(dt) {
    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const d = this.dustParticles[i];
      d.life += dt;
      const t = d.life / d.maxLife;
      d.mesh.position.y += d.vy * dt;
      const s = 0.6 + t * 0.8;
      d.mesh.scale.set(s, s, s);
      d.mesh.material.opacity = 0.5 * (1 - t);

      if (t >= 1) {
        this.renderer.removeFromScene(d.mesh);
        d.mesh.material.dispose();
        this.dustParticles.splice(i, 1);
      }
    }
  }

  die() {
    this.alive = false;
    this.deathTime = 0;
    this.deathFlashPhase = 0;
    this.deathFlashCount = 0;
  }

  updateDeathAnimation(dt) {
    this.deathTime += dt;

    // Phase 0: White flash blink (3 blinks over 0.4s)
    if (this.deathFlashPhase === 0) {
      const blinkRate = 16; // fast blink
      const blink = Math.sin(this.deathTime * blinkRate * Math.PI) > 0;

      for (let i = 0; i < this.bodyMaterials.length; i++) {
        if (blink) {
          this.bodyMaterials[i].color.set(0xffffff);
        } else {
          this.bodyMaterials[i].color.copy(this.originalColors[i]);
        }
      }

      if (this.deathTime > 0.4) {
        for (let i = 0; i < this.bodyMaterials.length; i++) {
          this.bodyMaterials[i].color.copy(this.originalColors[i]);
        }
        this.deathFlashPhase = 1;
        this.deathTime = 0;
        this.group.visible = false;
        this.spawnDeathParticles();
      }
      return;
    }

    // Phase 1: Particle explosion
    if (!this.deathParticles) return;

    const positions = this.deathParticles.geometry.attributes.position.array;
    const velocities = this.deathParticles.userData.velocities;

    for (let i = 0; i < velocities.length; i++) {
      velocities[i].y -= 9.8 * dt;
      positions[i * 3] += velocities[i].x * dt;
      positions[i * 3 + 1] += velocities[i].y * dt;
      positions[i * 3 + 2] += velocities[i].z * dt;
    }
    this.deathParticles.geometry.attributes.position.needsUpdate = true;
    this.deathParticles.material.opacity = Math.max(0, 1 - this.deathTime / 1.5);
    this.deathParticles.material.transparent = true;

    if (this.deathTime > 1.5) {
      this.renderer.removeFromScene(this.deathParticles);
      this.deathParticles.geometry.dispose();
      this.deathParticles.material.dispose();
      this.deathParticles = null;
    }
  }

  spawnDeathParticles() {
    const particleCount = 24;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = [];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = this.group.position.x;
      positions[i * 3 + 1] = this.group.position.y + 0.4;
      positions[i * 3 + 2] = this.group.position.z;
      velocities.push({
        x: (Math.random() - 0.5) * 4,
        y: Math.random() * 5 + 2,
        z: (Math.random() - 0.5) * 4,
      });
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: this.color,
      size: 0.15,
      sizeAttenuation: true,
    });

    this.deathParticles = new THREE.Points(geometry, material);
    this.deathParticles.userData.velocities = velocities;
    this.renderer.addToScene(this.deathParticles);
  }

  destroy() {
    this.renderer.removeFromScene(this.group);
    this.group.traverse((child) => {
      if (child.isMesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
    if (this.deathParticles) {
      this.renderer.removeFromScene(this.deathParticles);
      this.deathParticles.geometry.dispose();
      this.deathParticles.material.dispose();
    }
    for (const d of this.dustParticles) {
      this.renderer.removeFromScene(d.mesh);
      d.mesh.material.dispose();
    }
    this.dustParticles = [];
  }
}
