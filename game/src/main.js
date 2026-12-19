// Skyhaven Courier — thread golden rings over a river valley and land the parcel.
// Chase + cockpit cameras, throttle/bank/pitch flight model, fuel, timer, damage.
import { VIEW, PLANE, RUNWAY, MISSIONS, CONTROLS, PALETTE } from './config.js';
import { groundHeight, makeProjector, drawTerrain, drawScenery, drawRunway, clamp } from './terrain.js';
import { drawChasePlane, drawCockpit } from './aircraft.js';
import { drawHud, panel, text } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  mode: 'menu', missionIndex: 0, camera: 'chase', time: 0, message: '', messageUntil: 0,
  x: 0, y: 170, z: -700, heading: 0, pitch: 0, bank: 0, speed: 74, throttle: 0.62,
  fuel: 100, timeLeft: 150, ringsDone: 0, score: 0, damage: 0, vy: 0,
  boosting: false, braking: false, result: null, shake: 0,
};
const mission = () => MISSIONS[S.missionIndex];
const target = () => (S.ringsDone < mission().rings.length
  ? mission().rings[S.ringsDone] : [RUNWAY.x, 10, RUNWAY.z]);

function reset(index = S.missionIndex) {
  Object.assign(S, {
    missionIndex: index, mode: 'flying', camera: 'chase', result: null,
    x: 0, y: 165, z: -760, heading: 0, pitch: 0.02, bank: 0, speed: 76, throttle: 0.64,
    fuel: mission().fuel, timeLeft: mission().time, ringsDone: 0, score: 0, damage: 0, vy: 0, shake: 0,
  });
  say(`${mission().name} — follow the golden arrow!`);
}
function say(msg, secs = 3.4) { S.message = msg; S.messageUntil = S.time + secs; }
function finish(ok, title, detail) {
  S.mode = 'done';
  S.result = { ok, title, detail, score: S.score + (ok ? Math.round(S.fuel * 4 + S.timeLeft * 3) : 0) };
  if (ok) audio.fanfare(); else audio.thump();
}

const input = createInput(canvas, (key) => {
  audio.unlock();
  if (key === '1' || key === '2' || key === '3') reset(Number(key) - 1);
  else if (key === 'c') { S.camera = S.camera === 'chase' ? 'cockpit' : 'chase'; say(`${S.camera} camera`, 1.6); }
  else if (key === 'p' && (S.mode === 'flying' || S.mode === 'paused')) S.mode = S.mode === 'flying' ? 'paused' : 'flying';
  else if (key === 'r') reset();
  else if ((key === 'enter' || key === 'click') && S.mode !== 'flying') reset(S.mode === 'done' ? S.missionIndex : 0);
});

