// hud.js — the race at a glance, readable shrunk to a contact sheet: big place and
// lap counter, position tower with every racer named/numbered and their tire wear,
// GRIP meter proving the rubber law under your wheels, tire state, item slot, speed,
// minimap with the laid line, callouts naming consequences, countdown lights — and
// a priced fork panel: pit for fresh rubber vs stay out skating, dirt cut vs the
// dark line, each option carrying its number. Between forks it names your battle.
import { roundRect, drawItemGlyph } from './render-karts.js';
import { PLACE_WORDS } from './racers.js';
import { forecast, itemTarget } from './race.js';

// Panel geometry in one place: nameplates reserve these rects so a plate
// never slides under the HUD, and every new readout merges into a panel
// that already exists instead of stacking a competing box.
export const HUD = {
  left: (W, H) => ({ x: 18, y: 16, w: 252, h: 132 }),
  tower: (W, H, n) => ({ x: W - 270, y: 16, w: 252, h: 42 + n * 32 }),
  grip: (W, H) => ({ x: 18, y: H - 118, w: 332, h: 100 }),
  fork: (W, H) => ({ x: W / 2 - 272, y: H - 136, w: 544, h: 118 }),
  item: (W, H) => ({ x: W - 238, y: H - 118, w: 220, h: 100 }),
  minimap: (W, H) => ({ x: W - 214, y: H - 376, w: 196, h: 248 }),
};
export function hudReservedRects(race, W, H) {
  const rects = [HUD.left(W, H), HUD.tower(W, H, race.karts.length),
    HUD.grip(W, H), HUD.item(W, H), HUD.minimap(W, H)];
  if (race.phase !== 'countdown') rects.push(HUD.fork(W, H));
  if (race.callouts && race.callouts.length) rects.push({ x: W / 2 - 345, y: 12, w: 690, h: 86 });
  if (race.phase === 'countdown') {
    rects.push({ x: W / 2 - 155, y: 12, w: 310, h: 56 });
    if (race.countdown > 2.2) rects.push({ x: W / 2 - 360, y: H - 270, w: 720, h: 142 });
  }
  return rects;
}

