// The view out of the Elang Laut: a small 3D projector turns world metres
// into screen pixels, then the sea, the islands, the runway, the rings and
// the plane itself are drawn in one flat-but-shaded cartoon style.

import { makeSeededRandom } from './rng.js';
import { clampNumber } from './world.js';

export function makeProjector(width, height) {
  return {
    width,
    height,
    centreX: width / 2,
    centreY: height * 0.52,
    focal: height * 1.05,
    camX: 0,
    camY: 0,
    camZ: 0,
    dirX: 0,
    dirY: 0,
    dirZ: 1,
    rightX: 1,
    rightY: 0,
    rightZ: 0,
    upX: 0,
    upY: 1,
    upZ: 0,
  };
}

function normalize3(x, y, z) {
  const length = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / length, y / length, z / length];
}

export function aimProjector(projector, camX, camY, camZ, lookX, lookY, lookZ) {
  projector.camX = camX;
  projector.camY = camY;
  projector.camZ = camZ;
  const [dx, dy, dz] = normalize3(lookX - camX, lookY - camY, lookZ - camZ);
  projector.dirX = dx;
  projector.dirY = dy;
  projector.dirZ = dz;
  // Right = dir x world-up (0, 1, 0): (dz * 0 - dy * 1, dz * 0 - dx * 0, dx * 1 - dy * 0).
  const [ux, uy, uz] = normalize3(-dz, 0, dx);
  projector.rightX = ux;
  projector.rightY = uy;
  projector.rightZ = uz;
  // Up = right x dir.
  const upX = uy * dz - uz * dy;
  const upY = uz * dx - ux * dz;
  const upZ = ux * dy - uy * dx;
  projector.upX = upX;
  projector.upY = upY;
  projector.upZ = upZ;
}

export function projectPoint(projector, x, y, z) {
  const dx = x - projector.camX;
  const dy = y - projector.camY;
  const dz = z - projector.camZ;
  const depth = dx * projector.dirX + dy * projector.dirY + dz * projector.dirZ;
  if (depth < 2) return null;
  const side = dx * projector.rightX + dy * projector.rightY + dz * projector.rightZ;
  const up = dx * projector.upX + dy * projector.upY + dz * projector.upZ;
  const scale = projector.focal / depth;
  return {
    x: projector.centreX + side * scale,
    y: projector.centreY - up * scale,
    depth,
    scale,
  };
}

export function chaseCamera(plane) {
  const heading = (plane.headingDegrees * Math.PI) / 180;
  const fx = Math.sin(heading);
  const fz = -Math.cos(heading);
  const camX = plane.x - fx * 30;
  const camZ = plane.z - fz * 30;
  const camY = plane.altitude + 8;
  const lookX = plane.x + fx * 70;
  const lookZ = plane.z + fz * 70;
  const lookY = plane.altitude - 6;
  return { camX, camY, camZ, lookX, lookY, lookZ };
}

export function cockpitCamera(plane) {
  const heading = (plane.headingDegrees * Math.PI) / 180;
  const pitch = (plane.pitchDegrees * Math.PI) / 180;
  const fx = Math.sin(heading);
  const fz = -Math.cos(heading);
  const camX = plane.x + fx * 2;
  const camZ = plane.z + fz * 2;
  const camY = plane.altitude + 1.4;
  const lookX = plane.x + fx * 120;
  const lookZ = plane.z + fz * 120;
  const lookY = plane.altitude + Math.sin(pitch) * 90;
  return { camX, camY, camZ, lookX, lookY, lookZ };
}

function horizonY(projector) {
  // A point far ahead at the camera's own height sits on the horizon.
  const far = projectPoint(
    projector,
    projector.camX + projector.dirX * 4000,
    projector.camY,
    projector.camZ + projector.dirZ * 4000,
  );
  return far ? far.y : projector.centreY;
}

