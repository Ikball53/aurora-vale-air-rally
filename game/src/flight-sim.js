'use strict';
/* Aurora Vale Air Rally — flight model, rally rules, sound and screens.
   Thread twelve glowing gates down the Serin vale in the AV-9 Kestrel, mind
   the fuel and the clock, then grease the landing on runway 04 at Port Lumen.
   Keyboard and mouse, chase or cockpit, three times of day, no network. */

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');

const MISSIONS = [
  { key: 'golden', name: 'Golden Hour Run', clock: 170, wind: 0,
    blurb: 'Twelve gates in the last light, then home to runway 04.' },
  { key: 'morning', name: 'Morning Mail', clock: 155, wind: 7,
    blurb: 'Cold air, a crosswind off the peaks, and the mail cannot wait.' },
  { key: 'twilight', name: 'Twilight Final', clock: 145, wind: 12,
    blurb: 'Port Lumen lit below you. Gates, strobes, one clean landing.' },
];

const state = {
  mode: 'menu', mission: MISSIONS[0], course: AV.buildCourse(), nextRing: null,
  plane: null, score: 0, combo: 0, fuel: 1, timeLeft: 170, now: 0,
  cockpit: false, toast: null, objective: '', muted: false, frozen: false,
  result: null, best: Number(localStorage.getItem('aurora-vale-best') || 0),
};

function freshPlane() {
  return { x: 0, y: 136, z: 120, speed: 138, bank: 0, pitch: 0, throttle: 0.62, vs: 0 };
}

function startRally(index) {
  state.mission = MISSIONS[index];
  state.course = AV.buildCourse();
  state.nextRing = state.course.rings[0];
  state.plane = freshPlane();
  state.score = 0; state.combo = 0; state.fuel = 1;
  state.timeLeft = state.mission.clock;
  state.mode = 'flying'; state.result = null; state.toast = null;
  state.objective = 'Gate 1 of 12 · follow the gold ring';
  RallyAudio.startEngine();
}

/* ---------- Sound: a twin-jet hum, gate chimes, wind and warnings ---------- */
const RallyAudio = {
  ctx: null, engine: null, gain: null,
  ensure() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  startEngine() {
    if (state.muted) return;
    const ac = this.ensure();
    if (this.engine) return;
    this.gain = ac.createGain(); this.gain.gain.value = 0.05; this.gain.connect(ac.destination);
    const osc = ac.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 68;
    const sub = ac.createOscillator(); sub.type = 'sine'; sub.frequency.value = 136;
    const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    osc.connect(filter); sub.connect(filter); filter.connect(this.gain);
    osc.start(); sub.start();
    this.engine = { osc, sub, filter };
  },
  updateEngine(throttle, speed) {
    if (!this.engine) return;
    const t = this.ctx.currentTime;
    this.engine.osc.frequency.setTargetAtTime(52 + throttle * 58, t, 0.08);
    this.engine.sub.frequency.setTargetAtTime(104 + throttle * 116, t, 0.08);
    this.engine.filter.frequency.setTargetAtTime(300 + speed * 3.4, t, 0.1);
    this.gain.gain.setTargetAtTime(state.muted ? 0 : 0.035 + throttle * 0.05, t, 0.1);
  },
  tone(freq, dur, type = 'sine', vol = 0.14, when = 0) {
    if (state.muted) return;
    const ac = this.ensure(), t = ac.currentTime + when;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  gateChime(combo) { [660, 880, 1320].forEach((f, i) => this.tone(f * (1 + combo * 0.03), 0.5, 'sine', 0.13, i * 0.07)); },
  missBuzz() { this.tone(196, 0.32, 'triangle', 0.12); this.tone(147, 0.4, 'triangle', 0.1, 0.09); },
  warning() { this.tone(1175, 0.14, 'square', 0.045); },
  touchdown() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.8, 'sine', 0.14, i * 0.11)); },
};

