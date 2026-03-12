import {
  PLAYER_BASE_BOMBS,
  PLAYER_BASE_RANGE,
  PLAYER_BASE_SPEED,
  PLAYER_COLORS,
} from '/shared/constants.js';
import {
  ROOM_BOMB_FUSE_OPTIONS,
  ROOM_BRICK_DENSITY_OPTIONS,
  ROOM_POWERUP_RATE_OPTIONS,
  ROOM_PRESETS,
  ROOM_PRESET_ORDER,
  ROOM_START_BOMB_OPTIONS,
  ROOM_START_RANGE_OPTIONS,
  isConfigCustomized,
} from '/shared/roomConfig.js';

const CONTROL_LABELS = {
  brickDensity: {
    dense: 'Dense',
    standard: 'Standard',
    open: 'Ouverte',
  },
  powerUpRate: {
    rare: 'Rare',
    standard: 'Standard',
    abundant: 'Abondant',
  },
};

export default class UI {
  constructor() {
    // Screens
    this.screenTitle = document.getElementById('screen-title');
    this.screenLobby = document.getElementById('screen-lobby');
    this.screenGameOver = document.getElementById('screen-gameover');
    this.hud = document.getElementById('hud');
    this.countdown = document.getElementById('countdown');
    this.audioToggle = document.getElementById('audio-toggle');
    this.globalError = document.getElementById('global-error');

    // Title elements
    this.playerNameInput = document.getElementById('player-name');
    this.roomCodeInput = document.getElementById('room-code-input');
    this.btnCreate = document.getElementById('btn-create');
    this.btnJoin = document.getElementById('btn-join');

    // Lobby elements
    this.lobbyRoomCode = document.getElementById('lobby-room-code');
    this.btnCopyRoom = document.getElementById('btn-copy-room');
    this.lobbyPlayerList = document.getElementById('lobby-player-list');
    this.lobbyInfo = document.getElementById('lobby-info');
    this.lobbyPresetStatus = document.getElementById('lobby-preset-status');
    this.btnReady = document.getElementById('btn-ready');
    this.btnStart = document.getElementById('btn-start');
    this.btnLobbyQuit = document.getElementById('btn-lobby-quit');
    this.presetButtons = Array.from(document.querySelectorAll('[data-preset-button]'));
    this.controlStartBombs = document.getElementById('lobby-setting-bombs');
    this.controlStartRange = document.getElementById('lobby-setting-range');
    this.controlBrickDensity = document.getElementById('lobby-setting-density');
    this.controlPowerUps = document.getElementById('lobby-setting-powerups');
    this.controlBombFuse = document.getElementById('lobby-setting-fuse');
    this.controlBot = document.getElementById('lobby-setting-bot');
    this.roomControls = [
      this.controlStartBombs,
      this.controlStartRange,
      this.controlBrickDensity,
      this.controlPowerUps,
      this.controlBombFuse,
      this.controlBot,
    ];

    // HUD elements
    this.hudBombCard = document.getElementById('hud-stat-bombs');
    this.hudRangeCard = document.getElementById('hud-stat-range');
    this.hudSpeedCard = document.getElementById('hud-stat-speed');
    this.hudBombs = document.getElementById('hud-bombs');
    this.hudRange = document.getElementById('hud-range');
    this.hudSpeed = document.getElementById('hud-speed');
    this.hudAlive = document.getElementById('hud-alive');

    // Game over elements
    this.gameoverTitle = document.getElementById('gameover-title');
    this.gameoverRankings = document.getElementById('gameover-rankings');
    this.gameoverNote = document.getElementById('gameover-note');
    this.btnQuit = document.getElementById('btn-quit');

    // Bot button
    this.btnBot = document.getElementById('btn-bot');

    // Event callbacks
    this.onCreateRoom = null;
    this.onCreateRoomBot = null;
    this.onJoinRoom = null;
    this.onStartGame = null;
    this.onQuit = null;
    this.onToggleReady = null;
    this.onRoomConfigChange = null;
    this.onAudioToggle = null;
    this.onScreenChange = null;
    this.onErrorSound = null;
    this.onUiConfirm = null;

    this.activeScreen = 'title';
    this.currentLobbyState = null;
    this.myPlayerId = null;
    this.currentCountdownValue = null;
    this.errorTimer = null;
    this.copyResetTimer = null;

    this.populateLobbyControls();
    this.setupEventListeners();
  }

