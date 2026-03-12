import { MAX_PLAYERS } from './constants.js';

export const ROOM_PRESETS = {
  standard: {
    id: 'standard',
    label: 'Standard',
    config: {
      startBombs: 1,
      startRange: 1,
      brickDensity: 'standard',
      powerUpRate: 'standard',
      bombFuseMs: 3000,
    },
  },
  chaos: {
    id: 'chaos',
    label: 'Chaos',
    config: {
      startBombs: 2,
      startRange: 2,
      brickDensity: 'open',
      powerUpRate: 'abundant',
      bombFuseMs: 2200,
    },
  },
  duel: {
    id: 'duel',
    label: 'Duel',
    config: {
      startBombs: 1,
      startRange: 2,
      brickDensity: 'open',
      powerUpRate: 'rare',
      bombFuseMs: 2500,
    },
  },
};

export const ROOM_PRESET_ORDER = ['standard', 'chaos', 'duel'];
export const ROOM_START_BOMB_OPTIONS = [1, 2, 3];
export const ROOM_START_RANGE_OPTIONS = [1, 2, 3, 4];
export const ROOM_BRICK_DENSITY_OPTIONS = ['dense', 'standard', 'open'];
export const ROOM_POWERUP_RATE_OPTIONS = ['rare', 'standard', 'abundant'];
export const ROOM_BOMB_FUSE_OPTIONS = [2200, 2500, 3000];
export const ROOM_RETURN_TO_LOBBY_DELAY_MS = 6000;

const CONFIG_KEYS = [
  'startBombs',
  'startRange',
  'brickDensity',
  'powerUpRate',
  'bombFuseMs',
  'botEnabled',
];

export function normalizeRoomConfig(config = {}) {
  const presetId = ROOM_PRESETS[config.presetId] ? config.presetId : ROOM_PRESET_ORDER[0];
  const presetConfig = ROOM_PRESETS[presetId].config;

  return {
    presetId,
    startBombs: pickNumber(config.startBombs, ROOM_START_BOMB_OPTIONS, presetConfig.startBombs),
    startRange: pickNumber(config.startRange, ROOM_START_RANGE_OPTIONS, presetConfig.startRange),
    brickDensity: pickEnum(config.brickDensity, ROOM_BRICK_DENSITY_OPTIONS, presetConfig.brickDensity),
    powerUpRate: pickEnum(config.powerUpRate, ROOM_POWERUP_RATE_OPTIONS, presetConfig.powerUpRate),
    bombFuseMs: pickNumber(config.bombFuseMs, ROOM_BOMB_FUSE_OPTIONS, presetConfig.bombFuseMs),
    botEnabled: Boolean(config.botEnabled),
  };
}

export function createRoomConfig(initial = {}) {
  const presetId = ROOM_PRESETS[initial.presetId] ? initial.presetId : ROOM_PRESET_ORDER[0];
  return normalizeRoomConfig({
    presetId,
    ...ROOM_PRESETS[presetId].config,
    botEnabled: false,
    ...initial,
  });
}

export function applyPresetToConfig(presetId, currentConfig = {}) {
  const nextPresetId = ROOM_PRESETS[presetId] ? presetId : ROOM_PRESET_ORDER[0];
  return createRoomConfig({
    ...ROOM_PRESETS[nextPresetId].config,
    presetId: nextPresetId,
    botEnabled: currentConfig.botEnabled,
  });
}

export function isConfigCustomized(config) {
  const normalized = normalizeRoomConfig(config);
  const presetConfig = ROOM_PRESETS[normalized.presetId]?.config || ROOM_PRESETS.standard.config;
  return CONFIG_KEYS.some((key) => {
    if (key === 'botEnabled') return false;
    return normalized[key] !== presetConfig[key];
  });
}

export function getParticipantLimit(config) {
  return config?.presetId === 'duel' ? 2 : MAX_PLAYERS;
}

export function getParticipantCount(humanCount, botEnabled) {
  return humanCount + (botEnabled ? 1 : 0);
}

export function getLobbyStatus({ state = 'lobby', players = [], config = createRoomConfig() }) {
  const normalizedConfig = normalizeRoomConfig(config);
  const humanPlayers = players.filter((player) => !player.isBot);
  const humanCount = humanPlayers.length;
  const participantCount = getParticipantCount(humanCount, normalizedConfig.botEnabled);

  if (state === 'countdown') {
    return { canStart: false, startBlocker: 'Lancement en cours...' };
  }

  if (state === 'ended') {
    return { canStart: false, startBlocker: 'Retour au salon...' };
  }

  if (participantCount < 2) {
    return { canStart: false, startBlocker: 'En attente de 2 participants' };
  }

  if (normalizedConfig.presetId === 'duel' && participantCount !== 2) {
    return { canStart: false, startBlocker: 'Duel requiert exactement 2 participants' };
  }

  if (participantCount > getParticipantLimit(normalizedConfig)) {
    return { canStart: false, startBlocker: 'La room est complete' };
  }

  if (humanPlayers.some((player) => !player.ready)) {
    return { canStart: false, startBlocker: 'Tous les joueurs doivent etre prets' };
  }

  return { canStart: true, startBlocker: 'Pret a lancer !' };
}

function pickEnum(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

function pickNumber(value, allowed, fallback) {
  const numeric = Number(value);
  return allowed.includes(numeric) ? numeric : fallback;
}
