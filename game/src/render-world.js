// render-world.js — the dense fairground the race happens inside. The static world is
// pre-rendered once per track (grass stripes, asphalt with painted corner names,
// curbs, grandstands full of crowd, tents, billboards naming racers and corners,
// hay bales, tire stacks, trees, pond, trucks, bunting). The rubber layer is a
// second persistent canvas the race stamps into — the dark line growing is the game.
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
  for (let i = 0; i < 900; i++) {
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
    for (let i = 0; i < 9; i++) {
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

  // grandstands with crowd, near the start and two corners
  const standSpots = [0.985, track.corners[1].at, track.corners[4].at];
  for (const frac of standSpots) {
    const p = geo.pointAt(frac, geo.half + 165);
    const q = geo.pointAt(frac, -(geo.half + 165));
    const spot = clearOfTrack(geo, p.x, p.y, 40) ? p : q;
    drawGrandstand(ctx, spot.x, spot.y, spot.angle, rng);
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
  for (let i = 0; i < 76; i++) {
    const spot = place(46);
    if (!spot) continue;
    if (track.decor === 'fair') drawTent(ctx, spot.x, spot.y, rng);
    else if (track.decor === 'harbor') drawCrates(ctx, spot.x, spot.y, rng);
    else drawPine(ctx, spot.x, spot.y, rng.range(0.8, 1.5), rng);
  }
  // trees everywhere the theme allows
  const treeCount = track.decor === 'pine' ? 330 : 240;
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
  for (let i = 0; i < 10; i++) {
    const spot = place(70);
    if (spot) drawTruck(ctx, spot.x, spot.y, rng.range(0, 6.28), rng.pick(RACERS).kart);
  }
  // flower patches + cones
  for (let i = 0; i < 900; i++) {
    const spot = place(12, 6);
    if (!spot) continue;
    ctx.fillStyle = rng.pick(['#fda4af', '#fde68a', '#ffffff', '#c4b5fd']);
    ctx.beginPath(); ctx.arc(spot.x, spot.y, rng.range(2.5, 5), 0, 7); ctx.fill();
  }
  for (let i = 0; i < 80; i++) {
    const frac = rng.next();
    const p = geo.pointAt(frac, (rng.chance(0.5) ? 1 : -1) * (geo.half + rng.range(16, 30)));
    drawCone(ctx, p.x, p.y);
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
  for (let i = 0; i < 22; i++) {
    const p = geo.pointAt(i / 22 + 0.01, (i % 2 ? 1 : -1) * (geo.half + 52));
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
  // pit lane along the start straight: spare karts, crew, stacked tires, toolboxes
  for (let i = 0; i < 6; i++) {
    const p = geo.pointAt(0.962 + i * 0.0085, -(geo.half + 92));
    if (!clearOfTrack(geo, p.x, p.y, 20)) continue;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(-52, -30, 108, 64);
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-54, -32, 108, 64);
    ctx.fillStyle = RACERS[i + 1].kart; ctx.fillRect(-54, -32, 108, 12);
    ctx.fillStyle = '#111827'; ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(RACERS[i + 1].name, 0, -22);
    ctx.restore();
    drawTireStack(ctx, p.x + 44, p.y + 30, rng);
  }
  // standing crowd along the fences — people, not dots, with shadows and signs
  const crowdCols = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#f8fafc', '#7b2ff7'];
  for (let i = 0; i < 340; i++) {
    const frac = rng.next();
    const side = rng.chance(0.5) ? 1 : -1;
    const p = geo.pointAt(frac, side * (geo.half + rng.range(46, 78)));
    if (!clearOfTrack(geo, p.x, p.y, 6)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 5, 8, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = rng.pick(crowdCols);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 6.5, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = rng.pick(['#f2c79b', '#c68642', '#8d5524', '#ffdbac']);
    ctx.beginPath(); ctx.arc(p.x, p.y - 8, 4.6, 0, 7); ctx.fill();
    if (rng.chance(0.10)) {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(p.x - 13, p.y - 30, 26, 13);
      ctx.fillStyle = '#111827'; ctx.font = '900 9px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(rng.pick(['GO!', 'VERA!', 'PIP!', 'DRIFT!', 'LINE!']), p.x, p.y - 20);
    }
  }
  // spectator cars in rows + picnic blankets with umbrellas
  for (let i = 0; i < 26; i++) {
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
  for (let i = 0; i < 34; i++) {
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

function drawGrandstand(ctx, x, y, angle, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-168, -58, 344, 128);
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-170, -66, 340, 126);
  ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-170, -66, 340, 20);
  // crowd rows
  const palette = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#f8fafc', '#7b2ff7', '#111827'];
  for (let row = 0; row < 5; row++) {
    ctx.fillStyle = row % 2 ? '#94a3b8' : '#aebacd';
    ctx.fillRect(-164, -40 + row * 20, 328, 18);
    for (let i = 0; i < 76; i++) {
      const cx = -158 + i * 7.4 + rng.range(-1.5, 1.5);
      const cy = -31 + row * 20 + rng.range(-2, 2);
      ctx.fillStyle = rng.pick(palette);
      ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, 7); ctx.fill();
      ctx.fillStyle = rng.pick(['#f2c79b', '#c68642', '#8d5524', '#ffdbac']);
      ctx.beginPath(); ctx.arc(cx, cy - 4.4, 2.6, 0, 7); ctx.fill();
    }
  }
  // roof + banner
  ctx.fillStyle = '#e63b2e'; ctx.fillRect(-176, -84, 352, 22);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('RUBBERLINE CUP', 0, -68);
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


function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
