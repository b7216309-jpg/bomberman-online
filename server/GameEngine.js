import {
  EXPLOSION_DURATION,
  CELL_EMPTY,
  CELL_WALL,
  CELL_BRICK,
  CELL_BOMB,
  GRID_WIDTH,
  GRID_HEIGHT,
} from '../shared/constants.js';
import MapGenerator, { GameGrid } from './MapGenerator.js';
import Player from './Player.js';
import { SPAWN_POSITIONS } from '../shared/constants.js';
import { createRoomConfig } from '../shared/roomConfig.js';

export default class GameEngine {
  constructor() {
    this.players = new Map();
    this.bombs = [];
    this.explosions = [];
    this.powerUps = new Map();   // Active power-ups on the ground
    this.hiddenPowerUps = {};    // Power-ups hidden under bricks
    this.grid = null;
    this.running = false;
    this.events = [];            // Events to broadcast this tick
    this.nextBombId = 0;
    this.roomConfig = createRoomConfig();
  }

  init(playerIds, roomConfig = createRoomConfig()) {
    this.roomConfig = createRoomConfig(roomConfig);
    const result = MapGenerator.generate(playerIds.length, this.roomConfig);
    this.grid = new GameGrid(result.grid);
    this.hiddenPowerUps = result.powerUpMap;
    this.bombs = [];
    this.explosions = [];
    this.powerUps = new Map();
    this.events = [];
    this.players.clear();
    this.nextBombId = 0;
    this.running = true;

    playerIds.forEach((id, i) => {
      const spawn = SPAWN_POSITIONS[i];
      const player = new Player(id, i, { x: spawn.x + 0.5, y: spawn.y + 0.5 }, this.roomConfig);
      this.players.set(id, player);
    });
  }

  handleInput(playerId, input) {
    const player = this.players.get(playerId);
    if (player && player.alive) {
      player.applyInput(input);
    }
  }

  placeBomb(playerId) {
    const player = this.players.get(playerId);
    if (!player || !player.canPlaceBomb()) return;

    const gx = Math.floor(player.x);
    const gy = Math.floor(player.y);

    // Check if there's already a bomb here
    if (this.bombs.some(b => b.gx === gx && b.gy === gy)) return;

    const bomb = {
      id: `${playerId}_${this.nextBombId++}`,
      ownerId: playerId,
      gx,
      gy,
      range: player.bombRange,
      timer: this.roomConfig.bombFuseMs,
      placed: Date.now(),
    };

    this.bombs.push(bomb);
    this.grid.set(gx, gy, CELL_BOMB);
    player.activeBombs++;

    // Add passable bomb for ALL players currently overlapping this cell,
    // not just the placer — prevents trapping other players inside the bomb
    for (const p of this.players.values()) {
      if (p.alive && p.overlapsCell(gx, gy)) {
        p.addPassableBomb(gx, gy);
      }
    }

    this.events.push({
      type: 'bomb_placed',
      bomb: { id: bomb.id, gx, gy, ownerId: playerId },
    });
  }

  update(dt) {
    if (!this.running) return;

    // Update players
    for (const player of this.players.values()) {
      player.update(dt, this.grid);
    }

    // Update bombs
    this.updateBombs(dt);

    // Update explosions
    this.updateExplosions(dt);

    // Check power-up collection
    this.checkPowerUpCollection();

    // Check win condition
    this.checkWinCondition();
  }

  updateBombs(dt) {
    const dtMs = dt * 1000;
    const toExplode = [];

    for (const bomb of this.bombs) {
      bomb.timer -= dtMs;
      if (bomb.timer <= 0) {
        toExplode.push(bomb);
      }
    }

    for (const bomb of toExplode) {
      this.explodeBomb(bomb);
    }
  }

