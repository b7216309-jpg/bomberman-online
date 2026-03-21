import * as MSG from '/shared/protocol.js';
import GameMap from './Map.js';
import PlayerModel from './PlayerModel.js';
import BombModel from './BombModel.js';
import ExplosionEffect from './ExplosionEffect.js';
import PowerUpModel from './PowerUpModel.js';
import { SERVER_TICK_RATE } from '/shared/constants.js';

const REMOTE_INTERPOLATION_DELAY_MS = SERVER_TICK_RATE * 2;
const REMOTE_EXTRAPOLATION_LIMIT_MS = SERVER_TICK_RATE;
const REMOTE_SNAPSHOT_LIMIT = 6;

export default class Game {
  constructor(renderer, network, audio, ui) {
    this.renderer = renderer;
    this.network = network;
    this.audio = audio;
    this.ui = ui;

    this.map = null;
    this.playerModels = new Map();  // playerId → PlayerModel
    this.bombModels = new Map();    // bombId → BombModel
    this.explosions = [];           // ExplosionEffect[]
    this.powerUpModels = new Map(); // "x,y" → PowerUpModel

    this.myPlayerId = null;
    this.playerNames = new Map();
    this.running = false;

    // Client-side prediction for local player
    this.localDir = { dx: 0, dy: 0 };
    this.localSpeed = 3.5;
    this.localX = 0;
    this.localY = 0;
    this.serverX = 0;
    this.serverY = 0;
    this.remoteSnapshots = new Map();
    this.serverTimeOffsetMs = null;
    this.latestServerTick = 0;
    this.debugCounter = 0;
    this.debugBombs = new Map();
    this.debugPowerUps = new Map();
    this.lastState = null;
    this.lastGrid = null;
    this.roomConfig = null;

    this.setupNetworkHandlers();
  }

  setupNetworkHandlers() {
    this.network.on(MSG.MSG_GAME_START, (msg) => this.onGameStart(msg));
    this.network.on(MSG.MSG_GAME_STATE, (msg) => this.onGameState(msg));
    this.network.on(MSG.MSG_BOMB_PLACED, (msg) => this.onBombPlaced(msg));
    this.network.on(MSG.MSG_EXPLOSION, (msg) => this.onExplosion(msg));
    this.network.on(MSG.MSG_BRICK_DESTROYED, (msg) => this.onBrickDestroyed(msg));
    this.network.on(MSG.MSG_POWERUP_SPAWN, (msg) => this.onPowerUpSpawn(msg));
    this.network.on(MSG.MSG_POWERUP_COLLECT, (msg) => this.onPowerUpCollect(msg));
    this.network.on(MSG.MSG_PLAYER_DEATH, (msg) => this.onPlayerDeath(msg));
    this.network.on(MSG.MSG_GAME_OVER, (msg) => this.onGameOver(msg));
    this.network.on(MSG.MSG_COUNTDOWN, (msg) => this.onCountdown(msg));
    this.network.on(MSG.MSG_PLAYER_LEFT, (msg) => this.onPlayerLeft(msg));
  }

  onGameStart(msg) {
    this.cleanup();
    this.running = true;
    this.lastState = msg.state;
    this.lastGrid = msg.state.grid.map((row) => [...row]);
    this.roomConfig = msg.config || null;
    this.latestServerTick = msg.serverTick ?? 0;
    this.serverTimeOffsetMs = null;
    this.remoteSnapshots.clear();
    const receivedAt = performance.now();
    this.syncServerClock(this.latestServerTick, receivedAt);

    // Store player names
    this.playerNames.clear();
    for (const p of msg.players) {
      this.playerNames.set(p.id, p.name);
    }

    // Build map
    this.map = new GameMap(this.renderer);
    this.map.build(msg.state.grid);

    // Create player models
    for (const p of msg.state.players) {
      const model = new PlayerModel(this.renderer, p.index);
      model.setPosition(p.x, p.y, true);
      model.currentX = p.x;
      model.currentY = p.y;
      this.playerModels.set(p.id, model);

      // Initialize local prediction for our player
      if (p.id === this.myPlayerId) {
        this.localX = p.x;
        this.localY = p.y;
        this.serverX = p.x;
        this.serverY = p.y;
        this.localSpeed = p.speed;
      } else {
        this.pushRemoteSnapshot(p.id, p.x, p.y, this.latestServerTick, receivedAt);
      }
    }

    this.ui.showScreen('game');
    this.audio.setScene('countdown');
    this.ui.updateAliveCount(msg.state.players.filter(p => p.alive).length);
  }

