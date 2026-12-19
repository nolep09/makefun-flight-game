// Procedural Skyhaven valley: heightfield, river, fields, pines and the airstrip.
import { RUNWAY } from './config.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

// Rolling hills that rise into pine ridges, flattened near the strip and the river.
export function groundHeight(x, z) {
  const riverX = 620 * Math.sin(z * 0.00055) + 260 * Math.sin(z * 0.0016 + 1.7);
  const riverDist = Math.abs(x - riverX);
  let h = 26 * Math.sin(x * 0.0016) * Math.cos(z * 0.0013)
        + 18 * Math.sin((x + z) * 0.0027)
        + 10 * Math.sin(x * 0.006 + z * 0.004);
  const ridge = smooth(900, 2400, Math.abs(x)) * 210 + smooth(2600, 4200, z) * 150;
  h += ridge * (0.75 + 0.45 * Math.sin(z * 0.0011 + x * 0.0004));
  h = h * smooth(60, 420, riverDist) - 6 * (1 - smooth(0, 150, riverDist));
  const strip = smooth(240, 760, Math.hypot(x - RUNWAY.x, (z - RUNWAY.z) * 0.55));
  return h * strip;
}
export function riverCenterX(z) { return 620 * Math.sin(z * 0.00055) + 260 * Math.sin(z * 0.0016 + 1.7); }

function groundColor(x, z, h, dusk) {
  const riverDist = Math.abs(x - riverCenterX(z));
  if (riverDist < 58) return dusk > 0.6 ? '#2e6f8e' : '#3d9bc4';
  if (h > 190) return '#8fa3ad';
  if (h > 120) return '#4d7a52';
  const field = Math.floor((x + 4000) / 520) + Math.floor((z + 4000) / 520) * 7;
  const crops = ['#6cab52', '#74b159', '#93b45e', '#639f5f', '#7db562'];
  if (Math.abs(x) < 1500 && z > -700 && z < 3400 && hash(field, 3) > 0.35) return crops[field % crops.length];
  return h > 55 ? '#55854e' : '#6da356';
}

