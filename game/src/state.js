// One sortie of Langit Biru, from the title screen to the debrief: three
// jobs in order — six rings, one cargo drop, one timed landing — with the
// score, the clock, and the damage all kept in one place.

import { RING_SPOTS, START_SPOT, distance2d } from './world.js';
import { makePlane, onRunwayStrip } from './physics.js';

export const PHASES = {
  TITLE: 'title',
  RINGS: 'rings',
  CARGO: 'cargo',
  LANDING: 'landing',
  LANDED: 'landed',
  CRASHED: 'crashed',
  OUT_OF_FUEL: 'out-of-fuel',
};

export function makeSortie(world) {
  const plane = makePlane();
  plane.x = START_SPOT.x;
  plane.z = START_SPOT.z;
  plane.altitude = START_SPOT.altitude;
  plane.headingDegrees = START_SPOT.headingDegrees;
  plane.speed = START_SPOT.speed;
  plane.throttle = START_SPOT.throttle;
  return {
    world,
    plane,
    phase: PHASES.TITLE,
    camera: 'chase',
    ringsTaken: 0,
    rings: RING_SPOTS.map((spot) => ({ ...spot, taken: false })),
    score: 0,
    crate: null,
    cargoScored: false,
    cargoPoints: 0,
    landingSecondsLeft: 120,
    landingStarted: false,
    message: '',
    messageTimer: 0,
    elapsed: 0,
    paused: false,
    smoothBonus: 0,
    hardLandings: 0,
    gentleLandings: 0,
  };
}

export function beginSortie(sortie) {
  sortie.phase = PHASES.RINGS;
  sortie.message = 'Mission 1 of 3 — fly through the six golden rings';
  sortie.messageTimer = 4;
}

export function nextRing(sortie) {
  return sortie.rings.find((ring) => !ring.taken) || null;
}

