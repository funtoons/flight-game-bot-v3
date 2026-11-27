// The cockpit view: the windscreen frame, the nose, and a lit instrument
// panel with round gauges — airspeed, altimeter, attitude, fuel — plus a
// compass strip, so the pilot can fly the whole sortie from inside.

import { clampNumber, wrapDegrees } from './world.js';

function drawRoundGauge(ctx, x, y, radius, label, valueText, needleAngle, ticks) {
  ctx.save();
  ctx.translate(x, y);
  // Lit dial face.
  const face = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 2, 0, 0, radius);
  face.addColorStop(0, '#fdf6d8');
  face.addColorStop(1, '#d8c98f');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 2;
  for (const tick of ticks) {
    const angle = tick.angle;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * radius * 0.82, Math.sin(angle) * radius * 0.82);
    ctx.lineTo(Math.cos(angle) * radius * 0.96, Math.sin(angle) * radius * 0.96);
    ctx.stroke();
  }
  // Needle.
  ctx.strokeStyle = '#c22f2f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(needleAngle) * radius * 0.78, Math.sin(needleAngle) * radius * 0.78);
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222222';
  ctx.font = `bold ${Math.max(9, radius * 0.22)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, radius * 0.52);
  ctx.font = `${Math.max(9, radius * 0.26)}px monospace`;
  ctx.fillText(valueText, 0, radius * 0.78);
  ctx.restore();
}

function tickAngles(count, startDegrees, sweepDegrees) {
  const out = [];
  for (let i = 0; i <= count; i++) {
    const degrees = startDegrees + (sweepDegrees * i) / count;
    out.push({ angle: (degrees * Math.PI) / 180 });
  }
  return out;
}

export function drawInstrumentPanel(ctx, plane, width, height, sortie) {
  const panelTop = height * 0.68;
  // Panel body with a warm wood-and-leather gradient.
  const panel = ctx.createLinearGradient(0, panelTop, 0, height);
  panel.addColorStop(0, '#4a3226');
  panel.addColorStop(0.25, '#2e2118');
  panel.addColorStop(1, '#17100b');
  ctx.fillStyle = panel;
  ctx.fillRect(0, panelTop, width, height - panelTop);
  ctx.fillStyle = 'rgba(255, 220, 140, 0.12)';
  ctx.fillRect(0, panelTop, width, 6);
  const gaugeY = panelTop + (height - panelTop) * 0.48;
  const radius = Math.min(52, (height - panelTop) * 0.36);
  const spread = Math.min(width * 0.2, 190);
  const centreX = width / 2;
  // Airspeed: 0..120 knots-ish on a 240-degree sweep.
  const speedFraction = clampNumber(plane.speed / 120, 0, 1);
  drawRoundGauge(
    ctx, centreX - spread * 1.7, gaugeY, radius, 'AIRSPEED',
    `${Math.round(plane.speed * 1.94)} kt`,
    ((-210 + speedFraction * 240) * Math.PI) / 180,
    tickAngles(6, -210, 240),
  );
  // Altimeter: 0..600 m.
  const altFraction = clampNumber(plane.altitude / 600, 0, 1);
  drawRoundGauge(
    ctx, centreX - spread * 0.85, gaugeY, radius, 'ALTITUDE',
    `${Math.round(plane.altitude)} m`,
    ((-210 + altFraction * 240) * Math.PI) / 180,
    tickAngles(6, -210, 240),
  );
  // Attitude ball: sky above, ground below, tilted with the bank.
  ctx.save();
  ctx.translate(centreX, gaugeY);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.rotate((-plane.bankDegrees * Math.PI) / 180);
  ctx.translate(0, clampNumber(plane.pitchDegrees, -25, 25) * radius * 0.03);
  ctx.fillStyle = '#7db8e8';
  ctx.fillRect(-radius, -radius, radius * 2, radius);
  ctx.fillStyle = '#8a6b45';
  ctx.fillRect(-radius, 0, radius * 2, radius);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-radius, 0);
  ctx.lineTo(radius, 0);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(centreX, gaugeY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold ${Math.max(9, radius * 0.2)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', centreX, gaugeY + radius * 0.72);
  // Fuel gauge.
  drawRoundGauge(
    ctx, centreX + spread * 0.85, gaugeY, radius, 'FUEL',
    `${Math.round(plane.fuel * 100)}%`,
    ((-210 + plane.fuel * 240) * Math.PI) / 180,
    tickAngles(4, -210, 240),
  );
  // Vertical speed.
  const vsFraction = clampNumber((plane.verticalSpeed + 12) / 24, 0, 1);
  drawRoundGauge(
    ctx, centreX + spread * 1.7, gaugeY, radius, 'V/SPEED',
    `${plane.verticalSpeed >= 0 ? '+' : ''}${plane.verticalSpeed.toFixed(1)}`,
    ((-210 + vsFraction * 240) * Math.PI) / 180,
    tickAngles(4, -210, 240),
  );
  // Small compass strip across the panel top.
  drawPanelCompass(ctx, plane.headingDegrees, width, panelTop + 16);
  // Warning lights.
  const stall = plane.speed < 30 && !plane.onGround;
  drawWarningLight(ctx, width * 0.06, panelTop + 22, 'STALL', stall, '#ff3b30');
  drawWarningLight(ctx, width * 0.06, panelTop + 52, 'LOW FUEL', plane.fuel < 0.25, '#ffb02e');
  drawWarningLight(ctx, width * 0.94, panelTop + 22, 'HULL', plane.hull < 0.5, '#ff3b30');
  drawWarningLight(ctx, width * 0.94, panelTop + 52, 'GEAR', sortie.phase === 'landing', '#4ade80');
}

function drawPanelCompass(ctx, headingDegrees, width, y) {
  ctx.save();
  ctx.fillStyle = '#101418';
  ctx.fillRect(width * 0.3, y - 10, width * 0.4, 20);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  const headings = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let offset = -3; offset <= 3; offset++) {
    const deg = wrapDegrees(headingDegrees + offset * 15);
    const label = deg % 45 === 0 ? headings[Math.round(deg / 45) % 8] : `${Math.round(deg)}`;
    ctx.globalAlpha = offset === 0 ? 1 : 0.55;
    ctx.fillText(label, width / 2 + offset * 52, y + 5);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.moveTo(width / 2, y - 12);
  ctx.lineTo(width / 2 - 5, y - 20);
  ctx.lineTo(width / 2 + 5, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWarningLight(ctx, x, y, label, lit, colour) {
  ctx.save();
  ctx.globalAlpha = lit ? 1 : 0.3;
  ctx.fillStyle = lit ? colour : '#555555';
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eeeeee';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 13, y + 3.5);
  ctx.restore();
}

export function drawCockpitFrame(ctx, width, height) {
  // Windscreen pillars and the nose, so the view reads as "inside a plane".
  ctx.fillStyle = '#1c1c22';
  const pillar = width * 0.02;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.09, 0);
  ctx.lineTo(width * 0.15, height * 0.68);
  ctx.lineTo(width * 0.07, height * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(width * 0.91, 0);
  ctx.lineTo(width * 0.85, height * 0.68);
  ctx.lineTo(width * 0.93, height * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(0, 0, width, pillar);
  // Nose cowling at the bottom centre.
  const nose = ctx.createLinearGradient(0, height * 0.62, 0, height * 0.72);
  nose.addColorStop(0, '#dfe7ec');
  nose.addColorStop(1, '#8fa5b3');
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(width * 0.42, height * 0.68);
  ctx.quadraticCurveTo(width * 0.5, height * 0.6, width * 0.58, height * 0.68);
  ctx.lineTo(width * 0.56, height * 0.72);
  ctx.lineTo(width * 0.44, height * 0.72);
  ctx.closePath();
  ctx.fill();
}