  explodeBomb(bomb) {
    // Remove bomb from list
    const bombIdx = this.bombs.findIndex(b => b.id === bomb.id);
    if (bombIdx !== -1) this.bombs.splice(bombIdx, 1);
    this.grid.set(bomb.gx, bomb.gy, CELL_EMPTY);

    // Remove from all players' passable bombs
    const bombKey = `${bomb.gx},${bomb.gy}`;
    for (const player of this.players.values()) {
      player.passableBombs.delete(bombKey);
    }

    // Give back bomb count to player
    const owner = this.players.get(bomb.ownerId);
    if (owner) owner.activeBombs--;

    // Calculate explosion cells
    const cells = this.calculateExplosion(bomb.gx, bomb.gy, bomb.range);

    const explosion = {
      id: bomb.id,
      cells,
      timer: EXPLOSION_DURATION,
    };
    this.explosions.push(explosion);

    this.events.push({
      type: 'explosion',
      explosion: { id: explosion.id, cells },
    });

    // Collect chain reaction bombs first, then explode after loop
    const chainBombs = [];

    // Check for chain reactions, brick destruction, and player kills
    for (const cell of cells) {
      // Chain reaction - collect bombs caught in the blast
      const chainBomb = this.bombs.find(b => b.gx === cell.x && b.gy === cell.y);
      if (chainBomb) {
        chainBombs.push(chainBomb);
      }

      const cellKey = `${cell.x},${cell.y}`;

      // Destroy power-ups already on the ground (before spawning new ones from bricks)
      if (this.powerUps.has(cellKey)) {
        this.powerUps.delete(cellKey);
        this.events.push({
          type: 'powerup_collect',
          playerId: null,
          powerUpType: null,
          x: cell.x,
          y: cell.y,
        });
      }

      // Destroy bricks
      if (this.grid.get(cell.x, cell.y) === CELL_BRICK) {
        this.grid.set(cell.x, cell.y, CELL_EMPTY);
        this.events.push({
          type: 'brick_destroyed',
          x: cell.x,
          y: cell.y,
        });

        // Check for hidden power-up — spawns safely after the destroy check above
        if (this.hiddenPowerUps[cellKey]) {
          const puType = this.hiddenPowerUps[cellKey];
          delete this.hiddenPowerUps[cellKey];
          this.powerUps.set(cellKey, { type: puType, x: cell.x, y: cell.y });
          this.events.push({
            type: 'powerup_spawn',
            powerUp: { type: puType, x: cell.x, y: cell.y },
          });
        }
      }

      // Kill players in explosion
      for (const player of this.players.values()) {
        if (!player.alive) continue;
        const pgx = Math.floor(player.x);
        const pgy = Math.floor(player.y);
        if (pgx === cell.x && pgy === cell.y) {
          player.die();
          this.events.push({
            type: 'player_death',
            playerId: player.id,
            killedBy: bomb.ownerId,
          });
        }
      }
    }

    // Trigger chain reactions immediately
    for (const chainBomb of chainBombs) {
      if (this.bombs.includes(chainBomb)) {
        this.explodeBomb(chainBomb);
      }
    }
  }

  calculateExplosion(cx, cy, range) {
    const cells = [{ x: cx, y: cy }];
    const directions = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
    ];

    for (const dir of directions) {
      for (let i = 1; i <= range; i++) {
        const nx = cx + dir.dx * i;
        const ny = cy + dir.dy * i;
        const cell = this.grid.get(nx, ny);

        if (cell === CELL_WALL) break;

        cells.push({ x: nx, y: ny });

        if (cell === CELL_BRICK) break; // Brick stops the explosion but is destroyed
      }
    }

    return cells;
  }

  updateExplosions(dt) {
    const dtMs = dt * 1000;
    this.explosions = this.explosions.filter(e => {
      e.timer -= dtMs;
      return e.timer > 0;
    });
  }

  checkPowerUpCollection() {
    for (const player of this.players.values()) {
      if (!player.alive) continue;
      const pgx = Math.floor(player.x);
      const pgy = Math.floor(player.y);
      const key = `${pgx},${pgy}`;

      if (this.powerUps.has(key)) {
        const pu = this.powerUps.get(key);
        player.collectPowerUp(pu.type);
        this.powerUps.delete(key);
        this.events.push({
          type: 'powerup_collect',
          playerId: player.id,
          powerUpType: pu.type,
          x: pgx,
          y: pgy,
        });
      }
    }
  }

  checkWinCondition() {
    const alivePlayers = [...this.players.values()].filter(p => p.alive);
    if (alivePlayers.length <= 1 && this.players.size > 0) {
      this.running = false;
      this.events.push({
        type: 'game_over',
        winnerId: alivePlayers.length === 1 ? alivePlayers[0].id : null,
        rankings: this.getRankings(),
      });
    }
  }

  getRankings() {
    return [...this.players.values()]
      .map(p => ({ id: p.id, index: p.index, alive: p.alive }))
      .sort((a, b) => (b.alive ? 1 : 0) - (a.alive ? 1 : 0));
  }

  getState() {
    return {
      players: [...this.players.values()].map(p => p.serialize()),
      bombs: this.bombs.map(b => ({
        id: b.id,
        gx: b.gx,
        gy: b.gy,
        timer: b.timer,
        ownerId: b.ownerId,
      })),
      explosions: this.explosions.map(e => ({
        id: e.id,
        cells: e.cells,
        timer: e.timer,
      })),
      powerUps: [...this.powerUps.values()],
      grid: this.grid.serialize(),
      running: this.running,
    };
  }

  // Lightweight state for per-tick broadcast (no grid/explosions/running)
  getTickState() {
    return {
      players: [...this.players.values()].map(p => p.serialize()),
      bombs: this.bombs.map(b => ({
        id: b.id,
        gx: b.gx,
        gy: b.gy,
        timer: b.timer,
        ownerId: b.ownerId,
      })),
      powerUps: [...this.powerUps.values()],
    };
  }

  flushEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }

  removePlayer(playerId) {
    const player = this.players.get(playerId);
    if (player) {
      player.die();
      // Clean up bombs owned by this player
      const playerBombs = this.bombs.filter(b => b.ownerId === playerId);
      for (const bomb of playerBombs) {
        this.grid.set(bomb.gx, bomb.gy, CELL_EMPTY);
        const bombKey = `${bomb.gx},${bomb.gy}`;
        for (const p of this.players.values()) {
          p.passableBombs.delete(bombKey);
        }
      }
      this.bombs = this.bombs.filter(b => b.ownerId !== playerId);
      this.players.delete(playerId);
      this.checkWinCondition();
    }
  }
}
