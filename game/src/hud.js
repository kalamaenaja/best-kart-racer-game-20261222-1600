// hud.js — the race at a glance, readable shrunk to a contact sheet: big place and
// lap counter, position tower with every racer named, GRIP meter proving the rubber
// law under your wheels right now, item slot, speed, minimap with the laid line and
// every kart as a coloured dot, callouts naming consequences, countdown lights.
import { roundRect } from './render-karts.js';
import { PLACE_WORDS } from './racers.js';

export function fmtTime(sec) {
  if (!isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function drawHud(ctx, race, W, H, time) {
  const p = race.player;
  ctx.textBaseline = 'alphabetic';

  // top-left: place + lap, huge
  panel(ctx, 18, 16, 238, 104);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 56px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(PLACE_WORDS[p.place - 1], 34, 76);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(p.lap, race.laps)}/${race.laps}`, 128, 58);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(fmtTime(race.time), 128, 84);
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(race.track.name, 34, 108, 150);
  // race progress: one segment per lap, filled as you drive it
  for (let lap = 0; lap < race.laps; lap++) {
    const segX = 128 + lap * 34;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, segX, 92, 30, 7, 3); ctx.fill();
    const fill = Math.max(0, Math.min(1, p.progress - lap));
    if (fill > 0) { ctx.fillStyle = '#ffd23f'; roundRect(ctx, segX, 92, 30 * fill, 7, 3); ctx.fill(); }
  }

  // position tower, right side: every racer named, player highlighted
  const tw = 216, th = 34 + race.karts.length * 27;
  panel(ctx, W - tw - 18, 16, tw, th);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('POSITIONS', W - tw - 2, 40);
  const sorted = race.sorted || race.karts;
  sorted.forEach((k, i) => {
    const y = 66 + i * 27;
    if (k === p) { ctx.fillStyle = 'rgba(255,210,63,0.20)'; roundRect(ctx, W - tw - 12, y - 18, tw - 12, 24, 5); ctx.fill(); }
    ctx.fillStyle = k.racer.kart;
    roundRect(ctx, W - tw - 4, y - 15, 16, 16, 4); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 15px system-ui, sans-serif';
    if (i === 0) ctx.fillStyle = '#ffd23f';
    ctx.fillText(`${i + 1} ${k.racer.name}`, W - tw + 18, y);
    ctx.fillStyle = '#94a3b8'; ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'right';
    const gap = i === 0 ? 'LEADER' : `+${Math.max(0, (sorted[0].progress - k.progress) * race.geo.length / 430).toFixed(1)}s`;
    ctx.fillText(k.finished ? 'FIN' : gap, W - 28, y);
    ctx.textAlign = 'left';
  });

  // bottom-left: GRIP meter — the law, live under your wheels
  const gw = 300;
  panel(ctx, 18, H - 118, gw, 100);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('GRIP', 34, H - 88);
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 13px system-ui, sans-serif';
  const gripWord = p.anchorTime > 0 ? 'ANCHOR — full bite anywhere'
    : p.surface === 'grass' ? 'GRASS — no grip at all'
    : p.surface === 'shortcut-dirt' ? (p.grip > 0.75 ? 'THE CUT, RUBBERED — it pays' : 'DIRT CUT — dusty, lay rubber')
    : p.grip > 0.92 ? 'ON THE DARK LINE — bite!'
    : p.grip > 0.72 ? 'on rubber — cornering hard'
    : 'PALE DUST — skating!';
  ctx.fillText(gripWord, 86, H - 88, gw - 94);
  // meter track with dust/grip zones
  const mx = 34, my = H - 76, mw = gw - 32;
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#e8dcc0'); grad.addColorStop(0.55, '#8a7a5c'); grad.addColorStop(1, '#17141f');
  ctx.fillStyle = grad; roundRect(ctx, mx, my, mw, 20, 6); ctx.fill();
  const gx = mx + Math.max(0, Math.min(1, (p.grip - 0.3) / 0.85)) * mw;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.moveTo(gx, my - 5); ctx.lineTo(gx - 8, my - 16); ctx.lineTo(gx + 8, my - 16); ctx.closePath(); ctx.fill();
  ctx.fillRect(gx - 2, my, 4, 20);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('dust', mx + 2, my + 36);
  ctx.textAlign = 'right'; ctx.fillText('laid rubber', mx + mw - 2, my + 36); ctx.textAlign = 'left';
  if (p.drifting || p.driftCharge > 0) {
    ctx.fillStyle = p.driftCharge > 1.05 ? '#ff8a2e' : '#ffd23f';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(p.driftCharge > 1.2 ? 'TIER 2 BOOST — release!' : p.driftCharge > 0.45 ? 'DRIFT BOOST READY — release!' : 'DRIFTING…', 34, H - 26);
  }

  // bottom-right: item slot + speed
  panel(ctx, W - 238, H - 118, 220, 100);
  ctx.fillStyle = '#94a3b8'; ctx.font = '900 13px system-ui, sans-serif';
  ctx.fillText('ITEM  [SPACE]', W - 222, H - 92);
  if (p.item && p.roulette > 0) {
    const icons = ['🍬', '🛢', '🫧', '🧲', '🎉', '⚓', '🪁'];
    ctx.font = '40px system-ui, sans-serif';
    ctx.fillText(icons[Math.floor(time * 14) % icons.length], W - 222, H - 46);
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText('DRAWING…', W - 168, H - 62, 140);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('leaders draw defence,', W - 168, H - 42);
    ctx.fillText('the back draws comebacks', W - 168, H - 28);
  } else if (p.item) {
    ctx.font = '40px system-ui, sans-serif';
    ctx.fillText(p.item.icon, W - 222, H - 46);
    ctx.fillStyle = p.item.color; ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(p.item.name, W - 168, H - 62, 140);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '600 12px system-ui, sans-serif';
    wrapText(ctx, p.item.desc, W - 168, H - 42, 138, 14, 2);
  } else {
    ctx.fillStyle = '#64748b'; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('— empty —', W - 222, H - 52);
    ctx.fillStyle = '#94a3b8'; ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('drive through a ? box', W - 222, H - 34);
  }
  ctx.fillStyle = '#ffffff'; ctx.font = '900 26px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(Math.abs(p.speed) * 0.36)}`, W - 66, H - 88);
  ctx.fillStyle = '#94a3b8'; ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText('km/h', W - 30, H - 88);
  ctx.textAlign = 'left';

  // wrong way: velocity against the road direction
  const near = race.geo.nearest(p.x, p.y, p.hint);
  const roadDot = Math.cos(near.sample.angle) * p.vx + Math.sin(near.sample.angle) * p.vy;
  if (race.phase === 'racing' && roadDot < -70 && !p.finished) {
    ctx.fillStyle = 'rgba(185,28,28,0.92)';
    roundRect(ctx, W / 2 - 150, H - 190, 300, 52, 12); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⚠ WRONG WAY', W / 2, H - 154);
    ctx.textAlign = 'left';
  }
  if (race.phase === 'racing' && p.surface === 'grass' && !p.finished) {
    const spot = race.geo.pointAt(near.frac, 0);
    const ang = Math.atan2(spot.y - p.y, spot.x - p.x);
    ctx.save();
    ctx.translate(W / 2, 196); ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(17, 12); ctx.lineTo(-17, 12); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4;
    ctx.strokeText('back to the track — or press R', W / 2, 238);
    ctx.fillText('back to the track — or press R', W / 2, 238);
    ctx.textAlign = 'left';
  }
  drawMinimap(ctx, race, W, H);
  drawCallouts(ctx, race, W, H);
  if (race.phase === 'countdown') drawCountdown(ctx, race, W, H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,12,20,0.78)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
}

