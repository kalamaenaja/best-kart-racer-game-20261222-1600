// render-world.js — the dense fairground the race happens inside. The static world is
// pre-rendered once per track (mown grass with tufts and flower meadows, asphalt with
// painted corner names, gravel run-off, spectator walkway, a full lap of named fence
// banners, corner arches and marshal posts, grandstands full of individually drawn
// crowd, a named pit lane with crew, barns/warehouses/cabins per theme, tents,
// billboards naming racers and corners, hay bales, tire stacks, trees, pond, trucks,
// bunting strung across the straights). Density lives in the band the camera sees:
// scatter hugs the track so no frame is empty grass. The rubber layer is a second
// persistent canvas the race stamps into — the dark line growing is the game.
import { makeRng, hashSeed } from './random.js';
import { RACERS } from './racers.js';

export const WORLD_MARGIN = 620;

export function worldBounds(geo) {
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const s of geo.samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
  }
  return { minX: minX - WORLD_MARGIN, minY: minY - WORLD_MARGIN, maxX: maxX + WORLD_MARGIN, maxY: maxY + WORLD_MARGIN };
}

function makeLayer(bounds) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(bounds.maxX - bounds.minX);
  c.height = Math.ceil(bounds.maxY - bounds.minY);
  const ctx = c.getContext('2d');
  ctx.translate(-bounds.minX, -bounds.minY);
  return { canvas: c, ctx, bounds };
}