// Project a world point through the chase camera. Returns null behind the camera.
export function makeProjector(cam, view) {
  const sinH = Math.sin(cam.heading), cosH = Math.cos(cam.heading);
  const sinP = Math.sin(cam.pitch), cosP = Math.cos(cam.pitch);
  const sinB = Math.sin(cam.bank * 0.55), cosB = Math.cos(cam.bank * 0.55);
  return (x, y, z) => {
    let dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    const fwd = dx * sinH + dz * cosH;
    const right = dx * cosH - dz * sinH;
    const up0 = dy;
    const fwd2 = fwd * cosP + up0 * sinP;
    const up1 = up0 * cosP - fwd * sinP;
    if (fwd2 < 8) return null;
    let sx = right / fwd2, sy = up1 / fwd2;
    const rx = sx * cosB - sy * sinB, ry = sx * sinB + sy * cosB;
    return {
      x: view.width / 2 + rx * view.fov,
      y: view.height * 0.52 - ry * view.fov,
      depth: fwd2, scale: view.fov / fwd2,
    };
  };
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

// Terrain mesh around the plane, painter-sorted far to near, with distance haze.
export function drawTerrain(ctx, plane, project, dusk) {
  const step = 190, reach = 13;
  const cx = Math.round(plane.x / step), cz = Math.round(plane.z / step);
  const cells = [];
  for (let gz = cz - 4; gz < cz + reach; gz++) {
    for (let gx = cx - reach; gx < cx + reach; gx++) {
      const x = gx * step, z = gz * step;
      const d = Math.hypot(x - plane.x, z - plane.z);
      if (d > 3400) continue;
      cells.push({ x, z, d });
    }
  }
  cells.sort((a, b) => b.d - a.d);
  for (const c of cells) {
    const corners = [[0, 0], [step, 0], [step, step], [0, step]].map(([ox, oz]) => {
      const x = c.x + ox, z = c.z + oz;
      return project(x, groundHeight(x, z), z);
    });
    if (corners.some((p) => !p)) continue;
    const h = groundHeight(c.x + step / 2, c.z + step / 2);
    ctx.globalAlpha = clamp(1.25 - c.d / 3400, 0.25, 1);
    poly(ctx, corners, groundColor(c.x, c.z, h, dusk));
    ctx.strokeStyle = 'rgba(20,50,30,.16)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Pine trees, farmhouses and wind turbines scattered deterministically.
export function drawScenery(ctx, plane, project, time) {
  const items = [];
  const cell = 260;
  const cx = Math.round(plane.x / cell), cz = Math.round(plane.z / cell);
  for (let gz = cz - 3; gz < cz + 11; gz++) for (let gx = cx - 11; gx < cx + 11; gx++) {
    const r = hash(gx, gz);
    if (r < 0.42) continue;
    const x = gx * cell + r * 180, z = gz * cell + hash(gz, gx) * 180;
    if (Math.abs(x - RUNWAY.x) < 130 && Math.abs(z) < 520) continue;
    if (Math.abs(x - riverCenterX(z)) < 130) continue;
    const d = Math.hypot(x - plane.x, z - plane.z);
    if (d > 2800 || d < 150) continue;
    items.push({ x, z, d, r, kind: r > 0.965 ? 'turbine' : r > 0.92 ? 'house' : 'pine' });
  }
  items.sort((a, b) => b.d - a.d);
  for (const it of items) {
    const gy = groundHeight(it.x, it.z);
    const base = project(it.x, gy, it.z);
    if (!base) continue;
    const s = clamp(base.scale, 0.02, 1.35);
    if (it.kind === 'pine') {
      const hgt = (34 + it.r * 26) * s;
      ctx.fillStyle = '#5b4128';
      ctx.fillRect(base.x - 1.6 * s, base.y - hgt * 0.22, 3.2 * s, hgt * 0.22);
      for (let i = 0; i < 3; i++) {
        const w = (30 - i * 7) * s, y0 = base.y - hgt * (0.18 + i * 0.27);
        poly(ctx, [{ x: base.x - w / 2, y: y0 }, { x: base.x + w / 2, y: y0 }, { x: base.x, y: y0 - hgt * 0.42 }],
          i === 2 ? '#2f6b3e' : '#275c36');
      }
    } else if (it.kind === 'house') {
      const w = 54 * s, hgt = 30 * s;
      ctx.fillStyle = '#e8dcc4'; ctx.fillRect(base.x - w / 2, base.y - hgt, w, hgt);
      poly(ctx, [{ x: base.x - w * 0.62, y: base.y - hgt }, { x: base.x + w * 0.62, y: base.y - hgt },
                 { x: base.x, y: base.y - hgt * 1.75 }], '#a44a3a');
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(base.x - w * 0.28, base.y - hgt * 0.62, w * 0.16, hgt * 0.3);
      ctx.fillRect(base.x + w * 0.14, base.y - hgt * 0.62, w * 0.16, hgt * 0.3);
    } else {
      const hgt = 120 * s;
      ctx.strokeStyle = '#eef4f8'; ctx.lineWidth = Math.max(1, 4 * s);
      ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(base.x, base.y - hgt); ctx.stroke();
      const a = time * 1.6 + it.r * 9;
      ctx.lineWidth = Math.max(1, 3 * s);
      for (let i = 0; i < 3; i++) {
        const ang = a + (i * Math.PI * 2) / 3;
        ctx.beginPath(); ctx.moveTo(base.x, base.y - hgt);
        ctx.lineTo(base.x + Math.cos(ang) * 46 * s, base.y - hgt + Math.sin(ang) * 46 * s); ctx.stroke();
      }
    }
  }
}

// Skyhaven strip: asphalt, threshold bars, centreline, edge lights, hangar and tower.
export function drawRunway(ctx, project, time) {
  const L = RUNWAY.length / 2, W = RUNWAY.width / 2;
  const corners = [[-W, -L], [W, -L], [W, L], [-W, L]].map(([x, z]) => project(x, 1.5, z));
  if (corners.some((p) => !p)) return;
  poly(ctx, corners, '#39424e');
  const inner = [[-W + 3, -L + 4], [W - 3, -L + 4], [W - 3, L - 4], [-W + 3, L - 4]]
    .map(([x, z]) => project(x, 2, z));
  if (!inner.some((p) => !p)) poly(ctx, inner, '#454f5c');
  ctx.fillStyle = '#f4f7fa';
  for (let z = -L + 40; z < L - 30; z += 74) {
    const a = project(-2.2, 2.6, z), b = project(2.2, 2.6, z), c = project(2.2, 2.6, z + 36), d = project(-2.2, 2.6, z + 36);
    if (a && b && c && d) poly(ctx, [a, b, c, d], '#f4f7fa');
  }
  for (const end of [-L + 16, L - 16]) for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    const a = project(i * 6 - 2, 2.6, end - 13), b = project(i * 6 + 2, 2.6, end - 13);
    const c = project(i * 6 + 2, 2.6, end + 13), d = project(i * 6 - 2, 2.6, end + 13);
    if (a && b && c && d) poly(ctx, [a, b, c, d], '#ffffff');
  }
  const blink = Math.sin(time * 4) > 0;
  for (let z = -L; z <= L; z += 62) for (const side of [-W - 5, W + 5]) {
    const p = project(side, 4, z);
    if (!p) continue;
    ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.scale * 2.4, 1, 5), 0, Math.PI * 2);
    ctx.fillStyle = blink ? '#ffd166' : '#fff3c4'; ctx.fill();
  }
  const hangar = project(-150, 0, -120), hangarTop = project(-150, 52, -120);
  if (hangar && hangarTop) {
    const w = 150 * hangar.scale, hgt = hangar.y - hangarTop.y;
    ctx.fillStyle = '#7d8a96'; ctx.fillRect(hangar.x - w / 2, hangar.y - hgt, w, hgt);
    ctx.beginPath(); ctx.arc(hangar.x, hangar.y - hgt, w / 2, Math.PI, 0);
    ctx.fillStyle = '#93a5b3'; ctx.fill();
    ctx.fillStyle = '#2c3947'; ctx.fillRect(hangar.x - w * 0.34, hangar.y - hgt * 0.92, w * 0.68, hgt * 0.92);
  }
  const tower = project(150, 0, 60), cab = project(150, 88, 60);
  if (tower && cab) {
    const w = 26 * tower.scale;
    ctx.fillStyle = '#d8dee4'; ctx.fillRect(tower.x - w / 2, cab.y, w, tower.y - cab.y);
    ctx.fillStyle = '#22455e'; ctx.fillRect(cab.x - w * 1.15, cab.y - 22 * tower.scale, w * 2.3, 24 * tower.scale);
    ctx.fillStyle = '#bfe8ff'; ctx.fillRect(cab.x - w * 1.0, cab.y - 19 * tower.scale, w * 2.0, 13 * tower.scale);
  }
}
export { clamp };