function drawMinimap(ctx, race, W, H) {
  const mw = 196, mh = 196, mx = W - mw - 18, my = H - 118 - mh - 14;
  panel(ctx, mx, my, mw, mh + 24);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('THE LINE SO FAR', mx + 12, my + 20);
  const geo = race.geo;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const s of geo.samples) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y); }
  const scale = Math.min((mw - 24) / (maxX - minX), (mh - 16) / (maxY - minY));
  const ox = mx + mw / 2 - (minX + maxX) / 2 * scale;
  const oy = my + 24 + mh / 2 - (minY + maxY) / 2 * scale;
  const px = (x) => ox + x * scale, py = (y) => oy + y * scale;
  // track ribbon
  ctx.beginPath();
  geo.samples.forEach((s, i) => i === 0 ? ctx.moveTo(px(s.x), py(s.y)) : ctx.lineTo(px(s.x), py(s.y)));
  ctx.closePath();
  ctx.strokeStyle = 'rgba(226,232,240,0.5)'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  // shortcut
  ctx.beginPath();
  ctx.moveTo(px(geo.shortcutEnds.a.x), py(geo.shortcutEnds.a.y));
  ctx.lineTo(px(geo.shortcutEnds.b.x), py(geo.shortcutEnds.b.y));
  ctx.strokeStyle = 'rgba(217,188,130,0.8)'; ctx.lineWidth = 3.5; ctx.stroke();
  // laid rubber, dark where driven
  ctx.fillStyle = 'rgba(10,8,16,0.9)';
  for (const [key, c] of race.rubber.cells) {
    if (c.amount < 0.16) continue;
    const [cx, cy] = key.split(',').map(Number);
    ctx.fillRect(px(cx * 26) - 2.1, py(cy * 26) - 2.1, 4.2, 4.2);
  }
  // karts as named-colour dots, player ringed
  for (const k of race.karts) {
    ctx.fillStyle = k.racer.kart;
    ctx.beginPath(); ctx.arc(px(k.x), py(k.y), k === race.player ? 5.5 : 4.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0b0f14'; ctx.lineWidth = 1.4; ctx.stroke();
    if (k === race.player) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px(k.x), py(k.y), 8.5, 0, 7); ctx.stroke();
    }
  }
}