export function renderStaticWorld(track, geo) {
  const bounds = worldBounds(geo);
  const { canvas, ctx } = makeLayer(bounds);
  const rng = makeRng(track.seed ^ hashSeed(track.id));
  const th = track.theme;
  const W = bounds.maxX - bounds.minX, H = bounds.maxY - bounds.minY;

  // grass with mowing stripes + noise patches
  ctx.fillStyle = th.grass;
  ctx.fillRect(bounds.minX, bounds.minY, W, H);
  ctx.save();
  ctx.translate(bounds.minX, bounds.minY);
  for (let x = 0; x < W; x += 150) {
    if ((x / 150) % 2 === 0) continue;
    ctx.fillStyle = th.grassDark;
    ctx.fillRect(x, 0, 150, H);
  }
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(255,255,220,0.05)' : 'rgba(10,60,20,0.07)';
    ctx.beginPath();
    ctx.ellipse(rng.range(0, W), rng.range(0, H), rng.range(14, 70), rng.range(8, 34), rng.range(0, 3), 0, 7);
    ctx.fill();
  }
  // diagonal mow bands crossing the stripes — checkerboard fairground lawn
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.rotate(0.6);
  ctx.fillStyle = 'rgba(255,255,230,0.045)';
  for (let x = -W; x < W; x += 300) ctx.fillRect(x, -H, 150, H * 2);
  ctx.restore();
  // sun-bleached worn patches where the crowd stands every year
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(233,213,150,0.10)' : 'rgba(16,70,26,0.10)';
    ctx.beginPath();
    ctx.ellipse(rng.range(0, W), rng.range(0, H), rng.range(26, 95), rng.range(14, 46), rng.range(0, 3), 0, 7);
    ctx.fill();
  }
  ctx.restore();

  const pathOf = (lat = 0) => {
    ctx.beginPath();
    geo.samples.forEach((s, i) => {
      const x = s.x + s.nx * lat, y = s.y + s.ny * lat;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
  };

  // dirt apron under the asphalt, wider at corners (run-off)
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  pathOf(); ctx.strokeStyle = th.dirt; ctx.lineWidth = track.width + 64; ctx.stroke();
  pathOf(); ctx.strokeStyle = 'rgba(120,84,40,0.35)'; ctx.lineWidth = track.width + 30; ctx.stroke();

  // the shortcut dirt chord, worn pale — the cut everyone can see but few dare
  const { a, b } = geo.shortcutEnds;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = '#d9bc82'; ctx.lineWidth = track.width * 0.72; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = 'rgba(160,120,64,0.5)'; ctx.lineWidth = track.width * 0.5; ctx.stroke();
  // shortcut name painted on the dirt
  ctx.save();
  ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(90,60,20,0.55)';
  ctx.fillText(track.shortcut.name, 0, 10);
  ctx.restore();

  // asphalt
  pathOf(); ctx.strokeStyle = th.asphalt; ctx.lineWidth = track.width; ctx.stroke();
  // asphalt grain
  for (let i = 0; i < 1300; i++) {
    const s = geo.samples[rng.int(0, geo.samples.length - 1)];
    const lat = rng.range(-geo.half, geo.half);
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)';
    ctx.beginPath();
    ctx.ellipse(s.x + s.nx * lat, s.y + s.ny * lat, rng.range(6, 26), rng.range(3, 10), s.angle, 0, 7);
    ctx.fill();
  }
  // pale dust off the line: the track starts dusty everywhere; rubber will darken the fast part
  pathOf(); ctx.strokeStyle = 'rgba(226,214,188,0.20)'; ctx.lineWidth = track.width - 14; ctx.stroke();

  // curbs: alternating blocks both edges
  for (const side of [-1, 1]) {
    const lat = side * (geo.half + 7);
    for (let i = 0; i < geo.samples.length; i += 3) {
      const s = geo.samples[i];
      ctx.save();
      ctx.translate(s.x + s.nx * lat, s.y + s.ny * lat);
      ctx.rotate(s.angle);
      ctx.fillStyle = (Math.floor(i / 3) % 2 === 0) ? th.curbA : th.curbB;
      ctx.fillRect(-13, -8, 26, 16);
      ctx.restore();
    }
  }
  // edge lines
  for (const side of [-1, 1]) {
    pathOf(side * (geo.half - 5));
    ctx.strokeStyle = 'rgba(248,250,252,0.85)'; ctx.lineWidth = 4; ctx.stroke();
  }
  // dashed centre guide, faint — the line you lay will replace it
  ctx.setLineDash([26, 34]);
  pathOf(); ctx.strokeStyle = 'rgba(248,250,252,0.20)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.setLineDash([]);

  // gravel run-off traps outside every named corner, speckled and raked
  for (const corner of track.corners) {
    for (const side of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        const p = geo.pointAt(corner.at + i * 0.0038, side * (geo.half + 52));
        if (!clearOfTrack(geo, p.x, p.y, 26)) continue;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.fillStyle = side > 0 ? '#e3d3a8' : '#dcc794';
        ctx.beginPath(); ctx.ellipse(0, 0, 62, 40, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(146,110,52,0.35)'; ctx.lineWidth = 2.5;
        for (const rr of [46, 32, 18]) { ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.62, 0, 0, 7); ctx.stroke(); }
        for (let sIdx = 0; sIdx < 26; sIdx++) {
          ctx.fillStyle = rng.chance(0.5) ? 'rgba(120,90,40,0.35)' : 'rgba(255,250,230,0.5)';
          ctx.beginPath(); ctx.arc(rng.range(-52, 52), rng.range(-30, 30), rng.range(1.4, 3.2), 0, 7); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  // spectator walkway: a worn tan ring just behind the fences, both sides, all lap
  for (const side of [-1, 1]) {
    ctx.lineCap = 'round';
    for (let i = 0; i < geo.samples.length; i += 2) {
      const s = geo.samples[i], s2 = geo.samples[(i + 2) % geo.samples.length];
      const mx = (s.x + s2.x) / 2 + s.nx * side * (geo.half + 104);
      const my = (s.y + s2.y) / 2 + s.ny * side * (geo.half + 104);
      if (!clearOfTrack(geo, mx, my, 70)) continue;
      ctx.strokeStyle = 'rgba(222,196,140,0.55)'; ctx.lineWidth = 40;
      ctx.beginPath();
      ctx.moveTo(s.x + s.nx * side * (geo.half + 104), s.y + s.ny * side * (geo.half + 104));
      ctx.lineTo(s2.x + s2.nx * side * (geo.half + 104), s2.y + s2.ny * side * (geo.half + 104));
      ctx.stroke();
    }
  }

  // the fence line: posts, two rails and a full lap of named sponsor banners —
  // the world tells you whose line to steal before you reach the corner
  const bannerTexts = [
    'RUBBERLINE CUP', 'THE LINE GRIPS', ...track.corners.map(c => c.name),
    'DUST SKATES', ...RACERS.slice(1).map(r => r.name), track.name,
    'LAY IT · DEFEND IT', track.shortcut.name, 'DRIFT · BOOST · REPEAT',
  ];
  const bannerCols = ['#e63b2e', '#111827', '#0ea5e9', '#f59e0b', '#7b2ff7', '#15803d', '#ec4899'];
  for (const side of [-1, 1]) {
    const lat = side * (geo.half + 38);
    // rails
    for (const railOff of [-9, 9]) {
      ctx.strokeStyle = 'rgba(241,245,249,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i <= geo.samples.length; i += 2) {
        const s = geo.samples[i % geo.samples.length];
        const x = s.x + s.nx * (lat + railOff), y = s.y + s.ny * (lat + railOff);
        if (!clearOfTrack(geo, x, y, 14)) { pen = false; continue; }
        pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        pen = true;
      }
      ctx.stroke();
    }
    // banner panels between posts
    const panelEvery = 0.011;
    for (let f = 0; f < 1; f += panelEvery) {
      const p = geo.pointAt(f + panelEvery / 2, lat);
      if (!clearOfTrack(geo, p.x, p.y, 16)) continue;
      const idx = Math.floor(f / panelEvery) + (side > 0 ? 5 : 0);
      let rot = p.angle;
      while (rot > Math.PI / 2) rot -= Math.PI;
      while (rot < -Math.PI / 2) rot += Math.PI;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-52, -9, 108, 26);
      ctx.fillStyle = bannerCols[idx % bannerCols.length];
      ctx.fillRect(-54, -13, 108, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(-54, -13, 108, 4);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 13.5px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(bannerTexts[idx % bannerTexts.length], 0, 5, 102);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-56, -16, 5, 32); ctx.fillRect(51, -16, 5, 32);
      ctx.restore();
    }
  }

  // start/finish checker band + gantry shadow
  const start = geo.pointAt(0, 0);
  ctx.save();
  ctx.translate(start.x, start.y); ctx.rotate(start.angle);
  const sq = 18;
  for (let r = 0; r < 3; r++) for (let c = 0; c < Math.floor(track.width / sq); c++) {
    ctx.fillStyle = (r + c) % 2 ? '#111827' : '#f8fafc';
    ctx.fillRect(-sq * 1.5 + r * sq, -track.width / 2 + c * sq, sq, sq);
  }
  ctx.restore();

  // direction arrows painted before each corner
  for (const corner of track.corners) {
    for (let i = 0; i < 3; i++) {
      const ap = geo.pointAt(corner.at - 0.016 + i * 0.006, 0);
      ctx.save(); ctx.translate(ap.x, ap.y); ctx.rotate(ap.angle);
      ctx.fillStyle = 'rgba(255,210,63,0.5)';
      ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, -30); ctx.lineTo(-2, 0); ctx.lineTo(-14, 30);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  // RUBBERLINE painted across the start straight
  const banner = geo.pointAt(0.018, 0);
  ctx.save(); ctx.translate(banner.x, banner.y); ctx.rotate(banner.angle);
  ctx.font = '900 44px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(248,250,252,0.34)';
  ctx.fillText('R U B B E R L I N E', 0, 15);
  ctx.restore();
  // painted grid slots with numbers, two columns behind the line
  for (let slot = 0; slot < 8; slot++) {
    const row = Math.floor(slot / 2), col = slot % 2;
    const gp = geo.pointAt(0.995 - row * 0.0105, (col === 0 ? -0.45 : 0.45) * geo.half);
    ctx.save(); ctx.translate(gp.x, gp.y); ctx.rotate(gp.angle);
    ctx.strokeStyle = 'rgba(248,250,252,0.75)'; ctx.lineWidth = 4;
    ctx.strokeRect(-34, -27, 68, 54);
    ctx.fillStyle = 'rgba(248,250,252,0.55)';
    ctx.font = '900 26px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(slot + 1), 0, 9);
    ctx.restore();
  }
  // corner names painted on the asphalt, readable as you approach
  for (const corner of track.corners) {
    const p = geo.pointAt(corner.at, 0);
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(248,250,252,0.30)';
    ctx.fillText(corner.name, 0, 12);
    ctx.restore();
  }
  // overhead arch banner at every corner entry: truss, name, turn number, flags
  track.corners.forEach((corner, ci) => {
    const p = geo.pointAt(corner.at - 0.010, 0);
    const left = geo.pointAt(corner.at - 0.010, geo.half + 30);
    const right = geo.pointAt(corner.at - 0.010, -(geo.half + 30));
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(right.x, right.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(100,116,139,0.85)'; ctx.lineWidth = 3;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const x = left.x + (right.x - left.x) * t, y = left.y + (right.y - left.y) * t;
      ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.lineTo(x, y + 13); ctx.stroke();
    }
    for (const end of [left, right]) {
      ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(end.x, end.y, 13, 0, 7); ctx.fill();
      ctx.fillStyle = th.curbA;
      ctx.beginPath(); ctx.moveTo(end.x, end.y - 12); ctx.lineTo(end.x + 30, end.y - 5);
      ctx.lineTo(end.x, end.y + 3); ctx.closePath(); ctx.fill();
    }
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(-15, -geo.half - 4, 34, track.width + 16);
    ctx.fillStyle = ['#e63b2e', '#0ea5e9', '#f59e0b', '#7b2ff7', '#15803d', '#ec4899'][ci % 6];
    ctx.fillRect(-17, -geo.half - 8, 34, track.width + 16);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.save(); ctx.rotate(Math.PI / 2);
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(`T${ci + 1} · ${corner.name}`, 0, 7, track.width - 6);
    ctx.restore();
    ctx.restore();
  });

  if (track.decor === 'harbor') {
    // the harbor itself along the south edge, boats at anchor
    const wy = bounds.maxY - 330;
    const grad = ctx.createLinearGradient(0, wy, 0, bounds.maxY);
    grad.addColorStop(0, '#38bdf8'); grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bounds.minX, bounds.maxY);
    ctx.lineTo(bounds.minX, wy + 60);
    for (let x = bounds.minX; x <= bounds.maxX; x += 160) {
      ctx.quadraticCurveTo(x + 80, wy + Math.sin(x / 300) * 46, x + 160, wy + 60);
    }
    ctx.lineTo(bounds.maxX, bounds.maxY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = bounds.minX; x <= bounds.maxX; x += 160) {
      const y = wy + 60 + Math.sin((x + 80) / 300) * 30;
      x === bounds.minX ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    // sun sparkle + wavelets across the whole harbor surface
    for (let i = 0; i < 520; i++) {
      const sx = rng.range(bounds.minX + 30, bounds.maxX - 30);
      const sy = rng.range(wy + 84, bounds.maxY - 24);
      ctx.strokeStyle = rng.chance(0.6) ? 'rgba(255,255,255,0.5)' : 'rgba(186,230,253,0.55)';
      ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(sx, sy, rng.range(7, 17), Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    }
    // channel buoys marking the ferry lane, red and green
    for (let i = 0; i < 14; i++) {
      const bx = bounds.minX + 260 + i * ((bounds.maxX - bounds.minX - 520) / 13);
      const by = wy + 150 + Math.sin(i * 1.4) * 26;
      ctx.fillStyle = 'rgba(3,60,100,0.3)';
      ctx.beginPath(); ctx.ellipse(bx + 4, by + 7, 17, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = i % 2 ? '#22c55e' : '#e63b2e';
      ctx.beginPath(); ctx.arc(bx, by, 12, 0, 7); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, 7); ctx.fill();
    }
    for (let i = 0; i < 17; i++) {
      const bx = rng.range(bounds.minX + 200, bounds.maxX - 200);
      const by = rng.range(wy + 130, bounds.maxY - 90);
      drawBoat(ctx, bx, by, rng.range(0, 6.28), rng);
    }
  }
  if (track.decor === 'pine') {
    // creek ribbon wandering the infield
    ctx.strokeStyle = '#38bdf8'; ctx.lineCap = 'round';
    ctx.lineWidth = 54;
    ctx.beginPath();
    let cx = bounds.minX + 200, cy = bounds.minY + 300;
    ctx.moveTo(cx, cy);
    while (cx < bounds.maxX - 200) {
      cx += rng.range(260, 420); cy += rng.range(-190, 260);
      cy = Math.max(bounds.minY + 160, Math.min(bounds.maxY - 160, cy));
      ctx.quadraticCurveTo(cx - 140, cy + rng.range(-90, 90), cx, cy);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 9; ctx.stroke();
    // creek sparkle + pale stones scattered in the shallows
    for (let i = 0; i < 240; i++) {
      const sx = rng.range(bounds.minX + 80, bounds.maxX - 80);
      const sy = rng.range(bounds.minY + 80, bounds.maxY - 80);
      if (!clearOfTrack(geo, sx, sy, 8)) continue;
      ctx.fillStyle = rng.chance(0.55) ? 'rgba(186,230,253,0.5)' : 'rgba(148,163,184,0.55)';
      ctx.beginPath(); ctx.ellipse(sx, sy, rng.range(5, 13), rng.range(3, 7), rng.range(0, 3), 0, 7); ctx.fill();
    }
  }
  drawDecor(ctx, track, geo, rng, bounds);
  return { canvas, bounds };
}

function clearOfTrack(geo, x, y, pad) {
  const near = geo.nearest(x, y);
  return Math.abs(near.lateral) > geo.half + pad && geo.shortcutDist(x, y).d > geo.half * 0.72 + pad * 0.6;
}

function drawDecor(ctx, track, geo, rng, bounds) {
  const th = track.theme;
  const place = (pad, tries = 40) => {
    for (let i = 0; i < tries; i++) {
      const x = rng.range(bounds.minX + 60, bounds.maxX - 60);
      const y = rng.range(bounds.minY + 60, bounds.maxY - 60);
      if (clearOfTrack(geo, x, y, pad)) return { x, y };
    }
    return null;
  };

  // crop fields / meadow plots with row texture, under everything else
  for (let i = 0; i < 16; i++) {
    const spot = place(170, 26);
    if (!spot) continue;
    ctx.save(); ctx.translate(spot.x, spot.y); ctx.rotate(rng.range(0, 6.28));
    const fw = rng.range(300, 520), fh = rng.range(200, 340);
    const fieldCol = rng.pick(['#7fb069', '#a7c957', '#e9d28a', '#6a994e', '#d9ae5f', '#8ec07a']);
    ctx.fillStyle = fieldCol; ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
    ctx.strokeStyle = 'rgba(60,80,30,0.30)'; ctx.lineWidth = 4;
    for (let rx = -fw / 2 + 18; rx < fw / 2; rx += 30) {
      ctx.beginPath(); ctx.moveTo(rx, -fh / 2); ctx.lineTo(rx, fh / 2); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(90,64,32,0.55)'; ctx.lineWidth = 7;
    ctx.strokeRect(-fw / 2, -fh / 2, fw, fh);
    ctx.restore();
  }
  // the track name mowed into the infield grass, huge and pale
  const logo = place(240, 30);
  if (logo) {
    ctx.save(); ctx.translate(logo.x, logo.y); ctx.rotate(rng.range(-0.4, 0.4));
    ctx.font = '900 118px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,240,0.20)';
    ctx.fillText('RUBBERLINE', 0, 0);
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,240,0.16)';
    ctx.fillText(track.name, 0, 62);
    ctx.restore();
  }
  // hedgerows + tree line closing the world edges so the frame never falls off
  for (let x = bounds.minX + 40; x < bounds.maxX - 20; x += 74) {
    drawBush(ctx, x + rng.range(-16, 16), bounds.minY + rng.range(36, 86), rng.range(1.1, 1.9), rng);
    drawBush(ctx, x + rng.range(-16, 16), bounds.maxY - rng.range(36, 86), rng.range(1.1, 1.9), rng);
  }
  for (let y = bounds.minY + 90; y < bounds.maxY - 60; y += 74) {
    drawBush(ctx, bounds.minX + rng.range(36, 86), y + rng.range(-16, 16), rng.range(1.1, 1.9), rng);
    drawBush(ctx, bounds.maxX - rng.range(36, 86), y + rng.range(-16, 16), rng.range(1.1, 1.9), rng);
  }

  // infield pond with ducks
  const pond = place(150);
  if (pond) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.ellipse(pond.x, pond.y, 150, 96, 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath(); ctx.ellipse(pond.x - 30, pond.y - 18, 104, 60, 0.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e7d8ae'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(pond.x, pond.y, 152, 98, 0.4, 0, 7); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const dx = pond.x + rng.range(-90, 90), dy = pond.y + rng.range(-46, 46);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(dx, dy, 11, 7, rng.range(0, 3), 0, 7); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(dx + 10, dy - 3, 4, 0, 7); ctx.fill();
    }
  }

  // grandstands with crowd: main stand at the line, a named stand at every corner
  const standSpots = [
    { frac: 0.985, label: 'MAIN GRANDSTAND', scale: 1.12 },
    ...track.corners.map(c => ({ frac: c.at, label: `${c.name} STAND`, scale: 0.78 })),
  ];
  for (const { frac, label, scale } of standSpots) {
    const dist = geo.half + 150 * scale + 42;
    const p = geo.pointAt(frac, dist);
    const q = geo.pointAt(frac, -dist);
    const spot = clearOfTrack(geo, p.x, p.y, 60 * scale) ? p
      : clearOfTrack(geo, q.x, q.y, 60 * scale) ? q : null;
    if (spot) drawGrandstand(ctx, spot.x, spot.y, spot.angle, rng, label, scale);
  }

  // billboards naming racers, corners and the cup — the world knows who races here
  const boards = [
    ...RACERS.slice(1).map(r => ({ text: r.name, sub: r.blurb.split('.')[0], color: r.kart })),
    { text: 'RUBBERLINE CUP', sub: 'the track remembers', color: '#e63b2e' },
    { text: track.name, sub: 'lay a line worth stealing', color: '#111827' },
    ...track.corners.map(c => ({ text: c.name, sub: 'brake late, grip early', color: '#334155' })),
  ];
  boards.forEach((board, i) => {
    const frac = (i + 0.5) / boards.length;
    const side = i % 2 ? 1 : -1;
    const p = geo.pointAt(frac, side * (geo.half + 86));
    if (!clearOfTrack(geo, p.x, p.y, 18)) return;
    let rot = p.angle + Math.PI / 2 + (side > 0 ? Math.PI : 0);
    while (rot > Math.PI / 2) rot -= Math.PI;
    while (rot < -Math.PI / 2) rot += Math.PI;
    drawBillboard(ctx, p.x, p.y, rot, board);
  });

  // tents / stalls (fair), crates+boats (harbor), pines (pinewood)
  for (let i = 0; i < 96; i++) {
    const spot = place(46);
    if (!spot) continue;
    if (track.decor === 'fair') drawTent(ctx, spot.x, spot.y, rng);
    else if (track.decor === 'harbor') drawCrates(ctx, spot.x, spot.y, rng);
    else drawPine(ctx, spot.x, spot.y, rng.range(0.8, 1.5), rng);
  }
  // trees everywhere the theme allows
  const treeCount = track.decor === 'pine' ? 430 : 330;
  for (let i = 0; i < treeCount; i++) {
    const spot = place(30);
    if (!spot) continue;
    if (track.decor === 'pine') drawPine(ctx, spot.x, spot.y, rng.range(0.7, 1.6), rng);
    else drawTree(ctx, spot.x, spot.y, rng.range(0.7, 1.4), rng);
  }
  // hay bales + tire stacks guarding corner outsides
  for (const corner of track.corners) {
    for (let i = -3; i <= 3; i++) {
      const p = geo.pointAt(corner.at + i * 0.004, geo.half + 34);
      if (i % 2) drawHayBale(ctx, p.x, p.y, rng); else drawTireStack(ctx, p.x, p.y, rng);
      const q = geo.pointAt(corner.at + i * 0.004, -(geo.half + 34));
      if (Math.abs(i) === 3) drawTireStack(ctx, q.x, q.y, rng);
    }
  }
  // parked trucks + trailers in the paddock
  for (let i = 0; i < 14; i++) {
    const spot = place(70);
    if (spot) drawTruck(ctx, spot.x, spot.y, rng.range(0, 6.28), rng.pick(RACERS).kart);
  }
  // buildings with roofs you can read from above: barns+silos (fair), warehouses+
  // container stacks (harbor), log cabins (pine) — named where the world has names
  for (let i = 0; i < 16; i++) {
    const spot = place(130, 30);
    if (spot) drawBuilding(ctx, spot.x, spot.y, rng.range(0, 6.28), track, rng);
  }
  if (track.decor === 'harbor') {
    // dock piers reaching into the water, moored boats in rows, container terminal
    const wy = bounds.maxY - 330;
    for (let i = 0; i < 7; i++) {
      const px = bounds.minX + 320 + i * ((bounds.maxX - bounds.minX - 640) / 6) + rng.range(-60, 60);
      ctx.fillStyle = '#8a6a44'; ctx.fillRect(px - 26, wy + 66, 52, 190);
      ctx.strokeStyle = 'rgba(60,40,18,0.5)'; ctx.lineWidth = 3;
      for (let py = wy + 86; py < wy + 250; py += 26) {
        ctx.beginPath(); ctx.moveTo(px - 26, py); ctx.lineTo(px + 26, py); ctx.stroke();
      }
      drawBoat(ctx, px - 74, wy + 140, Math.PI / 2 + rng.range(-0.16, 0.16), rng);
      drawBoat(ctx, px + 74, wy + 196, Math.PI / 2 + rng.range(-0.16, 0.16), rng);
      drawCrates(ctx, px, wy + 52, rng);
    }
    for (let i = 0; i < 22; i++) {
      const cx = rng.range(bounds.minX + 160, bounds.maxX - 160);
      const cy = rng.range(wy - 90, wy + 30);
      if (!clearOfTrack(geo, cx, cy, 30)) continue;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rng.pick([0, Math.PI / 2]) + rng.range(-0.06, 0.06));
      ctx.fillStyle = rng.pick(['#e63b2e', '#0ea5e9', '#22c55e', '#f59e0b', '#7b2ff7']);
      ctx.fillRect(-52, -17, 104, 34);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2.5;
      for (let rx = -44; rx < 50; rx += 13) { ctx.beginPath(); ctx.moveTo(rx, -17); ctx.lineTo(rx, 17); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(rng.pick(['HARBOR LINE', 'FERRY Co', 'GULL FREIGHT', 'QUAY 9']), 0, 4);
      ctx.restore();
    }
  }
  if (track.decor === 'pine') {
    // rock outcrops, fallen logs, mushroom rings, stump field
    for (let i = 0; i < 90; i++) {
      const spot = place(26, 8);
      if (spot) drawRock(ctx, spot.x, spot.y, rng.range(0.7, 1.7), rng);
    }
    for (let i = 0; i < 46; i++) {
      const spot = place(34, 8);
      if (!spot) continue;
      ctx.save(); ctx.translate(spot.x, spot.y); ctx.rotate(rng.range(0, 6.28));
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-44, -6, 94, 20);
      ctx.fillStyle = '#8a5a33'; roundRectPath(ctx, -48, -11, 96, 22, 10); ctx.fill();
      ctx.fillStyle = '#c9a15e'; ctx.beginPath(); ctx.arc(48, 0, 11, 0, 7); ctx.fill();
      ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(48, 0, 6.5, 0, 7); ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 60; i++) {
      const spot = place(16, 6);
      if (!spot) continue;
      for (let m = 0; m < 7; m++) {
        const a = m / 7 * Math.PI * 2;
        ctx.fillStyle = '#e63b2e';
        ctx.beginPath(); ctx.arc(spot.x + Math.cos(a) * 15, spot.y + Math.sin(a) * 15, 4.6, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(spot.x + Math.cos(a) * 15 - 1.4, spot.y + Math.sin(a) * 15 - 1.4, 1.5, 0, 7); ctx.fill();
      }
    }
  }
  if (track.decor === 'fair') {
    // midway game booths + balloon sellers clustered where the crowd walks
    for (let i = 0; i < 12; i++) {
      const spot = place(64, 16);
      if (!spot) continue;
      ctx.save(); ctx.translate(spot.x, spot.y); ctx.rotate(rng.range(0, 6.28));
      const c = rng.pick(['#e63b2e', '#0ea5e9', '#ec4899', '#f59e0b']);
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-44, -24, 94, 56);
      ctx.fillStyle = '#fff7e0'; ctx.fillRect(-47, -28, 94, 56);
      for (let sIdx = 0; sIdx < 7; sIdx++) {
        ctx.fillStyle = sIdx % 2 ? '#f8fafc' : c;
        ctx.fillRect(-47 + sIdx * 13.4, -36, 13.4, 18);
      }
      ctx.fillStyle = '#111827'; ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(rng.pick(['RING TOSS', 'DARTS', 'DUCK SHOOT', 'HIGH STRIKER', 'BALLOONS', 'HOOPLA']), 0, 8);
      for (let bIdx = 0; bIdx < 6; bIdx++) {
        ctx.fillStyle = rng.pick(['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899']);
        ctx.beginPath(); ctx.arc(-34 + bIdx * 13.6, 20, 5.6, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
  }
  // near-track scatter: the camera hugs the circuit, so density hugs it too —
  // bushes, flower drifts, rocks, grass tufts and extra trees in the visible band
  const bandSpot = (lo, hi) => {
    const frac = rng.next();
    const side = rng.chance(0.5) ? 1 : -1;
    const p = geo.pointAt(frac, side * (geo.half + rng.range(lo, hi)));
    return clearOfTrack(geo, p.x, p.y, Math.min(lo - 6, 60)) ? p : null;
  };
  for (let i = 0; i < 460; i++) {
    const p = bandSpot(86, 380);
    if (p) drawBush(ctx, p.x, p.y, rng.range(0.55, 1.35), rng);
  }
  for (let i = 0; i < 240; i++) {
    const p = bandSpot(64, 340);
    if (!p) continue;
    const cols = ['#fda4af', '#fde68a', '#ffffff', '#c4b5fd', '#fca5a5'];
    for (let fIdx = 0; fIdx < 22; fIdx++) {
      ctx.fillStyle = rng.pick(cols);
      ctx.beginPath();
      ctx.arc(p.x + rng.range(-42, 42), p.y + rng.range(-26, 26), rng.range(2.4, 4.6), 0, 7);
      ctx.fill();
    }
  }
  for (let i = 0; i < 150; i++) {
    const p = bandSpot(70, 330);
    if (p) drawRock(ctx, p.x, p.y, rng.range(0.5, 1.2), rng);
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 3000; i++) {
    const p = bandSpot(52, 420);
    if (!p) continue;
    ctx.strokeStyle = rng.chance(0.5) ? 'rgba(20,90,30,0.5)' : 'rgba(190,230,140,0.45)';
    ctx.lineWidth = 2.2;
    for (let bIdx = -1; bIdx <= 1; bIdx++) {
      ctx.beginPath();
      ctx.moveTo(p.x + bIdx * 3.4, p.y + 4);
      ctx.quadraticCurveTo(p.x + bIdx * 5, p.y - 3, p.x + bIdx * 7, p.y - rng.range(7, 13));
      ctx.stroke();
    }
  }
  for (let i = 0; i < 170; i++) {
    const p = bandSpot(120, 430);
    if (!p) continue;
    if (track.decor === 'pine') drawPine(ctx, p.x, p.y, rng.range(0.75, 1.55), rng);
    else drawTree(ctx, p.x, p.y, rng.range(0.7, 1.35), rng);
  }
  // flower patches + cones
  for (let i = 0; i < 1300; i++) {
    const spot = place(12, 6);
    if (!spot) continue;
    ctx.fillStyle = rng.pick(['#fda4af', '#fde68a', '#ffffff', '#c4b5fd']);
    ctx.beginPath(); ctx.arc(spot.x, spot.y, rng.range(2.5, 5), 0, 7); ctx.fill();
  }
  for (let i = 0; i < 170; i++) {
    const frac = rng.next();
    const p = geo.pointAt(frac, (rng.chance(0.5) ? 1 : -1) * (geo.half + rng.range(16, 30)));
    drawCone(ctx, p.x, p.y);
  }
  // cone rows marking every corner entry, tire stacks guarding the straights
  for (const corner of track.corners) {
    for (let i = 0; i < 6; i++) {
      for (const side of [-1, 1]) {
        const p = geo.pointAt(corner.at - 0.014 + i * 0.0032, side * (geo.half + 20));
        drawCone(ctx, p.x, p.y);
      }
    }
  }
  for (let f = 0.006; f < 1; f += 0.013) {
    const side = Math.floor(f / 0.013) % 2 ? 1 : -1;
    const p = geo.pointAt(f, side * (geo.half + 58));
    if (clearOfTrack(geo, p.x, p.y, 30)) drawTireStack(ctx, p.x, p.y, rng);
  }
  // marshal post at every corner: hut, flag, turn board with the corner's name
  track.corners.forEach((corner, ci) => {
    for (const side of [1, -1]) {
      const p = geo.pointAt(corner.at + 0.004, side * (geo.half + 66));
      if (!clearOfTrack(geo, p.x, p.y, 34)) continue;
      drawMarshalPost(ctx, p.x, p.y, p.angle, ci + 1, corner.name, rng);
      break;
    }
  });
  // bunting strung right across the track on the straights — fairground overhead
  for (const frac of [0.03, 0.16, 0.33, 0.46, 0.63, 0.79, 0.94]) {
    const left = geo.pointAt(frac, geo.half + 54);
    const right = geo.pointAt(frac, -(geo.half + 54));
    if (!clearOfTrack(geo, left.x, left.y, 20) || !clearOfTrack(geo, right.x, right.y, 20)) continue;
    const cols = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#ffd23f'];
    ctx.strokeStyle = 'rgba(30,41,59,0.55)'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.05) {
      const x = left.x + (right.x - left.x) * t;
      const y = left.y + (right.y - left.y) * t + Math.sin(t * Math.PI) * 26;
      t === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 15; i++) {
      const t = (i + 0.5) / 15;
      const x = left.x + (right.x - left.x) * t;
      const y = left.y + (right.y - left.y) * t + Math.sin(t * Math.PI) * 26;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.lineTo(x, y + 24);
      ctx.closePath(); ctx.fill();
    }
    drawFlagPole(ctx, left.x, left.y, rng);
    drawFlagPole(ctx, right.x, right.y, rng);
  }
  // carousel plaza in the infield — the fairground heart (harbor: lighthouse, pine: sawmill)
  const plaza = place(190);
  if (plaza) drawPlaza(ctx, plaza.x, plaza.y, track.decor, rng);
  // market stalls in a row near the start
  for (let i = 0; i < 7; i++) {
    const p = geo.pointAt(0.955 + i * 0.0075, geo.half + 105);
    if (clearOfTrack(geo, p.x, p.y, 24)) drawStall(ctx, p.x, p.y, p.angle, rng);
  }
  // flag poles around the circuit
  for (let i = 0; i < 36; i++) {
    const p = geo.pointAt(i / 36 + 0.01, (i % 2 ? 1 : -1) * (geo.half + 52));
    if (clearOfTrack(geo, p.x, p.y, 10)) drawFlagPole(ctx, p.x, p.y, rng);
  }
  // item-row arches: ITEMS signs over each box row, readable before you arrive
  for (const frac of track.itemRows) {
    const left = geo.pointAt(frac, geo.half + 24);
    const right = geo.pointAt(frac, -(geo.half + 24));
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(right.x, right.y); ctx.stroke();
    const mid = geo.pointAt(frac, 0);
    ctx.save(); ctx.translate(mid.x, mid.y); ctx.rotate(mid.angle);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(-17, -64, 34, 128);
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3; ctx.strokeRect(-17, -64, 34, 128);
    ctx.fillStyle = '#7c2d12'; ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText('? ITEMS ?', 0, 7); ctx.restore();
    ctx.restore();
  }
  // braking boards before each named corner: 100 / 50, the line starts here
  for (const corner of track.corners) {
    for (const [back, label] of [[0.020, '100'], [0.011, '50']]) {
      const p = geo.pointAt(corner.at - back, geo.half + 44);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle + Math.PI / 2);
      ctx.fillStyle = '#111827'; ctx.fillRect(-24, -17, 48, 34);
      ctx.fillStyle = '#ffd23f'; ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, 0, 8);
      ctx.restore();
    }
  }
  // pit lane along the start straight: painted lane, pit wall, eight named garages
  // with crew, spare karts, tire stacks, toolboxes and fuel cans
  for (let f = 0.936; f < 1.072; f += 0.004) {
    const p = geo.pointAt(f % 1, -(geo.half + 74));
    const q = geo.pointAt((f + 0.004) % 1, -(geo.half + 74));
    if (!clearOfTrack(geo, p.x, p.y, 40)) continue;
    ctx.strokeStyle = '#3f444d'; ctx.lineWidth = 52; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(248,250,252,0.75)'; ctx.lineWidth = 3.5;
    const e1 = geo.pointAt(f % 1, -(geo.half + 50)), e2 = geo.pointAt((f + 0.004) % 1, -(geo.half + 50));
    ctx.beginPath(); ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.stroke();
  }
  for (let f = 0.940; f < 1.068; f += 0.0075) { // red/white pit wall blocks
    const p = geo.pointAt(f % 1, -(geo.half + 44));
    if (!clearOfTrack(geo, p.x, p.y, 22)) continue;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = Math.floor(f / 0.0075) % 2 ? '#e63b2e' : '#f8fafc';
    ctx.fillRect(-30, -8, 60, 16);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.strokeRect(-30, -8, 60, 16);
    ctx.restore();
  }
  const pitLabel = geo.pointAt(0.003, -(geo.half + 74));
  if (clearOfTrack(geo, pitLabel.x, pitLabel.y, 40)) {
    ctx.save(); ctx.translate(pitLabel.x, pitLabel.y); ctx.rotate(pitLabel.angle);
    ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(248,250,252,0.8)';
    ctx.fillText('PIT LANE · 60', 0, 10);
    ctx.restore();
  }
  for (let i = 0; i < 8; i++) {
    const racer = RACERS[i];
    const p = geo.pointAt(0.948 + i * 0.0138, -(geo.half + 138));
    if (!clearOfTrack(geo, p.x, p.y, 46)) continue;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-62, -36, 130, 82);
    // garage building: roof, roller door slats, name board
    ctx.fillStyle = '#e8edf3'; ctx.fillRect(-64, -42, 128, 84);
    ctx.fillStyle = racer.kart; ctx.fillRect(-64, -42, 128, 30);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 14.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(racer.name, 0, -21, 120);
    ctx.fillStyle = '#c3ccd8'; ctx.fillRect(-46, -6, 92, 42);
    ctx.strokeStyle = 'rgba(71,85,105,0.6)'; ctx.lineWidth = 2;
    for (let sy = 2; sy < 36; sy += 8) { ctx.beginPath(); ctx.moveTo(-46, sy); ctx.lineTo(46, sy); ctx.stroke(); }
    ctx.fillStyle = '#334155'; ctx.font = '800 10px system-ui, sans-serif';
    ctx.fillText(racer.habit.replace('-', ' ').toUpperCase(), 0, 16);
    ctx.restore();
    // crew in team colours, spare kart, tires, toolbox, fuel cans in front
    const front = geo.pointAt(0.948 + i * 0.0138, -(geo.half + 96));
    for (let cIdx = 0; cIdx < 3; cIdx++) {
      const off = (cIdx - 1) * 34;
      drawCrewFigure(ctx,
        front.x + Math.cos(p.angle) * off, front.y + Math.sin(p.angle) * off,
        racer, rng);
    }
    drawSpareKart(ctx, front.x + Math.cos(p.angle) * 52, front.y + Math.sin(p.angle) * 52, p.angle, racer);
    drawTireStack(ctx, front.x - Math.cos(p.angle) * 54, front.y - Math.sin(p.angle) * 54, rng);
    ctx.save();
    ctx.translate(front.x - Math.cos(p.angle) * 30, front.y - Math.sin(p.angle) * 30);
    ctx.rotate(p.angle);
    ctx.fillStyle = '#e63b2e'; ctx.fillRect(-13, -8, 26, 16);
    ctx.fillStyle = '#7a1408'; ctx.fillRect(-13, -2, 26, 4);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(20, -7, 11, 14); ctx.fillRect(34, -7, 11, 14);
    ctx.restore();
  }
  // standing crowd along the fences — people, not dots, with shadows and signs
  const crowdCols = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#f8fafc', '#7b2ff7', '#14b8a6'];
  for (let i = 0; i < 680; i++) {
    const frac = rng.next();
    const side = rng.chance(0.5) ? 1 : -1;
    const p = geo.pointAt(frac, side * (geo.half + rng.range(50, 96)));
    if (!clearOfTrack(geo, p.x, p.y, 6)) continue;
    const shirt = rng.pick(crowdCols);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 6, 8.5, 5.5, 0, 0, 7); ctx.fill();
    if (rng.chance(0.30)) { // arms up, cheering the line being laid
      ctx.strokeStyle = shirt; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - 5, p.y - 2); ctx.lineTo(p.x - 10, p.y - 13);
      ctx.moveTo(p.x + 5, p.y - 2); ctx.lineTo(p.x + 10, p.y - 13);
      ctx.stroke();
    }
    ctx.fillStyle = shirt;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 6.5, 8.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = rng.pick(['#f2c79b', '#c68642', '#8d5524', '#ffdbac', '#a0663a']);
    ctx.beginPath(); ctx.arc(p.x, p.y - 8.6, 4.7, 0, 7); ctx.fill();
    if (rng.chance(0.45)) { // cap
      ctx.fillStyle = rng.pick(crowdCols);
      ctx.beginPath(); ctx.arc(p.x, p.y - 10, 5.2, Math.PI, 7); ctx.fill();
      ctx.fillRect(p.x - 6.4, p.y - 10.6, 12.8, 2.6);
    }
    if (rng.chance(0.09)) {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(p.x - 16, p.y - 34, 32, 15);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6; ctx.strokeRect(p.x - 16, p.y - 34, 32, 15);
      ctx.fillStyle = '#111827'; ctx.font = '900 9.5px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(rng.pick(['GO!', 'VERA!', 'PIP!', 'DRIFT!', 'LINE!', 'YOU!', 'BRUNO!', 'ROSA!']), p.x, p.y - 23);
    }
    if (rng.chance(0.06)) { // a flag on a stick
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(p.x + 7, p.y); ctx.lineTo(p.x + 7, p.y - 26); ctx.stroke();
      ctx.fillStyle = rng.pick(crowdCols);
      ctx.beginPath(); ctx.moveTo(p.x + 7, p.y - 26); ctx.lineTo(p.x + 25, p.y - 20);
      ctx.lineTo(p.x + 7, p.y - 14); ctx.closePath(); ctx.fill();
    }
  }
  // spectator cars in rows + picnic blankets with umbrellas
  for (let i = 0; i < 36; i++) {
    const spot = place(58);
    if (!spot) continue;
    ctx.save(); ctx.translate(spot.x, spot.y); ctx.rotate(rng.range(0, 6.28));
    const c = rng.pick(['#e63b2e', '#0ea5e9', '#f59e0b', '#f8fafc', '#334155', '#22c55e']);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-34, -16, 72, 38);
    ctx.fillStyle = c; roundRectPath(ctx, -36, -19, 72, 38, 12); ctx.fill();
    ctx.fillStyle = '#bae6fd'; roundRectPath(ctx, -14, -15, 30, 30, 8); ctx.fill();
    ctx.fillStyle = '#111827';
    for (const [wx, wy] of [[-24, -20], [-24, 20], [24, -20], [24, 20]]) {
      ctx.beginPath(); ctx.arc(wx, wy, 7, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  for (let i = 0; i < 48; i++) {
    const spot = place(34);
    if (!spot) continue;
    ctx.save(); ctx.translate(spot.x, spot.y); ctx.rotate(rng.range(0, 6.28));
    const c = rng.pick(['#e63b2e', '#0ea5e9', '#ec4899', '#f59e0b']);
    for (let r = 0; r < 4; r++) for (let col = 0; col < 5; col++) {
      ctx.fillStyle = (r + col) % 2 ? '#f8fafc' : c;
      ctx.fillRect(-30 + col * 12, -22 + r * 11, 12, 11);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(16, 8, 24, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(12, 2, 21, 0, 7); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(12, 2, 21, 0.4, 1.5); ctx.lineTo(12, 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // landmarks: water tower with the track name, windmill turning over the infield
  const tower = place(150);
  if (tower) {
    ctx.save(); ctx.translate(tower.x, tower.y);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(14, 20, 74, 48, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 7;
    for (const [lx, ly] of [[-44, -30], [44, -30], [-44, 38], [44, 38]]) {
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx * 0.55, ly * 0.55); ctx.stroke();
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, 7); ctx.fill();
    ctx.fillStyle = th.curbA;
    ctx.beginPath(); ctx.arc(0, 0, 62, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(track.short.toUpperCase(), 0, 26);
    ctx.font = '800 12px system-ui, sans-serif'; ctx.fillStyle = '#475569';
    ctx.fillText('RUBBERLINE CUP', 0, 44);
    ctx.restore();
  }
  const mill = place(130);
  if (mill) {
    ctx.save(); ctx.translate(mill.x, mill.y);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(10, 14, 58, 40, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.arc(0, 0, 40, -0.4, 1.2); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2 + 0.5);
      ctx.fillStyle = 'rgba(248,250,252,0.95)';
      ctx.fillRect(10, -9, 74, 18);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5; ctx.strokeRect(10, -9, 74, 18);
      ctx.restore();
    }
    ctx.fillStyle = '#7c2d12'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
    ctx.restore();
  }
  // string lights sagging between poles around the circuit
  const bulbCols = ['#ffd23f', '#ff8a2e', '#ec4899', '#7dd3fc'];
  let prevPole = null;
  for (let i = 0; i <= 22; i++) {
    const p = geo.pointAt((i % 22) / 22 + 0.01, (i % 2 ? 1 : -1) * (geo.half + 52));
    if (prevPole && clearOfTrack(geo, p.x, p.y, 4)) {
      ctx.strokeStyle = 'rgba(30,41,59,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let t = 0; t <= 1.001; t += 0.1) {
        const x = prevPole.x + (p.x - prevPole.x) * t;
        const y = prevPole.y + (p.y - prevPole.y) * t + Math.sin(t * Math.PI) * 16;
        t === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let bIdx = 1; bIdx < 8; bIdx++) {
        const t = bIdx / 8;
        const x = prevPole.x + (p.x - prevPole.x) * t;
        const y = prevPole.y + (p.y - prevPole.y) * t + Math.sin(t * Math.PI) * 16;
        ctx.fillStyle = bulbCols[bIdx % bulbCols.length];
        ctx.beginPath(); ctx.arc(x, y + 5, 4, 0, 7); ctx.fill();
      }
    }
    prevPole = p;
  }
  // fences along the start straight
  for (const side of [-1, 1]) {
    ctx.strokeStyle = 'rgba(248,250,252,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let f = 0.94; f <= 1.06; f += 0.004) {
      const p = geo.pointAt(f % 1, side * (geo.half + 40));
      if (f === 0.94) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
}

function drawGrandstand(ctx, x, y, angle, rng, label = 'RUBBERLINE CUP', scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(-172, -52, 352, 140);
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-170, -66, 340, 140);
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.strokeRect(-170, -66, 340, 140);
  // crowd rows: every fan drawn — body, head, hat, arms up, some with signs
  const palette = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#f8fafc', '#7b2ff7', '#111827', '#14b8a6', '#f97316'];
  const skins = ['#f2c79b', '#c68642', '#8d5524', '#ffdbac', '#a0663a'];
  for (let row = 0; row < 7; row++) {
    ctx.fillStyle = row % 2 ? '#94a3b8' : '#aebacd';
    ctx.fillRect(-164, -42 + row * 16.5, 328, 15);
    for (let i = 0; i < 44; i++) {
      const cx = -156 + i * 7.3 + rng.range(-1.6, 1.6);
      if (Math.abs(cx % 82) < 5) continue; // stair aisles stay clear
      const cy = -34 + row * 16.5 + rng.range(-1.8, 1.8);
      const shirt = rng.pick(palette);
      if (rng.chance(0.34)) { // arms in the air
        ctx.strokeStyle = shirt; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 3.4, cy - 1); ctx.lineTo(cx - 6.4, cy - 8.5);
        ctx.moveTo(cx + 3.4, cy - 1); ctx.lineTo(cx + 6.4, cy - 8.5);
        ctx.stroke();
      }
      ctx.fillStyle = shirt;
      ctx.beginPath(); ctx.ellipse(cx, cy, 3.9, 4.6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = rng.pick(skins);
      ctx.beginPath(); ctx.arc(cx, cy - 5.2, 2.9, 0, 7); ctx.fill();
      if (rng.chance(0.42)) { // cap / sun hat
        ctx.fillStyle = rng.pick(palette);
        ctx.beginPath(); ctx.arc(cx, cy - 6.2, 3.4, Math.PI, 7); ctx.fill();
        ctx.fillRect(cx - 4.4, cy - 6.6, 8.8, 1.8);
      }
      if (rng.chance(0.045)) { // hand-painted sign
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(cx - 15, cy - 24, 30, 13);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.4; ctx.strokeRect(cx - 15, cy - 24, 30, 13);
        ctx.fillStyle = '#111827'; ctx.font = '900 8.5px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(rng.pick(['GO!', 'VERA!', 'PIP!', 'LINE!', 'DRIFT!', 'YOU!']), cx, cy - 14.5);
      }
    }
  }
  // stair aisles with railings
  for (const ax of [-82, 0, 82]) {
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(ax - 6, -44, 12, 118);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
    for (let sIdx = 0; sIdx < 7; sIdx++) {
      ctx.beginPath(); ctx.moveTo(ax - 6, -40 + sIdx * 16.5); ctx.lineTo(ax + 6, -40 + sIdx * 16.5); ctx.stroke();
    }
  }
  // front hoarding + roof with stripes, name banner and a row of flags
  ctx.fillStyle = '#111827'; ctx.fillRect(-170, 58, 340, 16);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('· RUBBERLINE CUP · THE TRACK REMEMBERS · RUBBERLINE CUP ·', 0, 70, 332);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#f8fafc' : '#e63b2e';
    ctx.fillRect(-176 + i * 29.4, -92, 29.4, 26);
  }
  ctx.fillStyle = '#b91c1c'; ctx.fillRect(-176, -70, 352, 6);
  ctx.fillStyle = 'rgba(17,24,39,0.82)'; ctx.fillRect(-150, -90, 300, 22);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillText(label, 0, -74, 340);
  for (let i = 0; i < 9; i++) {
    const fx = -152 + i * 38;
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(fx, -92); ctx.lineTo(fx, -116); ctx.stroke();
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath(); ctx.moveTo(fx, -116); ctx.lineTo(fx + 19, -110); ctx.lineTo(fx, -103);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawBillboard(ctx, x, y, angle, board) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(-96, -30, 200, 68);
  ctx.fillStyle = '#f8fafc'; ctx.fillRect(-100, -38, 200, 68);
  ctx.fillStyle = board.color; ctx.fillRect(-100, -38, 200, 16);
  ctx.fillStyle = '#111827'; ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(board.text, 0, 4, 188);
  ctx.fillStyle = '#475569'; ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillText(board.sub, 0, 23, 188);
  ctx.fillStyle = '#78716c'; ctx.fillRect(-70, 30, 9, 26); ctx.fillRect(61, 30, 9, 26);
  ctx.restore();
}

function drawTent(ctx, x, y, rng) {
  const c = rng.pick(['#e63b2e', '#0ea5e9', '#f59e0b', '#ec4899', '#22c55e']);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rng.range(0, 6.28));
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.beginPath(); ctx.ellipse(4, 6, 42, 32, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#f8fafc' : c;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, 40, i * Math.PI / 4, (i + 1) * Math.PI / 4);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#78716c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(20, -28); ctx.lineTo(0, -21); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawCrates(ctx, x, y, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rng.range(0, 6.28));
  for (let i = 0; i < rng.int(3, 7); i++) {
    const cx = rng.range(-38, 38), cy = rng.range(-26, 26), s = rng.range(24, 44);
    ctx.fillStyle = rng.pick(['#b98a52', '#a67c44', '#c9a15e', '#0ea5e9', '#e63b2e']);
    ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3;
    ctx.strokeRect(cx - s / 2, cy - s / 2, s, s);
    ctx.beginPath(); ctx.moveTo(cx - s / 2, cy - s / 2); ctx.lineTo(cx + s / 2, cy + s / 2);
    ctx.moveTo(cx + s / 2, cy - s / 2); ctx.lineTo(cx - s / 2, cy + s / 2); ctx.stroke();
  }
  ctx.restore();
}

function drawTree(ctx, x, y, scale, rng) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(8, 10, 34, 26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7c4a21'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
  const greens = ['#2e7d32', '#388e3c', '#43a047', '#66bb6a'];
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = rng.pick(greens);
    ctx.beginPath();
    ctx.arc(rng.range(-22, 22), rng.range(-22, 22), rng.range(15, 27), 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.arc(-10, -12, 16, 0, 7); ctx.fill();
  ctx.restore();
}

function drawPine(ctx, x, y, scale, rng) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.beginPath(); ctx.ellipse(9, 11, 30, 23, 0, 0, 7); ctx.fill();
  const greens = ['#14532d', '#166534', '#15803d', '#1b7a43'];
  for (let ring = 3; ring >= 0; ring--) {
    ctx.fillStyle = greens[ring];
    const r = 13 + ring * 9;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + ring * 0.4;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#5b3a1e'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill();
  ctx.restore();
}

function drawHayBale(ctx, x, y, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rng.range(0, 6.28));
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(3, 5, 24, 19, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8c766'; ctx.beginPath(); ctx.arc(0, 0, 21, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9a13e'; ctx.lineWidth = 3;
  for (const r of [15, 9, 4]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
  ctx.restore();
}

function drawTireStack(ctx, x, y, rng) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.beginPath(); ctx.ellipse(3, 5, 22, 17, 0, 0, 7); ctx.fill();
  const cols = ['#1f2937', '#e63b2e', '#f8fafc', '#1f2937'];
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(rng.range(-2, 2), rng.range(-2, 2) - i * 2, 19 - i * 1.5, 0, 7); ctx.fill();
  });
  ctx.fillStyle = '#0b0f14'; ctx.beginPath(); ctx.arc(0, -6, 8, 0, 7); ctx.fill();
  ctx.restore();
}

function drawTruck(ctx, x, y, angle, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(-58, -24, 124, 56);
  ctx.fillStyle = '#f1f5f9'; ctx.fillRect(-62, -27, 88, 54);
  ctx.fillStyle = color; ctx.fillRect(-62, -27, 88, 13);
  ctx.fillStyle = color; ctx.fillRect(28, -23, 36, 46);
  ctx.fillStyle = '#bae6fd'; ctx.fillRect(48, -18, 13, 36);
  ctx.fillStyle = '#111827';
  for (const [wx, wy] of [[-44, -29], [-44, 29], [40, -29], [40, 29]]) {
    ctx.beginPath(); ctx.arc(wx, wy, 9, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawCone(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x + 2, y + 3, 9, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f97316';
  ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(x, y, 4.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#f97316';
  ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
}

// The rubber layer: same bounds as the static world, stamped as karts drive.
export function makeRubberLayer(bounds) {
  const layer = makeLayer(bounds);
  return layer;
}


function drawPlaza(ctx, x, y, decor, rng) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.ellipse(8, 12, 128, 104, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e7d8ae';
  ctx.beginPath(); ctx.arc(0, 0, 122, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9b078'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, 112, 0, 7); ctx.stroke();
  if (decor === 'harbor') {
    // lighthouse: red-white rings from above, lamp room centre
    for (let r = 74; r > 18; r -= 18) {
      ctx.fillStyle = (r / 18) % 2 ? '#e63b2e' : '#f8fafc';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('LIGHTHOUSE', 0, 104);
  } else if (decor === 'pine') {
    // sawmill yard: log piles + cabin
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-58, -42, 116, 84);
    ctx.fillStyle = '#6b4423'; ctx.fillRect(-58, -42, 116, 18);
    for (let i = 0; i < 14; i++) {
      const lx = rng.range(-96, 96), ly = rng.range(52, 92);
      ctx.fillStyle = '#c9a15e'; ctx.beginPath(); ctx.arc(lx, ly, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = '#fff7e0'; ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SAWMILL', 0, 6);
  } else {
    // carousel: striped canopy ring, cabins, centre pole
    const cols = ['#e63b2e', '#f8fafc', '#0ea5e9', '#f8fafc', '#f59e0b', '#f8fafc', '#ec4899', '#f8fafc'];
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.arc(0, 0, 96, i * Math.PI / 8, (i + 1) * Math.PI / 8);
      ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      ctx.fillStyle = cols[(i * 3) % cols.length];
      ctx.beginPath(); ctx.arc(Math.cos(a) * 74, Math.sin(a) * 74, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a1408'; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('CAROUSEL', 0, 112);
  }
  ctx.restore();
}

function drawStall(ctx, x, y, angle, rng) {
  const c = rng.pick(['#e63b2e', '#0ea5e9', '#f59e0b', '#ec4899', '#22c55e']);
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-40, -20, 86, 48);
  ctx.fillStyle = '#a67c44'; ctx.fillRect(-42, -24, 84, 46);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f8fafc' : c;
    ctx.fillRect(-42 + i * 14, -30, 14, 20);
  }
  ctx.fillStyle = '#fff7e0'; ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(rng.pick(['POPCORN', 'TAFFY', 'LEMONADE', 'CORN DOGS', 'FUDGE', 'PRETZELS']), 0, 14);
  ctx.restore();
}

function drawFlagPole(ctx, x, y, rng) {
  const c = rng.pick(['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899']);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 5, 12, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30, y + 7); ctx.lineTo(x, y + 15); ctx.closePath(); ctx.fill();
}


function drawBoat(ctx, x, y, angle, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(3,60,100,0.35)';
  ctx.beginPath(); ctx.ellipse(5, 9, 52, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = rng.pick(['#e63b2e', '#0ea5e9', '#f59e0b', '#f8fafc']);
  ctx.beginPath();
  ctx.moveTo(-48, -15); ctx.lineTo(30, -15); ctx.lineTo(54, 0); ctx.lineTo(30, 15); ctx.lineTo(-48, 15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f8fafc'; ctx.fillRect(-30, -10, 34, 20);
  ctx.strokeStyle = '#78716c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, -34); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.moveTo(8, -34); ctx.lineTo(8, -4); ctx.lineTo(30, -4); ctx.closePath(); ctx.fill();
  ctx.restore();
}


function drawBush(ctx, x, y, scale, rng) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(5, 7, 30, 21, 0, 0, 7); ctx.fill();
  const greens = ['#2e7d32', '#388e3c', '#43a047', '#558b2f', '#66bb6a'];
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = rng.pick(greens);
    ctx.beginPath();
    ctx.arc(rng.range(-19, 19), rng.range(-14, 14), rng.range(11, 20), 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath(); ctx.arc(-8, -9, 12, 0, 7); ctx.fill();
  if (rng.chance(0.55)) {
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = rng.pick(['#fda4af', '#fde68a', '#ffffff', '#fca5a5']);
      ctx.beginPath(); ctx.arc(rng.range(-22, 22), rng.range(-16, 16), rng.range(2.2, 3.8), 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function drawRock(ctx, x, y, scale, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rng.range(0, 6.28)); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(4, 6, 24, 16, 0, 0, 7); ctx.fill();
  const pts = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const r = rng.range(14, 24);
    pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.78]);
  }
  ctx.fillStyle = rng.pick(['#9aa3ad', '#8b939e', '#a8b0b8']);
  ctx.beginPath();
  pts.forEach(([px, py], i) => i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(pts[4][0], pts[4][1]); ctx.lineTo(pts[5][0], pts[5][1]);
  ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,70,80,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(2, -4); ctx.lineTo(11, 3); ctx.stroke();
  ctx.restore();
}

// Roof-first buildings per theme, named so the infield reads as a place.
function drawBuilding(ctx, x, y, angle, track, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const w = rng.range(150, 230), h = rng.range(96, 140);
  ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(-w / 2 + 8, -h / 2 + 12, w, h);
  if (track.decor === 'harbor') {
    // warehouse: blue-grey roof, skylight strips, dock doors, name on the roof
    ctx.fillStyle = rng.pick(['#7d8ea3', '#64748b', '#8fa3b8']);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(186,230,253,0.75)';
    for (let sx = -w / 2 + 22; sx < w / 2 - 14; sx += 42) ctx.fillRect(sx, -h / 2 + 14, 24, h - 28);
    ctx.strokeStyle = 'rgba(30,41,59,0.45)'; ctx.lineWidth = 3;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#f8fafc'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(rng.pick(['FERRY FREIGHT', 'GULL & Co', 'QUAYSIDE STORES', 'ANCHOR SUPPLY', 'HARBOR LINE']), 0, 6, w - 18);
  } else if (track.decor === 'pine') {
    // log cabin: shingled roof halves, ridge beam, chimney with smoke puffs
    ctx.fillStyle = '#6b4423'; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-w / 2, -h / 2, w, h / 2);
    ctx.strokeStyle = 'rgba(60,38,18,0.55)'; ctx.lineWidth = 2.5;
    for (let sy = -h / 2 + 13; sy < h / 2; sy += 15) {
      ctx.beginPath(); ctx.moveTo(-w / 2, sy); ctx.lineTo(w / 2, sy); ctx.stroke();
    }
    ctx.fillStyle = '#4a2f18'; ctx.fillRect(-w / 2 - 6, -6, w + 12, 12);
    ctx.fillStyle = '#9aa3ad'; ctx.fillRect(w / 4 - 11, -h / 4 - 11, 22, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(w / 4 + 12 + i * 15, -h / 4 - 14 - i * 9, 8 + i * 3.4, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#fff7e0'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(rng.pick(['OWL HOLLOW LODGE', 'SAWMILL Co', 'PINEWOOD HALL', 'RANGER POST']), 0, h / 2 - 14, w - 16);
  } else {
    // fairground barn: red roof halves, white cross doors, silo beside it
    ctx.fillStyle = '#b91c1c'; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#d63a2e'; ctx.fillRect(-w / 2, -h / 2, w, h / 2);
    ctx.strokeStyle = 'rgba(90,10,10,0.5)'; ctx.lineWidth = 2.5;
    for (let sx = -w / 2 + 20; sx < w / 2; sx += 34) {
      ctx.beginPath(); ctx.moveTo(sx, -h / 2); ctx.lineTo(sx, h / 2); ctx.stroke();
    }
    ctx.fillStyle = '#7a1408'; ctx.fillRect(-w / 2 - 6, -6, w + 12, 12);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(-30, h / 2 - 44, 60, 44);
    ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 5;
    ctx.strokeRect(-30, h / 2 - 44, 60, 44);
    ctx.beginPath();
    ctx.moveTo(-30, h / 2 - 44); ctx.lineTo(30, h / 2);
    ctx.moveTo(30, h / 2 - 44); ctx.lineTo(-30, h / 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(rng.pick(['SUNNYVALE BARN', 'HAYLOFT', 'TRACTOR SHED', 'FAIR OFFICE', 'PRIZE PIGS']), 0, -h / 4 + 6, w - 18);
    // silo
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(w / 2 + 34, 12, 34, 26, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(w / 2 + 30, 0, 31, 0, 7); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(w / 2 + 30, 0, 31, Math.PI, 7); ctx.fill();
    ctx.fillStyle = '#e63b2e'; ctx.beginPath(); ctx.arc(w / 2 + 30, 0, 10, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawCrewFigure(ctx, x, y, racer, rng) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 6, 8.5, 5.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = racer.suit;
  ctx.beginPath(); ctx.ellipse(x, y, 6.8, 8.6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = racer.kart;
  ctx.beginPath(); ctx.ellipse(x, y - 2, 6.8, 4.4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = rng.pick(['#f2c79b', '#c68642', '#8d5524', '#ffdbac']);
  ctx.beginPath(); ctx.arc(x, y - 9, 4.8, 0, 7); ctx.fill();
  ctx.fillStyle = racer.helmet;
  ctx.beginPath(); ctx.arc(x, y - 10.6, 5.4, Math.PI, 7); ctx.fill();
  ctx.fillRect(x - 6.6, y - 11.2, 13.2, 2.6);
}

function drawSpareKart(ctx, x, y, angle, racer) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.beginPath(); ctx.ellipse(3, 5, 30, 19, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#15181d';
  for (const [wx, wy] of [[16, -15], [16, 15], [-16, -16], [-16, 16]]) ctx.fillRect(wx - 7, wy - 5, 14, 10);
  ctx.fillStyle = racer.kart;
  roundRectPath(ctx, -22, -14, 46, 28, 9); ctx.fill();
  ctx.beginPath(); ctx.moveTo(22, -9); ctx.lineTo(36, 0); ctx.lineTo(22, 9); ctx.closePath(); ctx.fill();
  ctx.fillStyle = racer.stripe; ctx.fillRect(2, -3.5, 28, 7);
  ctx.fillStyle = '#1e293b'; roundRectPath(ctx, -14, -9, 18, 18, 5); ctx.fill();
  ctx.fillStyle = racer.helmet; ctx.beginPath(); ctx.arc(-5, 0, 6, 0, 7); ctx.fill();
  ctx.restore();
}

function drawMarshalPost(ctx, x, y, angle, turnNo, cornerName, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-34, -22, 74, 52);
  // hut with striped awning
  ctx.fillStyle = '#f1f5f9'; ctx.fillRect(-36, -26, 72, 52);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f8fafc' : '#f59e0b';
    ctx.fillRect(-36 + i * 12, -26, 12, 16);
  }
  ctx.fillStyle = '#111827'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`T${turnNo}`, 0, 8);
  ctx.font = '800 9.5px system-ui, sans-serif'; ctx.fillStyle = '#475569';
  ctx.fillText(cornerName, 0, 21, 68);
  ctx.restore();
  // marshal with a flag beside the hut
  drawCrewFigure(ctx, x + 48, y + 18, { suit: '#f97316', kart: '#f8fafc', helmet: '#f59e0b' }, rng);
  ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(x + 55, y + 16); ctx.lineTo(x + 55, y - 16); ctx.stroke();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath(); ctx.moveTo(x + 55, y - 16); ctx.lineTo(x + 79, y - 9); ctx.lineTo(x + 55, y - 2);
  ctx.closePath(); ctx.fill();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
