import * as THREE from 'three';

export const PALETTE = {
  cream: 0xf3e7c9,
  creamShade: 0xe2d4b3,
  honey: 0xb98952,
  warmBrick: 0xcb5a3d,
  cobalt: 0x375f8a,
  sage: 0x7b9b6a,
  brass: 0xc89a42,
  brassDark: 0x8f6b2d,
  slate: 0x44505f,
  slateDeep: 0x303946,
  wood: 0x98663c,
  woodDark: 0x6f472b,
  paper: 0xf7edd0,
  paperLine: 0xbc8f55,
  ink: 0x2b2a26,
  workshopBlue: 0x5f7da0,
  plumShadow: 0x2f2d3c,
  tabletop: 0x8f5f35,
  tabletopEdge: 0x5d3821,
  moss: 0x64825c,
  ember: 0xff9d42,
  emberCore: 0xffe177,
  smoke: 0x73685f,
  backdrop: 0x2d3647,
};

export const FLOOR_TOP_Y = 0.07;
export const FLOOR_DECAL_Y = FLOOR_TOP_Y + 0.002;
export const PLAYER_BASE_Y = FLOOR_TOP_Y + 0.015;
export const BOMB_BASE_Y = FLOOR_TOP_Y + 0.01;
export const POWERUP_BASE_Y = FLOOR_TOP_Y + 0.01;

let sharedGradient = null;

export function getToonGradient() {
  if (!sharedGradient) {
    const data = new Uint8Array([48, 128, 255]);
    sharedGradient = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
    sharedGradient.needsUpdate = true;
    sharedGradient.minFilter = THREE.NearestFilter;
    sharedGradient.magFilter = THREE.NearestFilter;
  }
  return sharedGradient;
}

export function createToonMaterial(color, extra = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    ...extra,
  });
}

export function createStandardMaterial(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0.08,
    ...extra,
  });
}

export function createBasicMaterial(color, extra = {}) {
  return new THREE.MeshBasicMaterial({
    color,
    ...extra,
  });
}

export function hashNumber(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function seededRange(x, y, seed, min, max) {
  return min + (max - min) * hashNumber(x, y, seed);
}

export function variantIndex(x, y, seed, count) {
  return Math.floor(hashNumber(x, y, seed) * count) % count;
}

const _mixColorA = new THREE.Color();
const _mixColorB = new THREE.Color();
export function mixColors(a, b, t) {
  _mixColorA.set(a);
  _mixColorB.set(b);
  return _mixColorA.lerp(_mixColorB, t).getHex();
}
