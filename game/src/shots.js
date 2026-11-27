// Deterministic screenshot staging: a ?shot= URL puts the sortie in one
// fixed pose, renders one frame, and stops. The same URL always renders
// the same frame, so the four screenshots are reproducible.

import { PHASES, beginSortie } from './state.js';
import { RING_SPOTS } from './world.js';

export const SHOT_NAMES = ['cover', 'cockpit', 'cargo', 'approach'];

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return SHOT_NAMES.includes(shot) ? shot : null;
}

export function stageShot(sortie, shot) {
  const plane = sortie.plane;
  beginSortie(sortie);
  if (shot === 'cover') {
    // Low over the coast, runway 09 ahead, first ring glowing in the sun.
    plane.x = -950;
    plane.z = 170;
    plane.altitude = 150;
    plane.headingDegrees = 86;
    plane.pitchDegrees = -2;
    plane.bankDegrees = -8;
    plane.speed = 62;
    plane.throttle = 0.66;
    sortie.camera = 'chase';
    sortie.message = 'Mission 1 of 3 — fly through the six golden rings';
    sortie.messageTimer = 99;
  } else if (shot === 'cockpit') {
    // Inside the cockpit, the second ring centred in the windscreen.
    const ring = RING_SPOTS[1];
    plane.x = ring.x - 420;
    plane.z = ring.z + 40;
    plane.altitude = ring.altitude + 6;
    plane.headingDegrees = 92;
    plane.pitchDegrees = 1;
    plane.bankDegrees = 4;
    plane.speed = 58;
    plane.throttle = 0.6;
    sortie.camera = 'cockpit';
    sortie.message = 'Ring 2 of 6 — straight through the gold';
    sortie.messageTimer = 99;
  } else if (shot === 'cargo') {
    // The crate is out, parachute open, above the yellow field.
    sortie.phase = PHASES.CARGO;
    sortie.rings.forEach((ring) => { ring.taken = true; });
    sortie.ringsTaken = 6;
    sortie.score = 600;
    plane.x = 1380;
    plane.z = 260;
    plane.altitude = 230;
    plane.headingDegrees = 120;
    plane.pitchDegrees = -3;
    plane.bankDegrees = 12;
    plane.speed = 48;
    plane.throttle = 0.5;
    sortie.crate = {
      x: 1560,
      z: 420,
      altitude: 110,
      fallSpeed: 8,
      driftX: 4,
      driftZ: 2,
      landed: false,
    };
    sortie.camera = 'chase';
    sortie.message = 'Cargo away — watch the parachute!';
    sortie.messageTimer = 99;
  } else if (shot === 'approach') {
    // Final approach: runway 09 large ahead, timer running.
    sortie.phase = PHASES.LANDING;
    sortie.rings.forEach((ring) => { ring.taken = true; });
    sortie.ringsTaken = 6;
    sortie.cargoScored = true;
    sortie.cargoPoints = 260;
    sortie.score = 860;
    sortie.landingStarted = true;
    sortie.landingSecondsLeft = 47;
    plane.x = -750;
    plane.z = 95;
    plane.altitude = 85;
    plane.headingDegrees = 88;
    plane.pitchDegrees = -6;
    plane.bankDegrees = 0;
    plane.speed = 52;
    plane.throttle = 0.42;
    sortie.camera = 'chase';
    sortie.message = 'Mission 3 of 3 — land on runway 09 before the timer ends';
    sortie.messageTimer = 99;
  }
  return sortie;
}
