import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import GameRoom from './GameRoom.js';
import * as MSG from '../shared/protocol.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

app.disable('x-powered-by');

app.get('/healthz', (_req, res) => {
  res.status(200).json({ ok: true });
});

// Serve client files
app.use(express.static(join(__dirname, '..', 'client')));

// Serve shared files
app.use('/shared', express.static(join(__dirname, '..', 'shared')));

const rooms = new Map();
const playerRooms = new Map(); // playerId → roomCode

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (rooms.has(code));
  return code;
}

let nextPlayerId = 1;

wss.on('connection', (ws) => {
  const playerId = `p${nextPlayerId++}`;
  console.log(`Player connected: ${playerId}`);

  ws.playerId = playerId;

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }

    switch (msg.type) {
      case MSG.MSG_CREATE_ROOM: {
        const code = generateRoomCode();
        const room = new GameRoom(code, playerId);
        rooms.set(code, room);
        room.addPlayer(playerId, ws, msg.name);
        playerRooms.set(playerId, code);
        ws.send(JSON.stringify({
          type: MSG.MSG_ROOM_CREATED,
          roomCode: code,
          playerId,
          lobby: room.getLobbySnapshot(),
        }));
        break;
      }

      case MSG.MSG_CREATE_ROOM_BOT: {
        const code = generateRoomCode();
        const room = new GameRoom(code, playerId, { botEnabled: true });
        rooms.set(code, room);
        room.addPlayer(playerId, ws, msg.name);
        playerRooms.set(playerId, code);
        ws.send(JSON.stringify({
          type: MSG.MSG_ROOM_CREATED,
          roomCode: code,
          playerId,
          lobby: room.getLobbySnapshot(),
        }));
        break;
      }

      case MSG.MSG_JOIN_ROOM: {
        const code = msg.roomCode?.toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          ws.send(JSON.stringify({
            type: MSG.MSG_ROOM_ERROR,
            error: 'Room not found',
          }));
          return;
        }
        const added = room.addPlayer(playerId, ws, msg.name);
        if (!added) {
          ws.send(JSON.stringify({
            type: MSG.MSG_ROOM_ERROR,
            error: 'Room indisponible',
          }));
          return;
        }
        playerRooms.set(playerId, code);
        ws.send(JSON.stringify({
          type: MSG.MSG_ROOM_JOINED,
          roomCode: code,
          playerId,
          lobby: room.getLobbySnapshot(),
        }));
        break;
      }

      default: {
        // Forward to room
        const roomCode = playerRooms.get(playerId);
        if (roomCode) {
          const room = rooms.get(roomCode);
          if (room) {
            room.handleMessage(playerId, msg);
          }
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    console.log(`Player disconnected: ${playerId}`);
    const roomCode = playerRooms.get(playerId);
    if (roomCode) {
      const room = rooms.get(roomCode);
      if (room) {
        const empty = room.removePlayer(playerId);
        if (empty) {
          room.destroy();
          rooms.delete(roomCode);
          console.log(`Room ${roomCode} destroyed (empty)`);
        }
      }
      playerRooms.delete(playerId);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Bomberman server running on http://localhost:${PORT}`);
});