/* ---------- Input: stick on the keys or the mouse, throttle, views ---------- */
const keys = new Set();
const mouse = { x: 640, y: 400, active: false, down: false };
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
  if (state.mode === 'menu' && ['1', '2', '3'].includes(e.key)) startRally(Number(e.key) - 1);
  else if (state.mode === 'menu' && e.key === 'Enter') startRally(0);
  else if (state.mode === 'done' && (e.key === 'Enter' || e.key.toLowerCase() === 'r')) state.mode = 'menu';
  else if (e.key.toLowerCase() === 'c') state.cockpit = !state.cockpit;
  else if (e.key.toLowerCase() === 'm') state.muted = !state.muted;
  else if (e.key.toLowerCase() === 'p' && state.mode === 'flying') state.mode = 'paused';
  else if (e.key.toLowerCase() === 'p' && state.mode === 'paused') state.mode = 'flying';
  else if (e.key.toLowerCase() === 'r' && state.mode === 'flying') startRally(MISSIONS.indexOf(state.mission));
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / r.width * 1280;
  mouse.y = (e.clientY - r.top) / r.height * 800;
  mouse.active = true;
});
canvas.addEventListener('pointerdown', (e) => {
  mouse.down = true;
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * 1280, y = (e.clientY - r.top) / r.height * 800;
  if (state.mode === 'menu') {
    MISSIONS.forEach((m, i) => { if (x > 84 && x < 560 && y > 392 + i * 92 && y < 472 + i * 92) startRally(i); });
  } else if (state.mode === 'done') state.mode = 'menu';
});
addEventListener('pointerup', () => { mouse.down = false; });

function toast(text, col) { state.toast = { text, col, until: state.now + 2.2 }; }

function finishRally(kind, detail) {
  const hit = state.course.rings.filter((r) => r.state === 'hit').length;
  if (kind === 'landed') {
    const timeBonus = Math.max(0, Math.round(state.timeLeft) * 25);
    const fuelBonus = Math.round(state.fuel * 1200);
    state.score += 2500 + timeBonus + fuelBonus;
    state.result = { title: 'Touchdown at Port Lumen', kind,
      lines: [`Gates threaded   ${hit} / 12`, `Landing bonus    2,500`,
              `Time in hand     ${timeBonus.toLocaleString('en-US')}`,
              `Fuel in hand     ${fuelBonus.toLocaleString('en-US')}`, detail] };
    RallyAudio.touchdown();
  } else {
    state.result = { title: kind === 'crash' ? 'The vale keeps this one' : 'Out of sky', kind,
      lines: [`Gates threaded   ${hit} / 12`, detail, 'The Kestrel will fly again at dawn.'] };
    RallyAudio.missBuzz();
  }
  state.best = Math.max(state.best, state.score);
  localStorage.setItem('aurora-vale-best', String(state.best));
  state.mode = 'done';
}