export function drawSkyAndSea(ctx, projector, time) {
  const w = projector.width;
  const h = projector.height;
  const horizon = horizonY(projector);
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  sky.addColorStop(0, '#2f7fd0');
  sky.addColorStop(0.62, '#7db8e8');
  sky.addColorStop(1, '#cfe9f7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, Math.max(horizon, 0));
  // Sun with a soft halo, upper right, fixed in the sky.
  const sunX = w * 0.78;
  const sunY = h * 0.14;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
  halo.addColorStop(0, 'rgba(255, 244, 190, 0.95)');
  halo.addColorStop(0.25, 'rgba(255, 226, 130, 0.55)');
  halo.addColorStop(1, 'rgba(255, 226, 130, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  // Sea below the horizon, deep blue near the bottom, glittering near the sun.
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, '#2f8fc4');
  sea.addColorStop(0.5, '#1c6ea6');
  sea.addColorStop(1, '#0d4d80');
  ctx.fillStyle = sea;
  ctx.fillRect(0, Math.max(horizon, 0), w, h - Math.max(horizon, 0));
  const glitter = makeSeededRandom(99);
  ctx.fillStyle = 'rgba(255, 255, 220, 0.5)';
  for (let i = 0; i < 46; i++) {
    const gx = glitter() * w;
    const gy = Math.max(horizon, 0) + glitter() * (h - Math.max(horizon, 0));
    const twinkle = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
    const size = 1 + twinkle * 2.4;
    ctx.globalAlpha = 0.25 + twinkle * 0.45;
    ctx.fillRect(gx, gy, size * 3, size * 0.7);
  }
  ctx.globalAlpha = 1;
  return horizon;
}

export function drawClouds(ctx, projector, clouds, time) {
  const sorted = [...clouds].sort((a, b) => {
    const da = (a.x - projector.camX) ** 2 + (a.z - projector.camZ) ** 2;
    const db = (b.x - projector.camX) ** 2 + (b.z - projector.camZ) ** 2;
    return db - da;
  });
  for (const cloud of sorted) {
    const driftX = cloud.x + time * cloud.drift;
    const point = projectPoint(projector, driftX, cloud.altitude, cloud.z);
    if (!point || point.depth < 30) continue;
    const size = Math.max(8, cloud.size * point.scale * 0.9);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    for (let i = 0; i < cloud.puffs; i++) {
      const px = point.x + (i - cloud.puffs / 2) * size * 0.55;
      const py = point.y - Math.abs(i - cloud.puffs / 2) * size * 0.12;
      ctx.beginPath();
      ctx.ellipse(px, py, size * 0.55, size * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(210, 228, 245, 0.7)';
    ctx.beginPath();
    ctx.ellipse(point.x, point.y + size * 0.16, size * 0.62, size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function outlinePoints(projector, centreX, centreZ, radius, height, count) {
  const points = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const wobble = 1 + 0.16 * Math.sin(angle * 3 + centreX * 0.01) + 0.08 * Math.sin(angle * 5 + centreZ * 0.013);
    const p = projectPoint(projector, centreX + Math.cos(angle) * radius * wobble, height, centreZ + Math.sin(angle) * radius * wobble);
    if (p) points.push(p);
  }
  return points;
}

function tracePolygon(ctx, points) {
  if (points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}

export function drawIslands(ctx, projector, islands) {
  const sorted = [...islands].sort((a, b) => {
    const da = (a.x - projector.camX) ** 2 + (a.z - projector.camZ) ** 2;
    const db = (b.x - projector.camX) ** 2 + (b.z - projector.camZ) ** 2;
    return db - da;
  });
  for (const island of sorted) {
    const dist = Math.sqrt((island.x - projector.camX) ** 2 + (island.z - projector.camZ) ** 2);
    if (dist > 5200) continue;
    // Sand rim.
    const rim = outlinePoints(projector, island.x, island.z, island.radius * 1.06, 0, 22);
    tracePolygon(ctx, rim);
    ctx.fillStyle = '#e8d9a0';
    ctx.fill();
    // Green slopes.
    const green = outlinePoints(projector, island.x, island.z, island.radius, 0, 22);
    tracePolygon(ctx, green);
    const centre = projectPoint(projector, island.x, 0, island.z);
    const shade = ctx.createRadialGradient(
      centre ? centre.x : 0, centre ? centre.y : 0, 4,
      centre ? centre.x : 0, centre ? centre.y : 0, Math.max(30, island.radius * (centre ? centre.scale : 0.2)),
    );
    shade.addColorStop(0, '#5fae5a');
    shade.addColorStop(0.7, '#3f9140');
    shade.addColorStop(1, '#2c7031');
    ctx.fillStyle = shade;
    ctx.fill();
    // Peak: a soft, darker hilltop with a lit edge, drawn small so it never
    // reads as a separate disc.
    const peakPoint = projectPoint(projector, island.x, island.peak, island.z);
    const basePoint = centre;
    if (peakPoint && basePoint) {
      const peakSize = Math.min(56, Math.max(4, island.radius * 0.16 * peakPoint.scale));
      ctx.fillStyle = 'rgba(38, 102, 44, 0.85)';
      ctx.beginPath();
      ctx.ellipse(peakPoint.x, peakPoint.y, peakSize, peakSize * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.ellipse(peakPoint.x - peakSize * 0.25, peakPoint.y - peakSize * 0.12, peakSize * 0.45, peakSize * 0.16, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Trees as shaded dots with a dark rim.
    const maxTrees = Math.min(island.trees.length, dist > 2400 ? 8 : island.trees.length);
    for (let i = 0; i < maxTrees; i++) {
      const tree = island.trees[i];
      const p = projectPoint(projector, tree.x, 2, tree.z);
      if (!p) continue;
      const size = Math.max(1.5, tree.size * p.scale * 0.8);
      ctx.fillStyle = tree.shade > 0.5 ? '#1f6b2a' : '#2f8a35';
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(p.x - size * 0.3, p.y - size * 0.3, size * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    if (island.town) drawTown(ctx, projector, island);
  }
}

function drawTown(ctx, projector, island) {
  // A small airfield town: pale rooftops in a loose cluster south of the strip.
  const random = makeSeededRandom(4242);
  for (let i = 0; i < 22; i++) {
    const hx = island.x - 260 + random() * 420;
    const hz = island.z + 130 + random() * 220;
    const p = projectPoint(projector, hx, 4, hz);
    if (!p) continue;
    const size = Math.max(2, 11 * p.scale);
    ctx.fillStyle = i % 3 === 0 ? '#d95f4b' : i % 3 === 1 ? '#e8b64c' : '#f2ead8';
    ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size * 0.8);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(p.x - size / 2, p.y + size * 0.1, size, size * 0.2);
  }
}

export function drawCargoField(ctx, projector, field) {
  const centre = projectPoint(projector, field.centreX, 1, field.centreZ);
  if (!centre) return;
  const rim = outlinePoints(projector, field.centreX, field.centreZ, field.radius, 1, 24);
  tracePolygon(ctx, rim);
  ctx.fillStyle = 'rgba(240, 200, 60, 0.85)';
  ctx.fill();
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 2;
  ctx.stroke();
  const bull = outlinePoints(projector, field.centreX, field.centreZ, field.bullseyeRadius, 1.5, 18);
  tracePolygon(ctx, bull);
  ctx.fillStyle = '#e05252';
  ctx.fill();
  if (centre.scale > 0.02) {
    ctx.fillStyle = '#5b4a12';
    ctx.font = `bold ${Math.max(11, Math.round(field.radius * centre.scale * 0.22))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('DROP ZONE', centre.x, centre.y - field.radius * centre.scale * 0.4);
  }
}

export function drawRunway(ctx, projector, runway) {
  const halfL = runway.length / 2;
  const halfW = runway.width / 2;
  const corners = [
    projectPoint(projector, runway.centreX - halfL, 1, runway.centreZ - halfW),
    projectPoint(projector, runway.centreX + halfL, 1, runway.centreZ - halfW),
    projectPoint(projector, runway.centreX + halfL, 1, runway.centreZ + halfW),
    projectPoint(projector, runway.centreX - halfL, 1, runway.centreZ + halfW),
  ];
  if (corners.some((c) => !c)) return;
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  ctx.fillStyle = '#3a3f46';
  ctx.fill();
  ctx.strokeStyle = '#f5f5f5';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Centreline dashes.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  for (let d = -halfL + 40; d < halfL - 20; d += 70) {
    const a = projectPoint(projector, runway.centreX + d, 1.5, runway.centreZ);
    const b = projectPoint(projector, runway.centreX + d + 34, 1.5, runway.centreZ);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Threshold bars at the 09 end (west) and the far end.
  ctx.fillStyle = '#ffffff';
  for (const end of [-halfL + 14, halfL - 26]) {
    for (let lane = -2; lane <= 2; lane++) {
      const a = projectPoint(projector, runway.centreX + end, 1.5, runway.centreZ + lane * 8 - 4);
      const b = projectPoint(projector, runway.centreX + end + 12, 1.5, runway.centreZ + lane * 8 + 4);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x, b.y + Math.max(2, 3 * b.scale));
      ctx.lineTo(a.x, a.y + Math.max(2, 3 * a.scale));
      ctx.closePath();
      ctx.fill();
    }
  }
  // Big 09 marking near the west threshold.
  const mark = projectPoint(projector, runway.centreX - halfL + 90, 1.5, runway.centreZ);
  if (mark) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(14, Math.round(60 * mark.scale))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('09', mark.x, mark.y);
  }
  // Edge lights, amber dots down both sides.
  ctx.fillStyle = '#ffb02e';
  for (let d = -halfL; d <= halfL; d += 76) {
    for (const side of [-halfW - 4, halfW + 4]) {
      const p = projectPoint(projector, runway.centreX + d, 2, runway.centreZ + side);
      if (!p) continue;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, 3 * p.scale), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Windsock on a pole south of the strip.
  const poleBase = projectPoint(projector, runway.centreX - halfL + 60, 0, runway.centreZ + halfW + 26);
  const poleTop = projectPoint(projector, runway.centreX - halfL + 60, 12, runway.centreZ + halfW + 26);
  const sockTip = projectPoint(projector, runway.centreX - halfL + 78, 11, runway.centreZ + halfW + 30);
  if (poleBase && poleTop && sockTip) {
    ctx.strokeStyle = '#dddddd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(poleBase.x, poleBase.y);
    ctx.lineTo(poleTop.x, poleTop.y);
    ctx.stroke();
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(poleTop.x, poleTop.y);
    ctx.lineTo(sockTip.x, sockTip.y - 3);
    ctx.lineTo(sockTip.x, sockTip.y + 3);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawRings(ctx, projector, rings, nextRing) {
  const sorted = [...rings].sort((a, b) => {
    const da = (a.x - projector.camX) ** 2 + (a.z - projector.camZ) ** 2;
    const db = (b.x - projector.camX) ** 2 + (b.z - projector.camZ) ** 2;
    return db - da;
  });
  for (const ring of sorted) {
    const points = [];
    for (let i = 0; i <= 30; i++) {
      const angle = (i / 30) * Math.PI * 2;
      const p = projectPoint(
        projector,
        ring.x,
        ring.altitude + Math.cos(angle) * ring.radius,
        ring.z + Math.sin(angle) * ring.radius,
      );
      if (p) points.push(p);
    }
    if (points.length < 4) continue;
    const isNext = nextRing === ring;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    if (ring.taken) {
      ctx.strokeStyle = 'rgba(90, 200, 120, 0.8)';
      ctx.lineWidth = 3;
    } else if (isNext) {
      ctx.save();
      ctx.shadowColor = '#ffcf3d';
      ctx.shadowBlur = 18;
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(255, 217, 77, 0.75)';
      ctx.lineWidth = 3.5;
    }
    ctx.stroke();
    if (isNext) {
      const centre = projectPoint(projector, ring.x, ring.altitude, ring.z);
      if (centre) {
        ctx.fillStyle = '#fff3b0';
        ctx.font = `bold ${Math.max(12, Math.round(18 * centre.scale * 6))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('NEXT RING', centre.x, centre.y - ring.radius * centre.scale - 12);
      }
    }
  }
}

export function drawCrate(ctx, projector, crate) {
  if (!crate) return;
  const p = projectPoint(projector, crate.x, crate.altitude, crate.z);
  if (!p) return;
  const size = Math.max(5, 14 * p.scale);
  if (!crate.landed) {
    // Parachute canopy above the falling crate.
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath();
    ctx.arc(p.x, p.y - size * 1.6, size * 1.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y - size * 1.6, size * 0.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x - size * 1.4, p.y - size * 1.6);
    ctx.lineTo(p.x, p.y - size * 0.4);
    ctx.lineTo(p.x + size * 1.4, p.y - size * 1.6);
    ctx.stroke();
  }
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
  ctx.strokeStyle = '#5e3d16';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(p.x - size / 2, p.y - size / 2, size, size);
  ctx.beginPath();
  ctx.moveTo(p.x - size / 2, p.y - size / 2);
  ctx.lineTo(p.x + size / 2, p.y + size / 2);
  ctx.moveTo(p.x + size / 2, p.y - size / 2);
  ctx.lineTo(p.x - size / 2, p.y + size / 2);
  ctx.stroke();
}

export function drawPlaneShadow(ctx, projector, plane) {
  const p = projectPoint(projector, plane.x, 0, plane.z);
  if (!p) return;
  const shrink = clampNumber(1 - plane.altitude / 900, 0.25, 1);
  const rx = Math.max(4, 34 * p.scale * shrink * 4);
  ctx.fillStyle = `rgba(0, 20, 40, ${0.32 * shrink})`;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, rx, rx * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawChasePlane(ctx, projector, plane, width, height) {
  const cx = width / 2;
  const cy = height * 0.56;
  const size = Math.min(width, height) * 0.16;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((plane.bankDegrees * Math.PI) / 180 * 0.9);
  ctx.scale(1, 1 - Math.abs(plane.pitchDegrees) * 0.004);
  // Tail fin.
  ctx.fillStyle = '#c22f2f';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.95);
  ctx.lineTo(-size * 0.16, -size * 0.55);
  ctx.lineTo(size * 0.16, -size * 0.55);
  ctx.closePath();
  ctx.fill();
  // Main wings.
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.08, size * 1.15, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c22f2f';
  ctx.beginPath();
  ctx.ellipse(-size * 0.95, size * 0.08, size * 0.22, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(size * 0.95, size * 0.08, size * 0.22, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Fuselage, shaded: light top, darker belly.
  const body = ctx.createLinearGradient(-size * 0.3, 0, size * 0.3, 0);
  body.addColorStop(0, '#8fb8d8');
  body.addColorStop(0.45, '#f4f8fb');
  body.addColorStop(1, '#7a9db8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.05);
  ctx.quadraticCurveTo(size * 0.3, -size * 0.5, size * 0.26, size * 0.35);
  ctx.quadraticCurveTo(size * 0.2, size * 0.75, 0, size * 0.82);
  ctx.quadraticCurveTo(-size * 0.2, size * 0.75, -size * 0.26, size * 0.35);
  ctx.quadraticCurveTo(-size * 0.3, -size * 0.5, 0, -size * 1.05);
  ctx.fill();
  // Red cheatline down the fuselage.
  ctx.fillStyle = '#c22f2f';
  ctx.fillRect(-size * 0.26, size * 0.28, size * 0.52, size * 0.07);
  // Canopy with a glint.
  ctx.fillStyle = '#123a5c';
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.42, size * 0.16, size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-size * 0.05, -size * 0.55, size * 0.05, size * 0.14, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Spinning propeller blur at the nose.
  ctx.save();
  ctx.translate(0, -size * 1.02);
  ctx.rotate(plane.propellerAngle);
  ctx.fillStyle = 'rgba(60, 60, 60, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.42, size * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.07, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(0, -size * 1.02, size * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
