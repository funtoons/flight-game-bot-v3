// Langit Biru — entry point. Owns the canvas, the frame loop, and the
// wiring between input, physics, missions, sound and drawing. In shot
// mode it renders one staged frame and stops so screenshots are exact.

import { attachControls, makeControls, readFlightInputs } from './input.js';
import { buildArchipelago, buildClouds } from './world.js';
import { makeSortie, beginSortie, updateMission, dropCargo, PHASES } from './state.js';
import { stepFlight } from './physics.js';
import {
  makeProjector, aimProjector, projectPoint, chaseCamera, cockpitCamera,
  drawSkyAndSea, drawClouds, drawIslands, drawCargoField, drawRunway,
  drawRings, drawCrate, drawPlaneShadow, drawChasePlane,
} from './render.js';
import { drawInstrumentPanel, drawCockpitFrame } from './cockpit.js';
import {
  drawCompassTape, drawFlightNumbers, drawMissionTracker, drawGauges,
  drawCentreMessage, drawStallWarning, drawTitleScreen, drawPauseScreen,
  drawDebrief,
} from './hud.js';
import {
  makeSoundBoard, startAudio, updateEngineHum, playRingChime,
  playDropWhistle, playLandingFanfare, playCrashThud, playClick,
} from './audio.js';
import { shotFromUrl, stageShot } from './shots.js';
import { nextRing } from './state.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('note');

const world = buildArchipelago();
const clouds = buildClouds();
const sortie = makeSortie(world);
const controls = makeControls();
const soundBoard = makeSoundBoard();
const projector = makeProjector(1280, 720);

const sounds = {
  ring: () => playRingChime(soundBoard),
  drop: () => playDropWhistle(soundBoard),
  fanfare: () => playLandingFanfare(soundBoard),
  crash: () => playCrashThud(soundBoard),
};

let lastTime = 0;
let timeDebt = 0;
let shotMode = null;
const STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 12;

function stepSimulation(dt) {
  if (sortie.paused || sortie.phase === PHASES.TITLE) return;
  readFlightInputs(controls);
  stepFlight(sortie.plane, controls, dt);
  updateMission(sortie, dt, sounds);
}

function resizeCanvas() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width;
  canvas.height = height;
  projector.width = width;
  projector.height = height;
  projector.centreX = width / 2;
  projector.centreY = height * 0.52;
  projector.focal = height * 1.05;
}

function renderFrame(time) {
  const width = canvas.width;
  const height = canvas.height;
  const plane = sortie.plane;
  const camera = sortie.camera === 'cockpit' ? cockpitCamera(plane) : chaseCamera(plane);
  aimProjector(projector, camera.camX, camera.camY, camera.camZ, camera.lookX, camera.lookY, camera.lookZ);
  drawSkyAndSea(ctx, projector, time);
  drawClouds(ctx, projector, clouds, time);
  drawIslands(ctx, projector, world.islands);
  drawCargoField(ctx, projector, world.cargoField);
  drawRunway(ctx, projector, world.runway);
  drawRings(ctx, projector, sortie.rings, nextRing(sortie));
  drawCrate(ctx, projector, sortie.crate);
  if (sortie.camera === 'chase') {
    drawPlaneShadow(ctx, projector, plane);
    drawChasePlane(ctx, projector, plane, width, height);
  }
  if (sortie.camera === 'cockpit') {
    drawCockpitFrame(ctx, width, height);
    drawInstrumentPanel(ctx, plane, width, height, sortie);
  }
  drawCompassTape(ctx, plane.headingDegrees, width);
  drawFlightNumbers(ctx, plane, width);
  drawMissionTracker(ctx, sortie, width);
  drawGauges(ctx, plane, width, height);
  drawCentreMessage(ctx, sortie, width, height);
  drawStallWarning(ctx, plane, width, height);
  if (sortie.phase === PHASES.TITLE) drawTitleScreen(ctx, width, height);
  if (sortie.paused) drawPauseScreen(ctx, width, height);
  if (sortie.phase === PHASES.LANDED || sortie.phase === PHASES.CRASHED || sortie.phase === PHASES.OUT_OF_FUEL) {
    drawDebrief(ctx, sortie, width, height);
  }
  updateEngineHum(soundBoard, plane.throttle, sortie.phase !== PHASES.TITLE);
}

function frameLoop(timestamp) {
  const elapsed = Math.min(0.5, (timestamp - lastTime) / 1000 || 0.016);
  lastTime = timestamp;
  // Fixed-step simulation: even when the display runs slowly, the sortie
  // keeps real time by taking several small steps per frame.
  timeDebt += elapsed;
  let steps = 0;
  while (timeDebt >= STEP && steps < MAX_STEPS_PER_FRAME) {
    stepSimulation(STEP);
    timeDebt -= STEP;
    steps += 1;
  }
  if (steps >= MAX_STEPS_PER_FRAME) timeDebt = 0;
  renderFrame(timestamp / 1000);
  if (shotMode) return;
  window.requestAnimationFrame(frameLoop);
}

function restartSortie() {
  const fresh = makeSortie(world);
  Object.assign(sortie, fresh);
  sortie.plane = fresh.plane;
  playClick(soundBoard);
}

attachControls(canvas, controls, {
  toggleCamera: () => {
    sortie.camera = sortie.camera === 'chase' ? 'cockpit' : 'chase';
    playClick(soundBoard);
  },
  togglePause: () => {
    if (sortie.phase !== PHASES.TITLE) sortie.paused = !sortie.paused;
  },
  restart: () => restartSortie(),
  toggleMute: () => {
    soundBoard.muted = !soundBoard.muted;
  },
  dropCargo: () => {
    startAudio(soundBoard);
    dropCargo(sortie, sounds);
  },
  start: () => {
    startAudio(soundBoard);
    if (sortie.phase === PHASES.TITLE) {
      beginSortie(sortie);
      playClick(soundBoard);
    }
  },
});

window.addEventListener('resize', resizeCanvas);
window.addEventListener('pointerdown', () => startAudio(soundBoard), { once: true });
window.addEventListener('keydown', () => startAudio(soundBoard), { once: true });

resizeCanvas();
shotMode = shotFromUrl();
if (shotMode) {
  stageShot(sortie, shotMode);
  renderFrame(1.6);
  document.title = 'SHOT READY';
  window.__SHOT_READY__ = true;
} else {
  window.requestAnimationFrame((timestamp) => {
    lastTime = timestamp;
    window.requestAnimationFrame(frameLoop);
  });
}

statusLine.textContent = 'Langit Biru loaded. Press Enter or click to fly.';
window.__LANGIT_BIRU__ = { sortie, world, controls };
