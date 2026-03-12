import * as THREE from 'three';
import { EXPLOSION_DURATION } from '/shared/constants.js';
import {
  FLOOR_DECAL_Y,
  FLOOR_TOP_Y,
  PALETTE,
  createBasicMaterial,
} from './ArtDirection.js';

function makeBurstGeometry(points, innerRadius, outerRadius) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

export default class ExplosionEffect {
  constructor(renderer, cells) {
    this.renderer = renderer;
    this.group = new THREE.Group();
    this.time = 0;
    this.duration = EXPLOSION_DURATION / 1000;
    this.totalDuration = this.duration + 0.9;
    this.finished = false;
    this.bursts = [];
    this.cores = [];
    this.rings = [];
    this.shards = [];
    this.flares = [];
    this.smokePuffs = [];

    const floorBurstGeo = makeBurstGeometry(8, 0.34, 0.92);
    const flareGeo = makeBurstGeometry(6, 0.16, 0.56);
    const ringGeo = new THREE.RingGeometry(0.32, 0.72, 22);
    const coreGeo = new THREE.SphereGeometry(0.34, 16, 12);
    const shardGeo = new THREE.BoxGeometry(0.22, 0.04, 0.52);
    const smokeGeo = new THREE.SphereGeometry(0.24, 8, 6);

    for (const cell of cells) {
      const burst = new THREE.Mesh(
        floorBurstGeo,
        createBasicMaterial(PALETTE.ember, {
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      burst.rotation.x = -Math.PI / 2;
      burst.position.set(cell.x + 0.5, FLOOR_DECAL_Y + 0.038, cell.y + 0.5);
      this.group.add(burst);
      this.bursts.push(burst);

      for (const angle of [0, Math.PI / 3, -Math.PI / 3]) {
        const flare = new THREE.Mesh(
          flareGeo,
          createBasicMaterial(angle === 0 ? PALETTE.emberCore : PALETTE.cream, {
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        flare.position.set(cell.x + 0.5, FLOOR_TOP_Y + 0.65, cell.y + 0.5);
        flare.rotation.y = angle;
        this.group.add(flare);
        this.flares.push(flare);
      }

      const core = new THREE.Mesh(
        coreGeo,
        createBasicMaterial(PALETTE.emberCore, {
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      core.position.set(cell.x + 0.5, FLOOR_TOP_Y + 0.41, cell.y + 0.5);
      this.group.add(core);
      this.cores.push(core);

      const ring = new THREE.Mesh(
        ringGeo,
        createBasicMaterial(PALETTE.cream, {
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(cell.x + 0.5, FLOOR_DECAL_Y + 0.078, cell.y + 0.5);
      this.group.add(ring);
      this.rings.push(ring);

      for (let i = 0; i < 4; i++) {
        const shard = new THREE.Mesh(
          shardGeo,
          createBasicMaterial(i % 2 === 0 ? PALETTE.warmBrick : PALETTE.emberCore, {
            transparent: true,
            opacity: 0.9,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        shard.position.set(cell.x + 0.5, FLOOR_TOP_Y + 0.37, cell.y + 0.5);
        shard.rotation.y = (Math.PI / 2) * i;
        this.group.add(shard);
        this.shards.push({
          mesh: shard,
          baseX: shard.position.x,
          baseZ: shard.position.z,
          dirX: Math.cos(shard.rotation.y),
          dirZ: Math.sin(shard.rotation.y),
          phase: i * 0.5,
        });
      }

      const smoke = new THREE.Mesh(
        smokeGeo,
        createBasicMaterial(PALETTE.smoke, {
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      smoke.position.set(cell.x + 0.5, FLOOR_TOP_Y + 0.17, cell.y + 0.5);
      smoke.scale.set(0.6, 0.6, 0.6);
      this.group.add(smoke);
      this.smokePuffs.push(smoke);
    }

    const center = cells[0];
    if (center) {
      this.light = new THREE.PointLight(PALETTE.emberCore, 2.8, 8);
      this.light.position.set(center.x + 0.5, FLOOR_TOP_Y + 1.73, center.y + 0.5);
      this.group.add(this.light);
    }

    renderer.addToScene(this.group);
  }

  update(dt) {
    this.time += dt;
    const t = this.time / this.duration;

    if (this.time >= this.totalDuration) {
      this.finished = true;
      this.destroy();
      return;
    }

    if (t < 1) {
      for (const burst of this.bursts) {
        burst.material.opacity = 0.95 * (1 - t);
        const scale = 0.88 + t * 2.5;
        burst.scale.set(scale, scale, 1);
      }

      for (const flare of this.flares) {
        flare.material.opacity = 0.86 * (1 - t * 0.85);
        const flareScale = 0.9 + Math.sin(t * Math.PI) * 1.6;
        flare.scale.set(flareScale, flareScale * (1.1 + t * 0.25), 1);
        flare.position.y = FLOOR_TOP_Y + 0.65 + t * 0.28;
      }

      for (const core of this.cores) {
        core.material.opacity = 0.95 * (1 - t * 0.8);
        const scale = 1 + Math.sin(t * Math.PI) * 1.7;
        core.scale.set(scale, scale, scale);
        core.position.y = FLOOR_TOP_Y + 0.41 + t * 0.2;
      }

      for (const ring of this.rings) {
        ring.material.opacity = 0.72 * (1 - t);
        const ringScale = 1 + t * 3.9;
        ring.scale.set(ringScale, ringScale, 1);
      }

      for (const shard of this.shards) {
        const spread = 0.16 + t * 0.6;
        shard.mesh.position.x = shard.baseX + shard.dirX * spread;
        shard.mesh.position.z = shard.baseZ + shard.dirZ * spread;
        shard.mesh.position.y = FLOOR_TOP_Y + 0.37 + Math.sin(t * Math.PI + shard.phase) * 0.24;
        shard.mesh.material.opacity = 0.9 * (1 - t);
        shard.mesh.scale.set(1 + t * 0.8, 1, 1 + t * 0.3);
      }

      if (this.light) {
        this.light.intensity = 3.2 * (1 - t * 0.82);
      }
    } else {
      for (const burst of this.bursts) {
        burst.material.opacity = 0;
      }
      for (const flare of this.flares) {
        flare.material.opacity = 0;
      }
      for (const core of this.cores) {
        core.material.opacity = 0;
      }
      for (const ring of this.rings) {
        ring.material.opacity = 0;
      }
      for (const shard of this.shards) {
        shard.mesh.material.opacity = 0;
      }
      if (this.light) {
        this.light.intensity = 0;
      }
    }

    const smokeStart = this.duration * 0.55;
    if (this.time > smokeStart) {
      const smokeT = (this.time - smokeStart) / 0.9;
      for (const smoke of this.smokePuffs) {
        if (smokeT < 0.2) {
          smoke.material.opacity = smokeT * 1.4;
          const s = 0.6 + smokeT * 2;
          smoke.scale.set(s, s, s);
        } else if (smokeT < 1) {
          smoke.material.opacity = Math.max(0, 0.28 * (1 - (smokeT - 0.2) / 0.8));
          smoke.position.y += dt * 0.38;
          const s = smoke.scale.x + dt * 0.22;
          smoke.scale.set(s, s, s);
        } else {
          smoke.material.opacity = 0;
        }
      }
    }
  }

  destroy() {
    this.renderer.removeFromScene(this.group);
  }
}
