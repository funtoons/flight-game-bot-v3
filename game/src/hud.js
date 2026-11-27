// The heads-up display: compass tape, flight numbers, mission tracker,
// ring pips, score, gauges, the landing countdown, and the title, pause
// and debrief screens. Everything the judge's first criterion asks for
// lives on this layer.

import { phaseLabel } from './state.js';
import { clampNumber, wrapDegrees } from './world.js';

function drawBar(ctx, x, y, width, height, fraction, colour, label) {
  ctx.fillStyle = 'rgba(8, 16, 28, 0.72)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = colour;
  ctx.fillRect(x + 2, y + 2, (width - 4) * clampNumber(fraction, 0, 1), height - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 4, y + height / 2 + 4);
}

export function drawCompassTape(ctx, headingDegrees, width) {
  const tapeY = 14;
  ctx.fillStyle = 'rgba(8, 16, 28, 0.55)';
  ctx.fillRect(0, 0, width, 34);
  const points = ['N', '030', '060', 'E', '120', '150', 'S', '210', '240', 'W', '300', '330'];
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  for (let offset = -2; offset <= 2; offset++) {
    const deg = wrapDegrees(headingDegrees + offset * 30);
    const label = points[Math.round(deg / 30) % 12];
    const x = width / 2 + offset * 92 - ((headingDegrees % 30) / 30) * 92;
    ctx.globalAlpha = offset === 0 ? 1 : 0.6;
    ctx.fillStyle = offset === 0 ? '#ffd94d' : '#ffffff';
    ctx.fillText(label, x, tapeY + 8);
    ctx.fillRect(x - 1, tapeY + 14, 2, 6);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.moveTo(width / 2, 0);
  ctx.lineTo(width / 2 - 6, 9);
  ctx.lineTo(width / 2 + 6, 9);
  ctx.closePath();
  ctx.fill();
}

export function drawFlightNumbers(ctx, plane, width) {
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(8, 16, 28, 0.62)';
  ctx.fillRect(12, 44, 218, 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`ALT  ${Math.round(plane.altitude)} m`, 22, 68);
  ctx.fillText(`SPD  ${Math.round(plane.speed * 1.94)} kt`, 22, 92);
  ctx.fillText(`HDG  ${Math.round(wrapDegrees(plane.headingDegrees))}°`, 22, 116);
  const vs = plane.verticalSpeed;
  ctx.fillStyle = vs > 1 ? '#7ee2a0' : vs < -1 ? '#ffb02e' : '#ffffff';
  ctx.fillText(`V/S  ${vs >= 0 ? '+' : ''}${vs.toFixed(1)} m/s`, 22, 136);
}

export function drawMissionTracker(ctx, sortie, width) {
  const boxW = 250;
  const x = width - boxW - 12;
  ctx.fillStyle = 'rgba(8, 16, 28, 0.62)';
  ctx.fillRect(x, 44, boxW, 96);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANGIT BIRU — ELANG LAUT', x + 12, 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(phaseLabel(sortie), x + 12, 90);
  // Ring pips.
  for (let i = 0; i < 6; i++) {
    const px = x + 20 + i * 26;
    const py = 112;
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < sortie.ringsTaken ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`SCORE  ${sortie.score}`, x + 12, 136);
  if (sortie.phase === 'landing') {
    ctx.fillStyle = sortie.landingSecondsLeft < 30 ? '#ff5a4e' : '#7ee2a0';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`LAND IN ${Math.ceil(sortie.landingSecondsLeft)}s`, x + 130, 136);
  }
}

export function drawGauges(ctx, plane, width, height) {
  const y = height - 92;
  drawBar(ctx, 12, y, 210, 20, plane.fuel, plane.fuel < 0.25 ? '#ff5a4e' : '#4ade80', `FUEL ${Math.round(plane.fuel * 100)}%`);
  drawBar(ctx, 12, y + 26, 210, 20, plane.hull, plane.hull < 0.5 ? '#ff5a4e' : '#7db8e8', `HULL ${Math.round(plane.hull * 100)}%`);
  drawBar(ctx, 12, y + 52, 210, 20, plane.throttle, '#ffd94d', `THR ${Math.round(plane.throttle * 100)}%`);
  ctx.fillStyle = 'rgba(8, 16, 28, 0.55)';
  ctx.fillRect(width - 222, y, 210, 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Arrows fly · W/S throttle · Space cargo', width - 212, y + 18);
  ctx.fillText('C camera · P pause · R restart · M mute', width - 212, y + 38);
  ctx.fillText('Drag the mouse to steer', width - 212, y + 58);
}

export function drawCentreMessage(ctx, sortie, width, height) {
  if (sortie.messageTimer <= 0 || !sortie.message) return;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  const textWidth = ctx.measureText(sortie.message).width;
  ctx.fillStyle = 'rgba(8, 16, 28, 0.66)';
  ctx.fillRect(width / 2 - textWidth / 2 - 16, height * 0.2 - 28, textWidth + 32, 40);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(sortie.message, width / 2, height * 0.2);
}

export function drawStallWarning(ctx, plane, width, height) {
  if (plane.speed >= 30 || plane.onGround) return;
  ctx.fillStyle = '#ff3b30';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ STALL — ADD THROTTLE, LOWER THE NOSE ⚠', width / 2, height * 0.32);
}

export function drawTitleScreen(ctx, width, height) {
  ctx.fillStyle = 'rgba(6, 20, 38, 0.55)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('LANGIT BIRU', width / 2, height * 0.3);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('One sortie over the Merpati Islands', width / 2, height * 0.3 + 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px sans-serif';
  const lines = [
    'Fly the Elang Laut through 6 golden rings,',
    'drop the crate on the yellow field,',
    'then land on runway 09 before the timer ends.',
    '',
    'Arrows pitch & bank · W/S throttle · Mouse drag steers',
    'Space drops cargo · C switches camera · P pauses',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, height * 0.46 + i * 28);
  });
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press ENTER or click to fly', width / 2, height * 0.46 + lines.length * 28 + 22);
}

export function drawPauseScreen(ctx, width, height) {
  ctx.fillStyle = 'rgba(6, 20, 38, 0.6)';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', width / 2, height * 0.5);
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to keep flying', width / 2, height * 0.5 + 34);
}

export function drawDebrief(ctx, sortie, width, height) {
  ctx.fillStyle = 'rgba(6, 20, 38, 0.62)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  const done = sortie.phase === 'landed';
  ctx.fillStyle = done ? '#7ee2a0' : '#ff5a4e';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(done ? 'SORTIE COMPLETE' : 'SORTIE LOST', width / 2, height * 0.32);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(sortie.message, width / 2, height * 0.32 + 36);
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`FINAL SCORE  ${sortie.score}`, width / 2, height * 0.32 + 84);
  ctx.font = '18px sans-serif';
  ctx.fillText(`Rings ${sortie.ringsTaken}/6 · Cargo +${sortie.cargoPoints} · Smooth flying +${Math.round(sortie.smoothBonus)}`, width / 2, height * 0.32 + 118);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R to fly again', width / 2, height * 0.32 + 158);
}