  onGameState(msg) {
    if (!this.running) return;

    const state = msg.state;
    const serverTick = msg.serverTick ?? this.latestServerTick;
    const receivedAt = performance.now();
    this.lastState = state;
    this.latestServerTick = Math.max(this.latestServerTick, serverTick);
    this.syncServerClock(serverTick, receivedAt);

    // Update player positions
    for (const p of state.players) {
      if (p.id === this.myPlayerId) {
        // For local player: store server position for correction, don't override prediction
        this.serverX = p.x;
        this.serverY = p.y;
        this.localSpeed = p.speed;
        this.ui.updateHUD(p);
      } else {
        // For remote players: buffer snapshots for render-time interpolation
        const model = this.playerModels.get(p.id);
        if (model && model.alive) {
          this.pushRemoteSnapshot(p.id, p.x, p.y, serverTick, receivedAt);
        }
      }
    }

    // Update alive count
    this.ui.updateAliveCount(state.players.filter(p => p.alive).length);

    // Sync bombs - remove any that are no longer in state
    const stateBombIds = new Set(state.bombs.map(b => b.id));
    for (const [id, model] of this.bombModels) {
      if (!stateBombIds.has(id)) {
        model.destroy();
        this.bombModels.delete(id);
      }
    }

    // Sync power-ups
    const statePuKeys = new Set(state.powerUps.map(p => `${p.x},${p.y}`));
    for (const [key, model] of this.powerUpModels) {
      if (!statePuKeys.has(key)) {
        model.destroy();
        this.powerUpModels.delete(key);
      }
    }
    for (const pu of state.powerUps) {
      const key = `${pu.x},${pu.y}`;
      if (!this.powerUpModels.has(key)) {
        const model = new PowerUpModel(this.renderer, pu.type, pu.x, pu.y);
        this.powerUpModels.set(key, model);
      }
    }
  }

  onBombPlaced(msg) {
    const bomb = msg.bomb;
    if (!this.bombModels.has(bomb.id)) {
      const model = new BombModel(this.renderer, bomb.gx, bomb.gy);
      this.bombModels.set(bomb.id, model);
      this.audio.playBombPlace();

      // Trigger arm raise animation on the player who placed it
      const playerModel = this.playerModels.get(bomb.ownerId);
      if (playerModel) {
        playerModel.triggerBombArm();
      }
    }
  }

  onExplosion(msg) {
    const { id, cells } = msg.explosion;

    // Remove bomb model
    const bombModel = this.bombModels.get(id);
    if (bombModel) {
      bombModel.destroy();
      this.bombModels.delete(id);
    }

    // Create explosion effect
    const effect = new ExplosionEffect(this.renderer, cells);
    this.explosions.push(effect);

    // Camera shake
    this.renderer.shake(0.3);

    // Sound
    this.audio.playExplosion();
  }

  onBrickDestroyed(msg) {
    this.audio.playBrickBreak();
    if (this.map) {
      this.map.destroyBrick(msg.x, msg.y);
    }
  }

  onPowerUpSpawn(msg) {
    const pu = msg.powerUp;
    const key = `${pu.x},${pu.y}`;
    if (!this.powerUpModels.has(key)) {
      const model = new PowerUpModel(this.renderer, pu.type, pu.x, pu.y);
      this.powerUpModels.set(key, model);
    }
  }

  onPowerUpCollect(msg) {
    const key = `${msg.x},${msg.y}`;
    const model = this.powerUpModels.get(key);
    if (model) {
      model.destroy();
      this.powerUpModels.delete(key);
    }
    this.audio.playPowerUp();
  }

  onPlayerDeath(msg) {
    const model = this.playerModels.get(msg.playerId);
    if (model) {
      model.die();
    }
    this.audio.playDeath();
  }

