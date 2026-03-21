import GameEngine from './GameEngine.js';
import BotAI from './BotAI.js';
import {
  SERVER_TICK_RATE,
  MAX_PLAYERS,
} from '../shared/constants.js';
import {
  ROOM_RETURN_TO_LOBBY_DELAY_MS,
  applyPresetToConfig,
  createRoomConfig,
  getLobbyStatus,
  normalizeRoomConfig,
} from '../shared/roomConfig.js';
import * as MSG from '../shared/protocol.js';

const ROOM_CONFIG_KEYS = [
  'startBombs',
  'startRange',
  'brickDensity',
  'powerUpRate',
  'bombFuseMs',
  'botEnabled',
];

export default class GameRoom {
  constructor(code, hostId, options = {}) {
    this.code = code;
    this.hostId = hostId;
    this.clients = new Map(); // id -> ws
    this.playerNames = new Map(); // id -> name
    this.playerReady = new Map(); // id -> ready
    this.engine = new GameEngine();
    this.state = 'lobby'; // lobby | countdown | playing | ended
    this.tickInterval = null;
    this.countdownTimer = null;
    this.lobbyReturnTimer = null;
    this.botAI = null;
    this.serverTick = 0;
    this.botId = `bot_${code.toLowerCase()}`;
    this.config = createRoomConfig({
      botEnabled: Boolean(options.botEnabled),
    });

    if (this.config.botEnabled) {
      this.playerNames.set(this.botId, 'Bot');
    }
  }

  addPlayer(id, ws, name) {
    if (this.state !== 'lobby') return false;
    if (this.getParticipantCount(this.clients.size + 1) > MAX_PLAYERS) return false;

    this.clients.set(id, ws);
    this.playerNames.set(id, name || `Player ${this.clients.size}`);
    this.playerReady.set(id, false);
    this.broadcastLobbyUpdate();
    return true;
  }

  removePlayer(id) {
    const wasPlayer = this.clients.has(id);

    this.clients.delete(id);
    this.playerNames.delete(id);
    this.playerReady.delete(id);

    if (this.state === 'playing' && wasPlayer) {
      this.engine.removePlayer(id);
      this.broadcast({
        type: MSG.MSG_PLAYER_LEFT,
        playerId: id,
      });
    }

    if (id === this.hostId && this.clients.size > 0) {
      this.hostId = this.clients.keys().next().value;
    }

    if (this.state === 'countdown' && !this.canStartRound()) {
      this.cancelCountdown();
      this.state = 'lobby';
      this.resetHumanReady();
    }

    if (this.clients.size > 0) {
      this.broadcastLobbyUpdate();
    }

    return this.clients.size === 0;
  }

  startGame() {
    if (this.state !== 'lobby' || !this.canStartRound()) return;

    this.state = 'countdown';
    this.broadcastLobbyUpdate();

    let count = 3;
    this.broadcast({ type: MSG.MSG_COUNTDOWN, count });

    this.countdownTimer = setInterval(() => {
      count--;
      if (count > 0) {
        this.broadcast({ type: MSG.MSG_COUNTDOWN, count });
        return;
      }

      this.cancelCountdown();
      this.broadcast({ type: MSG.MSG_COUNTDOWN, count: 0 });
      this.beginGame();
    }, 1000);
  }

  beginGame() {
    if (!this.canStartRound()) {
      this.state = 'lobby';
      this.broadcastLobbyUpdate();
      return;
    }

    this.state = 'playing';
    this.serverTick = 0;

    const playerIds = [...this.clients.keys()];
    if (this.config.botEnabled) {
      playerIds.push(this.botId);
    }

    this.engine.init(playerIds, this.config);

    const state = this.engine.getState();
    const playerList = playerIds.map((id, index) => ({
      id,
      index,
      name: this.playerNames.get(id),
    }));

    this.broadcast({
      type: MSG.MSG_GAME_START,
      state,
      serverTick: this.serverTick,
      players: playerList,
      config: this.config,
    });

    this.botAI = this.config.botEnabled
      ? new BotAI(this.botId, this.engine)
      : null;

    let lastTime = Date.now();
    this.tickInterval = setInterval(() => {
      const now = Date.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      this.serverTick++;

      if (this.botAI) {
        this.botAI.update(dt);
      }

      this.engine.update(dt);

      const events = this.engine.flushEvents();
      for (const event of events) {
        this.broadcast({ type: event.type, ...event });
      }

      if (!this.engine.running && this.state === 'playing') {
        this.finishRound();
      }

      this.broadcast({
        type: MSG.MSG_GAME_STATE,
        state: this.engine.getTickState(),
        serverTick: this.serverTick,
      });
    }, SERVER_TICK_RATE);
  }