export function fmtTime(sec) {
  if (!isFinite(sec)) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function drawHud(ctx, race, W, H, time) {
  const p = race.player;
  ctx.textBaseline = 'alphabetic';

  // top-left: place + lap, huge
  panel(ctx, 18, 16, 252, 132);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 52px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(PLACE_WORDS[p.place - 1], 32, 74);
  const placeW = ctx.measureText(PLACE_WORDS[p.place - 1]).width;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(p.lap, race.laps)}/${race.laps}`, 44 + placeW, 56);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(fmtTime(race.time), 44 + placeW, 82);
  // race progress: one segment per lap, filled as you drive it — clear of
  // the track name below it (the bars used to strike through the name)
  for (let lap = 0; lap < race.laps; lap++) {
    const segX = 44 + placeW + lap * 28;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, segX, 88, 24, 7, 3); ctx.fill();
    const fill = Math.max(0, Math.min(1, p.progress - lap));
    if (fill > 0) { ctx.fillStyle = '#ffd23f'; roundRect(ctx, segX, 88, 24 * fill, 7, 3); ctx.fill(); }
  }
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(race.track.name, 34, 114, 224);
  // lap-time delta vs your ghost line, merged into this panel
  ctx.font = '900 14px system-ui, sans-serif';
  if (p.ghostDelta != null && isFinite(p.bestLap)) {
    const d = p.ghostDelta;
    ctx.fillStyle = d <= 0 ? '#4ade80' : '#fca5a5';
    ctx.fillText(`GHOST ${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}s`, 34, 136);
    ctx.fillStyle = '#94a3b8'; ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`${d <= 0 ? '▲ ahead' : '▼ behind'} · BEST ${fmtTime(p.bestLap)}`, 256, 136);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('GHOST — finish lap 1 to set your line', 34, 136, 224);
  }

  // position tower, right side: every racer named, gap to leader and
  // interval to the kart ahead, tire wear, and what they are holding/doing
  const tw = 252, th = 42 + race.karts.length * 32;
  panel(ctx, W - tw - 18, 16, tw, th);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('POSITIONS', W - tw - 2, 40);
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 10.5px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('gap · interval', W - 28, 40);
  ctx.textAlign = 'left';
  const sorted = race.sorted || race.karts;
  sorted.forEach((k, i) => {
    const y = 70 + i * 32;
    if (k === p) { ctx.fillStyle = 'rgba(255,210,63,0.20)'; roundRect(ctx, W - tw - 12, y - 19, tw - 12, 29, 5); ctx.fill(); }
    ctx.fillStyle = k.racer.kart;
    roundRect(ctx, W - tw - 4, y - 15, 16, 16, 4); ctx.fill();
    ctx.fillStyle = i === 0 ? '#ffd23f' : '#ffffff'; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(`${i + 1} #${k.racer.number ?? ''} ${k.racer.name}`, W - tw + 18, y, tw - 112);
    // tire wear bar under each name — who is skating, who just pitted
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(W - tw + 18, y + 5, 92, 3.6);
    ctx.fillStyle = k.wear > 0.75 ? '#ef4444' : k.wear > 0.5 ? '#f59e0b' : '#4ade80';
    ctx.fillRect(W - tw + 18, y + 5, 92 * Math.min(1, k.wear || 0), 3.6);
    // state in its own right-hand column under the gap — never tucked
    // under the racer's name where it reads as a strikethrough
    ctx.font = '800 9.5px system-ui, sans-serif'; ctx.textAlign = 'right';
    if (k.pitTimer > 0 || k.inPitLane) {
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('IN PIT', W - 28, y + 10);
    } else if (k.item && k.roulette <= 0) {
      const itemWord = k.item.name.split(' ')[0];
      ctx.fillStyle = k.item.color;
      ctx.fillText(itemWord, W - 28, y + 10, 52);
      drawItemGlyph(ctx, k.item.id, W - 36 - ctx.measureText(itemWord).width, y + 6, 7);
    } else if (k.intent) {
      // one-word state code in the tower; the full intent lives on the plate
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(k.intent.split(' ')[0], W - 28, y + 10, 62);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11.5px system-ui, sans-serif'; ctx.textAlign = 'right';
    const gapS = (o) => Math.max(0, (sorted[0].progress - o.progress) * race.geo.length / 430);
    const interval = i === 0 ? '' : ` · ${(gapS(k) - gapS(sorted[i - 1])).toFixed(1)}`;
    const gap = i === 0 ? 'LEADER' : `+${gapS(k).toFixed(1)}s${interval}`;
    ctx.fillText(k.finished ? 'FIN' : gap, W - 28, y);
    ctx.textAlign = 'left';
  });

  // bottom-left: GRIP meter — the law, live under your wheels, plus the
  // forecast for the next corner and the price of your tires. Rows are
  // separated so no label, marker or pill ever strikes through another.
  const gw = 332;
  panel(ctx, 18, H - 118, gw, 100);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('GRIP', 34, H - 90);
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 13px system-ui, sans-serif';
  const gripWord = p.anchorTime > 0 ? 'ANCHOR — full bite anywhere'
    : p.surface === 'grass' ? 'GRASS — no grip at all'
    : p.surface === 'shortcut-dirt' ? (p.grip > 0.75 ? 'THE CUT, RUBBERED — it pays' : 'DIRT CUT — dusty, lay rubber')
    : p.grip > 0.92 ? 'ON THE DARK LINE!'
    : p.grip > 0.72 ? 'on rubber — cornering hard'
    : 'PALE DUST — skating!';
  ctx.fillText(gripWord, 84, H - 90, 252);
  // meter track with dust/grip zones; marker is a diamond inside the meter,
  // never a triangle stabbing up into the label row
  const mx = 34, my = H - 80, mw = gw - 32;
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#e8dcc0'); grad.addColorStop(0.55, '#8a7a5c'); grad.addColorStop(1, '#17141f');
  ctx.fillStyle = grad; roundRect(ctx, mx, my, mw, 18, 6); ctx.fill();
  const gx = mx + Math.max(0, Math.min(1, (p.grip - 0.3) / 0.85)) * mw;
  ctx.fillStyle = '#ffd23f';
  ctx.save(); ctx.translate(gx, my + 9); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12); ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(gx, my + 1); ctx.lineTo(gx, my + 17); ctx.stroke();
  // middle row: dust / forecast-or-boost / laid rubber, three clear zones
  ctx.fillStyle = '#cbd5e1'; ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('dust', mx + 2, my + 34);
  ctx.textAlign = 'right'; ctx.fillText('laid rubber', mx + mw - 2, my + 34); ctx.textAlign = 'left';
  if (p.drifting || p.driftCharge > 0) {
    const label = p.driftCharge > 1.2 ? 'TIER 2 — release!' : p.driftCharge > 0.45 ? 'BOOST READY!' : 'DRIFTING…';
    ctx.font = '900 13px system-ui, sans-serif';
    const bw = ctx.measureText(label).width + 22;
    ctx.fillStyle = p.driftCharge > 1.05 ? 'rgba(194,65,12,0.95)' : 'rgba(113,63,18,0.95)';
    roundRect(ctx, mx + mw / 2 - bw / 2, my + 21, bw, 19, 8); ctx.fill();
    ctx.fillStyle = p.driftCharge > 1.05 ? '#ffedd5' : '#ffd23f'; ctx.textAlign = 'center';
    ctx.fillText(label, mx + mw / 2, my + 34.5);
    ctx.textAlign = 'left';
  } else if (race.phase === 'racing') {
    const fc = forecast(race).rows[0];
    if (fc) {
      ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = fc.gripPct >= 65 ? '#4ade80' : fc.gripPct >= 40 ? '#fbbf24' : '#fca5a5';
      ctx.fillText(`NEXT ${fc.name} ${fc.gripPct}%`, mx + mw / 2, my + 34, 146);
      ctx.textAlign = 'left';
    }
  }
  // tires: ten drawn pips + the price of staying out, clear of each other
  ctx.fillStyle = '#94a3b8'; ctx.font = '900 12px system-ui, sans-serif';
  ctx.fillText('TIRES', 34, H - 24);
  const wornPips = Math.round((p.wear || 0) * 10);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < wornPips ? (wornPips >= 8 ? '#ef4444' : '#f59e0b') : '#4ade80';
    ctx.beginPath(); ctx.arc(86 + i * 13, H - 28, 4.6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = p.wear > 0.72 ? '#fca5a5' : '#cbd5e1';
  ctx.font = '700 12.5px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(p.pitTimer > 0 ? 'crew on it…' : `${Math.round(p.wear * 100)}% worn · grip −${Math.round(p.wear * 24)}%`, 336, H - 24);
  ctx.textAlign = 'left';

  // bottom-right: item slot + speed
  panel(ctx, W - 238, H - 118, 220, 100);
  ctx.fillStyle = '#94a3b8'; ctx.font = '900 13px system-ui, sans-serif';
  ctx.fillText('ITEM  [SPACE]', W - 222, H - 92);
  if (p.item && p.roulette > 0) {
    const ids = ['taffy', 'oil', 'bubble', 'magnet', 'confetti', 'anchor', 'kite'];
    drawItemGlyph(ctx, ids[Math.floor(time * 14) % ids.length], W - 202, H - 52, 21);
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText('DRAWING…', W - 168, H - 62, 140);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('leaders draw defence,', W - 168, H - 42);
    ctx.fillText('the back draws comebacks', W - 168, H - 28);
  } else if (p.item) {
    drawItemGlyph(ctx, p.item.id, W - 202, H - 52, 22);
    ctx.fillStyle = p.item.color; ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText(p.item.name, W - 168, H - 62, 140);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(p.item.desc, W - 168, H - 44, 142);
    // the victim, named before you spend it — consequence forecast in-slot
    const target = itemTarget(race, p);
    if (target) {
      ctx.fillStyle = '#ffd23f'; ctx.font = '800 12px system-ui, sans-serif';
      ctx.fillText('→ ' + target, W - 168, H - 27, 142);
    }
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
  const x = W / 2 - 272, y = H - 136, w = 544, h = 118;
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
    ctx.fillText(title, ox, y + 42, 248);
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillText(price, ox, y + 64, 248);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillText(line1, ox, y + 79, 248);
    if (line2) ctx.fillText(line2, ox, y + 92, 248);
  };
  const header = (text, color = '#ffd23f') => {
    ctx.fillStyle = color; ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(text, x + 16, y + 22, w - 32);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + 30); ctx.lineTo(x + w / 2, y + 96); ctx.stroke();
  };
  // commentary ticker merged into this panel's foot: named events on record
  const ticker = () => {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 14, y + 99); ctx.lineTo(x + w - 14, y + 99); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 10.5px system-ui, sans-serif';
    ctx.fillText('TICKER', x + 16, y + 112);
    const items = (race.ticker || []).slice(-2);
    ctx.font = '700 11.5px system-ui, sans-serif';
    let tx = x + 62;
    for (const it of items) {
      const label = it.text.length > 31 ? it.text.slice(0, 30) + '…' : it.text;
      const tw2 = ctx.measureText(label).width;
      if (tx + tw2 > x + w - 14) break;
      ctx.fillStyle = it.color || '#cbd5e1';
      ctx.fillText(label, tx, y + 112);
      tx += tw2 + 14;
      if (it !== items[items.length - 1]) {
        ctx.fillStyle = '#64748b'; ctx.fillText('·', tx - 9, y + 112);
      }
    }
    if (!items.length) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('the track is remembering — events will be named here', tx, y + 112, w - 90);
    }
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
  ticker();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,12,20,0.78)';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12); ctx.stroke();
}

