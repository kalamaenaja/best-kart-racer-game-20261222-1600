// hud.js — the race at a glance, readable shrunk to a contact sheet: big place and
// lap counter, position tower with every racer named/numbered and their tire wear,
// GRIP meter proving the rubber law under your wheels, tire state, item slot, speed,
// minimap with the laid line, callouts naming consequences, countdown lights — and
// a priced fork panel: pit for fresh rubber vs stay out skating, dirt cut vs the
// dark line, each option carrying its number. Between forks it names your battle.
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
  panel(ctx, 18, 16, 252, 104);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 52px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(PLACE_WORDS[p.place - 1], 32, 74);
  const placeW = ctx.measureText(PLACE_WORDS[p.place - 1]).width;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(p.lap, race.laps)}/${race.laps}`, 44 + placeW, 56);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(fmtTime(race.time), 44 + placeW, 82);
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(race.track.name, 34, 108, 150);
  // race progress: one segment per lap, filled as you drive it
  for (let lap = 0; lap < race.laps; lap++) {
    const segX = 44 + placeW + lap * 30;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, segX, 92, 26, 7, 3); ctx.fill();
    const fill = Math.max(0, Math.min(1, p.progress - lap));
    if (fill > 0) { ctx.fillStyle = '#ffd23f'; roundRect(ctx, segX, 92, 26 * fill, 7, 3); ctx.fill(); }
  }

  // position tower, right side: every racer named, player highlighted
  const tw = 252, th = 34 + race.karts.length * 27;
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
    ctx.fillText(`${i + 1} #${k.racer.number ?? ''} ${k.racer.name}`, W - tw + 18, y, tw - 86);
    // tire wear bar under each name — who is skating, who just pitted
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(W - tw + 18, y + 3.5, 74, 3.4);
    ctx.fillStyle = k.wear > 0.75 ? '#ef4444' : k.wear > 0.5 ? '#f59e0b' : '#4ade80';
    ctx.fillRect(W - tw + 18, y + 3.5, 74 * Math.min(1, k.wear || 0), 3.4);
    if (k.pitTimer > 0 || k.inPitLane) {
      ctx.fillStyle = '#7dd3fc'; ctx.font = '900 11px system-ui, sans-serif';
      ctx.fillText('PIT', W - tw + 98, y + 6);
    } else if (k.item) {
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(k.item.icon, W - tw + 98, y + 5);
    }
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
    : p.grip > 0.92 ? 'ON THE DARK LINE!'
    : p.grip > 0.72 ? 'on rubber — cornering hard'
    : 'PALE DUST — skating!';
  ctx.fillText(gripWord, 86, H - 88, 150);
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
  // tires: ten drawn pips + the price of staying out on them
  ctx.fillStyle = '#94a3b8'; ctx.font = '900 12px system-ui, sans-serif';
  ctx.fillText('TIRES', 34, H - 24);
  const wornPips = Math.round((p.wear || 0) * 10);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < wornPips ? (wornPips >= 8 ? '#ef4444' : '#f59e0b') : '#4ade80';
    ctx.beginPath(); ctx.arc(84 + i * 13, H - 28, 4.6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = p.wear > 0.72 ? '#fca5a5' : '#cbd5e1';
  ctx.font = '700 12.5px system-ui, sans-serif';
  ctx.fillText(p.pitTimer > 0 ? 'crew on it…' : `${Math.round(p.wear * 100)}% worn · grip −${Math.round(p.wear * 24)}%`, 222, H - 24, 92);
  if (p.drifting || p.driftCharge > 0) {
    ctx.fillStyle = p.driftCharge > 1.05 ? '#ff8a2e' : '#ffd23f';
    ctx.font = '900 14px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(p.driftCharge > 1.2 ? 'TIER 2 — release!' : p.driftCharge > 0.45 ? 'BOOST READY!' : 'DRIFTING…', 34 + gw - 16, H - 88);
    ctx.textAlign = 'left';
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
  drawForkPanel(ctx, race, W, H, time);
  drawMinimap(ctx, race, W, H);
  drawCallouts(ctx, race, W, H);
  if (race.phase === 'countdown') drawCountdown(ctx, race, W, H);
}

// The priced fork: every decision the law of this world forces, with its number
// attached. Pit vs stay out when tires die; dirt cut vs dark line at the gap;
// otherwise the named battle you are actually in, ahead and behind.
function drawForkPanel(ctx, race, W, H, time) {
  if (race.phase === 'countdown') return;
  const p = race.player;
  const x = W / 2 - 272, y = H - 118, w = 544, h = 100;
  const near = race.geo.nearest(p.x, p.y, p.hint);
  const frac = near.frac;
  const sc = race.track.shortcut;
  const toCut = ((sc.from - frac) % 1 + 1) % 1;
  const sorted = race.sorted || [...race.karts].sort((a, b) => a.place - b.place);
  const ahead = sorted[p.place - 2], behind = sorted[p.place];
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';

  const option = (ox, title, price, line1, line2, color) => {
    ctx.fillStyle = color; ctx.font = '900 16.5px system-ui, sans-serif';
    ctx.fillText(title, ox, y + 44, 248);
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillText(price, ox, y + 67, 248);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillText(line1, ox, y + 83, 248);
    if (line2) ctx.fillText(line2, ox, y + 96, 248);
  };
  const header = (text, color = '#ffd23f') => {
    ctx.fillStyle = color; ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(text, x + 16, y + 24, w - 32);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + 34); ctx.lineTo(x + w / 2, y + h - 10); ctx.stroke();
  };

  if (p.pitTimer > 0) {
    header(`IN THE BOX — CREW ON #${p.racer.number} ${p.racer.name}`, '#7dd3fc');
    option(x + 16, 'FRESH RUBBER GOING ON', `${p.pitTimer.toFixed(1)}s`,
      'wear and bent bodywork paid off', '', '#7dd3fc');
    const threat = behind || ahead;
    option(x + w / 2 + 16, threat ? `${threat.racer.name} IS NOT WAITING` : 'THE FIELD IS NOT WAITING',
      threat ? `${Math.abs((threat.progress - p.progress) * race.geo.length / 430).toFixed(1)}s ${threat === behind ? 'behind' : 'ahead'}` : '—',
      threat ? `their tires ${Math.round(threat.wear * 100)}% worn` : '', '', '#fca5a5');
  } else if (p.wear > 0.38 && p.lap < race.laps && !p.finished) {
    const gripDown = Math.round(p.wear * 24);
    const lapCost = (p.wear * 2.6).toFixed(1);
    header(`TIRES ${Math.round(p.wear * 100)}% WORN — THE PIT FORK, LAP ${Math.min(p.lap, race.laps)} OF ${race.laps}`,
      p.wear > 0.72 ? '#fca5a5' : '#ffd23f');
    option(x + 16, 'PIT — FRESH RUBBER', 'about 4.6s',
      '2.8s stop + limiter lane by the garages',
      'grip back, bodywork straightened', '#7dd3fc');
    option(x + w / 2 + 16, 'STAY OUT — SKATE', `grip −${gripDown}%`,
      `about +${lapCost}s a lap and worsening`,
      behind ? `${behind.racer.name} behind on ${Math.round(behind.wear * 100)}% tires` : 'nobody behind — for now', '#fca5a5');
  } else if (toCut < 0.085 && p.lap >= 1 && !p.finished && race.phase === 'racing') {
    const arc = (sc.to - sc.from) * race.geo.length;
    const chord = Math.hypot(race.geo.shortcutEnds.b.x - race.geo.shortcutEnds.a.x,
      race.geo.shortcutEnds.b.y - race.geo.shortcutEnds.a.y);
    const saved = Math.max(0, arc - chord);
    const midX = (race.geo.shortcutEnds.a.x + race.geo.shortcutEnds.b.x) / 2;
    const midY = (race.geo.shortcutEnds.a.y + race.geo.shortcutEnds.b.y) / 2;
    let dirtGrip = 0;
    for (let i = 0; i <= 4; i++) {
      const gx = race.geo.shortcutEnds.a.x + (race.geo.shortcutEnds.b.x - race.geo.shortcutEnds.a.x) * i / 4;
      const gy = race.geo.shortcutEnds.a.y + (race.geo.shortcutEnds.b.y - race.geo.shortcutEnds.a.y) * i / 4;
      dirtGrip = Math.max(dirtGrip, race.rubber.gripAt(gx, gy));
    }
    dirtGrip = Math.round(Math.min(1, dirtGrip) * 100);
    header(`${sc.name} AHEAD — THE DIRT FORK`);
    option(x + 16, `CUT THE DIRT`, `saves ${Math.round(saved)}m`,
      `about ${(saved / 430).toFixed(1)}s if it holds · dirt grip ${dirtGrip}%`,
      dirtGrip > 55 ? 'rubbered in — Pip has been here' : 'still dusty — you lay the rubber', '#4ade80');
    option(x + w / 2 + 16, 'STAY ON THE DARK LINE', `grip ${Math.round(Math.min(1, p.grip) * 100)}%`,
      'the long way round, biting all the way',
      ahead ? `${ahead.racer.name} is up the road` : 'clear road ahead', '#ffd23f');
  } else {
    // the named battle: who you are hunting, who is hunting you, on what tires
    const placeWord = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][p.place - 1];
    header(`BATTLE FOR ${placeWord} — ${p.corner || race.track.short} · YOUR TIRES ${Math.round(p.wear * 100)}% WORN`);
    if (ahead) {
      const gap = ((ahead.progress - p.progress) * race.geo.length / 430).toFixed(1);
      option(x + 16, `HUNTING #${ahead.racer.number} ${ahead.racer.name}`, `${gap}s ahead`,
        `${ahead.racer.style} · tires ${Math.round(ahead.wear * 100)}% worn${ahead.damage > 0.4 ? ' · bent' : ''}`,
        ahead.intent || ahead.racer.blurb, ahead.racer.kart === '#111827' ? '#fdba74' : ahead.racer.kart);
    } else {
      option(x + 16, 'YOU LEAD — DEFEND THE LINE', 'P1',
        'Vera is studying your rubber', 'lay it where she cannot follow', '#4ade80');
    }
    if (behind) {
      const gap = ((p.progress - behind.progress) * race.geo.length / 430).toFixed(1);
      option(x + w / 2 + 16, `#${behind.racer.number} ${behind.racer.name} HUNTS YOU`, `${gap}s behind`,
        `${behind.racer.style} · tires ${Math.round(behind.wear * 100)}% worn${behind.item ? ' · holding ' + behind.item.name : ''}`,
        behind.intent || behind.racer.blurb, behind.racer.kart === '#111827' ? '#fdba74' : behind.racer.kart);
    } else {
      option(x + w / 2 + 16, 'NOBODY BEHIND', '—',
        'the field is ahead of you', 'items at the back make comebacks', '#94a3b8');
    }
  }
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
  // pit lane + dirt cut marked where the forks live
  const pitP = geo.pointAt(0.99, -(geo.half + 74));
  ctx.fillStyle = '#7dd3fc'; ctx.font = '900 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('PIT', px(pitP.x), py(pitP.y) - 6);
  ctx.fillStyle = '#4ade80';
  ctx.fillText('CUT', px((geo.shortcutEnds.a.x + geo.shortcutEnds.b.x) / 2),
    py((geo.shortcutEnds.a.y + geo.shortcutEnds.b.y) / 2) - 6);
  ctx.textAlign = 'left';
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
    roundRect(ctx, W / 2 - 360, H - 252, 720, 142, 16); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(race.track.name, W / 2, H - 208);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 16.5px system-ui, sans-serif';
    ctx.fillText(race.track.corners.map(c => c.name).join(' · '), W / 2, H - 176, 690);
    ctx.fillStyle = '#94a3b8'; ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`shortcut: ${race.track.shortcut.name} — dusty on lap 1, fast once rubbered`, W / 2, H - 152);
    ctx.fillStyle = '#7dd3fc'; ctx.font = '700 14.5px system-ui, sans-serif';
    ctx.fillText('tires wear as you slide — pit lane pays fresh rubber for about 4.6s, or stay out and skate', W / 2, H - 128, 700);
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