export function updateMission(sortie, dt, sounds) {
  const plane = sortie.plane;
  sortie.elapsed += dt;
  if (sortie.messageTimer > 0) sortie.messageTimer -= dt;

  if (sortie.phase === PHASES.RINGS) {
    const ring = nextRing(sortie);
    if (ring) {
      const flat = distance2d(plane.x, plane.z, ring.x, ring.z);
      const heightGap = Math.abs(plane.altitude - ring.altitude);
      if (flat < ring.radius && heightGap < ring.radius + 12) {
        ring.taken = true;
        sortie.ringsTaken += 1;
        sortie.score += 100;
        sounds.ring();
        if (sortie.ringsTaken >= 6) {
          sortie.phase = PHASES.CARGO;
          sortie.message = 'Mission 2 of 3 — drop the crate on the yellow field (Space)';
          sortie.messageTimer = 5;
        } else {
          sortie.message = `Ring ${sortie.ringsTaken} of 6 — nice flying!`;
          sortie.messageTimer = 2.5;
        }
      }
    }
  }

  if (sortie.phase === PHASES.CARGO && sortie.crate) {
    const crate = sortie.crate;
    crate.fallSpeed = Math.min(crate.fallSpeed + 22 * dt, 11);
    crate.altitude -= crate.fallSpeed * dt;
    crate.x += crate.driftX * dt;
    crate.z += crate.driftZ * dt;
    if (crate.altitude <= 0) {
      crate.altitude = 0;
      crate.landed = true;
      const gap = distance2d(crate.x, crate.z, sortie.world.cargoField.centreX, sortie.world.cargoField.centreZ);
      const field = sortie.world.cargoField;
      if (gap <= field.radius) {
        const closeness = 1 - gap / field.radius;
        sortie.cargoPoints = Math.round(120 + closeness * 180);
        sortie.score += sortie.cargoPoints;
        sortie.message = `Cargo down ${Math.round(gap)} m from the bullseye — +${sortie.cargoPoints}`;
      } else {
        sortie.cargoPoints = 0;
        sortie.message = 'Cargo missed the field — no points, but the sortie goes on';
      }
      sortie.messageTimer = 5;
      sortie.cargoScored = true;
      sortie.phase = PHASES.LANDING;
      sortie.landingStarted = true;
      sortie.landingSecondsLeft = 120;
      sortie.message = 'Mission 3 of 3 — land on runway 09 before the timer ends';
      sortie.messageTimer = 5;
    }
  }

  if (sortie.phase === PHASES.LANDING) {
    sortie.landingSecondsLeft -= dt;
    if (sortie.landingSecondsLeft <= 0) {
      sortie.landingSecondsLeft = 0;
      sortie.phase = PHASES.OUT_OF_FUEL;
      sortie.message = 'Time up — the tower waves you off. Sortie over.';
      sounds.crash();
    }
  }

  // Smooth flying pays: gentle banks and steady throttle build a bonus.
  if (sortie.phase !== PHASES.TITLE && sortie.phase !== PHASES.LANDED && sortie.phase !== PHASES.CRASHED) {
    if (Math.abs(plane.bankDegrees) < 18 && plane.throttle > 0.25 && plane.throttle < 0.85) {
      sortie.smoothBonus += dt * 0.6;
    }
  }

  // The ground is the only thing that can end a sortie early.
  if (plane.altitude <= 0 && !plane.onGround) {
    const onStrip = onRunwayStrip(plane, sortie.world);
    const gentle = Math.abs(plane.verticalSpeed) < 6 && plane.speed > 26 && plane.speed < 78;
    if (sortie.phase === PHASES.LANDING && onStrip) {
      plane.onGround = true;
      plane.altitude = 0;
      plane.verticalSpeed = 0;
      if (gentle) {
        sortie.gentleLandings += 1;
        const timeBonus = Math.round(sortie.landingSecondsLeft);
        sortie.score += 250 + timeBonus + Math.round(sortie.smoothBonus);
        sortie.phase = PHASES.LANDED;
        sortie.message = `Touchdown! Gentle landing +250, time bonus +${timeBonus}, smooth flying +${Math.round(sortie.smoothBonus)}`;
        sounds.fanfare();
      } else {
        sortie.hardLandings += 1;
        plane.hull -= 0.45;
        sortie.score = Math.max(0, sortie.score - 120);
        sortie.message = 'Hard touchdown! The hull took a beating — 120 points lost';
        sortie.messageTimer = 4;
        sounds.crash();
        if (plane.hull <= 0) {
          sortie.phase = PHASES.CRASHED;
          sortie.message = 'The Elang Laut broke apart on the runway.';
        } else {
          // A hard landing that the hull survives still counts as down.
          sortie.phase = PHASES.LANDED;
          sortie.message += ' — but she held together. Sortie complete.';
          sounds.fanfare();
        }
      }
    } else if (onStrip && sortie.phase !== PHASES.LANDING) {
      // Early runway contact outside the landing job: a rough bounce.
      plane.altitude = 0;
      plane.verticalSpeed = Math.abs(plane.verticalSpeed) * 0.25;
      plane.hull -= 0.12;
      sortie.message = 'Careful — that was not the runway you were aiming for';
      sortie.messageTimer = 3;
      if (plane.hull <= 0) {
        sortie.phase = PHASES.CRASHED;
        sounds.crash();
      }
    } else {
      plane.altitude = 0;
      sortie.phase = PHASES.CRASHED;
      sortie.message = plane.altitude <= 0 && plane.speed < 20
        ? 'Stalled into the sea — the Elang Laut is down.'
        : 'Into the ground — the Elang Laut is down.';
      sounds.crash();
    }
  }

  if (plane.fuel <= 0 && plane.altitude > 0 && sortie.phase !== PHASES.LANDED && sortie.phase !== PHASES.CRASHED) {
    sortie.message = 'Fuel empty — glide her down!';
    sortie.messageTimer = 2;
  }
  return sortie;
}

export function dropCargo(sortie, sounds) {
  if (sortie.phase !== PHASES.CARGO || sortie.crate) return false;
  const plane = sortie.plane;
  sortie.crate = {
    x: plane.x,
    z: plane.z,
    altitude: plane.altitude,
    fallSpeed: 0,
    driftX: Math.sin((plane.headingDegrees * Math.PI) / 180) * plane.speed * 0.25,
    driftZ: -Math.cos((plane.headingDegrees * Math.PI) / 180) * plane.speed * 0.25,
    landed: false,
  };
  sounds.drop();
  sortie.message = 'Cargo away — watch the parachute!';
  sortie.messageTimer = 3;
  return true;
}

export function phaseLabel(sortie) {
  if (sortie.phase === PHASES.RINGS) return `RINGS ${sortie.ringsTaken}/6`;
  if (sortie.phase === PHASES.CARGO) return 'CARGO DROP';
  if (sortie.phase === PHASES.LANDING) return 'LANDING';
  if (sortie.phase === PHASES.LANDED) return 'LANDED';
  if (sortie.phase === PHASES.CRASHED) return 'CRASHED';
  if (sortie.phase === PHASES.OUT_OF_FUEL) return 'TIME UP';
  return 'READY';
}