  onPlayerLeft(msg) {
    const model = this.playerModels.get(msg.playerId);
    if (model) {
      model.destroy();
      this.playerModels.delete(msg.playerId);
    }
    this.remoteSnapshots.delete(msg.playerId);
  }

  onGameOver(msg) {
    this.running = false;
    this.audio.setScene('gameover');

    if (msg.winnerId === this.myPlayerId) {
      this.audio.playVictory();
    }

    // Delay showing game over screen briefly
    setTimeout(() => {
      this.ui.showGameOver(msg.winnerId, msg.rankings, this.playerNames, this.myPlayerId);
    }, 1500);
  }

  onCountdown(msg) {
    this.audio.setScene(msg.count > 0 ? 'countdown' : 'game');
    this.ui.showCountdown(msg.count);
    if (msg.count > 0) {
      this.audio.playCountdown();
    } else {
      this.audio.playGo();
    }
  }

  setLocalInput(dx, dy) {
    this.localDir.dx = dx;
    this.localDir.dy = dy;
  }

  syncServerClock(serverTick, receivedAt) {
    const serverTimeMs = serverTick * SERVER_TICK_RATE;
    const sampleOffset = receivedAt - serverTimeMs;
    if (this.serverTimeOffsetMs == null) {
      this.serverTimeOffsetMs = sampleOffset;
    } else {
      this.serverTimeOffsetMs += (sampleOffset - this.serverTimeOffsetMs) * 0.12;
    }
  }

  pushRemoteSnapshot(playerId, x, y, serverTick, receivedAt) {
    const serverTimeMs = serverTick * SERVER_TICK_RATE;
    let snapshots = this.remoteSnapshots.get(playerId);
    if (!snapshots) {
      snapshots = [];
      this.remoteSnapshots.set(playerId, snapshots);
    }

    const last = snapshots[snapshots.length - 1];
    if (!last || serverTimeMs > last.serverTimeMs) {
      snapshots.push({ x, y, serverTimeMs, receivedAt });
    } else if (serverTimeMs === last.serverTimeMs) {
      last.x = x;
      last.y = y;
      last.receivedAt = receivedAt;
    }

    if (snapshots.length > REMOTE_SNAPSHOT_LIMIT) {
      snapshots.splice(0, snapshots.length - REMOTE_SNAPSHOT_LIMIT);
    }
  }

  sampleRemoteSnapshot(playerId, now) {
    const snapshots = this.remoteSnapshots.get(playerId);
    if (!snapshots || snapshots.length === 0) {
      return null;
    }
    if (snapshots.length === 1 || this.serverTimeOffsetMs == null) {
      return snapshots[snapshots.length - 1];
    }

    const estimatedServerTimeMs = now - this.serverTimeOffsetMs;
    const renderTimeMs = estimatedServerTimeMs - REMOTE_INTERPOLATION_DELAY_MS;

    if (renderTimeMs <= snapshots[0].serverTimeMs) {
      return snapshots[0];
    }

    for (let i = 1; i < snapshots.length; i++) {
      const newer = snapshots[i];
      if (renderTimeMs <= newer.serverTimeMs) {
        const older = snapshots[i - 1];
        const span = Math.max(1, newer.serverTimeMs - older.serverTimeMs);
        const t = (renderTimeMs - older.serverTimeMs) / span;
        return {
          x: older.x + (newer.x - older.x) * t,
          y: older.y + (newer.y - older.y) * t,
        };
      }
    }

    const latest = snapshots[snapshots.length - 1];
    const previous = snapshots[snapshots.length - 2] || latest;
    const span = Math.max(SERVER_TICK_RATE, latest.serverTimeMs - previous.serverTimeMs);
    const extraMs = Math.min(renderTimeMs - latest.serverTimeMs, REMOTE_EXTRAPOLATION_LIMIT_MS);
    return {
      x: latest.x + ((latest.x - previous.x) / span) * extraMs,
      y: latest.y + ((latest.y - previous.y) / span) * extraMs,
    };
  }

