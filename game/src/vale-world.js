'use strict';
/* Aurora Vale Air Rally — the vale itself.
   A hand-built 3D valley: patchwork fields, the Serin river, pine ridges,
   the lit streets of Port Lumen, rally rings and the home runway, all
   projected from one camera so chase and cockpit views share a world. */
const AV = { W: 1280, H: 800, FOCAL: 760, COURSE_END: 9200 };

AV.PALETTES = {
  golden: {
    sky: ['#1d2a63', '#4b3a7d', '#9c4a7c', '#e06a5e', '#ffb36b', '#ffe3a3'],
    sun: '#fff0bc', sunCore: '#fffbe8', sunX: 905, sunY: 322, sunR: 52,
    haze: '#8a5f83', ridgeFar: '#5d4a7e', ridgeNear: '#40335f',
    fields: ['#2c6a4c', '#377a55', '#7d8f3e', '#bb8c3c', '#23604e', '#4e7d43', '#96703a', '#2f5f45'],
    river: '#2e7fa8', riverLit: '#ffd98f', rock: '#5a4a6e', rockLit: '#c98a7a',
    snow: '#ffe9dd', pine: '#173f36', city: '#2c3157', window: '#ffd47a',
    cloud: '#6b4d80', cloudLit: '#ffb08a', stars: 0.25,
  },
  morning: {
    sky: ['#274b8f', '#3f74b5', '#6fa8cf', '#a8cfe0', '#f2ddae', '#ffe9bd'],
    sun: '#fff3c4', sunCore: '#fffdf0', sunX: 300, sunY: 250, sunR: 44,
    haze: '#8fb2c4', ridgeFar: '#5f7fa3', ridgeNear: '#41597a',
    fields: ['#2f7a4e', '#3f8a58', '#86a044', '#c9a44a', '#27705a', '#578a49', '#a37f42', '#356b4a'],
    river: '#2f86b5', riverLit: '#cfeef5', rock: '#5c6478', rockLit: '#b8a894',
    snow: '#ffffff', pine: '#1a4a3a', city: '#3c4668', window: '#ffe2a0',
    cloud: '#7d97b5', cloudLit: '#ffffff', stars: 0,
  },
  twilight: {
    sky: ['#070d2b', '#14204d', '#2c2a63', '#5b346e', '#a34d63', '#e8875f'],
    sun: '#ffb98a', sunCore: '#ffe6c8', sunX: 1010, sunY: 368, sunR: 38,
    haze: '#453a63', ridgeFar: '#2c2a52', ridgeNear: '#1d1c3d',
    fields: ['#173f38', '#1d4a3c', '#33502e', '#5e4c2c', '#143a3e', '#24452f', '#4a3a2c', '#1a4034'],
    river: '#1c4f78', riverLit: '#ffb98a', rock: '#332c52', rockLit: '#7a5570',
    snow: '#cdbfe0', pine: '#0d2a28', city: '#1a1f42', window: '#ffcf6e',
    cloud: '#2a2450', cloudLit: '#c96a72', stars: 1,
  },
};

/* The rally course: twelve gates down the vale, then the runway at Port Lumen. */
AV.buildCourse = function buildCourse() {
  const rings = [];
  const offsets = [10, -120, 90, 210, 40, -180, -60, 140, 260, 60, -90, 0];
  const heights = [138, 168, 128, 182, 146, 196, 152, 122, 176, 140, 108, 82];
  for (let i = 0; i < 12; i++) {
    rings.push({ n: i + 1, x: offsets[i], y: heights[i], z: 1150 + i * 620, r: 47, state: 'open' });
  }
  return { rings, runway: { x: 0, z0: 8350, z1: 9180, half: 38 } };
};