function drawCallouts(ctx, race, W, H) {
  race.callouts.forEach((c, i) => {
    const a = Math.min(1, 0.3 + c.t * 4) * Math.min(1, (c.life - c.t) * 2.2);
    const y = 128 + i * 62;
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    const textW = ctx.measureText(c.text).width;
    ctx.font = '600 16px system-ui, sans-serif';
    const subW = c.sub ? ctx.measureText(c.sub).width : 0;
    ctx.font = '900 30px system-ui, sans-serif';
    const w = Math.max(textW, subW) + 48;
    ctx.fillStyle = 'rgba(8,12,20,0.82)';
    roundRect(ctx, W / 2 - w / 2, y - 34, w, c.sub ? 56 : 44, 12); ctx.fill();
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, W / 2, y);
    if (c.sub) {
      ctx.fillStyle = '#e2e8f0'; ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillText(c.sub, W / 2, y + 20);
    }
    ctx.globalAlpha = 1;
  });
  ctx.textAlign = 'left';
}

function drawCountdown(ctx, race, W, H) {
  // intro card: track name, corners, shortcut — the race in one breath
  if (race.countdown > 2.2) {
    const a = Math.min(1, (3.6 - race.countdown) * 2.4);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,12,20,0.86)';
    roundRect(ctx, W / 2 - 360, H - 252, 720, 118, 16); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(race.track.name, W / 2, H - 208);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 16.5px system-ui, sans-serif';
    ctx.fillText(race.track.corners.map(c => c.name).join(' · '), W / 2, H - 176, 690);
    ctx.fillStyle = '#94a3b8'; ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`shortcut: ${race.track.shortcut.name} — dusty on lap 1, fast once rubbered`, W / 2, H - 148);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
  const n = Math.ceil(race.countdown);
  // start lights gantry
  const lx = W / 2, ly = 120;
  ctx.fillStyle = 'rgba(8,12,20,0.85)';
  roundRect(ctx, lx - 118, ly - 34, 236, 68, 14); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const lit = race.countdown <= 3 - i;
    ctx.fillStyle = lit ? '#e63b2e' : '#3f4753';
    ctx.beginPath(); ctx.arc(lx - 66 + i * 66, ly, 24, 0, 7); ctx.fill();
    if (lit) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(lx - 74 + i * 66, ly - 8, 7, 0, 7); ctx.fill(); }
  }
  ctx.fillStyle = '#ffffff'; ctx.font = '900 64px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 8;
  const word = n > 0 ? String(n) : 'GO!';
  ctx.strokeText(word, W / 2, 238);
  ctx.fillText(word, W / 2, 238);
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.strokeText(`${race.track.name} — ${race.laps} laps · lay your line, then defend it`, W / 2, 274);
  ctx.fillText(`${race.track.name} — ${race.laps} laps · lay your line, then defend it`, W / 2, 274);
  ctx.textAlign = 'left';
}

export function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++; line = word;
      if (lines >= maxLines) return;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}
