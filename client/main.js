import Renderer from './Renderer.js';
import NetworkManager from './NetworkManager.js';
import InputManager from './InputManager.js';
import AudioManager from './AudioManager.js';
import UI from './UI.js';
import Game from './Game.js';
import * as MSG from '/shared/protocol.js';

async function main() {
  // Initialize renderer
  const canvas = document.getElementById('game-canvas');
  const renderer = new Renderer(canvas);
  await renderer.init();

  // Initialize managers
  const network = new NetworkManager();
  const input = new InputManager();
  const audio = new AudioManager();
  const ui = new UI();
  let lastLobbyUpdate = null;
  audio.bindAutoUnlock(window);
  ui.setAudioLevel(audio.getLevel());
  ui.onScreenChange = (screen) => audio.setScene(screen);
  ui.onErrorSound = () => {
    if (audio.initialized) {
      audio.playUi('error');
    }
  };
  ui.onAudioToggle = () => {
    const nextLevel = audio.cycleLevel();
    ui.setAudioLevel(nextLevel);
    if (nextLevel !== 'off') {
      audio.playUi('confirm');
    }
  };
  ui.showScreen('title');

  // Initialize game
  const game = new Game(renderer, network, audio, ui);
  window.__gameDebug = {
    renderer,
    game,
    network,
    ui,
    audio,
    placeBomb: (gx, gy) => game.injectDebugBomb(gx, gy),
    placePowerUp: (type, x, y) => game.injectDebugPowerUp(type, x, y),
    placeExplosion: (cells) => game.injectDebugExplosion(cells),
  };
  window.__audioDebug = audio;
  window.render_game_to_text = () => {
    const gameState = JSON.parse(game.renderGameToText());
    return JSON.stringify({
      ...gameState,
      ui: ui.getDebugState(),
    });
  };
  window.advanceTime = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  // Connect to server
  try {
    await network.connect();
  } catch (e) {
    ui.showError('Impossible de se connecter au serveur');
    return;
  }

  // Store player ID when received
  network.on(MSG.MSG_ROOM_CREATED, (msg) => {
    network.playerId = msg.playerId;
    game.myPlayerId = msg.playerId;
    lastLobbyUpdate = msg.lobby || lastLobbyUpdate;
    if (lastLobbyUpdate) {
      ui.updateLobby(lastLobbyUpdate, network.playerId);
    }
    ui.showScreen('lobby');
  });

  network.on(MSG.MSG_ROOM_JOINED, (msg) => {
    network.playerId = msg.playerId;
    game.myPlayerId = msg.playerId;
    lastLobbyUpdate = msg.lobby || lastLobbyUpdate;
    if (lastLobbyUpdate) {
      ui.updateLobby(lastLobbyUpdate, network.playerId);
    }
    ui.showScreen('lobby');
  });

  network.on(MSG.MSG_ROOM_ERROR, (msg) => {
    ui.showError(msg.error);
  });

  network.on(MSG.MSG_LOBBY_UPDATE, (msg) => {
    lastLobbyUpdate = msg;
    ui.updateLobby(msg, network.playerId);

    if (msg.state === 'lobby' && !game.running) {
      game.cleanup();
      ui.showScreen('lobby');
    }
  });

  network.on('disconnected', () => {
    game.cleanup();
    lastLobbyUpdate = null;
    ui.showScreen('title');
    ui.showError('Connexion perdue');
  });

  // UI callbacks
  ui.onCreateRoom = (name) => {
    audio.playUi('confirm');
    network.createRoom(name);
  };

  ui.onCreateRoomBot = (name) => {
    audio.playUi('confirm');
    network.createRoomBot(name);
  };

  ui.onJoinRoom = (code, name) => {
    audio.playUi('confirm');
    network.joinRoom(code, name);
  };

  ui.onStartGame = () => {
    audio.playUi('confirm');
    network.startGame();
  };

  ui.onToggleReady = (ready) => {
    audio.playUi('confirm');
    network.setReady(ready);
  };

  ui.onRoomConfigChange = (patch) => {
    audio.playUi('confirm');
    network.updateRoomConfig(patch);
  };

  ui.onUiConfirm = () => {
    audio.playUi('confirm');
  };

  ui.onQuit = () => {
    audio.playUi('confirm');
    game.cleanup();
    lastLobbyUpdate = null;
    network.disconnect();
    ui.showScreen('title');
    // Reconnect with a fresh WebSocket
    network.connect().catch(() => {
      ui.showError('Impossible de se reconnecter');
    });
  };


  // Game loop
  let lastTime = performance.now();

  function gameLoop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.1); // Cap delta time
    lastTime = now;

    if (game.running) {
      // Send input to server when it changes
      const playerInput = input.getInput();
      if (playerInput.changed) {
        network.sendInput(playerInput);
        input.consumeChanged();
      }

      // Feed current input direction to game for client-side prediction
      game.setLocalInput(playerInput.dx, playerInput.dy);

      // Check bomb placement
      if (input.consumeBombPress()) {
        network.placeBomb();
      }

      // Update game
      game.update(dt);
    }

    // Update renderer ambient effects (fireflies, mist) even outside game
    if (!game.running) {
      renderer.update(dt);
    }

    // Render
    renderer.render();
    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
}

main().catch(console.error);