function update(dt) {
  S.time += dt;
  if (S.mode === 'menu') { // slow scenic orbit behind the title
    S.heading += dt * 0.05; S.bank = 0.32; S.y = 210 + Math.sin(S.time * 0.4) * 18;
    S.x = Math.sin(S.time * 0.05) * 500; S.z = 500 + Math.cos(S.time * 0.05) * 500;
    return;
  }
  if (S.mode !== 'flying') return;
  S.timeLeft -= dt;
  if (S.timeLeft <= 0) return finish(false, 'Out of time', 'The parcel missed the evening train. Press R to fly it again.');
  if (input.throttleUp) S.throttle = clamp(S.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) S.throttle = clamp(S.throttle - dt * 0.55, 0, 1);
  S.boosting = input.boost && S.fuel > 0;
  S.braking = input.brake;
  const targetBank = input.bank * PLANE.maxBank;
  S.bank += (targetBank - S.bank) * Math.min(1, dt * 3.2);
  const targetPitch = input.pitch * PLANE.maxPitch - (S.speed < PLANE.stallSpeed ? 0.22 : 0);
  S.pitch += (targetPitch - S.pitch) * Math.min(1, dt * 2.6);
  S.heading += Math.sin(S.bank) * PLANE.turnRate * dt * clamp(74 / S.speed, 0.55, 1.5);
  const thrust = S.throttle * 46 + (S.boosting ? 30 : 0);
  const drag = 0.0042 * S.speed * S.speed + (S.braking ? 17 : 0) + Math.abs(S.bank) * 4;
  S.speed = clamp(S.speed + (thrust - drag - Math.sin(S.pitch) * 34) * dt, PLANE.minSpeed - 14, PLANE.maxSpeed + 22);
  S.fuel = Math.max(0, S.fuel - dt * (0.34 + S.throttle * 0.5 + (S.boosting ? 1.5 : 0)));
  if (S.fuel <= 0) { S.throttle = 0; if (S.speed < 46) say('Tank empty — glide to the strip!', 2); }
  const lift = clamp((S.speed - 30) / 44, 0, 1.15);
  S.vy = Math.sin(S.pitch) * S.speed * 0.82 - (1 - lift) * 17;
  S.x += Math.sin(S.heading) * Math.cos(S.pitch) * S.speed * dt;
  S.z += Math.cos(S.heading) * Math.cos(S.pitch) * S.speed * dt;
  S.y += S.vy * dt;
  S.shake = Math.max(0, S.shake - dt * 2);
  audio.engine(S.throttle, S.speed, true);
  // ring capture: generous sphere, bonus for threading the middle
  const rings = mission().rings;
  if (S.ringsDone < rings.length) {
    const r = rings[S.ringsDone];
    const d = Math.hypot(S.x - r[0], S.y - r[1], S.z - r[2]);
    if (d < 58) {
      const bonus = Math.round(clamp(320 - d * 4, 120, 320));
      S.score += bonus; S.ringsDone++;
      audio.ring();
      say(S.ringsDone >= rings.length ? 'All rings! Bring her home to the strip.' : `Ring ${S.ringsDone}/${rings.length}  +${bonus}`);
    }
  }
  // terrain / landing
  const ground = groundHeight(S.x, S.z);
  const onStrip = Math.abs(S.x - RUNWAY.x) < RUNWAY.width / 2 + 8 && Math.abs(S.z - RUNWAY.z) < RUNWAY.length / 2;
  if (S.y <= Math.max(ground, 0) + 7) {
    const aligned = Math.abs(Math.sin(S.heading)) < 0.34;
    if (onStrip && aligned && S.speed < 76 && S.vy > -15 && Math.abs(S.bank) < 0.4) {
      audio.thump();
      if (S.ringsDone >= rings.length) {
        S.score += 500;
        finish(true, 'Parcel delivered!', `Smooth landing at Skyhaven with ${Math.round(S.fuel)}% fuel to spare.`);
      } else finish(false, 'Landed early', `${rings.length - S.ringsDone} ring(s) still out there. Press R to try the route again.`);
    } else {
      S.damage += 55; S.shake = 1; audio.thump();
      if (S.damage >= 100 || S.vy < -26) finish(false, 'Rough arrival', 'Pipit bent a wing on the valley floor. Press R — gentler this time.');
      else { S.y = ground + 46; S.pitch = 0.16; S.speed = Math.max(S.speed, 58); say('⚠ Terrain strike! Damage ' + S.damage + '%', 2.6); audio.warn(); }
    }
  }
  if (Math.abs(S.x) > 5200 || S.z > 5600 || S.z < -2600) { // soft world edge: turn the pilot home
    S.heading += dt * 0.5; say('Edge of the valley — turning back to Skyhaven', 1.8);
  }
  S.y = clamp(S.y, 4, 980);
}