  update(dt) {
    const now = performance.now();

    // Client-side prediction for local player
    const myModel = this.playerModels.get(this.myPlayerId);
    if (myModel && myModel.alive) {
      // Apply movement prediction locally
      this.localX += this.localDir.dx * this.localSpeed * dt;
      this.localY += this.localDir.dy * this.localSpeed * dt;

      // Gently correct toward server authoritative position
      const correctionRate = 8 * dt;
      this.localX += (this.serverX - this.localX) * Math.min(1, correctionRate);
      this.localY += (this.serverY - this.localY) * Math.min(1, correctionRate);

      // Feed predicted position directly to the model
      myModel.setPosition(this.localX, this.localY);
    }

    for (const [id, model] of this.playerModels) {
      if (id === this.myPlayerId || !model.alive) continue;
      const renderPos = this.sampleRemoteSnapshot(id, now);
      if (renderPos) {
        model.setPosition(renderPos.x, renderPos.y);
      }
    }

    // Update player models
    for (const model of this.playerModels.values()) {
      model.update(dt);
    }

    // Update bomb models
    for (const model of this.bombModels.values()) {
      model.update(dt);
    }
    for (const model of this.debugBombs.values()) {
      model.update(dt);
    }

    // Update explosions
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].update(dt);
      if (this.explosions[i].finished) {
        this.explosions.splice(i, 1);
      }
    }

    // Update power-ups
    for (const model of this.powerUpModels.values()) {
      model.update(dt);
    }
    for (const model of this.debugPowerUps.values()) {
      model.update(dt);
    }

    // Update map animations (torches, flags)
    if (this.map) {
      this.map.update(dt, now / 1000);
    }

    // Update renderer (camera shake etc.)
    this.renderer.update(dt);
  }

  cleanup() {
    // Remove all 3D objects
    for (const model of this.playerModels.values()) model.destroy();
    for (const model of this.bombModels.values()) model.destroy();
    for (const model of this.debugBombs.values()) model.destroy();
    for (const effect of this.explosions) effect.destroy();
    for (const model of this.powerUpModels.values()) model.destroy();
    for (const model of this.debugPowerUps.values()) model.destroy();
    if (this.map) this.map.destroy();

    this.playerModels.clear();
    this.bombModels.clear();
    this.debugBombs.clear();
    this.explosions = [];
    this.powerUpModels.clear();
    this.debugPowerUps.clear();
    this.remoteSnapshots.clear();
    this.map = null;
    this.running = false;
    this.roomConfig = null;
    this.serverTimeOffsetMs = null;
    this.latestServerTick = 0;
  }

  renderGameToText() {
    const players = [...this.playerModels.entries()].map(([id, model]) => ({
      id,
      alive: model.alive,
      x: Number(model.currentX.toFixed(2)),
      y: Number(model.currentY.toFixed(2)),
    }));
    const bombs = [...this.bombModels.entries()].map(([id, model]) => ({
      id,
      gx: model.gx,
      gy: model.gy,
    }));
    const debugBombs = [...this.debugBombs.entries()].map(([id, model]) => ({
      id,
      gx: model.gx,
      gy: model.gy,
      debug: true,
    }));
    const powerUps = [...this.powerUpModels.values(), ...this.debugPowerUps.values()].map((model) => ({
      type: model.type,
      x: model.gridX,
      y: model.gridY,
    }));

    return JSON.stringify({
      mode: this.running ? 'game' : 'menu',
      coordinates: 'origin top-left; x right; y down',
      players,
      bombs: bombs.concat(debugBombs),
      powerUps,
      roomConfig: this.roomConfig,
      audio: this.audio.getDebugState ? this.audio.getDebugState() : null,
      aliveCount: players.filter((player) => player.alive).length,
    });
  }

  injectDebugBomb(gx, gy) {
    const id = `debug-bomb-${++this.debugCounter}`;
    const model = new BombModel(this.renderer, gx, gy);
    this.debugBombs.set(id, model);
    return id;
  }

  injectDebugPowerUp(type, x, y) {
    const key = `debug-${type}-${x},${y}-${++this.debugCounter}`;
    const model = new PowerUpModel(this.renderer, type, x, y);
    this.debugPowerUps.set(key, model);
    return key;
  }

  injectDebugExplosion(cells) {
    const effect = new ExplosionEffect(this.renderer, cells);
    this.explosions.push(effect);
    return effect;
  }
}
