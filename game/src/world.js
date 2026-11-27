// The Merpati archipelago: where everything in the sortie lives. All
// distances are metres, x runs east, z runs south, y is height above the
// sea. The runway points east (runway 09), the ring course weaves east
// across the islands, the cargo field waits past the last ring, and the
// pilot turns back west to land.

import { makeSeededRandom, pickInRange } from './rng.js';

export const WORLD_SEED = 20261126;

export const RUNWAY = {
  // Centre of the strip, at the airfield town.
  centreX: 0,
  centreZ: 0,
  length: 760,
  width: 46,
  headingDegrees: 90,
  name: '09',
};

export const CARGO_FIELD = {
  centreX: 1560,
  centreZ: 420,
  radius: 90,
  // Score falls off with distance from this bullseye.
  bullseyeRadius: 18,
};

export const START_SPOT = {
  x: -2350,
  z: 620,
  altitude: 190,
  headingDegrees: 78,
  speed: 52,
  throttle: 0.62,
};

// Six golden rings, in the order the pilot must take them. Each ring faces
// roughly east so the pilot flies through it, not across it.
export const RING_SPOTS = [
  { x: -1750, z: 380, altitude: 185, radius: 34 },
  { x: -1180, z: -120, altitude: 210, radius: 34 },
  { x: -620, z: 330, altitude: 175, radius: 32 },
  { x: -60, z: -260, altitude: 205, radius: 34 },
  { x: 520, z: 240, altitude: 180, radius: 32 },
  { x: 1060, z: -140, altitude: 195, radius: 34 },
];

export function buildArchipelago() {
  const random = makeSeededRandom(WORLD_SEED);
  const islands = [];
  // Hand-placed big islands first: the airfield island, the ring islands,
  // then a scatter of smaller ones for the horizon.
  const placed = [
    { x: 0, z: 0, radius: 620, peak: 95, town: true },
    { x: -1750, z: 380, radius: 420, peak: 130 },
    { x: -1180, z: -120, radius: 380, peak: 110 },
    { x: -620, z: 330, radius: 340, peak: 90 },
    { x: -60, z: -260, radius: 430, peak: 150 },
    { x: 520, z: 240, radius: 360, peak: 100 },
    { x: 1060, z: -140, radius: 400, peak: 120 },
    { x: 1560, z: 420, radius: 330, peak: 70 },
    { x: -2400, z: -700, radius: 520, peak: 170 },
    { x: 2100, z: -900, radius: 480, peak: 160 },
    { x: 2400, z: 900, radius: 420, peak: 110 },
    { x: -900, z: 1100, radius: 460, peak: 140 },
    { x: 900, z: -1100, radius: 380, peak: 120 },
    { x: -2800, z: 1200, radius: 380, peak: 100 },
  ];
  for (const spot of placed) {
    islands.push(makeIsland(random, spot));
  }
  // Far scatter so the horizon never looks empty.
  for (let i = 0; i < 26; i++) {
    const angle = random() * Math.PI * 2;
    const dist = 2600 + random() * 2600;
    islands.push(makeIsland(random, {
      x: Math.cos(angle) * dist,
      z: Math.sin(angle) * dist * 0.8,
      radius: 120 + random() * 260,
      peak: 40 + random() * 110,
    }));
  }
  return { islands, runway: RUNWAY, cargoField: CARGO_FIELD };
}

function makeIsland(random, spot) {
  const trees = [];
  const treeCount = Math.floor(spot.radius / 22);
  for (let i = 0; i < treeCount; i++) {
    const angle = random() * Math.PI * 2;
    const reach = Math.sqrt(random()) * 0.82;
    trees.push({
      x: spot.x + Math.cos(angle) * spot.radius * reach,
      z: spot.z + Math.sin(angle) * spot.radius * reach,
      size: 5 + random() * 7,
      shade: random(),
    });
  }
  const ridges = [];
  for (let i = 0; i < 5; i++) {
    ridges.push({
      angle: (i / 5) * Math.PI * 2 + random() * 0.5,
      length: 0.3 + random() * 0.25,
      bend: pickInRange(random, -0.4, 0.4),
    });
  }
  const clouds = [];
  return {
    x: spot.x,
    z: spot.z,
    radius: spot.radius,
    peak: spot.peak,
    town: Boolean(spot.town),
    trees,
    ridges,
    clouds,
  };
}

export function buildClouds() {
  const random = makeSeededRandom(WORLD_SEED + 77);
  const clouds = [];
  for (let i = 0; i < 34; i++) {
    const angle = random() * Math.PI * 2;
    const dist = 700 + random() * 4200;
    clouds.push({
      x: Math.cos(angle) * dist,
      z: Math.sin(angle) * dist,
      altitude: 320 + random() * 260,
      size: 90 + random() * 190,
      puffs: 3 + Math.floor(random() * 3),
      drift: pickInRange(random, 1.5, 4),
    });
  }
  return clouds;
}

export function distance2d(ax, az, bx, bz) {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.sqrt(dx * dx + dz * dz);
}

export function clampNumber(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function wrapDegrees(degrees) {
  let d = degrees % 360;
  if (d < 0) d += 360;
  return d;
}