  handleMessage(playerId, msg) {
    switch (msg.type) {
      case MSG.MSG_PLAYER_INPUT:
        this.engine.handleInput(playerId, msg.input);
        break;
      case MSG.MSG_PLACE_BOMB:
        this.engine.placeBomb(playerId);
        break;
      case MSG.MSG_START_GAME:
        if (playerId === this.hostId) {
          this.startGame();
        }
        break;
      case MSG.MSG_SET_READY:
        this.setPlayerReady(playerId, msg.ready);
        break;
      case MSG.MSG_UPDATE_ROOM_CONFIG:
        this.updateRoomConfig(playerId, msg.patch);
        break;
      case MSG.MSG_REQUEST_RESTART:
        if (playerId === this.hostId && this.state === 'ended') {
          this.returnToLobby();
        }
        break;
    }
  }

  setPlayerReady(playerId, ready) {
    if (this.state !== 'lobby' || !this.clients.has(playerId)) return;

    this.playerReady.set(playerId, Boolean(ready));
    this.broadcastLobbyUpdate();
  }

  updateRoomConfig(playerId, patch = {}) {
    if (this.state !== 'lobby' || playerId !== this.hostId) return;

    let nextConfig = { ...this.config };

    if (patch.presetId) {
      nextConfig = applyPresetToConfig(patch.presetId, nextConfig);
    }

    for (const key of ROOM_CONFIG_KEYS) {
      if (key in patch) {
        nextConfig[key] = patch[key];
      }
    }

    nextConfig = normalizeRoomConfig(nextConfig);

    if (nextConfig.botEnabled && this.clients.size >= MAX_PLAYERS) {
      nextConfig.botEnabled = false;
    }

    if (!this.hasConfigChanged(nextConfig)) return;

    this.config = nextConfig;
    this.syncBotState();
    this.resetHumanReady();
    this.broadcastLobbyUpdate();
  }

  hasConfigChanged(nextConfig) {
    return ROOM_CONFIG_KEYS.some((key) => this.config[key] !== nextConfig[key])
      || this.config.presetId !== nextConfig.presetId;
  }

  syncBotState() {
    if (this.config.botEnabled) {
      this.playerNames.set(this.botId, 'Bot');
    } else {
      this.playerNames.delete(this.botId);
    }
  }

  resetHumanReady() {
    for (const playerId of this.clients.keys()) {
      this.playerReady.set(playerId, false);
    }
  }

  finishRound() {
    this.state = 'ended';
    this.botAI = null;

    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }

    if (this.lobbyReturnTimer) {
      clearTimeout(this.lobbyReturnTimer);
    }

    this.lobbyReturnTimer = setTimeout(() => {
      this.returnToLobby();
    }, ROOM_RETURN_TO_LOBBY_DELAY_MS);
  }

  returnToLobby() {
    this.state = 'lobby';
    this.serverTick = 0;
    this.botAI = null;

    if (this.lobbyReturnTimer) {
      clearTimeout(this.lobbyReturnTimer);
      this.lobbyReturnTimer = null;
    }

    this.resetHumanReady();
    this.broadcastLobbyUpdate();
  }

  cancelCountdown() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  canStartRound() {
    return this.getLobbySnapshot('lobby').canStart;
  }

  getParticipantCount(humanCount = this.clients.size) {
    return humanCount + (this.config.botEnabled ? 1 : 0);
  }

  buildLobbyPlayers() {
    const players = [];

    for (const [id] of this.clients) {
      players.push({
        id,
        name: this.playerNames.get(id),
        isHost: id === this.hostId,
        isBot: false,
        ready: Boolean(this.playerReady.get(id)),
      });
    }

    if (this.config.botEnabled) {
      players.push({
        id: this.botId,
        name: this.playerNames.get(this.botId) || 'Bot',
        isHost: false,
        isBot: true,
        ready: true,
      });
    }

    return players;
  }

  getLobbySnapshot(stateOverride = this.state) {
    const players = this.buildLobbyPlayers();
    const { canStart, startBlocker } = getLobbyStatus({
      state: stateOverride,
      players,
      config: this.config,
    });

    return {
      type: MSG.MSG_LOBBY_UPDATE,
      state: this.state,
      hostId: this.hostId,
      players,
      roomCode: this.code,
      config: this.config,
      canStart,
      startBlocker,
    };
  }

  broadcast(msg) {
    const data = JSON.stringify(msg);
    for (const ws of this.clients.values()) {
      if (ws.readyState === 1) {
        ws.send(data);
      }
    }
  }

  broadcastLobbyUpdate() {
    this.broadcast(this.getLobbySnapshot());
  }

  destroy() {
    if (this.tickInterval) clearInterval(this.tickInterval);
    if (this.countdownTimer) clearInterval(this.countdownTimer);
    if (this.lobbyReturnTimer) clearTimeout(this.lobbyReturnTimer);
  }
}
