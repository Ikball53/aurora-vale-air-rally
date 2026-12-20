'use strict';
/* The AV-9 Kestrel, her glass cockpit, and the rally HUD.
   Drawn in vector layers: vapour trails, swept wings with lit tips, pearl
   fuselage, tinted canopy, canted twin tails and twin glowing exhausts. */

function shape(ctx, pts, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
}

function glowDot(ctx, x, y, r, col) {
  ctx.save();
  ctx.shadowColor = col; ctx.shadowBlur = r * 3.2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.restore();
}

AV.drawKestrel = function drawKestrel(ctx, cx, cy, scale, bank, pitch, throttle, time, strobe) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(bank);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.1));
  const flicker = 0.9 + Math.sin(time * 31) * 0.06 + Math.sin(time * 57) * 0.04;

  // Vapour trails streaming off the wingtips, thicker in a hard turn.
  for (const s of [-1, 1]) {
    const g = ctx.createLinearGradient(s * 252, 66, s * 330, 300);
    g.addColorStop(0, `rgba(255,244,230,${0.5 + Math.abs(bank) * 0.5})`);
    g.addColorStop(1, 'rgba(255,244,230,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(s * 246, 62);
    ctx.quadraticCurveTo(s * 292, 170, s * 338, 302);
    ctx.quadraticCurveTo(s * 300, 300, s * 272, 178);
    ctx.quadraticCurveTo(s * 258, 110, s * 258, 70);
    ctx.closePath(); ctx.fill();
  }
  // Soft shadow of the jet thrown down-left, sells the altitude.
  ctx.globalAlpha = 0.16; ctx.fillStyle = '#141033';
  ctx.beginPath(); ctx.ellipse(-30, 190, 210, 26, 0.06, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;

  // Swept main wings: sunset-warm left, teal-shadowed right, orange tips.
  for (const s of [-1, 1]) {
    const g = ctx.createLinearGradient(0, -20, s * 260, 90);
    if (s < 0) { g.addColorStop(0, '#f4e9dc'); g.addColorStop(0.55, '#d9c3b4'); g.addColorStop(1, '#a98a94'); }
    else { g.addColorStop(0, '#dfe6ea'); g.addColorStop(0.55, '#a9bcc4'); g.addColorStop(1, '#6f8898'); }
    shape(ctx, [[s * 20, -26], [s * 150, 18], [s * 258, 58], [s * 266, 76],
                [s * 196, 82], [s * 96, 66], [s * 34, 52]], g, 'rgba(40,36,70,0.35)');
    // Leading-edge highlight and the teal rally stripe.
    ctx.beginPath();
    ctx.moveTo(s * 22, -24); ctx.lineTo(s * 150, 18); ctx.lineTo(s * 256, 57);
    ctx.strokeStyle = s < 0 ? 'rgba(255,196,140,0.95)' : 'rgba(220,240,250,0.9)';
    ctx.lineWidth = 3; ctx.stroke();
    shape(ctx, [[s * 58, 2], [s * 92, 12], [s * 84, 62], [s * 52, 54]], '#0e7c86');
    shape(ctx, [[s * 92, 12], [s * 104, 16], [s * 96, 64], [s * 84, 62]], '#ff7a3c');
    // Aileron and flap panel lines, fuel cap, walkway marks.
    ctx.strokeStyle = 'rgba(45,50,80,0.42)'; ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(s * 120, 30); ctx.lineTo(s * 238, 70);
    ctx.moveTo(s * 150, 24); ctx.lineTo(s * 142, 72);
    ctx.moveTo(s * 196, 42); ctx.lineTo(s * 192, 80);
    ctx.moveTo(s * 60, 44); ctx.lineTo(s * 120, 56);
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(s * 128, 44, 7, 4, s * 0.3, 0, 7); ctx.stroke();
    // Upturned winglet in rally orange with the vale sun disc.
    shape(ctx, [[s * 238, 52], [s * 264, 24], [s * 272, 30], [s * 266, 78], [s * 248, 78]],
          s < 0 ? '#ff8a44' : '#e86a34', 'rgba(60,30,40,0.4)');
    ctx.beginPath(); ctx.arc(s * 258, 52, 7.5, 0, 7); ctx.fillStyle = '#ffe3a3'; ctx.fill();
    // Underwing pod: timing transponder with a cyan lens.
    shape(ctx, [[s * 168, 58], [s * 196, 64], [s * 192, 88], [s * 172, 86]], '#39415e');
    glowDot(ctx, s * 182, 84, 3.4, '#37d6e8');
  }

  // Tailplanes, low and wide.
  for (const s of [-1, 1]) {
    shape(ctx, [[s * 18, 78], [s * 118, 108], [s * 126, 122], [s * 60, 122], [s * 22, 112]],
          s < 0 ? '#cbb2a8' : '#93a9b5', 'rgba(40,36,70,0.35)');
    shape(ctx, [[s * 102, 103], [s * 118, 108], [s * 126, 122], [s * 104, 122]], '#ff7a3c');
  }

  // Pearl fuselage, nose away from us, widening to the twin exhausts.
  const body = ctx.createLinearGradient(-52, 0, 52, 0);
  body.addColorStop(0, '#e8b49a'); body.addColorStop(0.22, '#f7ecdf');
  body.addColorStop(0.5, '#ffffff'); body.addColorStop(0.78, '#c3d2da');
  body.addColorStop(1, '#7d97a8');
  ctx.beginPath();
  ctx.moveTo(0, -146);
  ctx.bezierCurveTo(13, -128, 20, -104, 24, -76);
  ctx.bezierCurveTo(30, -34, 38, 6, 44, 44);
  ctx.bezierCurveTo(48, 74, 47, 98, 40, 116);
  ctx.quadraticCurveTo(0, 130, -40, 116);
  ctx.bezierCurveTo(-47, 98, -48, 74, -44, 44);
  ctx.bezierCurveTo(-38, 6, -30, -34, -24, -76);
  ctx.bezierCurveTo(-20, -104, -13, -128, 0, -146);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = 'rgba(40,36,70,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Spine shading, dorsal stripe and panel rings.
  ctx.beginPath();
  ctx.moveTo(0, -140); ctx.bezierCurveTo(7, -60, 8, 40, 6, 112);
  ctx.lineTo(-6, 112); ctx.bezierCurveTo(-8, 40, -7, -60, 0, -140);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  shape(ctx, [[-5, -34], [5, -34], [7, 66], [-7, 66]], '#0e7c86');
  shape(ctx, [[-5, -34], [0, -34], [0, 66], [-7, 66]], '#12a0a8');
  ctx.strokeStyle = 'rgba(45,50,80,0.3)'; ctx.lineWidth = 1.2;
  for (const [y, w] of [[-72, 24], [-30, 31], [16, 39], [58, 45], [92, 46]]) {
    ctx.beginPath(); ctx.ellipse(0, y, w, 7, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  // Intakes breathing at the wing roots.
  for (const s of [-1, 1]) {
    shape(ctx, [[s * 30, -6], [s * 58, 8], [s * 56, 52], [s * 40, 62], [s * 34, 30]], '#2c3350');
    ctx.beginPath(); ctx.ellipse(s * 45, 26, 9, 20, s * 0.18, 0, 7);
    ctx.fillStyle = '#10142c'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 45, 26, 4.5, 11, s * 0.18, 0, 7);
    ctx.fillStyle = '#46506e'; ctx.fill();
  }
  // Canopy: tinted teardrop, sky reflection, pilot's helmet inside.
  const glass = ctx.createLinearGradient(-20, -120, 22, -40);
  glass.addColorStop(0, '#ffb98a'); glass.addColorStop(0.3, '#5a4a7e');
  glass.addColorStop(0.62, '#16264e'); glass.addColorStop(1, '#2c5a78');
  ctx.beginPath();
  ctx.moveTo(0, -126);
  ctx.bezierCurveTo(15, -112, 19, -88, 17, -64);
  ctx.bezierCurveTo(15, -44, 8, -36, 0, -35);
  ctx.bezierCurveTo(-8, -36, -15, -44, -17, -64);
  ctx.bezierCurveTo(-19, -88, -15, -112, 0, -126);
  ctx.closePath();
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = 'rgba(20,24,50,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -62, 8.5, 0, 7); ctx.fillStyle = '#e8e2d4'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -66, 8.5, Math.PI, 0); ctx.fillStyle = '#ff7a3c'; ctx.fill();
  ctx.globalAlpha = 0.75; ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-11, -116); ctx.quadraticCurveTo(-4, -118, -6, -84);
  ctx.quadraticCurveTo(-9, -66, -13, -60); ctx.quadraticCurveTo(-15, -92, -11, -116);
  ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(20,24,50,0.65)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-17, -80); ctx.quadraticCurveTo(0, -73, 17, -80); ctx.stroke();
  // Nose probe and rally number.
  ctx.strokeStyle = '#39415e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -146); ctx.lineTo(0, -166); ctx.stroke();
  ctx.fillStyle = '#0e5a66';
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('09', 0, 34);

  // Canted twin tails in deep teal, orange caps, white sun disc.
  for (const s of [-1, 1]) {
    shape(ctx, [[s * 26, 116], [s * 40, 44], [s * 62, 6], [s * 78, 10], [s * 66, 78], [s * 52, 118]],
          s < 0 ? '#116a74' : '#0b4a58', 'rgba(16,30,50,0.55)');
    shape(ctx, [[s * 62, 6], [s * 78, 10], [s * 74, 30], [s * 56, 26]], '#ff7a3c');
    ctx.beginPath(); ctx.arc(s * 58, 58, 10, 0, 7); ctx.fillStyle = '#ffe3a3'; ctx.fill();
    ctx.beginPath(); ctx.arc(s * 58, 58, 10, 0.3, Math.PI - 0.3); ctx.fillStyle = '#e86a5e'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(s * 40, 48); ctx.lineTo(s * 60, 12); ctx.stroke();
  }

  // Twin exhausts: dark petals, cyan core, afterburner plume with shock diamonds.
  for (const s of [-1, 1]) {
    const ex = s * 21, ey = 118;
    if (throttle > 0.35) {
      const len = (46 + throttle * 120) * flicker;
      const g = ctx.createLinearGradient(0, ey, 0, ey + len);
      g.addColorStop(0, 'rgba(190,245,255,0.95)');
      g.addColorStop(0.25, 'rgba(80,190,255,0.75)');
      g.addColorStop(0.6, 'rgba(90,110,255,0.32)');
      g.addColorStop(1, 'rgba(90,110,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(ex - 11, ey + 4);
      ctx.quadraticCurveTo(ex - 7, ey + len * 0.6, ex, ey + len);
      ctx.quadraticCurveTo(ex + 7, ey + len * 0.6, ex + 11, ey + 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(230,252,255,0.9)';
      for (let i = 1; i <= 3; i++) {
        const dy = ey + len * i * 0.2, w = 6.5 - i * 1.4;
        ctx.beginPath();
        ctx.moveTo(ex, dy - 9); ctx.lineTo(ex + w, dy); ctx.lineTo(ex, dy + 9); ctx.lineTo(ex - w, dy);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.beginPath(); ctx.ellipse(ex, ey, 14.5, 10, 0, 0, 7);
    ctx.fillStyle = '#232842'; ctx.fill();
    ctx.strokeStyle = '#8fa4b2'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(ex, ey, 9.5, 6.4, 0, 0, 7);
    ctx.fillStyle = throttle > 0.35 ? '#bdf2ff' : '#3a4258'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex, ey, 4.5, 3, 0, 0, 7);
    ctx.fillStyle = '#ffffff'; ctx.fill();
  }
  // Navigation lights, tail strobe and the red anti-collision beacon.
  glowDot(ctx, -264, 72, 5, '#ff4d4d');
  glowDot(ctx, 264, 72, 5, '#3dff8a');
  if (strobe) glowDot(ctx, 0, 122, 6, '#ffffff');
  if (Math.sin(time * 3.4) > 0.55) glowDot(ctx, 0, 52, 4.5, '#ff3b30');
  ctx.restore();
};

/* ---------- HUD ---------- */
function glassPanel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(8,14,34,0.66)'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,240,0.38)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x + 1.5, y + 1.5, w - 3, h * 0.42, r);
  ctx.fillStyle = 'rgba(190,230,255,0.07)'; ctx.fill();
}
AV.glassPanel = glassPanel;

function hudLabel(ctx, text, x, y, col = '#7fd8e8') {
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = col; ctx.textAlign = 'left';
  ctx.fillText(text, x, y);
}

AV.drawHud = function drawHud(ctx, s) {
  const p = s.plane;
  const knots = Math.round(p.speed * 1.62);
  const feet = Math.round(p.y * 26 / 10) * 10;
  const heading = ((Math.round(42 + p.bank * 38 + p.x * 0.01) % 360) + 360) % 360;
  // Compass ribbon, top centre.
  glassPanel(ctx, 470, 18, 340, 46, 23);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(478, 20, 324, 42, 20); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60 - (heading % 5); d <= 60; d += 5) {
    const h = ((heading + d) % 360 + 360) % 360;
    const x = 640 + d * 2.7;
    ctx.strokeStyle = 'rgba(200,235,250,0.75)'; ctx.lineWidth = h % 30 === 0 ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x, h % 30 === 0 ? 36 : 42); ctx.stroke();
    if (h % 30 === 0) {
      ctx.font = '700 14px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#eaf6ff';
      ctx.fillText({ 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[h] || String(h / 10).padStart(2, '0'), x, 33);
    }
  }
  ctx.restore();
  shape(ctx, [[640, 66], [632, 54], [648, 54]], '#ffc44d');
  // Mission card, top left.
  glassPanel(ctx, 22, 18, 252, 86);
  hudLabel(ctx, 'AURORA VALE AIR RALLY', 40, 42, '#ffc44d');
  ctx.font = '700 19px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left';
  ctx.fillText(s.mission.name, 40, 68);
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#a9c8dc';
  ctx.fillText(s.objective, 40, 90);
  // Score card, top right.
  glassPanel(ctx, 1012, 18, 246, 86);
  hudLabel(ctx, 'SCORE', 1030, 42);
  hudLabel(ctx, 'TIME', 1140, 42);
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(s.score.toLocaleString('en-US'), 1030, 74);
  const mm = String(Math.floor(Math.max(0, s.timeLeft) / 60));
  const ss = String(Math.floor(Math.max(0, s.timeLeft) % 60)).padStart(2, '0');
  ctx.fillStyle = s.timeLeft < 30 ? '#ff8a7a' : '#ffffff';
  ctx.fillText(`${mm}:${ss}`, 1140, 74);
  // Gate pips.
  s.course.rings.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(1036 + i * 17.5, 92, 5.5, 0, 7);
    ctx.fillStyle = r.state === 'hit' ? '#4de8a8' : r.state === 'missed' ? 'rgba(160,160,185,0.45)'
      : r === s.nextRing ? '#ffc44d' : 'rgba(90,180,210,0.55)';
    ctx.fill();
  });
  if (!s.cockpit) {
  // Flight data tiles, bottom left: speed, altitude, heading.
  const tiles = [
    ['SPD', String(knots), 'KT', knots > 300 ? '#ffc44d' : '#ffffff'],
    ['ALT', feet.toLocaleString('en-US'), 'FT', feet < 700 ? '#ff8a7a' : '#ffffff'],
    ['HDG', String(heading).padStart(3, '0') + '°', '', '#ffffff'],
    ['V/S', (p.vs >= 0 ? '+' : '') + Math.round(p.vs * 26), '', '#a9e8c8'],
  ];
  tiles.forEach(([lab, val, unit, col], i) => {
    const x = 22 + i * 118;
    glassPanel(ctx, x, 700, 108, 78);
    hudLabel(ctx, lab, x + 16, 726);
    ctx.font = '800 27px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = col; ctx.textAlign = 'left';
    ctx.fillText(val, x + 15, 762);
    if (unit) {
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#7fa8bc';
      ctx.fillText(unit, x + 18 + ctx.measureText(val).width * 2.45, 762);
    }
  });
  // Attitude ball and fuel, bottom right.
  glassPanel(ctx, 1064, 684, 194, 94);
  AV.drawAttitude(ctx, 1116, 731, 38, p.bank, p.pitch);
  hudLabel(ctx, 'FUEL', 1172, 712);
  ctx.beginPath(); ctx.roundRect(1172, 720, 68, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(1172, 720, 68 * AV.clamp(s.fuel, 0, 1), 10, 5);
  ctx.fillStyle = s.fuel < 0.22 ? '#ff7a5e' : '#4de8a8'; ctx.fill();
  hudLabel(ctx, 'THR', 1172, 752);
  ctx.beginPath(); ctx.roundRect(1172, 758, 68, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  ctx.beginPath(); ctx.roundRect(1172, 758, 68 * p.throttle, 10, 5);
  ctx.fillStyle = '#37d6e8'; ctx.fill();
  }
  // Next-gate guide arrow when the gate is off the nose.
  if (s.nextRing && s.mode === 'flying') {
    const dx = s.nextRing.x - p.x, dy = s.nextRing.y - p.y;
    if (Math.abs(dx) > 130 || Math.abs(dy) > 90) {
      const a = Math.atan2(-dy, dx);
      const gx = 640 + Math.cos(a) * 215, gy = 380 + Math.sin(a) * 150;
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(a);
      shape(ctx, [[18, 0], [-8, -11], [-2, 0], [-8, 11]], 'rgba(255,196,77,0.92)');
      ctx.restore();
    }
  }
  if (s.toast && s.toast.until > s.now) {
    ctx.font = '800 21px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(s.toast.text).width + 44;
    glassPanel(ctx, 640 - w / 2, 84, w, 42, 21);
    ctx.fillStyle = s.toast.col || '#ffe3a3';
    ctx.fillText(s.toast.text, 640, 112);
  }
};

AV.drawAttitude = function drawAttitude(ctx, cx, cy, r, bank, pitch) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-bank); ctx.translate(0, pitch * r * 0.9);
  ctx.fillStyle = '#2c6fb5'; ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
  ctx.fillStyle = '#7a5636'; ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, 0); ctx.lineTo(r * 1.6, 0); ctx.stroke();
  ctx.lineWidth = 1.2;
  for (const d of [-0.45, 0.45]) {
    ctx.beginPath(); ctx.moveTo(-r * 0.32, d * r); ctx.lineTo(r * 0.32, d * r); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
  ctx.strokeStyle = 'rgba(160,220,240,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = '#ffc44d'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.18, cy); ctx.lineTo(cx - r * 0.18, cy + 5);
  ctx.moveTo(cx + r * 0.62, cy); ctx.lineTo(cx + r * 0.18, cy); ctx.lineTo(cx + r * 0.18, cy + 5);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fillStyle = '#ffc44d'; ctx.fill();
};

