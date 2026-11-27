// The Elang Laut's flight model: throttle sets speed, pitch sets climb,
// bank turns the nose, and going too slow makes the wing give up. Fuel
// burns faster the harder the engine works, and the hull only minds hard
// hits, never a gentle touchdown.

import { clampNumber, wrapDegrees } from './world.js';

export const STALL_SPEED = 30;
export const MAX_SPEED = 92;
export const MIN_SPEED = 18;
export const FUEL_BURN_FULL = 0.006;
export const FUEL_BURN_IDLE = 0.0015;

export function makePlane() {
  return {
    x: 0,
    z: 0,
    altitude: 0,
    headingDegrees: 90,
    pitchDegrees: 0,
    bankDegrees: 0,
    speed: 0,
    throttle: 0,
    verticalSpeed: 0,
    fuel: 1,
    hull: 1,
    propellerAngle: 0,
    onGround: false,
  };
}

export function stepFlight(plane, controls, dt) {
  // Throttle answers at once; speed chases it more slowly, like a real prop.
  plane.throttle = clampNumber(plane.throttle + controls.throttleChange * dt * 0.9, 0, 1);
  const targetSpeed = MIN_SPEED + plane.throttle * (MAX_SPEED - MIN_SPEED);
  const speedRate = plane.onGround ? 2.2 : 0.55;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, speedRate * dt);

  // Pitch and bank ease toward what the pilot asks for, never snap.
  const pitchGoal = clampNumber(controls.pitchInput, -1, 1) * 24;
  const bankGoal = clampNumber(controls.bankInput, -1, 1) * 48;
  plane.pitchDegrees += (pitchGoal - plane.pitchDegrees) * Math.min(1, 3.2 * dt);
  plane.bankDegrees += (bankGoal - plane.bankDegrees) * Math.min(1, 3.6 * dt);

  // A banked wing turns the nose: steeper bank, tighter turn.
  const bankRadians = (plane.bankDegrees * Math.PI) / 180;
  const turnRate = (9.81 * Math.tan(bankRadians)) / Math.max(plane.speed, 12);
  plane.headingDegrees = wrapDegrees(
    plane.headingDegrees + (turnRate * 180) / Math.PI * dt,
  );

  // Below stall speed the wing stops holding the plane up.
  const stalled = plane.speed < STALL_SPEED && !plane.onGround;
  const pitchRadians = (plane.pitchDegrees * Math.PI) / 180;
  let climb = Math.sin(pitchRadians) * plane.speed;
  if (stalled) climb -= (STALL_SPEED - plane.speed) * 0.9;
  plane.verticalSpeed += (climb - plane.verticalSpeed) * Math.min(1, 2.4 * dt);

  const headingRadians = (plane.headingDegrees * Math.PI) / 180;
  const forwardX = Math.sin(headingRadians);
  const forwardZ = -Math.cos(headingRadians);
  plane.x += forwardX * plane.speed * dt;
  plane.z += forwardZ * plane.speed * dt;
  plane.altitude += plane.verticalSpeed * dt;

  // Fuel: the engine drinks with throttle, and the tank is the sortie clock.
  const burn = FUEL_BURN_IDLE + (FUEL_BURN_FULL - FUEL_BURN_IDLE) * plane.throttle;
  plane.fuel = Math.max(0, plane.fuel - burn * dt);
  if (plane.fuel <= 0 && plane.throttle > 0.05) plane.throttle = 0.05;

  plane.propellerAngle = (plane.propellerAngle + dt * (4 + plane.throttle * 46)) % (Math.PI * 2);
  return { stalled };
}

export function groundHeightAt(plane, world) {
  // Sea level is zero everywhere; the airfield is a flat pad on its island.
  const dx = plane.x - world.runway.centreX;
  const dz = plane.z - world.runway.centreZ;
  if (Math.abs(dx) < world.runway.length / 2 + 60 && Math.abs(dz) < world.runway.width / 2 + 90) return 0;
  return 0;
}

export function onRunwayStrip(plane, world) {
  const runway = world.runway;
  const dx = Math.abs(plane.x - runway.centreX);
  const dz = Math.abs(plane.z - runway.centreZ);
  return dx < runway.length / 2 && dz < runway.width / 2;
}

export function overCargoField(plane, world) {
  const field = world.cargoField;
  const dx = plane.x - field.centreX;
  const dz = plane.z - field.centreZ;
  return Math.sqrt(dx * dx + dz * dz) < field.radius;
}
