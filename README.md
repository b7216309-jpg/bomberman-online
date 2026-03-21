<div align="center">

# Bingo Bongo Online

### A real-time multiplayer Bomberman game with 3D WebGPU graphics and procedural audio

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGPU-000000?logo=three.js)](https://threejs.org/)
[![WebSocket](https://img.shields.io/badge/WebSocket-Real--time-blue)](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
[![License](https://img.shields.io/badge/license-MIT-green)](#license)

<br/>

![Menu](screenshots/menu-principal.png)

</div>

---

## Screenshots

<p align="center">
  <img src="screenshots/waiting-room.png" width="48%" alt="Lobby / Waiting Room" />
  &nbsp;
  <img src="screenshots/in-game.png" width="48%" alt="In-game vs Bot" />
</p>

<p align="center">
  <em>Left: Lobby with room settings &mdash; Right: In-game action against a bot</em>
</p>

---

## Features

**Multiplayer**
- Up to 8 players per room via WebSocket
- Room codes to invite friends (4-character codes)
- Host controls: presets, rules, and game start
- Ready-up system before launching a match

**Gameplay**
- Classic Bomberman mechanics: bombs, explosions, destructible bricks
- 3 power-ups: extra bombs, extended range, speed boost
- Chain-reaction explosions
- Corner-sliding for smooth navigation in tight corridors
- Last player standing wins

**Bot AI**
- Intelligent bot opponent for solo play
- Danger evaluation with lookahead
- BFS pathfinding with escape route verification
- Bomb placement scoring (enemies, bricks, power-ups)
- Anti-loop trail tracking

**Graphics & Audio**
- 3D isometric rendering with Three.js (WebGPU with WebGL fallback)
- Warm workshop/diorama art direction with soft shadows
- Camera shake on explosions
- Fully procedural audio synthesis (Web Audio API) — zero external audio files
- Two dynamic music tracks: menu (C major, 108 BPM) and gameplay (D minor, 132 BPM)
- Procedural SFX for bombs, explosions, power-ups, UI interactions

**Room Configuration**
| Setting | Options |
|---|---|
| Presets | Standard / Chaos / Duel |
| Starting bombs | 1, 2, or 3 |
| Starting range | 1, 2, 3, or 4 |
| Brick density | Dense / Standard / Open |
| Power-up rate | Rare / Standard / Abundant |
| Bomb fuse | 2200ms / 2500ms / 3000ms |
| Bot | Off / Active |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Server | Node.js + Express |
| Real-time | WebSocket (`ws`) |
| Rendering | Three.js with WebGPU / WebGL |
| Audio | Web Audio API (procedural synthesis) |
| Frontend | Vanilla JS (ES modules) |

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) >= 20

### Installation

```bash
git clone https://github.com/your-username/bomberman-online.git
cd bomberman-online
npm install
```

### Development

```bash
npm run dev
```

Opens the server with file watching at [http://localhost:3000](http://localhost:3000).

### Production

```bash
npm start
```

---

## How to Play

| Action | Key |
|---|---|
| Move | `Arrow keys` or `WASD` |
| Place bomb | `Space` |

1. Enter your name and **Create Game** or **VS Bot** for solo play
2. Share the 4-character room code with friends
3. Everyone hits **Ready**, then the host clicks **Start Game**
4. Blast through bricks, collect power-ups, and be the last one standing

---

## Project Structure

```
bomberman-online/
├── server/
│   ├── index.js           # Express + WebSocket server
│   ├── GameRoom.js        # Room lifecycle management
│   ├── GameEngine.js      # Authoritative game logic (20 Hz tick)
│   ├── Player.js          # Player state
│   ├── BotAI.js           # Bot AI with BFS pathfinding
│   └── MapGenerator.js    # Procedural map generation
├── client/
│   ├── index.html         # Entry point
│   ├── main.js            # Client bootstrap
│   ├── Game.js            # Client game state + prediction
│   ├── Renderer.js        # Three.js WebGPU renderer
│   ├── Map.js             # 3D map with diorama aesthetic
│   ├── PlayerModel.js     # 8-color player models
│   ├── BombModel.js       # Bomb visuals + timer
│   ├── ExplosionEffect.js # Particle-based explosions
│   ├── PowerUpModel.js    # Power-up visuals
│   ├── UI.js              # Menu, lobby, HUD, game over
│   ├── AudioManager.js    # Procedural music + SFX
│   ├── NetworkManager.js  # WebSocket client
│   ├── InputManager.js    # Keyboard input
│   └── ArtDirection.js    # Visual styling constants
├── shared/
│   ├── protocol.js        # Message type definitions
│   ├── constants.js       # Game constants
│   └── roomConfig.js      # Room configuration schema
├── package.json
└── render.yaml            # Render.com deployment config
```

---

## Deployment

The project includes a `render.yaml` for one-click deployment to [Render](https://render.com):

```bash
# Health check endpoint
GET /healthz → { "ok": true }
```

Set the `PORT` environment variable if needed (defaults to `3000`).

---

## License

MIT

---

<div align="center">
  <strong>By LazyHand</strong>
</div>
