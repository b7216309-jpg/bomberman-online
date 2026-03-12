// Grid dimensions (standard Bomberman)
export const GRID_WIDTH = 15;
export const GRID_HEIGHT = 13;
export const CELL_SIZE = 1;

// Cell types
export const CELL_EMPTY = 0;
export const CELL_WALL = 1;      // Indestructible
export const CELL_BRICK = 2;     // Destructible
export const CELL_BOMB = 3;

// Timing (ms)
export const BOMB_FUSE_TIME = 3000;
export const EXPLOSION_DURATION = 500;
export const POWERUP_SPAWN_CHANCE = 0.35;
export const SERVER_TICK_RATE = 50; // 20 Hz
export const COUNTDOWN_DURATION = 3000;

// Player
export const PLAYER_BASE_SPEED = 3.5;
export const PLAYER_SPEED_BOOST = 0.7;
export const PLAYER_BASE_BOMBS = 1;
export const PLAYER_BASE_RANGE = 1;
export const MAX_PLAYERS = 8;

// Power-up types
export const POWERUP_FLAME = 'flame';
export const POWERUP_BOMB = 'bomb';
export const POWERUP_SPEED = 'speed';

// Spawn positions for up to 8 players (grid coordinates)
export const SPAWN_POSITIONS = [
  { x: 1, y: 1 },                              // Top-left
  { x: GRID_WIDTH - 2, y: GRID_HEIGHT - 2 },   // Bottom-right
  { x: GRID_WIDTH - 2, y: 1 },                  // Top-right
  { x: 1, y: GRID_HEIGHT - 2 },                 // Bottom-left
  { x: Math.floor(GRID_WIDTH / 2), y: 1 },      // Top-center
  { x: Math.floor(GRID_WIDTH / 2), y: GRID_HEIGHT - 2 }, // Bottom-center
  { x: 1, y: Math.floor(GRID_HEIGHT / 2) },     // Left-center
  { x: GRID_WIDTH - 2, y: Math.floor(GRID_HEIGHT / 2) }, // Right-center
];

// Player colors
export const PLAYER_COLORS = [
  0xFF4444, // Red
  0x4488FF, // Blue
  0x44DD44, // Green
  0xFFCC00, // Yellow
  0xFF88FF, // Pink
  0x00DDDD, // Cyan
  0xFF8800, // Orange
  0xAA44FF, // Purple
];