function drawMinimap(ctx, race, W, H) {
  const mw = 196, mh = 176, mx = W - mw - 18, my = H - 376;
  panel(ctx, mx, my, mw, 248);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('THE LINE SO FAR', mx + 12, my + 20);
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`${race.rubber.cells.size} cells`, mx + mw - 12, my + 20);
  ctx.textAlign = 'left';
  const geo = race.geo;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const sm of geo.samples) { minX = Math.min(minX, sm.x); maxX = Math.max(maxX, sm.x); minY = Math.min(minY, sm.y); maxY = Math.max(maxY, sm.y); }
  const scale = Math.min((mw - 24) / (maxX - minX), (mh - 14) / (maxY - minY));
  const ox = mx + mw / 2 - (minX + maxX) / 2 * scale;
  const oy = my + 24 + mh / 2 - (minY + maxY) / 2 * scale;
  const px = (x) => ox + x * scale, py = (y) => oy + y * scale;
  // track ribbon
  ctx.beginPath();
  geo.samples.forEach((sm, i) => i === 0 ? ctx.moveTo(px(sm.x), py(sm.y)) : ctx.lineTo(px(sm.x), py(sm.y)));
  ctx.closePath();
  ctx.strokeStyle = 'rgba(226,232,240,0.5)'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
  // shortcut
  ctx.beginPath();
  ctx.moveTo(px(geo.shortcutEnds.a.x), py(geo.shortcutEnds.a.y));
  ctx.lineTo(px(geo.shortcutEnds.b.x), py(geo.shortcutEnds.b.y));
  ctx.strokeStyle = 'rgba(217,188,130,0.8)'; ctx.lineWidth = 3.5; ctx.stroke();
  // laid rubber growing, coloured by whose line it is — yours gold, Vera's
  // violet, Pip's green, last year's grey: the map is the memory, readable
  const ownerColor = { you: 'rgba(255,210,63,0.95)', vera: 'rgba(167,139,250,0.95)',
    pip: 'rgba(74,222,128,0.9)', ghost: 'rgba(15,12,20,0.9)' };
  for (const [key, c] of race.rubber.cells) {
    if (c.amount < 0.16) continue;
    const [cx, cy] = key.split(',').map(Number);
    ctx.fillStyle = ownerColor[c.owner] || 'rgba(15,12,20,0.88)';
    const sz = 3 + Math.min(1, c.amount) * 2.4;
    ctx.fillRect(px(cx * 26) - sz / 2, py(cy * 26) - sz / 2, sz, sz);
  }
  // named corners as dots the forecast below can point at
  ctx.fillStyle = '#f8fafc';
  for (const c of race.track.corners) {
    const pt = geo.pointAt(c.at, 0);
    ctx.beginPath(); ctx.arc(px(pt.x), py(pt.y), 2.6, 0, 7); ctx.fill();
  }
  const pitP = geo.pointAt(0.99, -(geo.half + 74));
  ctx.fillStyle = '#7dd3fc'; ctx.font = '900 10px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('PIT', Math.max(mx + 18, Math.min(mx + mw - 18, px(pitP.x))), Math.max(my + 38, py(pitP.y) - 6));
  ctx.fillStyle = '#4ade80';
  ctx.fillText('CUT', px((geo.shortcutEnds.a.x + geo.shortcutEnds.b.x) / 2),
    py((geo.shortcutEnds.a.y + geo.shortcutEnds.b.y) / 2) - 6);
  ctx.textAlign = 'left';
  // karts as named-colour dots, player ringed, ghost hollow
  if (race.player.ghostPos) {
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(px(race.player.ghostPos.x), py(race.player.ghostPos.y), 5, 0, 7); ctx.stroke();
  }
  for (const k of race.karts) {
    ctx.fillStyle = k.racer.kart;
    ctx.beginPath(); ctx.arc(px(k.x), py(k.y), k === race.player ? 5.5 : 4.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0b0f14'; ctx.lineWidth = 1.4; ctx.stroke();
    if (k === race.player) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px(k.x), py(k.y), 8.5, 0, 7); ctx.stroke();
    }
  }
  // forecast footer merged into the map panel: grip waiting at the next two
  // named corners, whose rubber owns it, and the rival intent ahead
  const fy = my + 24 + mh + 6;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(mx + 12, fy - 4); ctx.lineTo(mx + mw - 12, fy - 4); ctx.stroke();
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 10.5px system-ui, sans-serif';
  ctx.fillText('FORECAST — LINE AHEAD', mx + 12, fy + 10);
  const fc = forecast(race);
  fc.rows.forEach((row, i) => {
    const ry = fy + 25 + i * 15;
    ctx.fillStyle = row.gripPct >= 65 ? '#4ade80' : row.gripPct >= 40 ? '#fbbf24' : '#fca5a5';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.fillText(`${row.gripPct}%`, mx + 12, ry);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 10.5px system-ui, sans-serif';
    ctx.fillText(`${row.name} ${row.side}${row.ownerName ? ' · ' + row.ownerName : ''}`, mx + 46, ry, mw - 58);
  });
}