  populateLobbyControls() {
    this.populateSelect(this.controlStartBombs, ROOM_START_BOMB_OPTIONS, (value) => `${value}`);
    this.populateSelect(this.controlStartRange, ROOM_START_RANGE_OPTIONS, (value) => `${value}`);
    this.populateSelect(this.controlBrickDensity, ROOM_BRICK_DENSITY_OPTIONS, (value) => CONTROL_LABELS.brickDensity[value]);
    this.populateSelect(this.controlPowerUps, ROOM_POWERUP_RATE_OPTIONS, (value) => CONTROL_LABELS.powerUpRate[value]);
    this.populateSelect(this.controlBombFuse, ROOM_BOMB_FUSE_OPTIONS, (value) => `${value} ms`);
    this.populateSelect(this.controlBot, ['off', 'on'], (value) => (value === 'on' ? 'Actif' : 'Off'));
  }

  populateSelect(select, values, labelBuilder) {
    if (!select) return;
    select.innerHTML = '';

    for (const value of values) {
      const option = document.createElement('option');
      option.value = String(value);
      option.textContent = labelBuilder(value);
      select.appendChild(option);
    }
  }

  setupEventListeners() {
    this.btnCreate.addEventListener('click', () => {
      if (this.onCreateRoom) {
        this.onCreateRoom(this.playerNameInput.value || 'Joueur');
      }
    });

    this.btnBot.addEventListener('click', () => {
      if (this.onCreateRoomBot) {
        this.onCreateRoomBot(this.playerNameInput.value || 'Joueur');
      }
    });

    this.btnJoin.addEventListener('click', () => {
      const code = this.roomCodeInput.value.trim().toUpperCase();
      if (code.length === 4 && this.onJoinRoom) {
        this.onJoinRoom(code, this.playerNameInput.value || 'Joueur');
      }
    });

    this.roomCodeInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') this.btnJoin.click();
    });

    this.btnReady?.addEventListener('click', () => {
      const myPlayer = this.getMyLobbyPlayer();
      if (myPlayer && this.onToggleReady) {
        this.onToggleReady(!myPlayer.ready);
      }
    });

    this.btnStart?.addEventListener('click', () => {
      if (this.onStartGame) this.onStartGame();
    });

    this.btnLobbyQuit?.addEventListener('click', () => {
      if (this.onQuit) this.onQuit();
    });

    this.btnQuit?.addEventListener('click', () => {
      if (this.onQuit) this.onQuit();
    });

    if (this.btnCopyRoom) {
      this.btnCopyRoom.addEventListener('click', () => {
        this.copyRoomCode();
      });
    }

    for (const button of this.presetButtons) {
      button.addEventListener('click', () => {
        const presetId = button.dataset.presetButton;
        if (presetId && this.onRoomConfigChange) {
          this.onRoomConfigChange({ presetId });
        }
      });
    }

    this.controlStartBombs?.addEventListener('change', () => this.emitRoomConfigChange({
      startBombs: Number(this.controlStartBombs.value),
    }));

    this.controlStartRange?.addEventListener('change', () => this.emitRoomConfigChange({
      startRange: Number(this.controlStartRange.value),
    }));

    this.controlBrickDensity?.addEventListener('change', () => this.emitRoomConfigChange({
      brickDensity: this.controlBrickDensity.value,
    }));

    this.controlPowerUps?.addEventListener('change', () => this.emitRoomConfigChange({
      powerUpRate: this.controlPowerUps.value,
    }));

    this.controlBombFuse?.addEventListener('change', () => this.emitRoomConfigChange({
      bombFuseMs: Number(this.controlBombFuse.value),
    }));

    this.controlBot?.addEventListener('change', () => this.emitRoomConfigChange({
      botEnabled: this.controlBot.value === 'on',
    }));

    if (this.audioToggle) {
      this.audioToggle.addEventListener('click', () => {
        if (this.onAudioToggle) this.onAudioToggle();
      });
    }
  }

  emitRoomConfigChange(patch) {
    if (this.onRoomConfigChange) {
      this.onRoomConfigChange(patch);
    }
  }

  showScreen(name) {
    this.screenTitle.classList.add('hidden');
    this.screenLobby.classList.add('hidden');
    this.screenGameOver.classList.add('hidden');
    this.hud.classList.add('hidden');
    this.countdown.classList.add('hidden');

    switch (name) {
      case 'title':
        this.screenTitle.classList.remove('hidden');
        break;
      case 'lobby':
        this.screenLobby.classList.remove('hidden');
        break;
      case 'game':
        this.hud.classList.remove('hidden');
        break;
      case 'gameover':
        this.screenGameOver.classList.remove('hidden');
        break;
    }

    this.activeScreen = name;

    if (this.onScreenChange) {
      this.onScreenChange(name);
    }
  }

  showError(msg) {
    if (this.onErrorSound) {
      this.onErrorSound();
    }
    if (!this.globalError) return;

    this.globalError.textContent = msg;
    this.globalError.classList.remove('hidden');

    if (this.errorTimer) {
      clearTimeout(this.errorTimer);
    }

    this.errorTimer = setTimeout(() => {
      this.globalError.classList.add('hidden');
      this.errorTimer = null;
    }, 3000);
  }

  async copyRoomCode() {
    const roomCode = this.currentLobbyState?.roomCode;
    if (!roomCode || !this.btnCopyRoom) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(roomCode);
      }

      this.btnCopyRoom.textContent = 'Copie !';

      if (this.copyResetTimer) {
        clearTimeout(this.copyResetTimer);
      }

      this.copyResetTimer = setTimeout(() => {
        this.btnCopyRoom.textContent = 'Copier';
        this.copyResetTimer = null;
      }, 1200);

      if (this.onUiConfirm) {
        this.onUiConfirm();
      }
    } catch {
      this.showError('Copie impossible');
    }
  }

  updateLobby(lobbyState, myPlayerId) {
    this.currentLobbyState = lobbyState;
    this.myPlayerId = myPlayerId;

    const players = lobbyState.players || [];
    const myPlayer = players.find((player) => player.id === myPlayerId) || null;
    const isHost = Boolean(myPlayer?.isHost);
    const roomLocked = lobbyState.state !== 'lobby';
    const config = lobbyState.config || ROOM_PRESETS.standard.config;
    const humanCount = players.filter((player) => !player.isBot).length;

    this.lobbyRoomCode.textContent = lobbyState.roomCode || '----';
    if (this.btnCopyRoom) {
      this.btnCopyRoom.textContent = 'Copier';
    }

    this.lobbyPlayerList.innerHTML = '';
    players.forEach((player, index) => {
      const li = document.createElement('li');
      const colorHex = '#' + (PLAYER_COLORS[index] || 0xffffff).toString(16).padStart(6, '0');
      const badges = [];

      if (player.isHost) badges.push('<span class="lobby-tag host">HOST</span>');
      if (player.isBot) badges.push('<span class="lobby-tag bot">BOT</span>');
      if (player.ready && !player.isBot) badges.push('<span class="lobby-tag ready">READY</span>');

      li.innerHTML = `
        <span class="player-color" style="background: ${colorHex}"></span>
        <span class="player-name">${player.name}${player.id === myPlayerId ? ' (Toi)' : ''}</span>
        <span class="player-tags">${badges.join('')}</span>
      `;
      this.lobbyPlayerList.appendChild(li);
    });

    this.setPresetButtons(config, isHost, roomLocked);
    this.setControlValues(config);

    const disableControls = !isHost || roomLocked;
    for (const control of this.roomControls) {
      if (!control) continue;
      control.disabled = disableControls;
    }
    if (this.controlBot && !config.botEnabled && humanCount >= 8) {
      this.controlBot.disabled = true;
    }

    const myReady = Boolean(myPlayer?.ready);
    if (this.btnReady) {
      this.btnReady.disabled = !myPlayer || roomLocked;
      this.btnReady.textContent = myReady ? 'Pas pret' : 'Pret';
    }

    if (this.btnStart) {
      this.btnStart.disabled = !isHost || roomLocked || !lobbyState.canStart;
    }

    const presetLabel = ROOM_PRESETS[config.presetId]?.label || 'Standard';
    const customizedLabel = isConfigCustomized(config) ? ' • personnalise' : '';
    this.lobbyPresetStatus.textContent = `${presetLabel}${customizedLabel}`;

    if (roomLocked) {
      this.lobbyInfo.textContent = lobbyState.startBlocker || 'Lancement en cours...';
    } else if (lobbyState.canStart) {
      this.lobbyInfo.textContent = isHost ? 'Pret a lancer !' : 'En attente du host...';
    } else {
      this.lobbyInfo.textContent = lobbyState.startBlocker || 'En attente de joueurs...';
    }
  }

  setPresetButtons(config, isHost, roomLocked) {
    for (const button of this.presetButtons) {
      const active = button.dataset.presetButton === config.presetId;
      button.classList.toggle('active', active);
      button.disabled = !isHost || roomLocked;
    }
  }

  setControlValues(config) {
    if (this.controlStartBombs) this.controlStartBombs.value = String(config.startBombs);
    if (this.controlStartRange) this.controlStartRange.value = String(config.startRange);
    if (this.controlBrickDensity) this.controlBrickDensity.value = String(config.brickDensity);
    if (this.controlPowerUps) this.controlPowerUps.value = String(config.powerUpRate);
    if (this.controlBombFuse) this.controlBombFuse.value = String(config.bombFuseMs);
    if (this.controlBot) this.controlBot.value = config.botEnabled ? 'on' : 'off';
  }

  getMyLobbyPlayer() {
    const players = this.currentLobbyState?.players || [];
    return players.find((player) => player.id === this.myPlayerId) || null;
  }

  showCountdown(count) {
    this.currentCountdownValue = count;
    this.countdown.classList.remove('hidden');
    this.countdown.textContent = count > 0 ? count : 'GO!';
    this.countdown.style.animation = 'none';
    void this.countdown.offsetWidth;
    this.countdown.style.animation = 'countPulse 1s ease-out';

    if (count <= 0) {
      setTimeout(() => {
        this.countdown.classList.add('hidden');
        this.currentCountdownValue = null;
      }, 800);
    }
  }

  updateHUD(playerData) {
    if (!playerData) return;
    this.hudBombs.textContent = playerData.maxBombs;
    this.hudRange.textContent = playerData.bombRange;
    this.hudSpeed.textContent = Math.round((playerData.speed / PLAYER_BASE_SPEED) * 100) + '%';
    if (this.hudBombCard) {
      this.hudBombCard.dataset.powered = playerData.maxBombs > PLAYER_BASE_BOMBS ? 'true' : 'false';
    }
    if (this.hudRangeCard) {
      this.hudRangeCard.dataset.powered = playerData.bombRange > PLAYER_BASE_RANGE ? 'true' : 'false';
    }
    if (this.hudSpeedCard) {
      this.hudSpeedCard.dataset.powered = playerData.speed > PLAYER_BASE_SPEED ? 'true' : 'false';
    }
  }

  updateAliveCount(count) {
    this.hudAlive.textContent = count;
  }

  setAudioLevel(level) {
    if (!this.audioToggle) return;
    const label = level === 'off' ? 'SON: OFF' : level === 'low' ? 'SON: LOW' : 'SON: ON';
    this.audioToggle.textContent = label;
    this.audioToggle.dataset.level = level;
  }

  showGameOver(winnerId, rankings, playerNames, myPlayerId) {
    const winnerName = playerNames.get(winnerId) || 'Personne';
    this.gameoverTitle.textContent = winnerId === myPlayerId
      ? 'Victoire !'
      : winnerId
        ? `${winnerName} gagne !`
        : 'Match nul !';

    this.gameoverRankings.innerHTML = '';
    rankings.forEach((ranking, index) => {
      const li = document.createElement('li');
      const name = playerNames.get(ranking.id) || `Joueur ${ranking.index + 1}`;
      const colorHex = '#' + (PLAYER_COLORS[ranking.index] || 0xffffff).toString(16).padStart(6, '0');
      li.innerHTML = `
        <span class="player-color" style="background: ${colorHex}"></span>
        #${index + 1} ${name} ${ranking.id === myPlayerId ? '(Toi)' : ''}
      `;
      this.gameoverRankings.appendChild(li);
    });

    if (this.gameoverNote) {
      this.gameoverNote.textContent = 'Retour au salon...';
    }

    this.showScreen('gameover');
  }

  getDebugState() {
    return {
      screen: this.activeScreen,
      countdown: this.currentCountdownValue,
      lobby: this.currentLobbyState ? {
        state: this.currentLobbyState.state,
        roomCode: this.currentLobbyState.roomCode,
        canStart: this.currentLobbyState.canStart,
        startBlocker: this.currentLobbyState.startBlocker,
        config: this.currentLobbyState.config,
        players: this.currentLobbyState.players?.map((player) => ({
          id: player.id,
          name: player.name,
          isHost: player.isHost,
          isBot: player.isBot,
          ready: player.ready,
        })),
      } : null,
      gameover: {
        title: this.gameoverTitle?.textContent || '',
        note: this.gameoverNote?.textContent || '',
      },
    };
  }
}