// ---------- rendering ----------
function drawSky(dusk) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (dusk > 0.7) { g.addColorStop(0, '#2c3e70'); g.addColorStop(0.45, '#b45a7d'); g.addColorStop(0.72, '#f2a65a'); g.addColorStop(1, '#f7c873'); }
  else if (dusk > 0.2) { g.addColorStop(0, '#3f74b8'); g.addColorStop(0.55, '#8fc3e8'); g.addColorStop(1, '#f4d9a0'); }
  else { g.addColorStop(0, '#2f6fb4'); g.addColorStop(0.55, '#79b8e6'); g.addColorStop(1, '#cfeaf7'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const sunX = VIEW.width * (0.72 - dusk * 0.3), sunY = VIEW.height * (0.16 + dusk * 0.34);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
  glow.addColorStop(0, 'rgba(255,236,170,.95)'); glow.addColorStop(0.25, 'rgba(255,205,110,.45)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fillStyle = '#fff3c4'; ctx.fill();
}
function drawClouds(project) {
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996, rad = 700 + (i % 9) * 330;
    const x = S.x + Math.cos(a + Math.floor(S.z / 3000)) * rad;
    const z = S.z + Math.sin(a) * rad + 900;
    const y = 520 + (i % 7) * 66;
    const p = project(x, y, z);
    if (!p || p.x < -260 || p.x > VIEW.width + 260) continue;
    const s = clamp(p.scale * 118, 12, 150);
    ctx.fillStyle = 'rgba(255,255,255,.82)';
    for (const [ox, oy, r] of [[-0.8, 0.12, 0.55], [-0.25, -0.16, 0.8], [0.4, -0.05, 0.7], [0.95, 0.16, 0.5]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s, r * s, r * s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,215,235,.5)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + s * 0.2, s * 1.05, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  }
}
function drawRings(project) {
  const rings = mission().rings;
  rings.forEach((r, i) => {
    if (i < S.ringsDone) return;
    const p = project(r[0], r[1], r[2]);
    if (!p) return;
    const active = i === S.ringsDone;
    const radius = clamp(46 * p.scale, 4, 330);
    const pulse = active ? 1 + Math.sin(S.time * 4) * 0.045 : 1;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(S.bank * 0.4);
    ctx.beginPath(); ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = active ? '#ffd166' : 'rgba(220,235,245,.5)';
    ctx.lineWidth = clamp(radius * 0.13, 2, 17); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = active ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.35)';
    ctx.lineWidth = clamp(radius * 0.045, 1, 6); ctx.stroke();
    for (let k = 0; k < 8; k++) { // lit bulbs around the hoop
      const a = (k / 8) * Math.PI * 2 + S.time * (active ? 1.4 : 0.2);
      ctx.beginPath(); ctx.arc(Math.cos(a) * radius * pulse, Math.sin(a) * radius * pulse,
        clamp(radius * 0.07, 1.5, 9), 0, Math.PI * 2);
      ctx.fillStyle = active ? '#fff3c4' : 'rgba(230,242,250,.6)'; ctx.fill();
    }
    ctx.restore();
    if (active && radius > 26) text(ctx, `RING ${i + 1}`, p.x, p.y - radius - 20, 19, '#fff3c4', 'center', '800');
  });
  // beacon column over the active target so it reads from far away
  const t = target();
  const top = project(t[0], t[1] + 340, t[2]), bot = project(t[0], t[1], t[2]);
  if (top && bot) {
    const grad = ctx.createLinearGradient(0, top.y, 0, bot.y);
    grad.addColorStop(0, 'rgba(255,209,102,0)'); grad.addColorStop(1, 'rgba(255,209,102,.4)');
    ctx.fillStyle = grad;
    ctx.fillRect(bot.x - clamp(bot.scale * 9, 2, 26), top.y, clamp(bot.scale * 18, 4, 52), bot.y - top.y);
  }
}
function drawBirds(project) {
  for (let i = 0; i < 7; i++) {
    const x = S.x + Math.sin(S.time * 0.22 + i * 1.7) * 620;
    const z = S.z + 900 + Math.cos(S.time * 0.18 + i) * 420;
    const p = project(x, 300 + Math.sin(S.time + i * 2) * 26, z);
    if (!p) continue;
    const s = clamp(p.scale * 16, 3, 22), flap = Math.sin(S.time * 9 + i * 2.4) * s * 0.55;
    ctx.strokeStyle = 'rgba(30,45,60,.8)'; ctx.lineWidth = Math.max(1.4, s * 0.14);
    ctx.beginPath(); ctx.moveTo(p.x - s, p.y - flap); ctx.quadraticCurveTo(p.x, p.y + s * 0.3, p.x + s, p.y - flap); ctx.stroke();
  }
}

function render() {
  const dusk = mission().dusk;
  drawSky(dusk);
  const shakeX = S.shake ? (Math.random() - 0.5) * 14 * S.shake : 0;
  const shakeY = S.shake ? (Math.random() - 0.5) * 10 * S.shake : 0;
  const camBack = S.camera === 'cockpit' ? 4 : 128;
  const cam = {
    x: S.x - Math.sin(S.heading) * camBack, z: S.z - Math.cos(S.heading) * camBack,
    y: S.y + (S.camera === 'cockpit' ? 7 : 34),
    heading: S.heading, pitch: S.pitch * 0.72 + (S.camera === 'cockpit' ? 0 : 0.045), bank: S.bank,
  };
  const project0 = makeProjector(cam, VIEW);
  const project = (x, y, z) => { const p = project0(x, y, z); if (p) { p.x += shakeX; p.y += shakeY; } return p; };
  drawTerrain(ctx, S, project, dusk);
  drawRunway(ctx, project, S.time);
  drawScenery(ctx, S, project, S.time);
  drawRings(project);
  drawClouds(project);
  drawBirds(project);
  if (S.camera === 'cockpit') drawCockpit(ctx, VIEW.width, VIEW.height, S, S.time);
  else drawChasePlane(ctx, VIEW.width / 2 + shakeX, VIEW.height * 0.66 + shakeY, S.bank, S.pitch, S.time, S.throttle);
  if (S.mode !== 'menu') drawHud(ctx, S, mission(), target());
  if (S.message && S.time < S.messageUntil && S.mode === 'flying') {
    panel(ctx, VIEW.width / 2 - 330, 112, 660, 52, 14);
    text(ctx, S.message, VIEW.width / 2, 139, 23, '#ffffff', 'center', '800');
  }
  if (S.mode === 'menu') drawMenu();
  if (S.mode === 'paused') overlay('Paused', 'Press P to keep flying · R to restart the route');
  if (S.mode === 'done' && S.result) drawResult();
}
function overlay(title, detail) {
  ctx.fillStyle = 'rgba(7,17,30,.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 380, 250, 760, 210, 20);
  text(ctx, title, VIEW.width / 2, 318, 52, '#ffffff', 'center', '900');
  text(ctx, detail, VIEW.width / 2, 382, 23, '#cfe6f2', 'center', '600');
}
function drawMenu() {
  ctx.fillStyle = 'rgba(7,17,30,.34)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 240, 66, 800, 588, 24);
  text(ctx, '✈  SKYHAVEN COURIER', VIEW.width / 2, 128, 56, '#ffffff', 'center', '900');
  text(ctx, 'Thread the golden rings over the river valley, then land the parcel.', VIEW.width / 2, 172, 22, '#cfe6f2', 'center', '600');
  MISSIONS.forEach((m, i) => {
    const y = 226 + i * 74;
    panel(ctx, 330, y - 30, 620, 62, 14);
    text(ctx, m.name, 356, y - 8, 23, PALETTE.glow);
    text(ctx, m.brief, 356, y + 17, 16.5, '#d9eefb', 'left', '500');
  });
  CONTROLS.forEach(([k, v], i) => {
    const x = 356 + (i % 2) * 330, y = 470 + Math.floor(i / 2) * 34;
    text(ctx, k, x, y, 17, '#ffffff'); text(ctx, v, x + 128, y, 16, '#a9d8f2', 'left', '500');
  });
  text(ctx, 'Press 1, 2 or 3 — or click to fly the Valley Post Run', VIEW.width / 2, 622, 21, PALETTE.good, 'center', '800');
}
function drawResult() {
  const r = S.result;
  ctx.fillStyle = 'rgba(7,17,30,.5)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 420, 196, 840, 330, 22);
  text(ctx, r.ok ? '📦 ' + r.title : r.title, VIEW.width / 2, 262, 50, r.ok ? PALETTE.good : PALETTE.warn, 'center', '900');
  text(ctx, r.detail, VIEW.width / 2, 322, 22, '#eaf6ff', 'center', '600');
  text(ctx, `${mission().name}   ·   rings ${S.ringsDone}/${mission().rings.length}   ·   fuel ${Math.round(S.fuel)}%   ·   damage ${S.damage}%`,
    VIEW.width / 2, 372, 21, '#cfe6f2', 'center', '600');
  text(ctx, `SCORE  ${r.score}`, VIEW.width / 2, 428, 40, PALETTE.glow, 'center', '900');
  text(ctx, 'Press 1 / 2 / 3 for a route · R to fly this one again', VIEW.width / 2, 484, 20, '#a9d8f2', 'center', '600');
}

// Deterministic screenshot poses (?shot=1..4): real game state, real renderer.
function applyShot(n) {
  const poses = {
    1: { missionIndex: 0, x: -150, y: 166, z: 470, heading: 0.2, pitch: -0.01, bank: 0.22, speed: 79, throttle: 0.68, ringsDone: 0, score: 0, fuel: 96, timeLeft: 141 },
    2: { missionIndex: 1, x: -730, y: 182, z: 1680, heading: 0.24, pitch: -0.06, bank: -0.52, speed: 88, throttle: 0.74, ringsDone: 2, score: 560, fuel: 78, timeLeft: 118 },
    3: { missionIndex: 2, x: 430, y: 338, z: 1180, heading: 0.72, pitch: 0.03, bank: 0.38, speed: 84, throttle: 0.7, ringsDone: 1, score: 300, fuel: 84, timeLeft: 156, camera: 'cockpit' },
    4: { missionIndex: 0, x: 230, y: 128, z: -720, heading: -0.3, pitch: -0.09, bank: 0.1, speed: 56, throttle: 0.34, ringsDone: 5, score: 1780, fuel: 57, timeLeft: 64 },
  };
  const p = poses[n] || poses[1];
  Object.assign(S, { mode: 'flying', camera: 'chase', time: 12.5, damage: 0, vy: -1.1, result: null }, p);
  S.message = n === 4 ? 'Final approach — ease her onto the strip' : '';
  S.messageUntil = S.time + 99;
}
if (shot) { applyShot(Number(shot)); render(); }
else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
