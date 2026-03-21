import * as THREE from 'three';
import {
  GRID_WIDTH,
  GRID_HEIGHT,
  CELL_WALL,
  CELL_BRICK,
} from '/shared/constants.js';
import {
  FLOOR_TOP_Y,
  PALETTE,
  createBasicMaterial,
  createStandardMaterial,
  createToonMaterial,
  hashNumber,
  mixColors,
  variantIndex,
} from './ArtDirection.js';

function makeStarGeometry(points, innerRadius, outerRadius) {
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

export default class GameMap {
  constructor(renderer) {
    this.renderer = renderer;
    this.group = new THREE.Group();
    this.brickMeshes = new Map();

    this.spinners = [];
    this.swings = [];
    this.needles = [];
    this.bobs = [];

    this.centerX = GRID_WIDTH / 2;
    this.centerZ = GRID_HEIGHT / 2;

    this.materials = {
      tabletop: createToonMaterial(PALETTE.tabletop),
      tabletopEdge: createToonMaterial(PALETTE.tabletopEdge),
      wood: createToonMaterial(PALETTE.wood),
      woodDark: createToonMaterial(PALETTE.woodDark),
      cream: createToonMaterial(PALETTE.cream),
      creamShade: createToonMaterial(PALETTE.creamShade),
      honey: createToonMaterial(PALETTE.honey),
      brick: createToonMaterial(PALETTE.warmBrick),
      slate: createToonMaterial(PALETTE.slate),
      slateDeep: createToonMaterial(PALETTE.slateDeep),
      cobalt: createToonMaterial(PALETTE.cobalt),
      sage: createToonMaterial(PALETTE.sage),
      paper: createToonMaterial(PALETTE.paper),
      paperLine: createToonMaterial(PALETTE.paperLine),
      ink: createToonMaterial(PALETTE.ink),
      brass: createStandardMaterial(PALETTE.brass, {
        roughness: 0.32,
        metalness: 0.45,
      }),
      brassDark: createStandardMaterial(PALETTE.brassDark, {
        roughness: 0.44,
        metalness: 0.35,
      }),
      ember: createBasicMaterial(PALETTE.ember, {
        transparent: true,
        opacity: 0.92,
      }),
    };
  }

  resetAnimatedProps() {
    this.spinners = [];
    this.swings = [];
    this.needles = [];
    this.bobs = [];
  }

  build(grid) {
    this.group.clear();
    this.brickMeshes.clear();
    this.resetAnimatedProps();

    this.buildWorkbench();
    this.buildArenaBase();
    this.buildFloor(grid);
    this.buildWalls(grid);
    this.buildBricks(grid);
    this.buildBorder();
    this.buildCornerShowpieces();
    this.buildExteriorProps();

    this.renderer.addToScene(this.group);
  }

  registerSpinner(mesh, speed, axis = 'y') {
    this.spinners.push({ mesh, speed, axis });
  }

  registerSwing(mesh, axis, amplitude, speed, phase = 0) {
    this.swings.push({
      mesh,
      axis,
      amplitude,
      speed,
      phase,
      base: mesh.rotation[axis],
    });
  }

  registerNeedle(mesh, axis, amplitude, speed, phase = 0) {
    this.needles.push({
      mesh,
      axis,
      amplitude,
      speed,
      phase,
      base: mesh.rotation[axis],
    });
  }

  registerBob(mesh, axis, amplitude, speed, phase = 0) {
    this.bobs.push({
      mesh,
      axis,
      amplitude,
      speed,
      phase,
      base: mesh.position[axis],
    });
  }

  placeFacing(child, side, depth, height, lateral = 0, rotationY = 0) {
    if (side === 'top') {
      child.position.set(lateral, height, -depth);
      child.rotation.y = Math.PI + rotationY;
    } else if (side === 'bottom') {
      child.position.set(lateral, height, depth);
      child.rotation.y = rotationY;
    } else if (side === 'left') {
      child.position.set(-depth, height, lateral);
      child.rotation.y = Math.PI / 2 + rotationY;
    } else {
      child.position.set(depth, height, lateral);
      child.rotation.y = -Math.PI / 2 + rotationY;
    }
  }

  addBolt(parent, x, y, z, radius = 0.024, height = 0.03, material = this.materials.brass) {
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 6),
      material
    );
    bolt.position.set(x, y, z);
    parent.add(bolt);
    return bolt;
  }

  createGear(radius = 0.12, material = this.materials.brass) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, 0.06, 18),
      material
    );
    group.add(core);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.09, 12),
      this.materials.brassDark
    );
    hub.position.y = 0.01;
    group.add(hub);

    for (let i = 0; i < 8; i++) {
      const tooth = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.24, 0.08, radius * 0.18),
        material
      );
      const angle = (i / 8) * Math.PI * 2;
      tooth.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      tooth.rotation.y = angle;
      group.add(tooth);
    }
    return group;
  }

  createGauge(scale = 1) {
    const group = new THREE.Group();
    const casing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12 * scale, 0.12 * scale, 0.04 * scale, 18),
      this.materials.brassDark
    );
    group.add(casing);

    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092 * scale, 0.092 * scale, 0.03 * scale, 18),
      this.materials.paper
    );
    face.position.y = 0.008 * scale;
    group.add(face);

    for (let i = 0; i < 6; i++) {
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.01 * scale, 0.02 * scale, 0.038 * scale),
        this.materials.ink
      );
      const angle = -Math.PI * 0.8 + i * 0.32;
      tick.position.set(Math.cos(angle) * 0.07 * scale, 0.02 * scale, Math.sin(angle) * 0.07 * scale);
      tick.rotation.y = angle;
      group.add(tick);
    }

    const needle = new THREE.Mesh(
      new THREE.BoxGeometry(0.01 * scale, 0.018 * scale, 0.075 * scale),
      this.materials.brick
    );
    needle.position.y = 0.028 * scale;
    needle.position.z = 0.03 * scale;
    group.add(needle);
    this.registerNeedle(needle, 'y', 0.55, 1.7, scale * 0.4);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018 * scale, 0.018 * scale, 0.05 * scale, 10),
      this.materials.brass
    );
    hub.position.y = 0.026 * scale;
    group.add(hub);
    return group;
  }

  createPaintPot(color) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.1, 0.15, 12),
      createToonMaterial(color)
    );
    body.position.y = 0.075;
    group.add(body);

    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12),
      this.materials.cream
    );
    lid.position.y = 0.165;
    group.add(lid);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.05, 0.008, 5, 12),
      this.materials.brass
    );
    handle.position.y = 0.145;
    handle.rotation.x = Math.PI / 2;
    group.add(handle);

    const brush = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.012, 0.18, 6),
      this.materials.woodDark
    );
    brush.position.set(0.02, 0.22, -0.02);
    brush.rotation.z = -0.35;
    group.add(brush);

    const bristle = new THREE.Mesh(
      new THREE.ConeGeometry(0.02, 0.06, 5),
      this.materials.brick
    );
    bristle.position.set(0.04, 0.29, -0.02);
    bristle.rotation.z = -0.35;
    group.add(bristle);
    return group;
  }

  createPlanRoll(scale = 1) {
    const group = new THREE.Group();
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07 * scale, 0.07 * scale, 0.46 * scale, 12),
      this.materials.paper
    );
    roll.rotation.z = Math.PI / 2;
    roll.position.set(-0.08 * scale, 0.07 * scale, 0);
    group.add(roll);

    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.52 * scale, 0.01 * scale, 0.34 * scale),
      this.materials.paper
    );
    sheet.position.set(0.15 * scale, 0.005 * scale, 0);
    group.add(sheet);

    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.36 * scale, 0.004 * scale, 0.01 * scale),
      this.materials.paperLine
    );
    line.position.set(0.2 * scale, 0.012 * scale, -0.08 * scale);
    group.add(line);

    const line2 = line.clone();
    line2.position.z = 0.04 * scale;
    group.add(line2);
    return group;
  }

  createClockworkKey(scale = 1) {
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022 * scale, 0.022 * scale, 0.24 * scale, 8),
      this.materials.brass
    );
    shaft.rotation.x = Math.PI / 2;
    group.add(shaft);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.12 * scale, 0.028 * scale, 0.08 * scale),
        this.materials.brass
      );
      wing.position.x = side * 0.08 * scale;
      wing.position.z = 0.02 * scale;
      group.add(wing);
    }

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.05 * scale, 0.012 * scale, 5, 12),
      this.materials.brassDark
    );
    ring.position.z = -0.12 * scale;
    ring.rotation.y = Math.PI / 2;
    group.add(ring);
    return group;
  }

  createClamp(scale = 1) {
    const group = new THREE.Group();
    const frameL = new THREE.Mesh(
      new THREE.BoxGeometry(0.1 * scale, 0.28 * scale, 0.1 * scale),
      this.materials.slateDeep
    );
    frameL.position.set(-0.12 * scale, 0.14 * scale, 0);
    group.add(frameL);

    const frameR = frameL.clone();
    frameR.position.x = 0.12 * scale;
    group.add(frameR);

    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.34 * scale, 0.08 * scale, 0.1 * scale),
      this.materials.slateDeep
    );
    top.position.set(0, 0.24 * scale, 0);
    group.add(top);

    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02 * scale, 0.02 * scale, 0.34 * scale, 8),
      this.materials.brass
    );
    screw.position.set(0, 0.07 * scale, 0);
    group.add(screw);

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.18 * scale, 0.05 * scale, 0.12 * scale),
      this.materials.brassDark
    );
    pad.position.set(0, -0.1 * scale, 0);
    group.add(pad);
    return group;
  }

  createCompassTool(scale = 1) {
    const group = new THREE.Group();
    const legGeo = new THREE.BoxGeometry(0.02 * scale, 0.34 * scale, 0.03 * scale);
    const legL = new THREE.Mesh(legGeo, this.materials.brass);
    legL.position.set(-0.05 * scale, 0.17 * scale, 0);
    legL.rotation.z = 0.28;
    group.add(legL);

    const legR = legL.clone();
    legR.position.x = 0.05 * scale;
    legR.rotation.z = -0.28;
    group.add(legR);

    const hinge = new THREE.Mesh(
      new THREE.SphereGeometry(0.03 * scale, 8, 6),
      this.materials.brassDark
    );
    hinge.position.y = 0.34 * scale;
    group.add(hinge);

    const pencil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012 * scale, 0.012 * scale, 0.28 * scale, 6),
      this.materials.brick
    );
    pencil.position.set(0.09 * scale, 0.15 * scale, 0);
    pencil.rotation.z = -0.25;
    group.add(pencil);
    return group;
  }

  createCubeCluster(scale = 1) {
    const group = new THREE.Group();
    const colors = [PALETTE.cobalt, PALETTE.cream, PALETTE.warmBrick, PALETTE.sage];
    for (let i = 0; i < 4; i++) {
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.16 * scale, 0.16 * scale, 0.16 * scale),
        createToonMaterial(colors[i])
      );
      cube.position.set(
        ((i % 2) - 0.5) * 0.2 * scale,
        (Math.floor(i / 2) * 0.09 + 0.08) * scale,
        (Math.floor(i / 2) - 0.5) * 0.12 * scale
      );
      group.add(cube);
    }
    return group;
  }

  createPennantPole() {
    const group = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6),
      this.materials.woodDark
    );
    pole.position.y = 0.31;
    group.add(pole);

    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.34, 6),
      this.materials.brassDark
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0.12, 0.56, 0);
    group.add(bar);

    for (let i = 0; i < 3; i++) {
      const cloth = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.06, 0.01),
        createToonMaterial(i % 2 === 0 ? PALETTE.warmBrick : PALETTE.cream)
      );
      cloth.position.set(0.06 + i * 0.09, 0.52, 0);
      cloth.rotation.z = -0.25 - i * 0.05;
      group.add(cloth);
      this.registerSwing(cloth, 'z', 0.18, 2.4, i * 0.6);
    }
    return group;
  }

  buildWorkbench() {
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_WIDTH + 26, 1.8, GRID_HEIGHT + 24),
      this.materials.tabletop
    );
    table.position.set(this.centerX, -0.92, this.centerZ);
    table.receiveShadow = true;
    this.group.add(table);

    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_WIDTH + 27, 0.34, GRID_HEIGHT + 25),
      this.materials.tabletopEdge
    );
    edge.position.set(this.centerX, -0.18, this.centerZ);
    this.group.add(edge);

    this.addRulerStrip(this.centerX, -4.7, GRID_WIDTH + 20, true);
    this.addRulerStrip(this.centerX, GRID_HEIGHT + 4.7, GRID_WIDTH + 20, true);
    this.addRulerStrip(-5.4, this.centerZ, GRID_HEIGHT + 18, false);
    this.addRulerStrip(GRID_WIDTH + 5.4, this.centerZ, GRID_HEIGHT + 18, false);

    this.addPaintMark(this.centerX - 8.8, -3.7, 0.54, PALETTE.warmBrick);
    this.addPaintMark(this.centerX + 8.4, GRID_HEIGHT + 3.4, 0.42, PALETTE.cobalt);
    this.addPaintMark(-4.2, this.centerZ - 3.2, 0.38, PALETTE.sage);
    this.addPaintMark(GRID_WIDTH + 4.3, this.centerZ + 3.1, 0.48, PALETTE.creamShade);
  }

  addRulerStrip(x, z, length, horizontal) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? length : 0.46, 0.03, horizontal ? 0.46 : length),
      this.materials.honey
    );
    strip.position.set(x, -0.02, z);
    this.group.add(strip);

    const count = Math.floor(length * 2);
    for (let i = 0; i <= count; i++) {
      const mark = new THREE.Mesh(
        new THREE.BoxGeometry(horizontal ? 0.02 : 0.16, 0.02, horizontal ? 0.16 : 0.02),
        this.materials.ink
      );
      const offset = -length / 2 + i * 0.5;
      if (horizontal) {
        mark.position.set(x + offset, -0.002, z + (i % 2 === 0 ? 0.08 : 0.04));
      } else {
        mark.position.set(x + (i % 2 === 0 ? 0.08 : 0.04), -0.002, z + offset);
      }
      this.group.add(mark);
    }
  }

  addPaintMark(x, z, radius, color) {
    const blot = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.78, 0.02, 10),
      createBasicMaterial(color, { transparent: true, opacity: 0.38 })
    );
    blot.position.set(x, -0.01, z);
    blot.scale.set(1, 1, 0.72);
    this.group.add(blot);
  }

  buildArenaBase() {
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_WIDTH + 3.6, 0.18, GRID_HEIGHT + 3.3),
      this.materials.woodDark
    );
    plinth.position.set(this.centerX, -0.08, this.centerZ);
    plinth.receiveShadow = true;
    this.group.add(plinth);

    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_WIDTH + 2.7, 0.06, GRID_HEIGHT + 2.5),
      this.materials.creamShade
    );
    tray.position.set(this.centerX, 0, this.centerZ);
    tray.receiveShadow = true;
    this.group.add(tray);

    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_WIDTH + 1.6, 0.06, GRID_HEIGHT + 1.4),
      createToonMaterial(mixColors(PALETTE.sage, PALETTE.cobalt, 0.3))
    );
    mat.position.set(this.centerX, FLOOR_TOP_Y - 0.03, this.centerZ);
    this.group.add(mat);

    const brassRailH = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_WIDTH + 1.2, 0.02, 0.14),
      this.materials.brass
    );
    const brassRailV = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.02, GRID_HEIGHT + 1.2),
      this.materials.brass
    );

    for (const z of [0.4, GRID_HEIGHT - 0.4]) {
      const rail = brassRailH.clone();
      rail.position.set(this.centerX, FLOOR_TOP_Y + 0.01, z);
      this.group.add(rail);
    }
    for (const x of [0.4, GRID_WIDTH - 0.4]) {
      const rail = brassRailV.clone();
      rail.position.set(x, FLOOR_TOP_Y + 0.01, this.centerZ);
      this.group.add(rail);
    }
  }

  buildFloor(grid) {
    const tileGeo = new THREE.BoxGeometry(0.95, 0.035, 0.95);
    const topGeo = new THREE.BoxGeometry(0.82, 0.01, 0.82);
    const inlayGeo = new THREE.BoxGeometry(0.26, 0.008, 0.06);

    // Pre-compute the 3 tile color variant materials
    const tileMats = [0, 1, 2].map(i => {
      const c = mixColors(PALETTE.cream, PALETTE.honey, i * 0.08 + 0.06);
      return createToonMaterial(c);
    });
    const capMats = [0, 1, 2].map(i => {
      const base = mixColors(PALETTE.cream, PALETTE.honey, i * 0.08 + 0.06);
      return createToonMaterial(mixColors(base, PALETTE.cream, 0.2));
    });
    const accentMats = [createToonMaterial(PALETTE.brass), createToonMaterial(PALETTE.sage)];

    for (let y = 1; y < GRID_HEIGHT - 1; y++) {
      for (let x = 1; x < GRID_WIDTH - 1; x++) {
        if (grid[y][x] !== CELL_WALL && grid[y][x] !== CELL_BRICK) continue;

        const group = new THREE.Group();
        group.position.set(x + 0.5, 0, y + 0.5);

        const colorIdx = (x + y) % 3;

        const tile = new THREE.Mesh(tileGeo, tileMats[colorIdx]);
        tile.position.y = 0.0175;
        tile.receiveShadow = true;
        group.add(tile);

        const cap = new THREE.Mesh(topGeo, capMats[colorIdx]);
        cap.position.y = 0.04;
        group.add(cap);

        const accent = new THREE.Mesh(
          inlayGeo,
          accentMats[variantIndex(x, y, 7, 2)]
        );
        accent.position.set(0.23, 0.045, -0.23);
        accent.rotation.y = variantIndex(x, y, 5, 4) * (Math.PI / 2);
        group.add(accent);

        if ((x + y) % 2 === 0) {
          this.addBolt(group, -0.36, 0.048, -0.36, 0.015, 0.016);
          this.addBolt(group, 0.36, 0.048, 0.36, 0.015, 0.016);
        } else {
          this.addBolt(group, -0.36, 0.048, 0.36, 0.015, 0.016);
          this.addBolt(group, 0.36, 0.048, -0.36, 0.015, 0.016);
        }

        this.group.add(group);
      }
    }
  }

  buildWalls(grid) {
    const bodyGeo = new THREE.BoxGeometry(0.9, 0.88, 0.9);
    const capGeo = new THREE.BoxGeometry(0.86, 0.12, 0.86);
    const strapGeo = new THREE.BoxGeometry(0.08, 0.72, 0.08);
    const drawerGeo = new THREE.BoxGeometry(0.28, 0.18, 0.08);
    const panelGeo = new THREE.BoxGeometry(0.62, 0.52, 0.06);
    const slatGeo = new THREE.BoxGeometry(0.5, 0.04, 0.02);

    for (let y = 1; y < GRID_HEIGHT - 1; y++) {
      for (let x = 1; x < GRID_WIDTH - 1; x++) {
        if (grid[y][x] !== CELL_WALL) continue;

        const group = new THREE.Group();
        group.position.set(x + 0.5, 0, y + 0.5);

        const bodyMat = variantIndex(x, y, 17, 2) === 0 ? this.materials.cobalt : this.materials.slate;
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.48;
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        const cap = new THREE.Mesh(capGeo, this.materials.cream);
        cap.position.y = 0.98;
        cap.castShadow = true;
        group.add(cap);

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(0.98, 0.08, 0.98),
          this.materials.slateDeep
        );
        base.position.y = 0.04;
        group.add(base);

        for (const sx of [-0.36, 0.36]) {
          for (const sz of [-0.36, 0.36]) {
            const strap = new THREE.Mesh(strapGeo, this.materials.brassDark);
            strap.position.set(sx, 0.44, sz);
            group.add(strap);
            this.addBolt(group, sx, 0.82, sz, 0.016, 0.02);
          }
        }

        const variant = variantIndex(x, y, 19, 4);

        if (variant === 0) {
          for (let i = 0; i < 2; i++) {
            const drawer = new THREE.Mesh(drawerGeo, this.materials.creamShade);
            drawer.position.set(i === 0 ? -0.18 : 0.18, 0.47, 0.43);
            group.add(drawer);

            const pull = new THREE.Mesh(
              new THREE.TorusGeometry(0.04, 0.01, 4, 10),
              this.materials.brass
            );
            pull.position.set(i === 0 ? -0.18 : 0.18, 0.47, 0.48);
            pull.rotation.x = Math.PI / 2;
            group.add(pull);
          }

          const shelf = new THREE.Mesh(
            new THREE.BoxGeometry(0.6, 0.05, 0.14),
            this.materials.honey
          );
          shelf.position.set(0, 0.75, 0.36);
          group.add(shelf);

          const key = this.createClockworkKey(0.5);
          key.position.set(0, 0.82, 0.42);
          key.rotation.x = -0.2;
          group.add(key);
        } else if (variant === 1) {
          const gauge = this.createGauge(1);
          gauge.position.set(-0.2, 0.99, 0.12);
          group.add(gauge);

          const gear = this.createGear(0.12);
          gear.position.set(0.28, 0.62, 0.46);
          gear.rotation.z = Math.PI / 2;
          group.add(gear);
          this.registerSpinner(gear, 0.8, 'x');

          const tray = new THREE.Mesh(
            new THREE.BoxGeometry(0.44, 0.05, 0.2),
            this.materials.creamShade
          );
          tray.position.set(0.12, 0.83, 0.2);
          group.add(tray);
        } else if (variant === 2) {
          const panel = new THREE.Mesh(panelGeo, this.materials.creamShade);
          panel.position.set(0, 0.54, 0.45);
          group.add(panel);

          for (let i = 0; i < 4; i++) {
            const slat = new THREE.Mesh(slatGeo, this.materials.slateDeep);
            slat.position.set(0, 0.38 + i * 0.12, 0.49);
            group.add(slat);
          }

          const handle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.025, 0.025, 0.18, 8),
            this.materials.brass
          );
          handle.position.set(0, 0.54, 0.5);
          handle.rotation.x = Math.PI / 2;
          group.add(handle);
        } else {
          const spoolBase = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 0.14, 12),
            this.materials.honey
          );
          spoolBase.position.set(0, 0.86, 0);
          group.add(spoolBase);

          const spoolCore = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10),
            this.materials.brassDark
          );
          spoolCore.position.set(0, 0.86, 0);
          group.add(spoolCore);

          const pennant = this.createPennantPole();
          pennant.position.set(-0.24, 0.72, -0.08);
          pennant.scale.set(0.7, 0.7, 0.7);
          group.add(pennant);
        }

        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10),
          this.materials.brassDark
        );
        wheel.position.set(0.34, 0.16, 0.36);
        wheel.rotation.z = Math.PI / 2;
        group.add(wheel);

        this.group.add(group);
      }
    }
  }

  buildBricks(grid) {
    // Shared geometries for all bricks
    const baseGeo = new THREE.BoxGeometry(0.84, 0.72, 0.84);
    const lidGeo = new THREE.BoxGeometry(0.78, 0.08, 0.78);
    const strapGeo = new THREE.BoxGeometry(0.08, 0.68, 0.88);
    const feetGeo = new THREE.BoxGeometry(0.78, 0.06, 0.78);
    const labelGeo = new THREE.BoxGeometry(0.34, 0.12, 0.04);
    const braceGeo = new THREE.BoxGeometry(0.12, 0.04, 0.84);
    const handleGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.18, 8);
    const patchGeo = new THREE.BoxGeometry(0.24, 0.1, 0.04);
    const slotGeo = new THREE.BoxGeometry(0.18, 0.02, 0.03);
    const bandGeo = new THREE.BoxGeometry(0.88, 0.08, 0.1);
    const sealGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10);

    // Pre-compute the 3 brick color variant materials
    const blendColor = mixColors(PALETTE.honey, PALETTE.warmBrick, 0.45);
    const brickBaseMats = [
      createToonMaterial(PALETTE.honey),
      createToonMaterial(PALETTE.warmBrick),
      createToonMaterial(blendColor),
    ];
    const brickLidMats = [
      createToonMaterial(mixColors(PALETTE.honey, PALETTE.cream, 0.12)),
      createToonMaterial(mixColors(PALETTE.warmBrick, PALETTE.cream, 0.12)),
      createToonMaterial(mixColors(blendColor, PALETTE.cream, 0.12)),
    ];

    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        if (grid[y][x] !== CELL_BRICK) continue;

        const group = new THREE.Group();
        group.position.set(x + 0.5, 0, y + 0.5);

        const colorIdx = variantIndex(x, y, 51, 3) === 0
          ? 0
          : variantIndex(x, y, 52, 2) === 0
            ? 1
            : 2;

        const base = new THREE.Mesh(baseGeo, brickBaseMats[colorIdx]);
        base.position.y = 0.37;
        base.castShadow = true;
        base.receiveShadow = true;
        group.add(base);

        const lid = new THREE.Mesh(lidGeo, brickLidMats[colorIdx]);
        lid.position.y = 0.74;
        group.add(lid);

        for (const sx of [-0.32, 0.32]) {
          const strap = new THREE.Mesh(strapGeo, this.materials.brassDark);
          strap.position.set(sx, 0.38, 0);
          group.add(strap);
        }

        const variant = variantIndex(x, y, 77, 4);
        if (variant === 0) {
          const label = new THREE.Mesh(labelGeo, this.materials.paper);
          label.position.set(0, 0.46, 0.44);
          group.add(label);
          this.addBolt(group, -0.12, 0.46, 0.46, 0.014, 0.02);
          this.addBolt(group, 0.12, 0.46, 0.46, 0.014, 0.02);
        } else if (variant === 1) {
          const brace = new THREE.Mesh(braceGeo, this.materials.creamShade);
          brace.position.set(0, 0.28, 0);
          brace.rotation.z = 0.3;
          group.add(brace);

          const handle = new THREE.Mesh(handleGeo, this.materials.brass);
          handle.position.set(0, 0.52, 0.44);
          handle.rotation.x = Math.PI / 2;
          group.add(handle);
        } else if (variant === 2) {
          const patch = new THREE.Mesh(patchGeo, this.materials.cobalt);
          patch.position.set(0.2, 0.55, 0.44);
          group.add(patch);

          const slot = new THREE.Mesh(slotGeo, this.materials.ink);
          slot.position.set(-0.18, 0.3, 0.44);
          group.add(slot);
        } else {
          const band = new THREE.Mesh(bandGeo, this.materials.creamShade);
          band.position.set(0, 0.52, 0.38);
          group.add(band);

          const seal = new THREE.Mesh(sealGeo, this.materials.brick);
          seal.position.set(0.22, 0.56, 0.45);
          group.add(seal);
        }

        const feet = new THREE.Mesh(feetGeo, this.materials.woodDark);
        feet.position.y = 0.04;
        group.add(feet);

        this.group.add(group);
        this.brickMeshes.set(`${x},${y}`, group);
      }
    }
  }

  buildBorder() {
    const borderPositions = [];
    for (let x = 0; x < GRID_WIDTH; x++) {
      borderPositions.push([x, 0, 'top'], [x, GRID_HEIGHT - 1, 'bottom']);
    }
    for (let y = 1; y < GRID_HEIGHT - 1; y++) {
      borderPositions.push([0, y, 'left'], [GRID_WIDTH - 1, y, 'right']);
    }

    for (const [x, y, side] of borderPositions) {
      const group = new THREE.Group();
      group.position.set(x + 0.5, 0, y + 0.5);

      const bodyMat = variantIndex(x, y, 83, 2) === 0 ? this.materials.cobalt : this.materials.slate;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 1.2, 0.98),
        bodyMat
      );
      body.position.y = 0.6;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const top = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.12, 0.92),
        this.materials.cream
      );
      top.position.y = 1.24;
      group.add(top);

      const belt = new THREE.Mesh(
        new THREE.BoxGeometry(1.04, 0.18, 1.04),
        this.materials.honey
      );
      belt.position.y = 0.22;
      group.add(belt);

      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.34, 0.05),
        this.materials.creamShade
      );
      this.placeFacing(plaque, side, 0.46, 0.68);
      group.add(plaque);

      this.addBolt(group, -0.34, 1.2, -0.34, 0.016, 0.02);
      this.addBolt(group, -0.34, 1.2, 0.34, 0.016, 0.02);
      this.addBolt(group, 0.34, 1.2, -0.34, 0.016, 0.02);
      this.addBolt(group, 0.34, 1.2, 0.34, 0.016, 0.02);

      const detail = variantIndex(x, y, 91, 4);
      if (detail === 0) {
        const shelf = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.05, 0.18),
          this.materials.wood
        );
        this.placeFacing(shelf, side, 0.5, 0.44);
        group.add(shelf);

        const potA = this.createPaintPot(PALETTE.warmBrick);
        this.placeFacing(potA, side, 0.62, 0.46, -0.14);
        potA.scale.set(0.7, 0.7, 0.7);
        group.add(potA);

        const potB = this.createPaintPot(PALETTE.cobalt);
        this.placeFacing(potB, side, 0.62, 0.46, 0.14);
        potB.scale.set(0.62, 0.62, 0.62);
        group.add(potB);
      } else if (detail === 1) {
        const rack = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.42, 0.16),
          this.materials.woodDark
        );
        this.placeFacing(rack, side, 0.58, 0.54);
        group.add(rack);

        const spool = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.2, 12),
          this.materials.honey
        );
        this.placeFacing(spool, side, 0.66, 0.56);
        spool.rotation.x = Math.PI / 2;
        group.add(spool);
        this.registerSpinner(spool, 0.8, 'z');

        const axle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8),
          this.materials.brass
        );
        this.placeFacing(axle, side, 0.66, 0.56);
        axle.rotation.x = Math.PI / 2;
        group.add(axle);
      } else if (detail === 2) {
        const gauge = this.createGauge(0.9);
        gauge.position.set(0.02, 1.03, 0.02);
        group.add(gauge);

        const gear = this.createGear(0.1);
        this.placeFacing(gear, side, 0.62, 0.42, 0.18);
        gear.rotation.z = Math.PI / 2;
        group.add(gear);
        this.registerSpinner(gear, 1.05, 'x');
      } else {
        const caddy = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.26, 0.2),
          this.materials.wood
        );
        this.placeFacing(caddy, side, 0.58, 0.45);
        group.add(caddy);

        const plans = this.createPlanRoll(0.55);
        this.placeFacing(plans, side, 0.67, 0.54, -0.08);
        group.add(plans);

        const cubes = this.createCubeCluster(0.8);
        this.placeFacing(cubes, side, 0.67, 0.52, 0.14);
        group.add(cubes);
      }

      if ((x + y) % 4 === 0 && side !== 'top') {
        const pennant = this.createPennantPole();
        pennant.scale.set(0.72, 0.72, 0.72);
        this.placeFacing(pennant, side, 0.26, 1.18, 0.1);
        group.add(pennant);
      }

      this.group.add(group);
    }
  }

  buildCornerShowpieces() {
    const crane = this.createCornerCrane();
    crane.position.set(0.52, 1.28, 0.52);
    this.group.add(crane);

    const easel = this.createDraftingEasel();
    easel.position.set(GRID_WIDTH - 0.5, 1.28, 0.55);
    easel.rotation.y = -0.6;
    this.group.add(easel);

    const mill = this.createRibbonMill();
    mill.position.set(0.52, 1.24, GRID_HEIGHT - 0.5);
    mill.rotation.y = Math.PI * 0.5;
    this.group.add(mill);

    const tower = this.createToolboxTower();
    tower.position.set(GRID_WIDTH - 0.56, 1.18, GRID_HEIGHT - 0.56);
    tower.rotation.y = -Math.PI / 2;
    this.group.add(tower);
  }

  createCornerCrane() {
    const group = new THREE.Group();
    const mast = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 1.45, 0.24),
      this.materials.woodDark
    );
    mast.position.y = 0.72;
    group.add(mast);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.14, 0.14),
      this.materials.honey
    );
    arm.position.set(0.38, 1.28, 0);
    arm.rotation.z = -0.18;
    group.add(arm);

    const wheel = this.createGear(0.16);
    wheel.position.set(0.12, 1.18, 0);
    wheel.rotation.z = Math.PI / 2;
    group.add(wheel);
    this.registerSpinner(wheel, 0.75, 'x');

    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.82, 6),
      this.materials.brassDark
    );
    rope.position.set(0.74, 0.92, 0);
    group.add(rope);

    const hook = this.createClockworkKey(0.55);
    hook.position.set(0.74, 0.42, 0);
    hook.rotation.x = Math.PI / 2;
    group.add(hook);
    this.registerBob(hook, 'y', 0.06, 1.6, 0.4);
    return group;
  }

  createDraftingEasel() {
    const group = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.08, 0.62),
      this.materials.paper
    );
    board.position.set(0, 0.56, 0);
    board.rotation.x = -0.38;
    group.add(board);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.12, 0.72),
      this.materials.wood
    );
    frame.position.set(0, 0.54, 0);
    frame.rotation.x = -0.38;
    group.add(frame);

    const legGeo = new THREE.BoxGeometry(0.08, 1.1, 0.08);
    for (const sx of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(legGeo, this.materials.woodDark);
      leg.position.set(sx, 0.4, 0.1);
      leg.rotation.z = sx * 0.18;
      group.add(leg);
    }

    const roll = this.createPlanRoll(0.8);
    roll.position.set(0.12, 0.95, -0.1);
    roll.rotation.y = 0.3;
    group.add(roll);

    const lampArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6),
      this.materials.brassDark
    );
    lampArm.position.set(-0.38, 0.92, 0);
    lampArm.rotation.z = 0.5;
    group.add(lampArm);

    const lamp = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.24, 10),
      this.materials.cobalt
    );
    lamp.position.set(-0.18, 1.18, 0);
    lamp.rotation.z = 1.05;
    group.add(lamp);

    const glow = new THREE.PointLight(PALETTE.emberCore, 0.32, 3);
    glow.position.set(-0.06, 0.98, 0.12);
    group.add(glow);
    return group;
  }

  createRibbonMill() {
    const group = new THREE.Group();
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.3, 0.42, 12),
      this.materials.wood
    );
    pedestal.position.y = 0.21;
    group.add(pedestal);

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.18, 8),
      this.materials.brassDark
    );
    mast.position.y = 0.78;
    group.add(mast);

    const wheel = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const blade = new THREE.Mesh(
        makeStarGeometry(5, 0.08, 0.24),
        createToonMaterial(i % 2 === 0 ? PALETTE.warmBrick : PALETTE.cream)
      );
      blade.rotation.z = (Math.PI * 2 * i) / 6;
      wheel.add(blade);
    }
    wheel.position.y = 1.4;
    group.add(wheel);
    this.registerSpinner(wheel, 1.3, 'y');

    const tail = this.createPennantPole();
    tail.position.set(-0.12, 0.72, 0.24);
    tail.rotation.y = Math.PI;
    tail.scale.set(0.7, 0.7, 0.7);
    group.add(tail);
    return group;
  }

  createToolboxTower() {
    const group = new THREE.Group();
    const drawerHeights = [0.28, 0.24, 0.22];
    let baseY = 0;
    drawerHeights.forEach((height, index) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.76 - index * 0.08, height, 0.72 - index * 0.06),
        createToonMaterial(index % 2 === 0 ? PALETTE.cobalt : PALETTE.honey)
      );
      baseY += height / 2;
      box.position.y = baseY;
      group.add(box);

      const front = new THREE.Mesh(
        new THREE.BoxGeometry(0.46 - index * 0.06, height * 0.56, 0.05),
        this.materials.creamShade
      );
      front.position.set(0, baseY, 0.36 - index * 0.03);
      group.add(front);

      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.22, 8),
        this.materials.brass
      );
      handle.position.set(0, baseY, 0.39 - index * 0.03);
      handle.rotation.x = Math.PI / 2;
      group.add(handle);

      baseY += height / 2;
    });

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.18, 0.03),
      this.materials.paper
    );
    sign.position.set(0, 0.98, 0.44);
    group.add(sign);
    this.registerSwing(sign, 'z', 0.16, 1.8, 0.4);

    const key = this.createClockworkKey(0.6);
    key.position.set(0.34, 0.92, 0);
    key.rotation.z = Math.PI / 2;
    group.add(key);
    return group;
  }

  buildExteriorProps() {
    const props = [
      { object: this.createPlanRoll(1.5), x: this.centerX - 8.2, y: 0.02, z: -3.9, rot: -0.3 },
      { object: this.createCompassTool(1.2), x: this.centerX - 6.9, y: 0.02, z: -4.5, rot: 0.25 },
      { object: this.createClamp(1.25), x: -4.8, y: 0.05, z: this.centerZ + 2.6, rot: -0.6 },
      { object: this.createPaintPot(PALETTE.sage), x: -4.1, y: 0.02, z: this.centerZ - 1.8, rot: 0.18 },
      { object: this.createCubeCluster(1.2), x: GRID_WIDTH + 4.8, y: 0.02, z: this.centerZ + 2.8, rot: 0.45 },
      { object: this.createClockworkKey(1.25), x: GRID_WIDTH + 5.1, y: 0.12, z: this.centerZ - 2.4, rot: 0.2 },
      { object: this.createPlanRoll(1.1), x: this.centerX + 6.9, y: 0.02, z: GRID_HEIGHT + 4.3, rot: 0.22 },
      { object: this.createPaintPot(PALETTE.warmBrick), x: this.centerX + 4.8, y: 0.02, z: GRID_HEIGHT + 3.5, rot: -0.2 },
      { object: this.createClamp(1.1), x: this.centerX - 3.9, y: 0.04, z: GRID_HEIGHT + 4.6, rot: 0.1 },
      { object: this.createCubeCluster(1), x: this.centerX - 7.4, y: 0.02, z: GRID_HEIGHT + 3.8, rot: -0.3 },
    ];

    for (const prop of props) {
      prop.object.position.set(prop.x, prop.y, prop.z);
      prop.object.rotation.y = prop.rot;
      this.group.add(prop.object);
    }
  }

  update(dt, time) {
    for (const spinner of this.spinners) {
      spinner.mesh.rotation[spinner.axis] += dt * spinner.speed;
    }

    for (const swing of this.swings) {
      swing.mesh.rotation[swing.axis] = swing.base
        + Math.sin(time * swing.speed + swing.phase) * swing.amplitude;
    }

    for (const needle of this.needles) {
      needle.mesh.rotation[needle.axis] = needle.base
        + Math.sin(time * needle.speed + needle.phase) * needle.amplitude;
    }

    for (const bob of this.bobs) {
      bob.mesh.position[bob.axis] = bob.base
        + Math.sin(time * bob.speed + bob.phase) * bob.amplitude;
    }
  }

  destroyBrick(x, y) {
    const key = `${x},${y}`;
    const brick = this.brickMeshes.get(key);
    if (brick) {
      this.group.remove(brick);
      this.brickMeshes.delete(key);
    }
  }

  destroy() {
    this.renderer.removeFromScene(this.group);
    this.group.traverse((child) => {
      if (child.isMesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
    for (const mat of Object.values(this.materials)) {
      mat.dispose();
    }
    this.brickMeshes.clear();
    this.resetAnimatedProps();
  }
}