function drawCallouts(ctx, race, W, H) {
  // ONE banner queue: the newest event owns the banner, anything queued
  // behind it rides as a single "also:" line attached to the same box —
  // never two full-width banners fighting the nameplates.
  const list = race.callouts;
  if (!list.length) return;
  const c = list[list.length - 1];
  const queued = list.slice(0, -1);
  const a = Math.min(1, 0.3 + c.t * 4) * Math.min(1, (c.life - c.t) * 2.2);
  ctx.globalAlpha = Math.max(0, a);
  let size = 29;
  ctx.font = `900 ${size}px system-ui, sans-serif`; ctx.textAlign = 'center';
  while (ctx.measureText(c.text).width > 620 && size > 19) {
    size -= 2; ctx.font = `900 ${size}px system-ui, sans-serif`;
  }
  const textW = ctx.measureText(c.text).width;
  ctx.font = '600 15.5px system-ui, sans-serif';
  const subW = c.sub ? ctx.measureText(c.sub).width : 0;
  const w = Math.min(680, Math.max(textW, subW) + 48);
  const y = 16, h = c.sub ? 58 : 46;
  ctx.fillStyle = 'rgba(8,12,20,0.86)';
  roundRect(ctx, W / 2 - w / 2, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.4;
  roundRect(ctx, W / 2 - w / 2, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = c.color; ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.fillText(c.text, W / 2, y + 32, w - 32);
  if (c.sub) {
    ctx.fillStyle = '#e2e8f0'; ctx.font = '600 15.5px system-ui, sans-serif';
    ctx.fillText(c.sub, W / 2, y + 52, w - 32);
  }
  if (queued.length) {
    const label = 'also: ' + queued.map(q => q.text).join(' · ');
    ctx.font = '700 12px system-ui, sans-serif';
    const qw = Math.min(640, ctx.measureText(label).width + 28);
    ctx.fillStyle = 'rgba(8,12,20,0.78)';
    roundRect(ctx, W / 2 - qw / 2, y + h + 5, qw, 21, 8); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(label, W / 2, y + h + 19.5, qw - 20);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawCountdown(ctx, race, W, H) {
  // intro card: track name, corners, shortcut — the race in one breath
  if (race.countdown > 2.2) {
    const a = Math.min(1, (3.6 - race.countdown) * 2.4);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,12,20,0.86)';
    roundRect(ctx, W / 2 - 360, H - 270, 720, 142, 16); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(race.track.name, W / 2, H - 226);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 16.5px system-ui, sans-serif';
    ctx.fillText(race.track.corners.map(c => c.name).join(' · '), W / 2, H - 194, 690);
    ctx.fillStyle = '#94a3b8'; ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(`shortcut: ${race.track.shortcut.name} — dusty on lap 1, fast once rubbered`, W / 2, H - 170);
    ctx.fillStyle = '#7dd3fc'; ctx.font = '700 14.5px system-ui, sans-serif';
    ctx.fillText('tires wear as you slide — pit lane pays fresh rubber for about 4.6s, or stay out and skate', W / 2, H - 146, 700);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
  const n = Math.ceil(race.countdown);
  // start lights as one pill between the top panels — the grid, its
  // nameplates and the intro card stay readable underneath it
  const lx = W / 2, ly = 40;
  ctx.fillStyle = 'rgba(8,12,20,0.88)';
  roundRect(ctx, lx - 150, ly - 26, 300, 52, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.4;
  roundRect(ctx, lx - 150, ly - 26, 300, 52, 14); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const lit = race.countdown <= 3 - i;
    ctx.fillStyle = lit ? '#e63b2e' : '#3f4753';
    ctx.beginPath(); ctx.arc(lx - 104 + i * 52, ly, 17, 0, 7); ctx.fill();
    if (lit) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(lx - 110 + i * 52, ly - 6, 5, 0, 7); ctx.fill(); }
  }
  ctx.fillStyle = '#ffffff'; ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(n > 0 ? String(n) : 'GO!', lx + 92, ly + 7);
  ctx.fillStyle = '#ffd23f'; ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillText(`${race.laps} LAPS`, lx + 92, ly + 23);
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
