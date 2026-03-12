import * as MSG from '/shared/protocol.js';

export default class NetworkManager {
  constructor() {
    this.ws = null;
    this.playerId = null;
    this.handlers = {};
    this.connected = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}`;
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.connected = true;
        resolve();
      };

      this.ws.onerror = (err) => {
        reject(err);
      };

      this.ws.onclose = () => {
        this.connected = false;
        this.emit('disconnected');
      };

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          this.emit(msg.type, msg);
        } catch (e) {
          console.error('Failed to parse message:', e);
        }
      };
    });
  }

  send(msg) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  on(type, callback) {
    if (!this.handlers[type]) this.handlers[type] = [];
    this.handlers[type].push(callback);
  }

  off(type, callback) {
    if (this.handlers[type]) {
      this.handlers[type] = this.handlers[type].filter(cb => cb !== callback);
    }
  }

  emit(type, data) {
    if (this.handlers[type]) {
      for (const cb of this.handlers[type]) {
        cb(data);
      }
    }
  }

  createRoom(name) {
    this.send({ type: MSG.MSG_CREATE_ROOM, name });
  }

  createRoomBot(name) {
    this.send({ type: MSG.MSG_CREATE_ROOM_BOT, name });
  }

  joinRoom(roomCode, name) {
    this.send({ type: MSG.MSG_JOIN_ROOM, roomCode, name });
  }

  startGame() {
    this.send({ type: MSG.MSG_START_GAME });
  }

  setReady(ready) {
    this.send({ type: MSG.MSG_SET_READY, ready });
  }

  updateRoomConfig(patch) {
    this.send({ type: MSG.MSG_UPDATE_ROOM_CONFIG, patch });
  }

  sendInput(input) {
    this.send({ type: MSG.MSG_PLAYER_INPUT, input });
  }

  placeBomb() {
    this.send({ type: MSG.MSG_PLACE_BOMB });
  }

  requestRestart() {
    this.send({ type: MSG.MSG_REQUEST_RESTART });
  }

  disconnect() {
    if (this.ws) {
      this.ws.onclose = null; // Prevent 'disconnected' event on intentional close
      this.ws.close();
      this.ws = null;
      this.connected = false;
      this.playerId = null;
    }
  }
}
