import {
  PLAYER_BASE_SPEED,
  PLAYER_SPEED_BOOST,
  PLAYER_BASE_BOMBS,
  PLAYER_BASE_RANGE,
} from '../shared/constants.js';

const PLAYER_RADIUS = 0.35;

export default class Player {
  constructor(id, index, spawnPos, roomConfig = {}) {
    this.id = id;
    this.index = index;
    this.x = spawnPos.x;
    this.y = spawnPos.y;
    this.speed = PLAYER_BASE_SPEED;
    this.maxBombs = Number(roomConfig.startBombs) || PLAYER_BASE_BOMBS;
    this.activeBombs = 0;
    this.bombRange = Number(roomConfig.startRange) || PLAYER_BASE_RANGE;
    this.alive = true;
    this.direction = { x: 0, y: 0 };
    this.inputSequence = 0;
    this.passableBombs = new Set();
  }

  applyInput(input) {
    // Clamp inputs to valid range [-1, 0, 1] to prevent speed hacks
    const dx = Number(input.dx) || 0;
    const dy = Number(input.dy) || 0;
    this.direction.x = Math.max(-1, Math.min(1, Math.sign(dx)));
    this.direction.y = Math.max(-1, Math.min(1, Math.sign(dy)));
    this.inputSequence = input.seq || 0;
  }

  update(dt, grid) {
    if (!this.alive) return;

    this.updatePassableBombs();

    const dx = this.direction.x;
    const dy = this.direction.y;
    if (dx === 0 && dy === 0) return;

    // Try X axis
    if (dx !== 0) {
      const newX = this.x + dx * this.speed * dt;
      if (this.canMoveTo(newX, this.y, grid)) {
        this.x = newX;
      } else {
        // Snap to grid edge to avoid floating point gaps
        const prevX = this.x;
        this.x = dx > 0
          ? Math.floor(this.x + PLAYER_RADIUS) + 1 - PLAYER_RADIUS - 0.001
          : Math.ceil(this.x - PLAYER_RADIUS) - 1 + PLAYER_RADIUS + 0.001;
        // Re-check snap is valid, revert if not
        if (!this.canMoveTo(this.x, this.y, grid)) {
          this.x = prevX;
        }
      }
    }

    // Try Y axis
    if (dy !== 0) {
      const newY = this.y + dy * this.speed * dt;
      if (this.canMoveTo(this.x, newY, grid)) {
        this.y = newY;
      } else {
        const prevY = this.y;
        this.y = dy > 0
          ? Math.floor(this.y + PLAYER_RADIUS) + 1 - PLAYER_RADIUS - 0.001
          : Math.ceil(this.y - PLAYER_RADIUS) - 1 + PLAYER_RADIUS + 0.001;
        if (!this.canMoveTo(this.x, this.y, grid)) {
          this.y = prevY;
        }
      }
    }

    // Corner sliding: when blocked, nudge toward cell center on the other axis
    if (dx !== 0 && dy === 0) {
      const testX = this.x + dx * this.speed * dt;
      if (!this.canMoveTo(testX, this.y, grid)) {
        this.applyCornerSlide('x', dx, dt, grid);
      }
    }
    if (dy !== 0 && dx === 0) {
      const testY = this.y + dy * this.speed * dt;
      if (!this.canMoveTo(this.x, testY, grid)) {
        this.applyCornerSlide('y', dy, dt, grid);
      }
    }
  }

  canMoveTo(x, y, grid) {
    const r = PLAYER_RADIUS;
    const corners = [
      [x - r, y - r],
      [x + r, y - r],
      [x - r, y + r],
      [x + r, y + r],
    ];

    for (const [cx, cy] of corners) {
      const gx = Math.floor(cx);
      const gy = Math.floor(cy);
      if (grid.isSolid(gx, gy)) {
        if (this.passableBombs.has(`${gx},${gy}`)) continue;
        return false;
      }
    }
    return true;
  }

  applyCornerSlide(blockedAxis, dir, dt, grid) {
    const slideSpeed = this.speed * 0.5;
    const threshold = 0.45;

    if (blockedAxis === 'x') {
      // Moving horizontally but blocked — nudge Y toward nearest lane center
      const cellCenterY = Math.floor(this.y) + 0.5;
      const diff = this.y - cellCenterY;
      if (Math.abs(diff) > 0.05 && Math.abs(diff) < threshold) {
        const nudge = -Math.sign(diff) * slideSpeed * dt;
        const newY = this.y + nudge;
        if (this.canMoveTo(this.x, newY, grid)) {
          this.y = newY;
        }
      }
    } else {
      // Moving vertically but blocked — nudge X toward nearest lane center
      const cellCenterX = Math.floor(this.x) + 0.5;
      const diff = this.x - cellCenterX;
      if (Math.abs(diff) > 0.05 && Math.abs(diff) < threshold) {
        const nudge = -Math.sign(diff) * slideSpeed * dt;
        const newX = this.x + nudge;
        if (this.canMoveTo(newX, this.y, grid)) {
          this.x = newX;
        }
      }
    }
  }

  updatePassableBombs() {
    const r = PLAYER_RADIUS;
    for (const key of this.passableBombs) {
      const [bx, by] = key.split(',').map(Number);
      // Player bounding box vs cell AABB overlap test
      const overlaps =
        this.x - r < bx + 1 &&
        this.x + r > bx &&
        this.y - r < by + 1 &&
        this.y + r > by;

      if (!overlaps) {
        this.passableBombs.delete(key);
      }
    }
  }

  addPassableBomb(gx, gy) {
    this.passableBombs.add(`${gx},${gy}`);
  }

  collectPowerUp(type) {
    switch (type) {
      case 'flame': this.bombRange++; break;
      case 'bomb': this.maxBombs++; break;
      case 'speed': this.speed += PLAYER_SPEED_BOOST; break;
    }
  }

  canPlaceBomb() {
    return this.alive && this.activeBombs < this.maxBombs;
  }

  die() {
    this.alive = false;
    this.direction.x = 0;
    this.direction.y = 0;
  }

  serialize() {
    return {
      id: this.id,
      index: this.index,
      x: this.x,
      y: this.y,
      alive: this.alive,
      maxBombs: this.maxBombs,
      bombRange: this.bombRange,
      speed: this.speed,
      activeBombs: this.activeBombs,
    };
  }
}
