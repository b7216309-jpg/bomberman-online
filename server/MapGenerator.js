import {
  GRID_WIDTH,
  GRID_HEIGHT,
  CELL_EMPTY,
  CELL_WALL,
  CELL_BRICK,
  CELL_BOMB,
  SPAWN_POSITIONS,
  POWERUP_FLAME,
  POWERUP_BOMB,
  POWERUP_SPEED,
} from '../shared/constants.js';
import { createRoomConfig } from '../shared/roomConfig.js';

export default class MapGenerator {
  static generate(playerCount, roomConfig = createRoomConfig()) {
    const config = createRoomConfig(roomConfig);
    const grid = [];
    const powerUpMap = {};
    const brickClearChance = MapGenerator.getBrickClearChance(config.brickDensity);
    const powerUpChance = MapGenerator.getPowerUpChance(config.powerUpRate);

    for (let y = 0; y < GRID_HEIGHT; y++) {
      grid[y] = [];
      for (let x = 0; x < GRID_WIDTH; x++) {
        if (x === 0 || x === GRID_WIDTH - 1 || y === 0 || y === GRID_HEIGHT - 1) {
          // Border walls
          grid[y][x] = CELL_WALL;
        } else if (x % 2 === 0 && y % 2 === 0) {
          // Internal pillar pattern
          grid[y][x] = CELL_WALL;
        } else {
          grid[y][x] = CELL_BRICK;
        }
      }
    }

    // Clear spawn zones (3x3 L-shape around each spawn)
    const spawns = SPAWN_POSITIONS.slice(0, playerCount);
    for (const spawn of spawns) {
      MapGenerator.clearSpawnZone(grid, spawn.x, spawn.y);
    }

    // Remove some bricks randomly to create paths (~30% empty)
    for (let y = 1; y < GRID_HEIGHT - 1; y++) {
      for (let x = 1; x < GRID_WIDTH - 1; x++) {
        if (grid[y][x] === CELL_BRICK && Math.random() < brickClearChance) {
          grid[y][x] = CELL_EMPTY;
        }
      }
    }

    // Assign power-ups hidden under bricks
    for (let y = 1; y < GRID_HEIGHT - 1; y++) {
      for (let x = 1; x < GRID_WIDTH - 1; x++) {
        if (grid[y][x] === CELL_BRICK && Math.random() < powerUpChance) {
          const types = [POWERUP_FLAME, POWERUP_BOMB, POWERUP_SPEED];
          powerUpMap[`${x},${y}`] = types[Math.floor(Math.random() * types.length)];
        }
      }
    }

    return { grid, powerUpMap };
  }

  static clearSpawnZone(grid, sx, sy) {
    // Clear the spawn cell and adjacent cells (L-shape pattern)
    const offsets = [
      { x: 0, y: 0 },
      { x: 1, y: 0 }, { x: -1, y: 0 },
      { x: 0, y: 1 }, { x: 0, y: -1 },
    ];
    for (const off of offsets) {
      const nx = sx + off.x;
      const ny = sy + off.y;
      if (nx > 0 && nx < GRID_WIDTH - 1 && ny > 0 && ny < GRID_HEIGHT - 1) {
        if (grid[ny][nx] !== CELL_WALL || (off.x === 0 && off.y === 0)) {
          grid[ny][nx] = CELL_EMPTY;
        }
      }
    }
  }

  static getBrickClearChance(brickDensity) {
    switch (brickDensity) {
      case 'dense':
        return 0.08;
      case 'open':
        return 0.28;
      default:
        return 0.15;
    }
  }

  static getPowerUpChance(powerUpRate) {
    switch (powerUpRate) {
      case 'rare':
        return 0.2;
      case 'abundant':
        return 0.5;
      default:
        return 0.35;
    }
  }
}

export class GameGrid {
  constructor(gridData) {
    this.data = gridData;
    this.width = GRID_WIDTH;
    this.height = GRID_HEIGHT;
  }

  get(x, y) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return CELL_WALL;
    return this.data[y][x];
  }

  set(x, y, val) {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
      this.data[y][x] = val;
    }
  }

  isSolid(x, y) {
    const cell = this.get(x, y);
    return cell === CELL_WALL || cell === CELL_BRICK || cell === CELL_BOMB;
  }

  serialize() {
    return this.data;
  }
}