/* ---------- Flight model and rally rules ---------- */
let warnClock = 0;
function stepFlight(dt) {
  const p = state.plane;
  let bankTarget = 0, pitchTarget = 0;
  if (keys.has('arrowleft') || keys.has('a')) bankTarget -= 0.85;
  if (keys.has('arrowright') || keys.has('d')) bankTarget += 0.85;
  if (keys.has('arrowup') || keys.has('w')) pitchTarget += 0.62;
  if (keys.has('arrowdown') || keys.has('s')) pitchTarget -= 0.62;
  if (!bankTarget && !pitchTarget && mouse.active && mouse.down) {
    bankTarget = AV.clamp((mouse.x - 640) / 380, -0.9, 0.9);
    pitchTarget = AV.clamp((390 - mouse.y) / 300, -0.65, 0.65);
  }
  if (keys.has('shift')) p.throttle = AV.clamp(p.throttle + dt * 0.55, 0.08, 1);
  if (keys.has('control')) p.throttle = AV.clamp(p.throttle - dt * 0.55, 0.08, 1);
  const boost = keys.has(' ') && state.fuel > 0.03;
  p.bank += (bankTarget - p.bank) * Math.min(1, dt * 3.4);
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 2.8);
  const targetSpeed = 66 + p.throttle * 138 + (boost ? 42 : 0) - p.pitch * 34;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.75);
  const gust = Math.sin(state.now * 0.7 + p.z / 420) * state.mission.wind;
  const liftSink = p.speed < 92 ? (92 - p.speed) * 0.55 : 0;
  const before = p.z;
  p.x = AV.clamp(p.x + (Math.sin(p.bank) * p.speed * 0.62 + gust) * dt, -760, 760);
  p.vs = p.pitch * p.speed * 0.42 - liftSink - Math.abs(p.bank) * 7;
  p.y = AV.clamp(p.y + p.vs * dt, 0, 340);
  p.z += p.speed * (1 - Math.abs(p.pitch) * 0.14) * dt;
  state.fuel = Math.max(0, state.fuel - dt * (0.0016 + p.throttle * 0.0034 + (boost ? 0.006 : 0)));
  state.timeLeft -= dt;
  RallyAudio.updateEngine(boost ? 1 : p.throttle, p.speed);

  for (const ring of state.course.rings) {
    if (ring.state !== 'open' || before >= ring.z || p.z < ring.z) continue;
    const off = Math.hypot(p.x - ring.x, p.y - ring.y);
    if (off <= ring.r) {
      ring.state = 'hit'; state.combo++;
      const centre = Math.round((1 - off / ring.r) * 600);
      const gained = 1000 + centre + (state.combo - 1) * 150 + (boost ? 200 : 0);
      state.score += gained;
      toast(off < 13 ? `+${gained.toLocaleString('en-US')}  GATE ${ring.n} · DEAD CENTRE`
                     : `+${gained.toLocaleString('en-US')}  GATE ${ring.n} · CLEAN`, '#8ff5c8');
      RallyAudio.gateChime(state.combo);
    } else {
      ring.state = 'missed'; state.combo = 0;
      toast(`GATE ${ring.n} MISSED`, '#ffab9a');
      RallyAudio.missBuzz();
    }
  }
  state.nextRing = state.course.rings.find((r) => r.state === 'open') || null;
  state.objective = state.nextRing
    ? `Gate ${state.nextRing.n} of 12 · ${Math.max(0, Math.round((state.nextRing.z - p.z) / 10) * 10)} m`
    : 'Final approach · runway 04';

  warnClock -= dt;
  if ((p.y < 30 && p.vs < -12) || state.fuel < 0.12) {
    if (warnClock <= 0) { RallyAudio.warning(); warnClock = 0.9; }
  }
  const rw = state.course.runway;
  if (p.y <= 7) {
    const onStrip = Math.abs(p.x - rw.x) < rw.half && p.z > rw.z0 - 30 && p.z < rw.z1;
    if (onStrip && p.speed < 158 && Math.abs(p.bank) < 0.4) {
      finishRally('landed', p.speed < 122 ? 'A greaser. The tower applauds, quietly.' : 'Firm, fast, and safely down.');
    } else if (onStrip) finishRally('crash', 'Too hot for the strip — she ran out of runway.');
    else finishRally('crash', 'Down among the pine stands, short of Port Lumen.');
  } else if (p.z > AV.COURSE_END + 260) {
    finishRally('over', 'You sailed past Port Lumen into the evening.');
  } else if (state.timeLeft <= 0) {
    finishRally('over', 'The rally clock ran out over the Serin.');
  } else if (state.fuel <= 0 && p.y < 26) {
    finishRally('over', 'Tanks dry. Gliding home was not quite enough.');
  }
}

