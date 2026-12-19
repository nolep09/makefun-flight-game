// The courier plane "Pipit": chase-view airframe and lit cockpit, drawn in canvas paths.
function path(ctx, pts, fill, stroke) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

// Chase view: red-and-cream low-wing monoplane, banking with the flight model.
export function drawChasePlane(ctx, cx, cy, bank, pitch, time, throttle) {
  ctx.save();
  ctx.translate(cx, cy + Math.sin(time * 2.1) * 3); ctx.scale(0.84, 0.84);
  ctx.rotate(bank * 0.92);
  const squash = 1 - Math.abs(pitch) * 0.35;
  ctx.scale(1, squash);
  // soft shadow blob under the airframe (reads as altitude over terrain)
  ctx.beginPath(); ctx.ellipse(0, 96, 150, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,30,20,.22)'; ctx.fill();
  // tailplane + fin
  path(ctx, [[-92, 34], [92, 34], [66, 52], [-66, 52]], '#b7372f', '#7e211c');
  path(ctx, [[-8, 6], [10, 6], [26, -64], [2, -74], [-16, -30]], '#c93b32', '#7e211c');
  path(ctx, [[2, -70], [24, -62], [18, -38], [0, -44]], '#ffd166');
  // main wing with cream tips and navigation lights
  path(ctx, [[-268, 26], [-52, -6], [52, -6], [268, 26], [238, 54], [44, 34], [-44, 34], [-238, 54]],
    '#c93b32', '#7e211c');
  path(ctx, [[-268, 26], [-196, 14], [-188, 44], [-238, 54]], '#f3e5c8');
  path(ctx, [[268, 26], [196, 14], [188, 44], [238, 54]], '#f3e5c8');
  const blink = Math.sin(time * 6) > 0.4;
  ctx.beginPath(); ctx.arc(-262, 34, 7, 0, Math.PI * 2); ctx.fillStyle = '#ff4757'; ctx.fill();
  ctx.beginPath(); ctx.arc(262, 34, 7, 0, Math.PI * 2); ctx.fillStyle = '#2ed573'; ctx.fill();
  if (blink) { ctx.beginPath(); ctx.arc(0, -72, 6, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill(); }
  // fuselage, cream belly stripe, parcel pod
  const body = ctx.createLinearGradient(0, -60, 0, 70);
  body.addColorStop(0, '#e05247'); body.addColorStop(0.55, '#c93b32'); body.addColorStop(1, '#93261f');
  ctx.beginPath(); ctx.ellipse(0, 8, 52, 74, 0, 0, Math.PI * 2); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#7e211c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 44, 38, 34, 0, 0, Math.PI); ctx.fillStyle = '#f3e5c8'; ctx.fill();
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-24, 52, 48, 26);
  ctx.strokeStyle = '#5f3c20'; ctx.strokeRect(-24, 52, 48, 26);
  ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(0, 78); ctx.moveTo(-24, 65); ctx.lineTo(24, 65); ctx.stroke();
  // canopy glass with pilot silhouette and sky glint
  const glass = ctx.createLinearGradient(-30, -58, 34, 6);
  glass.addColorStop(0, '#cdeffd'); glass.addColorStop(0.5, '#5fb6d9'); glass.addColorStop(1, '#2b6f92');
  ctx.beginPath(); ctx.ellipse(0, -26, 34, 40, 0, 0, Math.PI * 2); ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = '#173a4d'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -30, 13, 0, Math.PI * 2); ctx.fillStyle = '#31435c'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -6, 17, 14, 0, 0, Math.PI * 2); ctx.fillStyle = '#31435c'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-13, -46, 9, 18, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
  // spinning prop disc + exhaust puffs scaled by throttle
  ctx.beginPath(); ctx.ellipse(0, -66, 66, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(230,240,248,.30)'; ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,252,.55)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const t = (time * (1.4 + throttle) + i / 3) % 1;
    ctx.beginPath(); ctx.arc((i - 1) * 16, 66 + t * 46, 5 + t * 11, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(245,248,250,${0.34 * (1 - t)})`; ctx.fill();
  }
  ctx.restore();
}

// Cockpit view: glareshield, lit round gauges, yoke and a parcel on the dash.
export function drawCockpit(ctx, w, h, state, time) {
  const top = h * 0.66;
  ctx.save();
  // windscreen pillars
  ctx.fillStyle = '#26313d';
  path(ctx, [[0, h], [0, h * 0.3], [w * 0.1, top], [w * 0.2, h]], '#26313d');
  path(ctx, [[w, h], [w, h * 0.3], [w * 0.9, top], [w * 0.8, h]], '#26313d');
  // instrument panel
  const panel = ctx.createLinearGradient(0, top, 0, h);
  panel.addColorStop(0, '#33414f'); panel.addColorStop(1, '#171f28');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(w * 0.06, h); ctx.lineTo(w * 0.1, top + 26);
  ctx.quadraticCurveTo(w / 2, top - 44, w * 0.9, top + 26);
  ctx.lineTo(w * 0.94, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,240,.35)'; ctx.lineWidth = 2; ctx.stroke();
  const gauge = (x, y, r, frac, label, color) => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0c1622'; ctx.fill();
    ctx.strokeStyle = '#9db8c8'; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
      ctx.lineTo(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94);
      ctx.strokeStyle = '#cfe6f2'; ctx.lineWidth = 2; ctx.stroke();
    }
    const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fillStyle = '#e8f4fa'; ctx.fill();
    ctx.fillStyle = '#cfe6f2'; ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText(label, x, y + r * 0.62);
  };
  const gy = top + 104;
  gauge(w * 0.3, gy, 62, state.speed / 140, 'KNOTS', '#ffd166');
  gauge(w * 0.5, gy - 12, 72, (state.y % 1000) / 1000, 'ALTITUDE', '#7bf1a8');
  gauge(w * 0.7, gy, 62, state.fuel / 100, 'FUEL', state.fuel < 25 ? '#ff8fa3' : '#8ecdf0');
  // artificial horizon ball
  const hx = w * 0.5, hy = top + 196, hr = 40;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-state.bank);
  ctx.fillStyle = '#3d8fc4'; ctx.fillRect(-hr * 1.6, -hr * 1.6 + state.pitch * 90, hr * 3.2, hr * 1.6);
  ctx.fillStyle = '#7a5a38'; ctx.fillRect(-hr * 1.6, state.pitch * 90, hr * 3.2, hr * 1.6);
  ctx.restore();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.strokeStyle = '#9db8c8'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 8, hy); ctx.lineTo(hx, hy + 7);
  ctx.lineTo(hx + 8, hy); ctx.lineTo(hx + 30, hy); ctx.stroke();
  // yoke that tilts with bank, throttle quadrant, warning lamps
  ctx.save(); ctx.translate(w * 0.3, h - 58); ctx.rotate(state.bank * 0.8);
  ctx.strokeStyle = '#10161e'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.arc(0, 0, 58, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 66); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#10161e'; ctx.fillRect(w * 0.655, h - 132, 16, 96);
  ctx.beginPath(); ctx.arc(w * 0.655 + 8, h - 40 - state.throttle * 84, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#c93b32'; ctx.fill(); ctx.strokeStyle = '#f3e5c8'; ctx.lineWidth = 3; ctx.stroke();
  const lamps = [['#7bf1a8', true], ['#ffd166', state.speed < 46], ['#ff8fa3', state.fuel < 25 && Math.sin(time * 7) > 0]];
  lamps.forEach(([color, on], i) => {
    ctx.beginPath(); ctx.arc(w * 0.44 + i * 42, top + 40, 10, 0, Math.PI * 2);
    ctx.fillStyle = on ? color : '#33414f'; ctx.fill();
    ctx.strokeStyle = '#9db8c8'; ctx.lineWidth = 2; ctx.stroke();
  });
  // parcel + route card on the glareshield
  ctx.fillStyle = '#a9743f'; ctx.fillRect(w * 0.76, top - 6, 92, 58);
  ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 3; ctx.strokeRect(w * 0.76, top - 6, 92, 58);
  ctx.beginPath(); ctx.moveTo(w * 0.76 + 46, top - 6); ctx.lineTo(w * 0.76 + 46, top + 52); ctx.stroke();
  ctx.fillStyle = '#f6efdc'; ctx.fillRect(w * 0.15, top + 2, 104, 64);
  ctx.strokeStyle = '#b7a77f'; ctx.strokeRect(w * 0.15, top + 2, 104, 64);
  ctx.strokeStyle = '#c93b32'; ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(w * 0.15 + 12, top + 52); ctx.quadraticCurveTo(w * 0.15 + 46, top + 8, w * 0.15 + 88, top + 30); ctx.stroke();
  ctx.restore();
}
