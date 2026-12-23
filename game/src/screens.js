// screens.js — title, track choice, results podium and cup ledger. Every screen
// names the racers and tracks (scale drawn, never multiplied), states the law of
// the world in one line, and keeps the next decision priced and visible.
import { roundRect, shade, drawDriverGear } from './render-karts.js';
import { RACERS, PLACE_WORDS, WIN_QUOTES } from './racers.js';
import { TRACKS } from './tracks.js';
import { fmtTime, wrapText } from './hud.js';

export function skyBackdrop(ctx, W, H, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#7ec8f7'); grad.addColorStop(0.55, '#bfe7ff'); grad.addColorStop(1, '#e8f7d8');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // sun + drifting clouds
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(W - 130, 96, 46, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,210,63,0.35)';
  ctx.beginPath(); ctx.arc(W - 130, 96, 66, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + time * (9 + i * 2.4)) % (W + 320)) - 160;
    const cy = 52 + (i % 3) * 54;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-36, 8, 24], [12, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, 7); ctx.fill();
    }
  }
  // balloons and birds crossing the bright sky
  const balloonCols = ['#e63b2e', '#0ea5e9', '#f59e0b', '#ec4899', '#22c55e'];
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 397 + time * (13 + i * 4)) % (W + 240)) - 120;
    const by = 120 + (i % 3) * 74 + Math.sin(time * 0.7 + i * 2) * 9;
    ctx.save(); ctx.translate(bx, by);
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      ctx.fillStyle = sIdx % 2 ? '#f8fafc' : balloonCols[i];
      ctx.beginPath(); ctx.ellipse(0, 0, 27 - Math.abs(sIdx - 2.5) * 5.6, 33, 0, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(60,40,20,0.7)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-10, 28); ctx.lineTo(-6, 44); ctx.moveTo(10, 28); ctx.lineTo(6, 44); ctx.stroke();
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-9, 44, 18, 12);
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(30,41,59,0.7)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const bx = ((time * (42 + i * 6) + i * 271) % (W + 200)) - 100;
    const by = 84 + (i % 4) * 46 + Math.sin(time * 2 + i) * 8;
    const flap = Math.sin(time * 9 + i * 1.3) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 5, bx + 11, by + flap);
    ctx.stroke();
  }
  // rolling fairground hills + bunting
  ctx.fillStyle = '#57a639';
  ctx.beginPath(); ctx.ellipse(W * 0.18, H + 130, W * 0.55, 240, 0, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#4c9331';
  ctx.beginPath(); ctx.ellipse(W * 0.85, H + 150, W * 0.55, 260, 0, Math.PI, 7); ctx.fill();
  // fairground skyline on the hills: tents, stalls, trees, a grandstand strip
  for (let i = 0; i < 26; i++) {
    const tx = 26 + i * (W - 52) / 25;
    const ty = H - 24 - Math.sin(i / 25 * Math.PI) * 20 - (i % 3) * 6;
    if (i % 3 === 0) { // striped tent
      const c = balloonCols[i % balloonCols.length];
      for (let sIdx = 0; sIdx < 6; sIdx++) {
        ctx.fillStyle = sIdx % 2 ? '#f8fafc' : c;
        ctx.beginPath(); ctx.moveTo(tx, ty - 40);
        ctx.lineTo(tx - 30 + sIdx * 10, ty); ctx.lineTo(tx - 20 + sIdx * 10, ty);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.moveTo(tx, ty - 54); ctx.lineTo(tx + 15, ty - 48); ctx.lineTo(tx, ty - 41);
      ctx.closePath(); ctx.fill();
    } else if (i % 3 === 1) { // tree
      ctx.fillStyle = '#7c4a21'; ctx.fillRect(tx - 3, ty - 16, 6, 16);
      ctx.fillStyle = i % 2 ? '#2e7d32' : '#388e3c';
      for (const [dx, dy, r] of [[0, -34, 21], [-15, -22, 15], [15, -22, 15]]) {
        ctx.beginPath(); ctx.arc(tx + dx, ty + dy, r, 0, 7); ctx.fill();
      }
    } else { // stall with awning
      ctx.fillStyle = '#a67c44'; ctx.fillRect(tx - 24, ty - 24, 48, 24);
      for (let sIdx = 0; sIdx < 5; sIdx++) {
        ctx.fillStyle = sIdx % 2 ? '#f8fafc' : balloonCols[(i + sIdx) % balloonCols.length];
        ctx.fillRect(tx - 26 + sIdx * 10.4, ty - 34, 10.4, 12);
      }
    }
  }
  drawBunting(ctx, 0, 26, W, 90, time);
  // ferris wheel turning behind the fairground skyline
  const fx = W - 190, fy = 300, fr = 150;
  ctx.save();
  ctx.strokeStyle = 'rgba(30,64,175,0.4)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx - 70, fy + 190); ctx.moveTo(fx, fy); ctx.lineTo(fx + 70, fy + 190); ctx.stroke();
  ctx.strokeStyle = 'rgba(30,64,175,0.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(fx, fy, fr * 0.62, 0, 7); ctx.stroke();
  const cabCols = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#7b2ff7'];
  for (let i = 0; i < 12; i++) {
    const a = time * 0.07 + i * Math.PI / 6;
    const x = fx + Math.cos(a) * fr, y = fy + Math.sin(a) * fr;
    ctx.strokeStyle = 'rgba(30,64,175,0.4)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = cabCols[i % cabCols.length];
    ctx.beginPath(); ctx.roundRect(x - 13, y - 4, 26, 20, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(x - 9, y, 18, 7);
  }
  ctx.fillStyle = '#1e40af';
  ctx.beginPath(); ctx.arc(fx, fy, 12, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawBunting(ctx, x0, y0, x1, sag, time) {
  const cols = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#ffd23f'];
  ctx.strokeStyle = 'rgba(30,41,59,0.55)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let t = 0; t <= 1.001; t += 0.04) {
    const x = x0 + (x1 - x0) * t;
    const y = y0 + Math.sin(t * Math.PI) * sag;
    t === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let i = 0; i < 26; i++) {
    const t = (i + 0.5) / 26;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + Math.sin(t * Math.PI) * sag;
    const sway = Math.sin(time * 2.2 + i) * 3;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.lineTo(x + sway, y + 30);
    ctx.closePath(); ctx.fill();
  }
}

export function drawTitle(ctx, W, H, time, sel, racerSel = 0) {
  skyBackdrop(ctx, W, H, time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7a1408';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.fillText('RUBBERLINE', W / 2 + 4, 168 + 5);
  ctx.fillStyle = '#e63b2e';
  ctx.fillText('RUBBERLINE', W / 2, 168);
  // soft backing so balloons/bunting never fight the tagline text
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, W / 2 - 430, 182, 860, 104, 16); ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('THE TRACK REMEMBERS', W / 2, 212);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('Every lap lays rubber. The dark line grips, the pale dust skates —', W / 2, 248);
  ctx.fillText('and Vera Vane is waiting to steal the line you lay.', W / 2, 276);

  // parade of the eight racers in the clear strip under the cup button —
  // never across the tagline or the track cards
  RACERS.forEach((r, i) => {
    const px2 = ((time * 95 + i * 190) % (W + 360)) - 180;
    const py2 = 619 + Math.sin(px2 / 210 + i) * 3;
    drawMiniKart(ctx, px2, py2, r, i === 0, null, 0.72);
  });
  // track cards
  const cards = TRACKS.map((track, i) => {
    const cw = 360, ch = 196, x = W / 2 - cw * 1.5 - 24 + i * (cw + 24), y = 312;
    return { track, x, y, w: cw, h: ch };
  });
  cards.forEach((card, i) => {
    const active = sel === i;
    ctx.fillStyle = active ? '#ffffff' : 'rgba(255,255,255,0.82)';
    roundRect(ctx, card.x, card.y, card.w, card.h, 16); ctx.fill();
    ctx.strokeStyle = active ? '#e63b2e' : 'rgba(15,23,42,0.25)';
    ctx.lineWidth = active ? 5 : 2;
    roundRect(ctx, card.x, card.y, card.w, card.h, 16); ctx.stroke();
    drawTrackPreview(ctx, card.track, card.x + 18, card.y + 14, card.w - 36, 104);
    ctx.fillStyle = '#111827'; ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(card.track.name, card.x + card.w / 2, card.y + 148, card.w - 20);
    ctx.fillStyle = '#475569'; ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`${card.track.laps} laps · shortcut: ${card.track.shortcut.name}`, card.x + card.w / 2, card.y + 174);
  });

  // cup button
  const bw = 620, bh = 58, bx = W / 2 - bw / 2, by = 540;
  ctx.fillStyle = sel === 3 ? '#b91c1c' : '#e63b2e';
  roundRect(ctx, bx, by, bw, bh, 14); ctx.fill();
  if (sel === 3) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; roundRect(ctx, bx, by, bw, bh, 14); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; ctx.font = '900 25px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('🏆  RACE THE FULL CUP — ALL THREE TRACKS', W / 2, by + 38);

  // racer roster strip: eight named rivals, drawn
  ctx.fillStyle = 'rgba(8,12,20,0.80)';
  roundRect(ctx, 60, H - 128, W - 120, 104, 14); ctx.fill();
  RACERS.forEach((r, i) => {
    const cx = 60 + (W - 120) / 8 * (i + 0.5);
    drawMiniKart(ctx, cx, H - 92, r, i === racerSel);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 13.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`#${r.number} ${r.name}`, cx, H - 52, (W - 120) / 8 - 8);
    ctx.fillStyle = '#94a3b8'; ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(r.style, cx, H - 36, (W - 120) / 8 - 8);
  });
  ctx.fillStyle = '#1e293b'; ctx.font = '700 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('← → track · [ ] choose your racer · ENTER race · WASD/arrows or mouse · SHIFT drift · SPACE item', W / 2, H - 140);
  const roster = RACERS.map((r, i) => ({ x: 60 + (W - 120) / 8 * i, y: H - 128, w: (W - 120) / 8, h: 104 }));
  return { cards, cupButton: { x: bx, y: by, w: bw, h: bh }, roster };
}

export function drawMiniKart(ctx, x, y, racer, isPlayer, state = null, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const build = racer.build || [1, 1];
  ctx.scale(build[0], build[1]);
  if (isPlayer) {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = '#15181d';
  for (const [wx, wy] of [[13, -14], [13, 14], [-13, -15], [-13, 15]]) ctx.fillRect(wx - 6, wy - 4, 12, 8);
  ctx.fillStyle = racer.kart;
  roundRect(ctx, -18, -13, 38, 26, 8); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, -8); ctx.lineTo(29, 0); ctx.lineTo(18, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = racer.stripe; ctx.fillRect(4, -3, 22, 6);
  ctx.fillStyle = shade(racer.kart, -40);
  roundRect(ctx, -24, -16, 7, 32, 3); ctx.fill();
  // nose number roundel
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(13, 0, 6.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#111827'; ctx.font = '900 8.5px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(racer.number ?? ''), 13, 3);
  ctx.fillStyle = racer.suit;
  ctx.beginPath(); ctx.ellipse(-3, 0, 8.5, 9.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = racer.helmet;
  ctx.beginPath(); ctx.arc(-2, 0, 8, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  ctx.beginPath(); ctx.ellipse(3, 0, 3.4, 5.6, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(1, 0); ctx.scale(0.78, 0.78);
  drawDriverGear(ctx, racer, 3.1);
  ctx.restore();
  if (state && (state.damage > 0.15 || state.dirt > 0.15)) {
    ctx.strokeStyle = 'rgba(20,20,24,0.7)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    const n = Math.min(5, 1 + Math.floor((state.damage || 0) * 5));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + (racer.number || 0);
      const sx = Math.cos(a) * 13, sy = Math.sin(a) * 8;
      ctx.beginPath(); ctx.moveTo(sx - 5, sy - 2); ctx.lineTo(sx + 4, sy + 3); ctx.stroke();
    }
    if (state.dirt > 0.15) {
      ctx.fillStyle = 'rgba(120,88,48,0.55)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-14 + (i % 3) * 11, -8 + Math.floor(i / 3) * 16, 2.6, 0, 7);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawTrackPreview(ctx, track, x, y, w, h) {
  // mini spline preview from control points
  const pts = track.points;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  pts.forEach(([px, py]) => { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); });
  const scale = Math.min(w / (maxX - minX), h / (maxY - minY)) * 0.92;
  const ox = x + w / 2 - (minX + maxX) / 2 * scale;
  const oy = y + h / 2 - (minY + maxY) / 2 * scale;
  ctx.fillStyle = track.theme.grass;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  // mow stripes, trees, tents and crowd dots inside the preview loop
  ctx.save();
  roundRect(ctx, x, y, w, h, 10); ctx.clip();
  ctx.fillStyle = track.theme.grassDark;
  for (let sx = x; sx < x + w; sx += 36) if (((sx - x) / 36) % 2 === 0) ctx.fillRect(sx, y, 18, h);
  let seedN = track.seed;
  const rnd = () => { seedN = (seedN * 1103515245 + 12345) % 2147483648; return seedN / 2147483648; };
  for (let i = 0; i < 46; i++) {
    const tx = x + 12 + rnd() * (w - 24), ty = y + 10 + rnd() * (h - 20);
    ctx.fillStyle = track.decor === 'pine' ? '#14532d' : '#2e7d32';
    ctx.beginPath(); ctx.arc(tx, ty, 4 + rnd() * 5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(tx - 2, ty - 2, 2.6, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const tx = x + 18 + rnd() * (w - 36), ty = y + 14 + rnd() * (h - 28);
    ctx.fillStyle = ['#e63b2e', '#0ea5e9', '#f59e0b', '#ec4899'][i % 4];
    ctx.beginPath(); ctx.moveTo(tx, ty - 8); ctx.lineTo(tx - 8, ty + 6); ctx.lineTo(tx + 8, ty + 6);
    ctx.closePath(); ctx.fill();
  }
  if (track.decor === 'harbor') {
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(x, y + h - 20, w, 20);
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 5; i++) {
      const bx = x + 26 + i * (w - 52) / 4;
      ctx.beginPath(); ctx.moveTo(bx, y + h - 17); ctx.lineTo(bx - 6, y + h - 5); ctx.lineTo(bx + 8, y + h - 5);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  ctx.beginPath();
  pts.forEach(([px, py], i) => i === 0 ? ctx.moveTo(ox + px * scale, oy + py * scale) : ctx.lineTo(ox + px * scale, oy + py * scale));
  ctx.closePath();
  ctx.strokeStyle = track.theme.asphalt; ctx.lineWidth = 18; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(20,16,24,0.85)'; ctx.lineWidth = 6; ctx.stroke();
  // the shortcut, dashed gold across the loop, and named-corner dots
  const scA = pts[Math.floor(track.shortcut.from * pts.length) % pts.length];
  const scB = pts[Math.floor(track.shortcut.to * pts.length) % pts.length];
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.moveTo(ox + scA[0] * scale, oy + scA[1] * scale);
  ctx.lineTo(ox + scB[0] * scale, oy + scB[1] * scale); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  for (const c of track.corners) {
    const cp = pts[Math.floor(c.at * pts.length) % pts.length];
    ctx.beginPath(); ctx.arc(ox + cp[0] * scale, oy + cp[1] * scale, 3.4, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  const [sx, sy] = pts[0];
  ctx.fillRect(ox + sx * scale - 5, oy + sy * scale - 5, 10, 10);
  ctx.fillStyle = '#111827';
  ctx.fillRect(ox + sx * scale - 5, oy + sy * scale - 5, 5, 5);
  ctx.fillRect(ox + sx * scale, oy + sy * scale, 5, 5);
}

export function drawResults(ctx, W, H, time, race, cup, isFinal) {
  skyBackdrop(ctx, W, H, time);
  ctx.textAlign = 'center';
  const p = race.player;
  const headline = p.place === 1 ? 'YOU WIN — THE LINE HELD' : `${PLACE_WORDS[p.place - 1].toUpperCase()} — ${race.results[0].kart.racer.name} TAKES IT`;
  // backing pill: bunting, balloons and the ferris wheel stay behind the words
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  roundRect(ctx, W / 2 - 575, 84, 1150, 104, 18); ctx.fill();
  ctx.fillStyle = '#7a1408'; ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(headline, W / 2 + 3, 138 + 3);
  ctx.fillStyle = '#e63b2e';
  ctx.fillText(headline, W / 2, 138);
  const darkCells = [...race.rubber.cells.values()].filter(c => c.amount > 0.3).length;
  const margin = race.results.length > 1 ? Math.abs(race.results[0].time - race.results[1].time) : 0;
  ctx.fillStyle = '#1e293b'; ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`${race.track.name} · ${race.laps} laps · the track now remembers ${darkCells} dark cells of rubber · ${margin < 1.2 ? `photo finish, ${margin.toFixed(2)}s at the line` : `winning margin ${margin.toFixed(1)}s`}`, W / 2, 172, W - 120);
  // packed side grandstands + falling confetti: the finish happens in a crowd
  drawSideStand(ctx, 26, 226, 178, 218, 'MAIN STAND', time);
  drawSideStand(ctx, W - 204, 452, 178, 196, 'RUBBERLINE CUP', time + 3);
  drawConfettiFall(ctx, W, H, time);

  // flag poles flanking the podium + a crowd row behind the blocks
  for (const fx of [238]) {
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx, 448); ctx.lineTo(fx, 196); ctx.stroke();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#111827' : '#f8fafc';
      ctx.fillRect(fx + 3 + c * 12, 196 + r * 12 + Math.sin(time * 6 + c * 0.8) * 2.6, 12, 12);
    }
    ctx.fillStyle = '#e63b2e';
    ctx.beginPath(); ctx.moveTo(fx, 262); ctx.lineTo(fx + 52, 274); ctx.lineTo(fx, 288);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.moveTo(fx, 300); ctx.lineTo(fx + 44, 311); ctx.lineTo(fx, 324);
    ctx.closePath(); ctx.fill();
  }
  const crowdPalette = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#7b2ff7'];
  for (let i = 0; i < 34; i++) {
    const cx = 262 + i * 22.6;
    const cy = 424 - (i % 2) * 8;
    ctx.fillStyle = crowdPalette[i % crowdPalette.length];
    ctx.beginPath(); ctx.ellipse(cx, cy + 10, 9.5, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = ['#f2c79b', '#c68642', '#8d5524', '#ffdbac'][i % 4];
    ctx.beginPath(); ctx.arc(cx, cy, 6.4, 0, 7); ctx.fill();
  }
  // podium: top three drawn big
  const podium = [race.results[1], race.results[0], race.results[2]].filter(Boolean);
  const heights = [84, 116, 72];
  podium.forEach((res, i) => {
    const cx = W / 2 + (i - 1) * 250;
    const baseY = 434, ph = heights[i], top = baseY - ph;
    ctx.fillStyle = ['#c0c8d4', '#ffd23f', '#e0a370'][i];
    roundRect(ctx, cx - 105, top, 210, ph, 10); ctx.fill();
    // checkered stripe + style on the block face: no empty slab
    for (let c = 0; c < 14; c++) {
      ctx.fillStyle = c % 2 ? '#111827' : '#f8fafc';
      ctx.fillRect(cx - 105 + c * 15, top + 2, 15, 11);
    }
    ctx.fillStyle = '#111827'; ctx.font = '900 40px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(res.place), cx, top + ph / 2 + 15);
    ctx.fillStyle = 'rgba(17,24,39,0.72)'; ctx.font = '900 12px system-ui, sans-serif';
    ctx.fillText(res.kart.racer.style, cx, baseY - 9);
    // crew flanking the kart on the block, arms up, in team colours
    for (const side of [-1, 1]) {
      const fx = cx + side * 84, fy = top - 2;
      ctx.strokeStyle = side < 0 ? res.kart.racer.kart : res.kart.racer.stripe;
      ctx.lineWidth = 5; ctx.lineCap = 'round';
      const wave = Math.sin(time * 6 + i * 2 + side) * 3;
      ctx.beginPath();
      ctx.moveTo(fx - 6, fy - 22); ctx.lineTo(fx - 13, fy - 40 + wave);
      ctx.moveTo(fx + 6, fy - 22); ctx.lineTo(fx + 13, fy - 40 - wave);
      ctx.stroke();
      ctx.fillStyle = side < 0 ? res.kart.racer.kart : res.kart.racer.stripe;
      ctx.beginPath(); ctx.ellipse(fx, fy - 14, 9, 13, 0, 0, 7); ctx.fill();
      ctx.fillStyle = ['#f2c79b', '#c68642', '#8d5524'][i];
      ctx.beginPath(); ctx.arc(fx, fy - 33, 7, 0, 7); ctx.fill();
    }
    if (i === 1) { // the trophy on the winner's block face, clear of kart/crew
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.moveTo(cx + 58, top + 30); ctx.lineTo(cx + 86, top + 30);
      ctx.lineTo(cx + 79, top + 56); ctx.lineTo(cx + 65, top + 56); ctx.closePath(); ctx.fill();
      ctx.fillRect(cx + 69, top + 56, 6, 12); ctx.fillRect(cx + 60, top + 68, 24, 6);
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx + 56, top + 38, 8, Math.PI * 0.4, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 88, top + 38, 8, -Math.PI * 0.5, Math.PI * 0.6); ctx.stroke();
    }
    // kart big and sitting ON the block, name clear above it
    drawMiniKart(ctx, cx, top - 40, res.kart.racer, res.kart === p, res.kart, 2.25);
    ctx.fillStyle = '#111827'; ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(`#${res.kart.racer.number} ${res.kart.racer.name}`, cx, top - 90);
    ctx.fillStyle = '#334155'; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(fmtTime(res.time), cx, baseY + 24);
  });

  ctx.font = 'italic 700 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  const quote = `“${WIN_QUOTES[race.results[0].kart.racer.id]}” — ${race.results[0].kart.racer.name}`;
  const quoteW = ctx.measureText(quote).width + 40;
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  roundRect(ctx, W / 2 - quoteW / 2, 182, quoteW, 28, 14); ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillText(quote, W / 2, 202);
  drawRubberMap(ctx, race, W - 252, 196, 196, 196);
  // full ledger
  const lx = W / 2 - 430, ly = 472, lw = 860;
  ctx.fillStyle = 'rgba(8,12,20,0.86)';
  roundRect(ctx, lx, ly, lw, 44 + race.results.length * 27, 14); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('PLACE', lx + 26, ly + 27);
  ctx.fillText('RACER', lx + 110, ly + 27);
  ctx.fillText('TIME', lx + 330, ly + 27);
  ctx.fillText('BEST LAP', lx + 452, ly + 27);
  ctx.fillText('TIRES LEFT', lx + 566, ly + 27);
  ctx.fillText('PITS', lx + 668, ly + 27);
  ctx.fillText('POINTS', lx + 724, ly + 27);
  if (cup) ctx.fillText('CUP', lx + 800, ly + 27);
  race.results.forEach((res, i) => {
    const y = ly + 58 + i * 27;
    if (res.kart === p) { ctx.fillStyle = 'rgba(255,210,63,0.18)'; roundRect(ctx, lx + 12, y - 21, lw - 24, 27, 6); ctx.fill(); }
    ctx.fillStyle = res.kart.racer.kart;
    roundRect(ctx, lx + 26, y - 16, 18, 18, 4); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(PLACE_WORDS[res.place - 1], lx + 54, y);
    const racerLabel = `#${res.kart.racer.number} ${res.kart.racer.name}`;
    ctx.fillText(racerLabel, lx + 110, y, 208);
    const racerW = ctx.measureText(racerLabel).width;
    // style rides on the same baseline, clear of the next row's name
    ctx.fillStyle = '#94a3b8'; ctx.font = '700 10.5px system-ui, sans-serif';
    ctx.fillText(res.kart.racer.style, lx + 120 + racerW, y, 320 - 120 - racerW);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(fmtTime(res.time), lx + 330, y);
    const fastest = Math.min(...race.results.map(r2 => r2.bestLap));
    ctx.fillText(fmtTime(res.bestLap) + (res.bestLap === fastest ? ' ◆' : ''), lx + 452, y);
    // tires left as drawn pips — who skated home, who paid for fresh rubber
    const left = Math.max(0, Math.round((1 - (res.kart.wear || 0)) * 5));
    for (let pi = 0; pi < 5; pi++) {
      ctx.fillStyle = pi < left ? '#4ade80' : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(lx + 572 + pi * 13, y - 6, 4.4, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(String(res.kart.pits || 0), lx + 678, y);
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(`+${res.points}`, lx + 724, y);
    if (cup) {
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(cup.points[res.kart.racer.id] || 0), lx + 800, y);
    }
  });

  // foreground crowd along the bottom corners, arms and signs up
  drawForegroundCrowd(ctx, W, H, time);
  ctx.textAlign = 'center';
  // the race story, named: who stole, blocked, cut, pitted and fought
  const st = race.stats || {};
  const pitted = race.results.filter(r2 => r2.kart.pits > 0).map(r2 => r2.kart.racer.name.split(' ')[0]);
  const story = [
    st.lineStolen ? `VERA stole your line ${st.lineStolen === 1 ? 'once' : st.lineStolen + ' times'}` : null,
    st.blocks ? `BRUNO blocked ${st.blocks === 1 ? 'once' : st.blocks + ' times'}` : null,
    st.cuts ? `PIP cut the dirt ${st.cuts === 1 ? 'once' : st.cuts + ' times'}` : null,
    pitted.length ? `pitted for fresh rubber: ${pitted.join(', ')}` : 'nobody pitted — everyone skated',
    st.overtakes ? `you passed ${st.overtakes} kart${st.overtakes === 1 ? '' : 's'}` : null,
    st.spins ? `${st.spins} spin${st.spins === 1 ? '' : 's'}` : null,
  ].filter(Boolean).join(' · ');
  ctx.fillStyle = 'rgba(8,12,20,0.86)';
  const storyW = Math.min(W - 260, 40 + story.length * 8.6);
  roundRect(ctx, W / 2 - storyW / 2, ly + 38 + race.results.length * 27 + 8, storyW, 30, 9); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.font = '800 15.5px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(story, W / 2, ly + 38 + race.results.length * 27 + 28, storyW - 24);
  ctx.fillStyle = '#1e293b'; ctx.font = '800 17px system-ui, sans-serif';
  const next = isFinal ? 'ENTER — back to the fairground' : cup ? `ENTER — next: ${TRACKS[cup.raceIndex + 1]?.name || ''}` : 'ENTER — race again · ESC — title';
  ctx.fillText(next, W / 2, H - 8);
}

// A packed grandstand block for the results screen: rows of drawn fans under a
// striped roof, so the podium sits inside a crowd instead of empty sky.
function drawSideStand(ctx, x, y, w, h, label, time) {
  const palette = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#f8fafc', '#7b2ff7', '#14b8a6'];
  const skins = ['#f2c79b', '#c68642', '#8d5524', '#ffdbac'];
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x + 6, y + 10, w, h);
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#f8fafc' : '#e63b2e';
    ctx.fillRect(x - 5 + i * (w + 10) / 7, y - 24, (w + 10) / 7, 24);
  }
  ctx.fillStyle = 'rgba(17,24,39,0.85)'; ctx.fillRect(x + 8, y - 22, w - 16, 20);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y - 8, w - 22);
  let n = 0;
  for (let row = 0; row < 8; row++) {
    ctx.fillStyle = row % 2 ? '#94a3b8' : '#aebacd';
    ctx.fillRect(x + 5, y + 8 + row * (h - 40) / 8, w - 10, (h - 40) / 8 - 3);
    for (let i = 0; i < 13; i++) {
      n++;
      const cx = x + 16 + i * (w - 32) / 12 + Math.sin(n * 12.9898) * 2.2;
      const cy = y + 20 + row * (h - 40) / 8 + Math.cos(n * 78.233) * 1.8;
      const shirt = palette[n % palette.length];
      if (n % 3 === 0) {
        ctx.strokeStyle = shirt; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        const wave = Math.sin(time * 5 + n) * 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy - 1); ctx.lineTo(cx - 8, cy - 10 + wave);
        ctx.moveTo(cx + 4, cy - 1); ctx.lineTo(cx + 8, cy - 10 - wave);
        ctx.stroke();
      }
      ctx.fillStyle = shirt;
      ctx.beginPath(); ctx.ellipse(cx, cy, 4.6, 5.6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = skins[n % skins.length];
      ctx.beginPath(); ctx.arc(cx, cy - 6.6, 3.5, 0, 7); ctx.fill();
      if (n % 17 === 0) {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(cx - 15, cy - 25, 30, 13);
        ctx.fillStyle = '#111827'; ctx.font = '900 8.5px system-ui, sans-serif';
        ctx.fillText(['GO!', 'LINE!', 'VERA!', 'YOU!'][n % 4], cx, cy - 15.5);
      }
    }
  }
  ctx.fillStyle = '#111827'; ctx.fillRect(x, y + h - 24, w, 24);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 11.5px system-ui, sans-serif';
  ctx.fillText('THE TRACK REMEMBERS', x + w / 2, y + h - 8, w - 14);
}

function drawConfettiFall(ctx, W, H, time) {
  const cols = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#ffd23f', '#7b2ff7'];
  for (let i = 0; i < 150; i++) {
    const seedX = (i * 197.3) % W;
    const fall = (i * 89.7 + time * (34 + (i % 5) * 9)) % (H + 40);
    const x = seedX + Math.sin(time * 2.4 + i * 1.7) * 16;
    ctx.save(); ctx.translate(x, fall - 20); ctx.rotate(time * (1.6 + (i % 4) * 0.5) + i);
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(-4.5, -2.4, 9, 4.8);
    ctx.restore();
  }
}

function drawForegroundCrowd(ctx, W, H, time) {
  const palette = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#7b2ff7'];
  const skins = ['#f2c79b', '#c68642', '#8d5524', '#ffdbac'];
  for (const [startX, count] of [[8, 9], [W - 196, 9]]) {
    for (let i = 0; i < count; i++) {
      const cx = startX + i * 23 + Math.sin(i * 9.1 + startX) * 3;
      const cy = H - 16 - (i % 3) * 13;
      const shirt = palette[(i + (startX > 100 ? 3 : 0)) % palette.length];
      ctx.strokeStyle = shirt; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      const wave = Math.sin(time * 6 + i * 1.4) * 4;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 8); ctx.lineTo(cx - 14, cy - 16 + wave);
      ctx.moveTo(cx + 7, cy + 8); ctx.lineTo(cx + 14, cy - 16 - wave);
      ctx.stroke();
      ctx.fillStyle = shirt;
      ctx.beginPath(); ctx.ellipse(cx, cy + 16, 11, 15, 0, 0, 7); ctx.fill();
      ctx.fillStyle = skins[i % skins.length];
      ctx.beginPath(); ctx.arc(cx, cy, 7.6, 0, 7); ctx.fill();
      ctx.fillStyle = palette[(i + 2) % palette.length];
      ctx.beginPath(); ctx.arc(cx, cy - 2.6, 8.2, Math.PI, 7); ctx.fill();
    }
  }
}

export function drawCupChampion(ctx, W, H, time, cup) {
  skyBackdrop(ctx, W, H, time);
  const sorted = [...RACERS].sort((a, b) => (cup.points[b.id] || 0) - (cup.points[a.id] || 0));
  const champ = sorted[0];
  ctx.textAlign = 'center';
  ctx.font = '90px system-ui, sans-serif';
  ctx.fillText('🏆', W / 2, 170);
  ctx.fillStyle = '#7a1408'; ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(champ.id === 'you' ? 'RUBBERLINE CHAMPION — YOU' : `${champ.name} TAKES THE CUP`, W / 2 + 3, 248 + 3);
  ctx.fillStyle = '#e63b2e';
  ctx.fillText(champ.id === 'you' ? 'RUBBERLINE CHAMPION — YOU' : `${champ.name} TAKES THE CUP`, W / 2, 248);
  ctx.fillStyle = '#1e293b'; ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(champ.id === 'you'
    ? 'Three tracks remember your line. Vera is already studying it.'
    : `${champ.blurb} The cup goes home with ${champ.full}.`, W / 2, 288);
  drawMiniKart(ctx, W / 2, 356, champ, champ.id === 'you');
  const lx = W / 2 - 340, ly = 420, lw = 680;
  ctx.fillStyle = 'rgba(8,12,20,0.86)';
  roundRect(ctx, lx, ly, lw, 36 + sorted.length * 32, 14); ctx.fill();
  sorted.forEach((r, i) => {
    const y = ly + 52 + i * 32;
    if (r.id === 'you') { ctx.fillStyle = 'rgba(255,210,63,0.18)'; roundRect(ctx, lx + 12, y - 22, lw - 24, 29, 6); ctx.fill(); }
    ctx.fillStyle = r.kart; roundRect(ctx, lx + 28, y - 17, 18, 18, 4); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 18px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${PLACE_WORDS[i]}  #${r.number} ${r.name} — ${r.style}`, lx + 58, y, 430);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffd23f'; ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(`${cup.points[r.id] || 0} pts`, lx + lw - 28, y);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#1e293b'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('ENTER — back to the fairground', W / 2, ly + 36 + sorted.length * 32 + 40);
}

export function drawPause(ctx, W, H, race) {
  ctx.fillStyle = 'rgba(8,12,20,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('PAUSED', W / 2, H / 2 - 70);
  ctx.font = '700 20px system-ui, sans-serif'; ctx.fillStyle = '#e2e8f0';
  const lines = [
    'Drive: WASD / arrows, or hold the mouse and point',
    'Drift: hold SHIFT while steering — release for the boost',
    'Item: SPACE. The dark rubber grips; the pale dust skates.',
    'Vera steals your line. Bruno parks on it. Pip takes the cut.',
    'Tires wear as you slide: pit lane by the garages sells fresh rubber for about 4.6s.',
    '',
    'P / ESC resume · R restart race · Q quit to title',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, H / 2 - 18 + i * 32));
}


// The track as the race left it: pale ribbon, dark where rubber was laid.
export function drawRubberMap(ctx, race, mx, my, mw, mh) {
  ctx.fillStyle = 'rgba(8,12,20,0.86)';
  roundRect(ctx, mx, my, mw, mh + 30, 14); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 14px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('THE LINE YOU LEFT', mx + 14, my + 22);
  const geo = race.geo;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const s of geo.samples) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y); }
  const scale = Math.min((mw - 24) / (maxX - minX), (mh - 14) / (maxY - minY));
  const ox = mx + mw / 2 - (minX + maxX) / 2 * scale;
  const oy = my + 30 + mh / 2 - (minY + maxY) / 2 * scale;
  const px = (x) => ox + x * scale, py = (y) => oy + y * scale;
  ctx.beginPath();
  geo.samples.forEach((s, i) => i === 0 ? ctx.moveTo(px(s.x), py(s.y)) : ctx.lineTo(px(s.x), py(s.y)));
  ctx.closePath();
  ctx.strokeStyle = 'rgba(226,232,240,0.45)'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px(geo.shortcutEnds.a.x), py(geo.shortcutEnds.a.y));
  ctx.lineTo(px(geo.shortcutEnds.b.x), py(geo.shortcutEnds.b.y));
  ctx.strokeStyle = 'rgba(217,188,130,0.85)'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = 'rgba(8,6,14,0.95)';
  for (const [key, c] of race.rubber.cells) {
    if (c.amount < 0.16) continue;
    const [cx, cy] = key.split(',').map(Number);
    ctx.fillRect(px(cx * 26) - 2.8, py(cy * 26) - 2.8, 5.6, 5.6);
  }
  for (const k of race.karts) {
    ctx.fillStyle = k.racer.kart;
    ctx.beginPath(); ctx.arc(px(k.x), py(k.y), 4.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0b0f14'; ctx.lineWidth = 1.4; ctx.stroke();
  }
}


export function drawCupStandings(ctx, W, H, time, cup) {
  skyBackdrop(ctx, W, H, time);
  const sorted = [...RACERS].sort((a, b) => (cup.points[b.id] || 0) - (cup.points[a.id] || 0));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7a1408'; ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillText('CUP STANDINGS', W / 2 + 3, 133);
  ctx.fillStyle = '#e63b2e';
  ctx.fillText('CUP STANDINGS', W / 2, 130);
  ctx.fillStyle = '#1e293b'; ctx.font = '800 21px system-ui, sans-serif';
  const next = TRACKS[cup.raceIndex + 1];
  ctx.fillText(next ? `Next: ${next.name} — ${next.laps} laps · shortcut ${next.shortcut.name}` : 'One race left', W / 2, 168);
  const lx = W / 2 - 380, ly = 206, lw = 760;
  ctx.fillStyle = 'rgba(8,12,20,0.88)';
  roundRect(ctx, lx, ly, lw, 44 + sorted.length * 44, 16); ctx.fill();
  const maxPts = Math.max(1, ...sorted.map(r => cup.points[r.id] || 0));
  sorted.forEach((r, i) => {
    const y = ly + 58 + i * 44;
    if (r.id === 'you') { ctx.fillStyle = 'rgba(255,210,63,0.18)'; roundRect(ctx, lx + 12, y - 30, lw - 24, 40, 8); ctx.fill(); }
    drawMiniKart(ctx, lx + 52, y - 10, r, r.id === 'you');
    ctx.fillStyle = '#ffffff'; ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${PLACE_WORDS[i]}  #${r.number} ${r.name}`, lx + 96, y, 252);
    // points bar
    const bw = 300 * (cup.points[r.id] || 0) / maxPts;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, lx + 360, y - 20, 300, 16, 6); ctx.fill();
    ctx.fillStyle = r.kart;
    if (bw > 4) { roundRect(ctx, lx + 360, y - 20, bw, 16, 6); ctx.fill(); }
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`${cup.points[r.id] || 0}`, lx + lw - 30, y);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#1e293b'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('ENTER — to the grid', W / 2, ly + 44 + sorted.length * 44 + 42);
}