AV.hash = function hash(a, b) {
  let n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

AV.mix = function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
  const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

AV.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* One camera for everything. Roll is applied as a canvas rotation by the caller. */
AV.makeCamera = function makeCamera(p, cockpit) {
  return cockpit
    ? { x: p.x, y: p.y + 7, z: p.z + 14, horizon: 386 + p.pitch * 150 }
    : { x: p.x * 0.9, y: p.y + 21, z: p.z - 125, horizon: 372 + p.pitch * 130 };
};

AV.project = function project(cam, x, y, z) {
  const dz = z - cam.z;
  if (dz < 6) return null;
  const s = AV.FOCAL / dz;
  return { x: 640 + (x - cam.x) * s, y: cam.horizon - (y - cam.y) * s, s, dz };
};

function poly(ctx, pts, fill) {
  if (pts.some((q) => !q)) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
AV.poly = poly;

AV.riverCenter = (z) => 330 * Math.sin(z / 640) + 150 * Math.sin(z / 1750 + 1.2) + 120;

AV.drawSky = function drawSky(ctx, cam, pal, time) {
  const g = ctx.createLinearGradient(0, 0, 0, cam.horizon + 60);
  pal.sky.forEach((c, i) => g.addColorStop(i / (pal.sky.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(-160, -160, AV.W + 320, cam.horizon + 240);
  if (pal.stars > 0) {
    for (let i = 0; i < 170; i++) {
      const sx = AV.hash(i, 7) * 1400 - 60, sy = AV.hash(i, 13) * 300;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i));
      ctx.globalAlpha = pal.stars * tw * (1 - sy / 340);
      ctx.fillStyle = '#e8eeff';
      const r = AV.hash(i, 3) > 0.9 ? 1.8 : 1.05;
      ctx.fillRect(sx, sy, r, r);
    }
    ctx.globalAlpha = 1;
  }
  // Low sun with a wide warm halo and a thin horizon flare.
  const sy = pal.sunY + (cam.horizon - 372);
  const halo = ctx.createRadialGradient(pal.sunX, sy, 4, pal.sunX, sy, 360);
  halo.addColorStop(0, 'rgba(255,226,160,0.95)');
  halo.addColorStop(0.18, 'rgba(255,178,110,0.55)');
  halo.addColorStop(0.55, 'rgba(240,120,110,0.16)');
  halo.addColorStop(1, 'rgba(240,120,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(pal.sunX - 380, sy - 380, 760, 760);
  ctx.beginPath(); ctx.arc(pal.sunX, sy, pal.sunR, 0, 7);
  ctx.fillStyle = pal.sun; ctx.fill();
  ctx.beginPath(); ctx.arc(pal.sunX, sy, pal.sunR * 0.78, 0, 7);
  ctx.fillStyle = pal.sunCore; ctx.fill();
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffd9a0';
  ctx.fillRect(pal.sunX - 300, sy - 1.5, 600, 3); ctx.globalAlpha = 1;
  // Distant ridge silhouettes, two parallax layers with snow-dusted crests.
  for (const [col, base, amp, drift, seed] of [
    [pal.ridgeFar, 6, 92, 0.012, 31], [pal.ridgeNear, 16, 62, 0.03, 57],
  ]) {
    ctx.beginPath();
    ctx.moveTo(-180, cam.horizon + base + 30);
    const peaks = [];
    for (let x = -180; x <= AV.W + 180; x += 46) {
      const k = Math.floor((x + cam.z * drift + cam.x * 0.25) / 46);
      const h = amp * (0.35 + AV.hash(k, seed) * 0.85) * (x > 430 && x < 850 ? 0.42 : 1);
      peaks.push([x, cam.horizon + base - h]);
      ctx.lineTo(x, cam.horizon + base - h);
    }
    ctx.lineTo(AV.W + 180, cam.horizon + base + 30);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    ctx.globalAlpha = 0.5; ctx.fillStyle = pal.snow;
    for (const [x, y] of peaks) {
      if (cam.horizon - y > amp * 0.72) {
        ctx.beginPath(); ctx.moveTo(x - 13, y + 15); ctx.lineTo(x, y); ctx.lineTo(x + 13, y + 15);
        ctx.lineTo(x + 4, y + 10); ctx.lineTo(x - 3, y + 17); ctx.closePath(); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
};

AV.drawFields = function drawFields(ctx, cam, pal) {
  ctx.fillStyle = pal.haze;
  ctx.fillRect(-180, cam.horizon, AV.W + 360, AV.H - cam.horizon + 200);
  const rows = [];
  for (let dz = 55; dz < 2900; dz *= 1.13) rows.push(cam.z + dz);
  rows.push(cam.z + 2900);
  const cell = 185;
  for (let r = rows.length - 2; r >= 0; r--) {
    const z0 = rows[r], z1 = rows[r + 1];
    const fog = AV.clamp((z0 - cam.z - 500) / 2100, 0, 0.82);
    const c0 = Math.floor((cam.x - 2400) / cell), c1 = Math.floor((cam.x + 2400) / cell);
    for (let c = c0; c <= c1; c++) {
      const band = Math.floor(z0 / 370);
      const pick = Math.floor(AV.hash(c * 3 + Math.floor(band / 2), band) * pal.fields.length);
      let col = pal.fields[pick];
      if (AV.hash(c, band * 7) > 0.86) col = pal.pine;           // pine stands
      const x0 = c * cell, x1 = x0 + cell;
      poly(ctx, [AV.project(cam, x0, 0, z0), AV.project(cam, x1, 0, z0),
                 AV.project(cam, x1, 0, z1), AV.project(cam, x0, 0, z1)],
           AV.mix(col, pal.haze, fog));
    }
  }
  // The Serin river: a reflective ribbon with a sun-glitter spine.
  for (let r = rows.length - 2; r >= 0; r--) {
    const z0 = rows[r], z1 = rows[r + 1];
    const fog = AV.clamp((z0 - cam.z - 500) / 2100, 0, 0.8);
    const w0 = 46 + 14 * Math.sin(z0 / 900), w1 = 46 + 14 * Math.sin(z1 / 900);
    const a = AV.riverCenter(z0), b = AV.riverCenter(z1);
    poly(ctx, [AV.project(cam, a - w0 - 9, 0.4, z0), AV.project(cam, a + w0 + 9, 0.4, z0),
               AV.project(cam, b + w1 + 9, 0.4, z1), AV.project(cam, b - w1 - 9, 0.4, z1)],
         AV.mix('#c9a878', pal.haze, fog));
    poly(ctx, [AV.project(cam, a - w0, 0.8, z0), AV.project(cam, a + w0, 0.8, z0),
               AV.project(cam, b + w1, 0.8, z1), AV.project(cam, b - w1, 0.8, z1)],
         AV.mix(pal.river, pal.haze, fog * 0.85));
    poly(ctx, [AV.project(cam, a + w0 * 0.18, 1.1, z0), AV.project(cam, a + w0 * 0.52, 1.1, z0),
               AV.project(cam, b + w1 * 0.52, 1.1, z1), AV.project(cam, b + w1 * 0.18, 1.1, z1)],
         AV.mix(pal.riverLit, pal.haze, Math.min(0.9, fog + 0.25)));
  }
  // Vale road with moving headlights, west of the river.
  for (let r = rows.length - 2; r >= 0; r--) {
    const z0 = rows[r], z1 = rows[r + 1];
    const a = -330 + 90 * Math.sin(z0 / 800), b = -330 + 90 * Math.sin(z1 / 800);
    poly(ctx, [AV.project(cam, a - 8, 0.7, z0), AV.project(cam, a + 8, 0.7, z0),
               AV.project(cam, b + 8, 0.7, z1), AV.project(cam, b - 8, 0.7, z1)],
         AV.mix('#3a3f52', pal.haze, AV.clamp((z0 - cam.z) / 2400, 0, 0.8)));
  }
};

AV.drawRunway = function drawRunway(ctx, cam, pal, rw, time) {
  if (rw.z1 < cam.z || rw.z0 > cam.z + 3000) return;
  const z0 = Math.max(rw.z0, cam.z + 30);
  poly(ctx, [AV.project(cam, rw.x - rw.half - 26, 0.5, z0), AV.project(cam, rw.x + rw.half + 26, 0.5, z0),
             AV.project(cam, rw.x + rw.half + 26, 0.5, rw.z1), AV.project(cam, rw.x - rw.half - 26, 0.5, rw.z1)], '#27503e');
  poly(ctx, [AV.project(cam, rw.x - rw.half, 1, z0), AV.project(cam, rw.x + rw.half, 1, z0),
             AV.project(cam, rw.x + rw.half, 1, rw.z1), AV.project(cam, rw.x - rw.half, 1, rw.z1)], '#2b2f3d');
  for (const side of [-1, 1]) {                                    // edge stripes
    poly(ctx, [AV.project(cam, rw.x + side * (rw.half - 3), 1.3, z0), AV.project(cam, rw.x + side * rw.half, 1.3, z0),
               AV.project(cam, rw.x + side * rw.half, 1.3, rw.z1), AV.project(cam, rw.x + side * (rw.half - 3), 1.3, rw.z1)], '#e8e4d8');
  }
  for (let z = rw.z0 + 60; z < rw.z1 - 40; z += 92) {              // centreline
    if (z < cam.z + 20) continue;
    poly(ctx, [AV.project(cam, rw.x - 1.6, 1.4, z), AV.project(cam, rw.x + 1.6, 1.4, z),
               AV.project(cam, rw.x + 1.6, 1.4, z + 44), AV.project(cam, rw.x - 1.6, 1.4, z + 44)], '#f5f1e2');
  }
  for (let i = -3; i <= 3; i++) {                                  // threshold piano keys
    if (i === 0) continue;
    poly(ctx, [AV.project(cam, rw.x + i * 9 - 2.4, 1.4, rw.z0 + 14), AV.project(cam, rw.x + i * 9 + 2.4, 1.4, rw.z0 + 14),
               AV.project(cam, rw.x + i * 9 + 2.4, 1.4, rw.z0 + 78), AV.project(cam, rw.x + i * 9 - 2.4, 1.4, rw.z0 + 78)], '#f5f1e2');
  }
  // Sequenced approach strobes running in toward the threshold, plus edge lights.
  for (let i = 1; i <= 9; i++) {
    const z = rw.z0 - i * 95, q = AV.project(cam, rw.x, 3, z);
    if (!q) continue;
    const on = Math.floor(time * 2.2 - i * 0.55) % 3 === 0;
    ctx.globalAlpha = on ? 1 : 0.35;
    ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.6, 3.4 * q.s), 0, 7);
    ctx.fillStyle = '#cfeeff'; ctx.fill();
    ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(3, 8 * q.s), 0, 7);
    ctx.fillStyle = 'rgba(150,220,255,0.35)'; ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (let z = rw.z0; z <= rw.z1; z += 78) {
    for (const side of [-1, 1]) {
      const q = AV.project(cam, rw.x + side * (rw.half + 6), 2.5, z);
      if (!q) continue;
      ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.2, 2.6 * q.s), 0, 7);
      ctx.fillStyle = z > rw.z1 - 200 ? '#ff7a5e' : '#ffe9a8'; ctx.fill();
    }
  }
  // Tower, terminal and hangars beside the strip.
  AV.drawBuilding(ctx, cam, pal, rw.x + 165, rw.z0 + 330, 34, 96, 30, 9);
  AV.drawBuilding(ctx, cam, pal, rw.x + 250, rw.z0 + 470, 120, 30, 44, 4);
  AV.drawBuilding(ctx, cam, pal, rw.x - 190, rw.z0 + 560, 86, 24, 40, 5);
  const cab = AV.project(cam, rw.x + 165, 104, rw.z0 + 330);
  if (cab) {
    ctx.fillStyle = '#9fe8ff';
    ctx.fillRect(cab.x - 15 * cab.s, cab.y - 7 * cab.s, 30 * cab.s, 9 * cab.s);
    const blink = Math.sin(time * 2.4) > 0;
    ctx.beginPath(); ctx.arc(cab.x, cab.y - 13 * cab.s, Math.max(1.6, 3 * cab.s), 0, 7);
    ctx.fillStyle = blink ? '#5effa8' : '#ffffff'; ctx.fill();
  }
};

AV.drawBuilding = function drawBuilding(ctx, cam, pal, x, z, w, h, d, seed) {
  const fog = AV.clamp((z - cam.z - 500) / 2100, 0, 0.8);
  const front = AV.mix(pal.city, pal.haze, fog);
  const side = AV.mix('#232847', pal.haze, fog);
  const roof = AV.mix('#4a4a72', pal.haze, fog);
  const x0 = x - w / 2, x1 = x + w / 2;
  poly(ctx, [AV.project(cam, x1, 0, z), AV.project(cam, x1, 0, z + d),
             AV.project(cam, x1, h, z + d), AV.project(cam, x1, h, z)], side);
  poly(ctx, [AV.project(cam, x0, h, z), AV.project(cam, x1, h, z),
             AV.project(cam, x1, h, z + d), AV.project(cam, x0, h, z + d)], roof);
  poly(ctx, [AV.project(cam, x0, 0, z), AV.project(cam, x1, 0, z),
             AV.project(cam, x1, h, z), AV.project(cam, x0, h, z)], front);
  const q = AV.project(cam, x, h, z);
  if (!q || q.s < 0.16) return;
  const cols = Math.max(2, Math.floor(w / 11)), rowsN = Math.max(2, Math.floor(h / 12));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) {
    if (AV.hash(seed * 31 + i, j * 7 + seed) < 0.42) continue;
    const wx = x0 + (i + 0.5) * (w / cols), wy = 7 + j * ((h - 10) / rowsN);
    const p = AV.project(cam, wx, wy, z - 0.6);
    if (!p) continue;
    ctx.globalAlpha = 0.55 + AV.hash(i, j + seed) * 0.45;
    ctx.fillStyle = AV.hash(j, i + seed) > 0.82 ? '#9fe8ff' : pal.window;
    ctx.fillRect(p.x - 2.1 * p.s, p.y - 2.8 * p.s, 4.2 * p.s, 5.6 * p.s);
  }
  ctx.globalAlpha = 1;
};

AV.drawPeak = function drawPeak(ctx, cam, pal, x, z, w, h, seed) {
  const fog = AV.clamp((z - cam.z - 400) / 2300, 0, 0.78);
  const apex = AV.project(cam, x + w * 0.06, h, z);
  const shoulder = AV.project(cam, x - w * 0.18, h * 0.68, z + 60);
  poly(ctx, [AV.project(cam, x - w / 2, 0, z), shoulder, apex, AV.project(cam, x - w * 0.05, 0, z - 40)],
       AV.mix(pal.rock, pal.haze, fog));
  poly(ctx, [apex, AV.project(cam, x + w * 0.24, h * 0.6, z + 30), AV.project(cam, x + w / 2, 0, z),
             AV.project(cam, x - w * 0.05, 0, z - 40)],
       AV.mix(pal.rockLit, pal.haze, Math.min(0.9, fog + 0.12)));
  // Snow cap with a wind-torn lower edge, and pine skirts at the foot.
  const capL = AV.project(cam, x - w * 0.13, h * 0.79, z + 18);
  const capR = AV.project(cam, x + w * 0.2, h * 0.76, z + 14);
  const notch = AV.project(cam, x + w * 0.03, h * 0.85, z);
  poly(ctx, [capL, apex, capR, notch], AV.mix(pal.snow, pal.haze, fog * 0.8));
  poly(ctx, [AV.project(cam, x - w / 2, 0, z - 30), AV.project(cam, x - w * 0.2, h * 0.2, z - 10),
             AV.project(cam, x + w * 0.22, h * 0.16, z - 10), AV.project(cam, x + w / 2, 0, z - 30)],
       AV.mix(pal.pine, pal.haze, fog));
};

AV.drawPine = function drawPine(ctx, cam, pal, x, z, h) {
  const base = AV.project(cam, x, 0, z);
  if (!base || base.s < 0.2) return;
  const s = base.s;
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(base.x - 1.2 * s, base.y - h * 0.16 * s, 2.4 * s, h * 0.16 * s);
  for (let i = 0; i < 3; i++) {
    const w = (15 - i * 4) * s, yb = base.y - h * (0.12 + i * 0.26) * s, yt = base.y - h * (0.52 + i * 0.24) * s;
    ctx.beginPath();
    ctx.moveTo(base.x - w, yb); ctx.lineTo(base.x, yt); ctx.lineTo(base.x + w, yb);
    ctx.closePath();
    ctx.fillStyle = i === 2 ? AV.mix(pal.pine, '#3f7a5a', 0.45) : pal.pine;
    ctx.fill();
  }
};

AV.drawRing = function drawRing(ctx, cam, ring, isNext, time) {
  const q = AV.project(cam, ring.x, ring.y, ring.z);
  if (!q || q.dz > 2800 || q.dz < 170) return;
  const r = ring.r * q.s;
  if (r < 3) return;
  const done = ring.state === 'hit', missed = ring.state === 'missed';
  const col = done ? '#4de8a8' : missed ? 'rgba(150,150,175,0.5)' : isNext ? '#ffc44d' : '#37d6e8';
  const pulse = isNext ? 1 + Math.sin(time * 4) * 0.035 : 1;
  ctx.save();
  ctx.shadowColor = col;
  ctx.shadowBlur = isNext ? 34 : 16;
  ctx.lineWidth = Math.max(2, 5.5 * q.s);
  ctx.strokeStyle = col;
  ctx.beginPath(); ctx.arc(q.x, q.y, r * pulse, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1, 1.8 * q.s);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.arc(q.x, q.y, r * pulse, 0, 7); ctx.stroke();
  ctx.globalAlpha = isNext ? 0.13 : 0.07;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(q.x, q.y, r * pulse, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  // Beacon nodes around the gate and its rally number pennant.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + time * (isNext ? 0.9 : 0.25);
    const bx = q.x + Math.cos(a) * r * pulse, by = q.y + Math.sin(a) * r * pulse;
    ctx.beginPath(); ctx.arc(bx, by, Math.max(1.4, 3.4 * q.s), 0, 7);
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : col; ctx.fill();
  }
  if (r > 26) {
    const fs = Math.max(11, 17 * q.s);
    ctx.font = `700 ${fs}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const label = done ? '✓' : String(ring.n);
    const tw = ctx.measureText(label).width + fs * 0.9;
    ctx.fillStyle = 'rgba(10,16,38,0.82)';
    ctx.beginPath(); ctx.roundRect(q.x - tw / 2, q.y - r * pulse - fs * 1.5, tw, fs * 1.25, fs * 0.4); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, q.x, q.y - r * pulse - fs * 0.58);
  }
  ctx.restore();
};

AV.drawCloud = function drawCloud(ctx, cam, pal, x, y, z, scale, seed) {
  const q = AV.project(cam, x, y, z);
  if (!q || q.dz > 3400) return;
  const s = q.s * scale;
  if (s < 0.05) return;
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const ox = (i - 2.5) * 52 * s + AV.hash(seed, i) * 18 * s;
    const oy = (AV.hash(i, seed) - 0.5) * 16 * s - (2.5 - Math.abs(i - 2.5)) * 6 * s;
    const rr = (42 + AV.hash(seed * 3, i) * 30) * s;
    const g = ctx.createRadialGradient(q.x + ox, q.y + oy - rr * 0.35, rr * 0.1, q.x + ox, q.y + oy, rr);
    g.addColorStop(0, pal.cloudLit);
    g.addColorStop(0.55, AV.mix(pal.cloudLit, pal.cloud, 0.55));
    g.addColorStop(1, 'rgba(70,55,110,0)');
    ctx.globalAlpha = 0.58;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(q.x + ox, q.y + oy, rr * 1.35, rr * 0.62, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
};

/* Everything with depth, far to near, so gates thread between peaks and towers. */
AV.drawVale = function drawVale(ctx, cam, pal, course, nextRing, time) {
  const items = [];
  const zA = Math.floor((cam.z - 200) / 350) * 350;
  for (let z = zA; z < cam.z + 3000; z += 350) {
    for (const side of [-1, 1]) {
      const k = Math.floor(z / 350) * 2 + (side > 0 ? 1 : 0);
      if (AV.hash(k, 91) < 0.18) continue;
      items.push({ z: z + AV.hash(k, 5) * 220, kind: 'peak', side, k });
    }
  }
  // Port Lumen waterfront and two vale towns, towers tallest at their hearts.
  for (const [cx, cz, spread, tall, seed] of [[560, 2350, 300, 150, 11], [-620, 4750, 260, 96, 23],
                                               [620, 6900, 320, 168, 37], [-560, 8450, 240, 80, 41]]) {
    for (let i = 0; i < 46; i++) {
      const bx = cx + (AV.hash(seed, i) - 0.5) * spread * 1.7;
      const bz = cz + (AV.hash(i, seed) - 0.5) * spread * 2.4;
      const heart = 1 - Math.min(1, Math.abs(bx - cx) / spread + Math.abs(bz - cz) / (spread * 1.6));
      items.push({ z: bz, kind: 'tower', x: bx, seed: seed * 100 + i,
                   w: 34 + AV.hash(i, 3) * 38, h: 26 + tall * heart * (0.45 + AV.hash(i, 9) * 0.7) });
    }
  }
  for (let i = 0; i < 260; i++) {
    const z = Math.floor((cam.z + AV.hash(i, 71) * 1500) / 10) * 10 + (i % 7);
    const x = (AV.hash(Math.floor(z / 60), i) - 0.5) * 1500;
    if (Math.abs(x - AV.riverCenter(z)) < 80 || Math.abs(x) < 70) continue;
    items.push({ z, kind: 'pine', x, h: 17 + AV.hash(i, 17) * 15 });
  }
  for (let i = 0; i < 10; i++) {
    const z = cam.z + 1500 + ((i * 719 + 400 - (cam.z % 719)) % 1700);
    items.push({ z, kind: 'cloud', x: (AV.hash(i, 43) - 0.5) * 2600,
                 y: 390 + AV.hash(i, 47) * 200, scale: 1.1 + AV.hash(i, 53) * 0.9, seed: i * 7 + 3 });
  }
  for (const ring of course.rings) items.push({ z: ring.z, kind: 'ring', ring });
  items.sort((a, b) => b.z - a.z);
  let runwayDrawn = false;
  for (const it of items) {
    if (!runwayDrawn && it.z < course.runway.z0 + 500) {
      AV.drawRunway(ctx, cam, pal, course.runway, time); runwayDrawn = true;
    }
    if (it.z < cam.z + 24 || it.z > cam.z + 3050) continue;
    if (it.kind === 'peak') {
      const x = it.side * (820 + AV.hash(it.k, 19) * 520);
      AV.drawPeak(ctx, cam, pal, x, it.z, 620 + AV.hash(it.k, 23) * 420,
                  250 + AV.hash(it.k, 29) * 190, it.k);
    } else if (it.kind === 'tower') {
      AV.drawBuilding(ctx, cam, pal, it.x, it.z, it.w, it.h, it.w * 0.8, it.seed);
    } else if (it.kind === 'pine') AV.drawPine(ctx, cam, pal, it.x, it.z, it.h);
    else if (it.kind === 'cloud') AV.drawCloud(ctx, cam, pal, it.x, it.y, it.z, it.scale, it.seed);
    else AV.drawRing(ctx, cam, it.ring, it.ring === nextRing, time);
  }
  if (!runwayDrawn) AV.drawRunway(ctx, cam, pal, course.runway, time);
};