/* ---------- Glass cockpit ---------- */
AV.drawCockpit = function drawCockpit(ctx, s) {
  const p = s.plane;
  const dark = '#141830', darker = '#0c1024';
  // Canopy pillars and glareshield framing the vale.
  shape(ctx, [[0, 0], [210, 0], [128, 430], [0, 560]], dark);
  shape(ctx, [[1280, 0], [1070, 0], [1152, 430], [1280, 560]], dark);
  shape(ctx, [[0, 0], [1280, 0], [1280, 44], [900, 78], [640, 58], [380, 78], [0, 44]], darker);
  shape(ctx, [[612, 52], [668, 52], [660, 150], [620, 150]], dark);   // centre post
  ctx.strokeStyle = 'rgba(150,200,230,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(210, 0); ctx.lineTo(128, 430); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1070, 0); ctx.lineTo(1152, 430); ctx.stroke();
  // HUD combiner glass with a green flight-path ladder.
  ctx.save();
  ctx.globalAlpha = 0.1; ctx.fillStyle = '#7dffc8';
  ctx.beginPath(); ctx.roundRect(508, 128, 264, 196, 18); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(125,255,200,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(508, 128, 264, 196, 18); ctx.stroke();
  ctx.strokeStyle = '#5effa8'; ctx.lineWidth = 2;
  const hy = 226 + p.pitch * 120;
  ctx.save(); ctx.beginPath(); ctx.roundRect(508, 128, 264, 196, 18); ctx.clip();
  ctx.translate(640, hy); ctx.rotate(-p.bank);
  for (const [d, w] of [[-64, 46], [-32, 66], [0, 96], [32, 66], [64, 46]]) {
    ctx.beginPath();
    ctx.moveTo(-w, d); ctx.lineTo(-22, d); ctx.moveTo(22, d); ctx.lineTo(w, d);
    if (d > 0) { ctx.moveTo(-w, d); ctx.lineTo(-w, d - 7); ctx.moveTo(w, d); ctx.lineTo(w, d - 7); }
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(640, 226, 9, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(612, 226); ctx.lineTo(631, 226); ctx.moveTo(649, 226); ctx.lineTo(668, 226);
  ctx.moveTo(640, 212); ctx.lineTo(640, 217); ctx.stroke();
  ctx.font = '700 17px "Consolas", monospace'; ctx.fillStyle = '#5effa8'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(p.speed * 1.62)), 542, 232);
  ctx.fillText((Math.round(p.y * 26 / 10) * 10).toLocaleString('en-US'), 736, 232);
  ctx.fillText(String(((Math.round(42 + p.bank * 38) % 360) + 360) % 360).padStart(3, '0') + '°', 640, 152);
  ctx.restore();

  // Instrument panel: three lit displays over a carbon dash.
  const dash = ctx.createLinearGradient(0, 500, 0, 800);
  dash.addColorStop(0, '#262c4a'); dash.addColorStop(0.14, '#181d38'); dash.addColorStop(1, '#0a0e22');
  ctx.beginPath();
  ctx.moveTo(0, 800); ctx.lineTo(0, 590);
  ctx.quadraticCurveTo(180, 522, 420, 506);
  ctx.quadraticCurveTo(640, 494, 860, 506);
  ctx.quadraticCurveTo(1100, 522, 1280, 590);
  ctx.lineTo(1280, 800); ctx.closePath();
  ctx.fillStyle = dash; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,140,0.55)'; ctx.lineWidth = 2.4; ctx.stroke();

  function screen(x, y, w, h) {
    ctx.beginPath(); ctx.roundRect(x - 7, y - 7, w + 14, h + 14, 14);
    ctx.fillStyle = '#05081a'; ctx.fill();
    ctx.strokeStyle = 'rgba(140,180,220,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 9);
    ctx.fillStyle = '#0a1626'; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.clip();
  }
  // Primary flight display.
  screen(196, 548, 252, 208);
  AV.drawAttitude(ctx, 322, 640, 74, p.bank, p.pitch);
  ctx.font = '700 13px "Consolas", monospace'; ctx.textAlign = 'center';
  for (const [x, val, lab] of [[228, Math.round(p.speed * 1.62), 'KT'],
                               [416, (Math.round(p.y * 26 / 10) * 10).toLocaleString('en-US'), 'FT']]) {
    ctx.fillStyle = 'rgba(20,50,80,0.9)';
    ctx.beginPath(); ctx.roundRect(x - 30, 566, 60, 150, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(120,220,255,0.5)'; ctx.stroke();
    ctx.fillStyle = '#5effa8'; ctx.font = '800 17px "Consolas", monospace';
    ctx.fillText(String(val), x, 646);
    ctx.fillStyle = '#7fd8e8'; ctx.font = '700 11px "Consolas", monospace';
    ctx.fillText(lab, x, 666);
    ctx.strokeStyle = 'rgba(160,220,250,0.6)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath(); ctx.moveTo(x - 24, 584 + i * 20); ctx.lineTo(x - 14, 584 + i * 20); ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffc44d'; ctx.font = '800 16px "Consolas", monospace';
  ctx.fillText('HDG ' + String(((Math.round(42 + p.bank * 38) % 360) + 360) % 360).padStart(3, '0') + '°', 322, 742);
  ctx.restore();
  // Moving map: the vale, the river, gates flown and gates to come.
  screen(514, 540, 252, 216);
  ctx.fillStyle = '#0d2030'; ctx.fillRect(514, 540, 252, 216);
  ctx.strokeStyle = 'rgba(70,140,170,0.35)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(514 + i * 42, 540); ctx.lineTo(514 + i * 42, 756); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(514, 540 + i * 36); ctx.lineTo(766, 540 + i * 36); ctx.stroke();
  }
  const mapX = (x) => 640 + x * 0.13, mapY = (z) => 742 - (z - p.z + 500) * 0.032;
  ctx.strokeStyle = '#2e9fc8'; ctx.lineWidth = 7; ctx.beginPath();
  for (let z = p.z - 500; z < p.z + 6200; z += 180) {
    const x = mapX(AV.riverCenter(z)), y = mapY(z);
    z === p.z - 500 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,196,77,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
  ctx.beginPath();
  s.course.rings.forEach((r, i) => i === 0 ? ctx.moveTo(mapX(r.x), mapY(r.z)) : ctx.lineTo(mapX(r.x), mapY(r.z)));
  ctx.lineTo(mapX(0), mapY(s.course.runway.z0)); ctx.stroke(); ctx.setLineDash([]);
  for (const r of s.course.rings) {
    ctx.beginPath(); ctx.arc(mapX(r.x), mapY(r.z), r === s.nextRing ? 8 : 5.5, 0, 7);
    ctx.strokeStyle = r.state === 'hit' ? '#4de8a8' : r === s.nextRing ? '#ffc44d' : '#37d6e8';
    ctx.lineWidth = 2.4; ctx.stroke();
  }
  ctx.fillStyle = '#e8e4d8';
  ctx.fillRect(mapX(0) - 4, mapY(s.course.runway.z1), 8, mapY(s.course.runway.z0) - mapY(s.course.runway.z1));
  ctx.save(); ctx.translate(mapX(p.x), mapY(p.z)); ctx.rotate(p.bank * 0.6);
  shape(ctx, [[0, -13], [10, 9], [0, 4], [-10, 9]], '#ffffff');
  ctx.restore();
  ctx.font = '700 12px "Consolas", monospace'; ctx.fillStyle = '#7fd8e8'; ctx.textAlign = 'left';
  ctx.fillText('SERIN VALE · RALLY', 528, 562);
  ctx.restore();
  // Engine and systems display.
  screen(832, 548, 252, 208);
  ctx.font = '700 12px "Consolas", monospace'; ctx.fillStyle = '#7fd8e8'; ctx.textAlign = 'left';
  ctx.fillText('KESTREL AV-9 · ENG', 850, 574);
  for (const [i, lab] of [[0, 'N1 L'], [1, 'N1 R']]) {
    const cx = 898 + i * 118, cy = 640;
    ctx.beginPath(); ctx.arc(cx, cy, 42, Math.PI * 0.75, Math.PI * 2.25);
    ctx.strokeStyle = 'rgba(140,200,230,0.4)'; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 42, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * (0.25 + p.throttle * 0.72)));
    ctx.strokeStyle = p.throttle > 0.9 ? '#ffc44d' : '#37d6e8'; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 20px "Consolas", monospace'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(24 + p.throttle * 76)), cx, cy + 7);
    ctx.fillStyle = '#7fd8e8'; ctx.font = '700 11px "Consolas", monospace';
    ctx.fillText(lab + ' %', cx, cy + 62);
  }
  for (const [j, [lab, v, col]] of [['FUEL', s.fuel, '#4de8a8'], ['HYD', 0.92, '#37d6e8'],
                                    ['OIL', 0.78, '#ffc44d']].entries()) {
    const y = 716 + j * 15;
    ctx.fillStyle = '#7fd8e8'; ctx.font = '700 11px "Consolas", monospace'; ctx.textAlign = 'left';
    ctx.fillText(lab, 850, y + 4);
    ctx.beginPath(); ctx.roundRect(896, y - 4, 150, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    ctx.beginPath(); ctx.roundRect(896, y - 4, 150 * v, 8, 4);
    ctx.fillStyle = col; ctx.fill();
  }
  ctx.restore();
  // Standby gauges, annunciators and the throttle quadrant.
  for (const [x, y, lab] of [[92, 600, 'ALT'], [92, 692, 'IAS'], [1188, 600, 'G'], [1188, 692, 'AOA']]) {
    ctx.beginPath(); ctx.arc(x, y, 38, 0, 7);
    ctx.fillStyle = '#0a1020'; ctx.fill();
    ctx.strokeStyle = 'rgba(160,200,235,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + i * Math.PI * 0.15;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 29, y + Math.sin(a) * 29);
      ctx.lineTo(x + Math.cos(a) * 35, y + Math.sin(a) * 35);
      ctx.strokeStyle = '#cfe6f5'; ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2; ctx.stroke();
    }
    const needle = Math.PI * 0.75 + (lab === 'ALT' ? (p.y % 160) / 160 : lab === 'IAS' ? p.speed / 240
      : lab === 'G' ? 0.3 + Math.abs(p.bank) * 0.5 : 0.35 + p.pitch) * Math.PI * 1.5;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(needle) * 30, y + Math.sin(needle) * 30);
    ctx.strokeStyle = '#ffc44d'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fillStyle = '#dfe9f2'; ctx.fill();
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#8fc4dc'; ctx.textAlign = 'center';
    ctx.fillText(lab, x, y + 24);
  }
  for (let i = 0; i < 8; i++) {
    const x = 492 + i * 38;
    ctx.beginPath(); ctx.roundRect(x, 500, 30, 15, 4);
    ctx.fillStyle = i === 3 ? 'rgba(255,196,77,0.9)' : i % 3 === 0 ? 'rgba(77,232,168,0.75)' : 'rgba(60,75,110,0.8)';
    ctx.fill();
  }
  // Centre stick, tilted with the bank.
  ctx.save(); ctx.translate(640, 800); ctx.rotate(p.bank * 0.35);
  shape(ctx, [[-13, 0], [-8, -52], [8, -52], [13, 0]], '#1c2242');
  ctx.beginPath(); ctx.roundRect(-24, -84, 48, 42, 15);
  ctx.fillStyle = '#262e52'; ctx.fill();
  ctx.strokeStyle = 'rgba(160,200,235,0.4)'; ctx.stroke();
  glowDot(ctx, -11, -68, 4, '#ff5e4d');
  glowDot(ctx, 11, -68, 4, '#37d6e8');
  ctx.restore();
};
