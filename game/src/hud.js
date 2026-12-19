// Flight HUD: altitude / speed / heading tapes, compass, mission card, minimap.
import { PALETTE, RUNWAY } from './config.js';

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PALETTE.panel; ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
}
export function text(ctx, str, x, y, size, color = PALETTE.skyText, align = 'left', weight = '700') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
}
const pad3 = (n) => String(Math.round(((n % 360) + 360) % 360)).padStart(3, '0');

function tape(ctx, x, y, value, step, fmt, label, warn) {
  panel(ctx, x - 46, y - 118, 92, 236, 12);
  text(ctx, label, x, y - 136, 15, warn ? PALETTE.warn : '#a9d8f2', 'center');
  ctx.save(); ctx.beginPath(); ctx.roundRect(x - 46, y - 118, 92, 236, 12); ctx.clip();
  const base = Math.round(value / step) * step;
  for (let i = -4; i <= 4; i++) {
    const v = base + i * step, yy = y - (v - value) * (236 / (step * 8));
    ctx.strokeStyle = 'rgba(190,225,245,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 40, yy); ctx.lineTo(x - 24, yy); ctx.stroke();
    if (Math.abs(yy - y) > 30 && v >= 0) text(ctx, fmt(v), x + 8, yy, 17, '#d9eefb', 'center', '600');
  }
  ctx.restore();
  path2(ctx, [[x - 52, y], [x - 34, y - 13], [x - 34, y + 13]], PALETTE.glow);
  panel(ctx, x - 40, y - 21, 80, 42, 8);
  text(ctx, fmt(value), x, y + 1, 24, warn ? PALETTE.warn : '#ffffff', 'center', '800');
}
function path2(ctx, pts, fill) {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

export function drawHud(ctx, s, mission, target) {
  const W = 1280;
  // heading compass strip, top centre
  panel(ctx, W / 2 - 260, 18, 520, 54, 12);
  const headingDeg = (s.heading * 180) / Math.PI;
  ctx.save(); ctx.beginPath(); ctx.roundRect(W / 2 - 260, 18, 520, 54, 12); ctx.clip();
  for (let d = -60; d <= 60; d += 5) {
    const deg = Math.round((headingDeg + d) / 5) * 5;
    const x = W / 2 + (deg - headingDeg) * 7.4;
    const major = ((deg % 45) + 360) % 45 === 0;
    ctx.strokeStyle = major ? '#ffd166' : 'rgba(190,225,245,.65)'; ctx.lineWidth = major ? 3 : 2;
    ctx.beginPath(); ctx.moveTo(x, 58); ctx.lineTo(x, major ? 38 : 48); ctx.stroke();
    if (major) {
      const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
      text(ctx, names[((deg % 360) + 360) % 360] || pad3(deg), x, 30, 16, '#ffffff', 'center', '800');
    }
  }
  ctx.restore();
  path2(ctx, [[W / 2 - 10, 14], [W / 2 + 10, 14], [W / 2, 30]], PALETTE.glow);
  text(ctx, `HDG ${pad3(headingDeg)}°`, W / 2, 90, 19, '#ffffff', 'center', '800');
  // speed + altitude tapes
  tape(ctx, 86, 330, s.speed * 1.94, 20, (v) => String(Math.max(0, Math.round(v))), 'SPEED kt', s.speed < 46);
  tape(ctx, W - 86, 330, s.y * 3.28, 200, (v) => String(Math.max(0, Math.round(v))), 'ALTITUDE ft', s.y < 70);
  // mission card, top left
  panel(ctx, 22, 18, 330, 118, 14);
  text(ctx, mission.name, 40, 42, 21, '#ffffff');
  text(ctx, `Rings ${s.ringsDone}/${mission.rings.length}   Score ${s.score}`, 40, 72, 19, PALETTE.glow);
  const mins = Math.max(0, Math.floor(s.timeLeft / 60)), secs = Math.max(0, Math.floor(s.timeLeft % 60));
  text(ctx, `Time ${mins}:${String(secs).padStart(2, '0')}   Fuel ${Math.round(s.fuel)}%`, 40, 102,
    19, s.fuel < 25 || s.timeLeft < 25 ? PALETTE.warn : PALETTE.good);
  // target arrow + distance, top right
  panel(ctx, W - 352, 18, 330, 118, 14);
  if (target) {
    const dist = Math.round(Math.hypot(target[0] - s.x, target[2] - s.z));
    const bearing = Math.atan2(target[0] - s.x, target[2] - s.z);
    let rel = bearing - s.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    text(ctx, s.ringsDone < mission.rings.length ? 'NEXT RING' : 'LAND ON THE STRIP', W - 334, 42, 17, '#a9d8f2');
    ctx.save(); ctx.translate(W - 286, 92); ctx.rotate(rel);
    path2(ctx, [[0, -26], [15, 16], [0, 6], [-15, 16]], PALETTE.glow);
    ctx.restore();
    text(ctx, `${dist} m`, W - 238, 84, 30, '#ffffff');
    text(ctx, `target alt ${Math.round(target[1] * 3.28)} ft`, W - 238, 114, 17, '#cfe6f2', 'left', '600');
  }
  // throttle + fuel bars, bottom left; vertical speed, bottom right
  panel(ctx, 22, 636, 300, 66, 12);
  text(ctx, 'THROTTLE', 38, 656, 14, '#a9d8f2');
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(38, 670, 268, 16);
  ctx.fillStyle = PALETTE.glow; ctx.fillRect(38, 670, 268 * s.throttle, 16);
  panel(ctx, W - 322, 636, 300, 66, 12);
  const vs = Math.round(s.vy * 197);
  text(ctx, `VERT SPEED  ${vs >= 0 ? '+' : ''}${vs} ft/min`, W - 306, 656, 16, '#a9d8f2');
  text(ctx, s.boosting ? 'BOOST!' : s.braking ? 'AIR BRAKE' : s.speed < 46 ? '⚠ STALL — nose down, add power' : 'C camera · P pause',
    W - 306, 682, 16, s.speed < 46 ? PALETTE.warn : '#d9eefb', 'left', '600');
  drawMinimap(ctx, s, mission);
}

function drawMinimap(ctx, s, mission) {
  const x = 1086, y = 452, w = 172, h = 164;
  panel(ctx, x, y, w, h, 14);
  text(ctx, 'SKYHAVEN MAP', x + w / 2, y + 18, 13, '#a9d8f2', 'center');
  const map = (wx, wz) => [x + w / 2 + wx * 0.042, y + h - 18 - (wz + 500) * 0.034];
  // river + runway
  ctx.strokeStyle = '#4db6dd'; ctx.lineWidth = 5; ctx.beginPath();
  for (let z = -500; z <= 3600; z += 300) {
    const rx = 620 * Math.sin(z * 0.00055) + 260 * Math.sin(z * 0.0016 + 1.7);
    const [mx, my] = map(rx, z); z === -500 ? ctx.moveTo(mx, my) : ctx.lineTo(mx, my);
  }
  ctx.stroke();
  const [rx0, ry0] = map(RUNWAY.x, -RUNWAY.length / 2), [rx1, ry1] = map(RUNWAY.x, RUNWAY.length / 2);
  ctx.strokeStyle = '#e8f4fa'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(rx0, ry0); ctx.lineTo(rx1, ry1); ctx.stroke();
  mission.rings.forEach((r, i) => {
    const [mx, my] = map(r[0], r[2]);
    ctx.beginPath(); ctx.arc(mx, my, i === s.ringsDone ? 8 : 5, 0, Math.PI * 2);
    ctx.strokeStyle = i < s.ringsDone ? PALETTE.good : i === s.ringsDone ? PALETTE.glow : 'rgba(220,235,245,.55)';
    ctx.lineWidth = 3; ctx.stroke();
  });
  const [px, py] = map(s.x, s.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(s.heading);
  path2(ctx, [[0, -11], [7, 9], [0, 4], [-7, 9]], '#ff6b5e');
  ctx.restore();
}