/* ---------- Screens ---------- */
function drawMenu() {
  ctx.fillStyle = 'rgba(7,10,30,0.34)'; ctx.fillRect(0, 0, 1280, 800);
  AV.glassPanel(ctx, 60, 66, 548, 668, 24);
  ctx.textAlign = 'left';
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#ffc44d';
  ctx.fillText('S E R I N   V A L E   ·   E S T .   1 9 6 2', 92, 116);
  ctx.font = '800 52px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('Aurora Vale', 90, 172);
  ctx.fillText('Air Rally', 90, 226);
  ctx.font = '400 17px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#c4d8e8';
  ctx.fillText('Twelve glowing gates down a river valley at last light,', 92, 264);
  ctx.fillText('in the twin-jet Kestrel — then grease it onto runway 04.', 92, 290);
  if (state.best) {
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#8ff5c8';
    ctx.fillText(`BEST  ${state.best.toLocaleString('en-US')}`, 92, 330);
  }
  MISSIONS.forEach((m, i) => {
    const y = 392 + i * 92, hover = mouse.x > 84 && mouse.x < 560 && mouse.y > y && mouse.y < y + 80;
    ctx.beginPath(); ctx.roundRect(84, y, 476, 80, 16);
    ctx.fillStyle = hover ? 'rgba(255,196,77,0.2)' : 'rgba(140,200,240,0.1)'; ctx.fill();
    ctx.strokeStyle = hover ? '#ffc44d' : 'rgba(140,220,240,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.font = '800 22px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${i + 1}   ${m.name}`, 110, y + 34);
    ctx.font = '400 13.5px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#a9c8dc';
    ctx.fillText(m.blurb, 110, y + 60);
  });
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#8faec4';
  ctx.fillText('Arrows / WASD fly · drag mouse to steer · Shift/Ctrl throttle', 84, 696);
  ctx.fillText('Space burner · C cockpit · P pause · M mute · R restart', 84, 718);
}

function drawResult() {
  ctx.fillStyle = 'rgba(7,10,30,0.42)'; ctx.fillRect(0, 0, 1280, 800);
  AV.glassPanel(ctx, 390, 196, 500, 400, 24);
  ctx.textAlign = 'center';
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#ffc44d';
  ctx.fillText(state.mission.name.toUpperCase(), 640, 248);
  ctx.font = '800 34px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(state.result.title, 640, 296);
  ctx.font = '800 46px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#8ff5c8';
  ctx.fillText(state.score.toLocaleString('en-US'), 640, 360);
  ctx.font = '500 16px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#c4d8e8';
  state.result.lines.forEach((line, i) => ctx.fillText(line, 640, 408 + i * 30));
  ctx.font = '700 14px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#8faec4';
  ctx.fillText('ENTER — back to the flight line', 640, 566);
}

/* ---------- Frame ---------- */
function render() {
  const pal = AV.PALETTES[state.mission.key];
  const p = state.plane;
  const cam = AV.makeCamera(p, state.cockpit);
  ctx.fillStyle = pal.sky[0]; ctx.fillRect(0, 0, 1280, 800);
  ctx.save();
  ctx.translate(640, 400);
  ctx.rotate(-p.bank * 0.38);
  ctx.translate(-640, -400);
  AV.drawSky(ctx, cam, pal, state.now);
  AV.drawFields(ctx, cam, pal);
  AV.drawVale(ctx, cam, pal, state.course, state.nextRing, state.now);
  ctx.restore();
  // Wind streaks when she is moving fast.
  if (p.speed > 165 && state.mode === 'flying') {
    ctx.strokeStyle = 'rgba(230,245,255,0.35)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 26; i++) {
      const a = AV.hash(i, Math.floor(state.now * 9)) * Math.PI * 2;
      const r0 = 300 + AV.hash(i, 5) * 260, len = (p.speed - 150) * 0.55;
      ctx.beginPath();
      ctx.moveTo(640 + Math.cos(a) * r0, 390 + Math.sin(a) * r0 * 0.66);
      ctx.lineTo(640 + Math.cos(a) * (r0 + len), 390 + Math.sin(a) * (r0 + len) * 0.66);
      ctx.stroke();
    }
  }
  if (state.cockpit) {
    AV.drawCockpit(ctx, state);
  } else {
    const bob = Math.sin(state.now * 2.1) * 3.5;
    AV.drawKestrel(ctx, 640 + AV.clamp((p.x - cam.x) * 1.5, -90, 90), 556 + bob + p.pitch * 26,
                   1.04, p.bank * 0.82, p.pitch, p.throttle, state.now,
                   Math.floor(state.now * 1.4) % 2 === 0 && (state.now * 1.4) % 1 < 0.14);
  }
  if (state.mode === 'flying' || state.mode === 'paused') AV.drawHud(ctx, state);
  if (state.mode === 'menu') drawMenu();
  if (state.mode === 'done') drawResult();
  if (state.mode === 'paused') {
    ctx.fillStyle = 'rgba(7,10,30,0.45)'; ctx.fillRect(0, 0, 1280, 800);
    ctx.font = '800 34px Georgia, serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.fillText('Holding pattern', 640, 392);
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif'; ctx.fillStyle = '#a9c8dc';
    ctx.fillText('P to fly on · C cockpit · M mute · R restart', 640, 428);
  }
  // Gentle vignette, like looking through good glass.
  const v = ctx.createRadialGradient(640, 390, 420, 640, 400, 860);
  v.addColorStop(0, 'rgba(5,6,24,0)'); v.addColorStop(1, 'rgba(5,6,24,0.42)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 1280, 800);
}

/* Photo mode (?scene=…): parked moments from real rallies, for the club wall. */
function applyScene(name) {
  const scenes = {
    golden:   { m: 0, x: 38, y: 133, z: 2010, bank: -0.24, pitch: 0.05, speed: 176, thr: 0.82,
                hit: 2, score: 3180, clock: 128, fuel: 0.86, cockpit: false,
                toast: '+1,620  GATE 2 · DEAD CENTRE' },
    cockpit:  { m: 1, x: 6, y: 152, z: 3205, bank: 0.15, pitch: 0.02, speed: 168, thr: 0.78,
                hit: 4, score: 6940, clock: 104, fuel: 0.74, cockpit: true },
    twilight: { m: 2, x: 96, y: 150, z: 6270, bank: 0.3, pitch: 0.03, speed: 184, thr: 0.88,
                hit: 9, score: 12960, clock: 66, fuel: 0.52, cockpit: false },
    runway:   { m: 0, x: -82, y: 44, z: 8060, bank: 0.12, pitch: -0.06, speed: 108, thr: 0.34,
                hit: 11, score: 17840, clock: 38, fuel: 0.38, cockpit: false },
  };
  const sc = scenes[name];
  if (!sc) return false;
  state.mission = MISSIONS[sc.m];
  state.course = AV.buildCourse();
  state.course.rings.forEach((r, i) => { if (i < sc.hit) r.state = 'hit'; });
  if (name === 'runway') state.course.rings[11].state = 'hit';
  state.nextRing = state.course.rings.find((r) => r.state === 'open') || null;
  state.plane = { x: sc.x, y: sc.y, z: sc.z, speed: sc.speed, bank: sc.bank,
                  pitch: sc.pitch, throttle: sc.thr, vs: sc.pitch * 60 };
  state.score = sc.score; state.timeLeft = sc.clock; state.fuel = sc.fuel;
  state.cockpit = sc.cockpit; state.mode = 'flying'; state.frozen = true; state.now = 41.3;
  state.objective = state.nextRing ? `Gate ${state.nextRing.n} of 12 · follow the gold ring`
                                   : 'Final approach · runway 04';
  if (sc.toast) state.toast = { text: sc.toast, col: '#8ff5c8', until: 999 };
  return true;
}

state.plane = { x: 20, y: 140, z: 1900, speed: 150, bank: -0.12, pitch: 0, throttle: 0.7, vs: 0 };
state.nextRing = state.course.rings[2];
state.objective = 'Gate 3 of 12 · follow the gold ring';
applyScene(new URLSearchParams(location.search).get('scene'));

let last = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!state.frozen) {
    state.now += dt;
    if (state.mode === 'flying') stepFlight(dt);
    else if (state.mode === 'menu') {           // attract flight down the vale
      state.plane.z += 62 * dt;
      state.plane.x = Math.sin(state.now * 0.24) * 90;
      state.plane.bank = Math.cos(state.now * 0.24) * -0.22;
      if (state.plane.z > 7000) state.plane.z = 300;
    }
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
