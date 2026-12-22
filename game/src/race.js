// race.js — one race of the Rubberline Cup: grid, countdown, laps, positions, item
// effects, collisions, callouts. The rubber field is fed here: every kart deposits
// where it drives, harder when it slides, so the line you see is the line that was
// driven. Callouts name the consequence in words ("VERA STOLE YOUR LINE") so the
// law of the world is legible in a single frame.
import { buildGeometry } from './track-geometry.js';
import { makeRubberField } from './rubber.js';
import { makeKartState, stepKart, hitKart } from './kart-physics.js';
import { rivalInput } from './rival-ai.js';
import { makeItemBoxes, updateItemBoxes, OIL_RADIUS, CONFETTI_RANGE, MAGNET_RANGE } from './items.js';
import { RACERS, CUP_POINTS } from './racers.js';
import { makeRng, hashSeed } from './random.js';

export function makeRace(track, seed, opts = {}) {
  const geo = buildGeometry(track);
  const rng = makeRng(seed ^ hashSeed(track.id));
  const rubber = makeRubberField(geo);
  rubber.seedHistoricLine(geo, rng);

  // grid: two columns behind the start line, player starts 5th — a line to fight for
  const order = ['vera', 'mabel', 'bruno', 'otto', 'you', 'rosa', 'pip', 'gus'];
  const karts = order.map((id, i) => {
    const racer = RACERS.find(r => r.id === id);
    const row = Math.floor(i / 2), col = i % 2;
    const p = geo.pointAt(0.995 - row * 0.0105, (col === 0 ? -0.45 : 0.45) * geo.half);
    const k = makeKartState(racer, p.x, p.y, p.angle);
    k.gridSlot = i + 1; k.wobble = rng.range(0, 6.28); k.pace = racer.skill || 1;
    k.progress = -row * 0.0042; k.lastFrac = 0.995 - row * 0.0105;
    return k;
  });
  const player = karts.find(k => k.racer.id === (opts.playerId || 'you'));
  const boxes = makeItemBoxes(geo, track);

  const race = {
    track, geo, rubber, karts, player, boxes, rng,
    phase: opts.phase || 'countdown', // countdown | racing | finished
    countdown: 3.6, time: 0, laps: track.laps,
    oils: [], confetti: [], callouts: [], events: [],
    finishOrder: [], seed,
    stats: { lineStolen: 0, blocks: 0, cuts: 0, spins: 0, itemsUsed: 0 },
  };
  if (opts.skipCountdown) { race.phase = 'racing'; race.countdown = 0; }
  return race;
}

function callout(race, text, color = '#ffffff', sub = '') {
  race.callouts.push({ text, color, sub, t: 0, life: 2.6 });
  if (race.callouts.length > 3) race.callouts.shift();
}
export { callout };

export function useItem(race, k) {
  if (!k.item || k.spinTime > 0 || k.finished || k.roulette > 0) return;
  const item = k.item; k.item = null;
  race.stats.itemsUsed++;
  const ahead = race.karts.filter(o => o !== k && !o.finished && o.progress > k.progress)
    .sort((a, b) => a.progress - b.progress)[0];
  switch (item.id) {
    case 'taffy': k.boostTime = 1.5; k.boostPower = 1.15; break;
    case 'kite': k.boostTime = 3.2; k.boostPower = 0.62; k.kiteTime = 3.2; break;
    case 'bubble': k.shieldTime = 9; break;
    case 'anchor': k.anchorTime = 6; break;
    case 'oil': {
      const bx = k.x - Math.cos(k.angle) * 44, by = k.y - Math.sin(k.angle) * 44;
      race.oils.push({ x: bx, y: by, owner: k.racer.id, t: 0 });
      if (k === race.player) callout(race, 'OIL TIN DROPPED', '#cbd5e1', 'whoever crosses it spins — once');
      break;
    }
    case 'confetti': {
      if (ahead && (ahead.progress - k.progress) * race.geo.length < CONFETTI_RANGE) {
        race.confetti.push({ x: ahead.x, y: ahead.y, t: 0, target: ahead });
        const res = hitKart(ahead, k.racer.name);
        if (res === 'spun') { race.stats.spins++; callout(race, `${ahead.racer.name} SPUN IN THE STREAMERS`, '#fbbf24', `confetti pop by ${k.racer.name}`); }
        else if (res === 'shielded') callout(race, `${ahead.racer.name}'S BUBBLE POPPED`, '#7dd3fc', 'the shield took the hit');
      } else { k.boostTime = 0.8; k.boostPower = 0.7; }
      break;
    }
    case 'magnet': {
      if (ahead && (ahead.progress - k.progress) * race.geo.length < MAGNET_RANGE) {
        k.magnetTarget = ahead; k.magnetTime = 2.4;
        if (k === race.player) callout(race, `MAGNET HOOK ON ${ahead.racer.name}`, '#fca5a5', 'reeling to their bumper');
        else if (ahead === race.player) callout(race, `${k.racer.name} HOOKED YOUR BUMPER`, '#fca5a5', 'the comeback is coming');
      } else { k.boostTime = 1.0; k.boostPower = 0.8; }
      break;
    }
  }
  race.events.push({ type: 'item', kart: k, item });
}

export function stepRace(race, playerInput, dt) {
  const { geo, rubber, karts, player } = race;
  for (const c of race.callouts) c.t += dt;
  race.callouts = race.callouts.filter(c => c.t < c.life);
  for (const o of race.oils) o.t += dt;
  for (const c of race.confetti) c.t += dt;
  race.confetti = race.confetti.filter(c => c.t < 1.1);

  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.phase = 'racing'; callout(race, 'GO! LAY YOUR LINE', '#4ade80', 'the track remembers every lap'); }
    return;
  }
  race.time += dt;
  rubber.cure(dt);

  const ctx = {
    geo, rubber, karts, player, rng: race.rng, raceTime: race.time, laps: race.laps,
    shortcutWindow: (k) => {
      const f = geo.nearest(k.x, k.y, k.hint).frac;
      const { from, to } = race.track.shortcut;
      return k.lap >= 2 && f > from - 0.035 && f < from + 0.01;
    },
    shortcutTarget: (k) => {
      const f = geo.nearest(k.x, k.y, k.hint).frac;
      const mid = geo.shortcutEnds;
      return f < race.track.shortcut.from + 0.02
        ? { x: (mid.a.x + mid.b.x) / 2, y: (mid.a.y + mid.b.y) / 2 }
        : geo.pointAt(race.track.shortcut.to + 0.012, 0);
    },
  };

  for (const k of karts) {
    let input;
    if (k.finished) {
      input = rivalInput(k, ctx); input.throttle = Math.min(input.throttle, 0.55);
    } else if (k === player) {
      input = playerInput;
      if (input.useItem) useItem(race, k);
    } else {
      input = rivalInput(k, ctx);
      if (input.useItem) useItem(race, k);
      // AI pace: scale engine by skill so habits, not raw speed, decide
      input.throttle *= (k.pace || 1);
    }

    const surf = geo.surfaceAt(k.x, k.y, k.hint);
    k.hint = surf.near.index;
    const rubberGrip = rubber.gripAt(k.x, k.y);
    const wasDrifting = k.drifting;
    stepKart(k, input, { surface: surf.kind, rubberGrip }, dt);
    if (!wasDrifting && k.drifting && k === player) race.events.push({ type: 'driftStart', kart: k });
    if (wasDrifting && !k.drifting && k.boostTime > 0.5) race.events.push({ type: 'driftBoost', kart: k });

    // deposit rubber: driving lays it, sliding lays it thick, grass keeps none
    const spd = Math.hypot(k.vx, k.vy);
    if (spd > 60 && surf.kind !== 'grass' && race.phase === 'racing') {
      const slide = Math.min(1, k.slip / 220);
      const strength = dt * (0.13 + slide * 0.65 + (k.drifting ? 0.38 : 0)) * (k.racer.lineHabit === 'scrubs' ? 0.45 : 1);
      const bx = k.x - Math.cos(k.angle) * 16, by = k.y - Math.sin(k.angle) * 16;
      const px2 = -Math.sin(k.angle), py2 = Math.cos(k.angle);
      rubber.deposit(bx + px2 * 13, by + py2 * 13, strength, k.racer.id);
      rubber.deposit(bx - px2 * 13, by - py2 * 13, strength, k.racer.id);
      if (k.drifting || slide > 0.35) rubber.deposit(k.x + Math.cos(k.angle) * 14, k.y + Math.sin(k.angle) * 14, strength * 0.7, k.racer.id);
    }

    // magnet reel
    if (k.magnetTime > 0 && k.magnetTarget) {
      k.magnetTime -= dt;
      const t = k.magnetTarget;
      const dx = t.x - k.x, dy = t.y - k.y, d = Math.hypot(dx, dy) || 1;
      if (d > 70) { k.vx += dx / d * 620 * dt; k.vy += dy / d * 620 * dt; }
      else k.magnetTime = 0;
    }

    // lap / progress tracking from centerline fraction (shortcut still advances frac)
    const frac = surf.near.frac;
    let delta = frac - k.lastFrac;
    if (delta < -0.5) delta += 1; else if (delta > 0.5) delta -= 1;
    // only count forward progress near the road (or on the cut); wandering infield earns nothing
    if (surf.kind !== 'grass' || Math.abs(delta) < 0.002) k.progress += delta;
    k.lastFrac = frac;
    const lapNow = Math.floor(k.progress) + 1;
    if (lapNow > k.lap && !k.finished) {
      const lapTime = race.time - k.lapStart;
      if (k.lap >= 1 && lapTime > 8) {
        if (k === player && lapTime < k.bestLap && k.bestLap !== Infinity) {
          callout(race, 'NEW BEST LAP', '#ffd23f', 'the rubber is working for you');
        }
        k.bestLap = Math.min(k.bestLap, lapTime);
      }
      k.lapStart = race.time; k.lap = lapNow;
      if (k === player) {
        if (lapNow === race.laps) callout(race, 'FINAL LAP', '#fbbf24', 'your line is laid — now defend it');
        else if (lapNow <= race.laps) callout(race, `LAP ${lapNow} OF ${race.laps}`, '#ffffff', 'the dark line grips — the pale dust skates');
      }
    }
    if (!k.finished && k.progress >= race.laps) {
      k.finished = true; k.finishTime = race.time;
      race.finishOrder.push(k);
      if (k === player) callout(race, 'FINISH!', '#4ade80', '');
    }

    // line ownership bookkeeping for callouts: Vera on your rubber, Bruno on your line
    if (k.racer.id === 'vera' && k !== player && (rubber.ownerAt(k.x, k.y) === player.racer.id || rubber.ownerAt(k.x + Math.cos(k.angle) * 70, k.y + Math.sin(k.angle) * 70) === player.racer.id) && spd > 240) {
      k.stealTimer = (k.stealTimer || 0) + dt;
      if (k.stealTimer > 0.12 && race.time - (race.lastStealCall || -9) > 9) {
        race.lastStealCall = race.time; race.stats.lineStolen++;
        callout(race, 'VERA IS DRIVING YOUR LINE', '#c9a7ff', 'she lays none of her own — shake her off it');
      }
    } else k.stealTimer = Math.max(0, (k.stealTimer || 0) - dt * 0.15);
    if (k.racer.id === 'bruno' && k !== player && k.blocking && race.time - (race.lastBlockCall || -9) > 11) {
      race.lastBlockCall = race.time; race.stats.blocks++;
      callout(race, 'BRUNO IS PARKED ON YOUR LINE', '#fbbf24', 'go around, or move him');
    }
    if (k.racer.id === 'pip' && k !== player && surf.kind === 'shortcut-dirt' && race.time - (race.lastCutCall || -9) > 14) {
      race.lastCutCall = race.time; race.stats.cuts++;
      callout(race, `PIP TOOK ${race.track.shortcut.name}`, '#4ade80', 'the dirt cut — dusty now, faster once rubbered');
    }
  }

  // kart-kart contact: a shove, not a spin (spins are for items — exactly once)
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 46) {
      const push = (46 - d) / 46 * 130;
      const nx = dx / d, ny = dy / d;
      a.vx -= nx * push * dt * 8; a.vy -= ny * push * dt * 8;
      b.vx += nx * push * dt * 8; b.vy += ny * push * dt * 8;
      if ((a === player || b === player) && Math.abs(push) > 60) race.events.push({ type: 'bump', kart: player });
    }
  }

  // oil hazards
  for (const o of race.oils) {
    if (o.t < 0.6) continue;
    for (const k of karts) {
      if (k.finished || k.spinTime > 0) continue;
      if (Math.hypot(k.x - o.x, k.y - o.y) < OIL_RADIUS) {
        const res = hitKart(k, 'oil');
        if (res === 'spun') {
          race.stats.spins++;
          callout(race, `${k.racer.name} SPUN ON THE OIL`, '#cbd5e1', 'one full turn — then back in it');
          o.t = 999;
        } else if (res === 'shielded') { callout(race, `${k.racer.name}'S BUBBLE POPPED`, '#7dd3fc', 'oil denied'); o.t = 999; }
      }
    }
  }
  race.oils = race.oils.filter(o => o.t < 26);

  updateItemBoxes(race.boxes, dt, karts, race.rng, (k, item) => {
    if (k === player) callout(race, item.name, item.color, item.desc);
    race.events.push({ type: 'pickup', kart: k, item });
  });

  // places
  const sorted = [...karts].sort((a, b) => (b.finished - a.finished) || (b.progress - a.progress));
  const prevPlace = player.place;
  sorted.forEach((k, i) => { k.place = i + 1; });
  if (race.phase === 'racing' && race.time > 6 && player.place < prevPlace && race.time - (race.lastOvertakeCall || -9) > 6) {
    race.lastOvertakeCall = race.time;
    const passed = sorted[player.place];
    if (passed) callout(race, `PAST ${passed.racer.name} — ${player.place}${['st','nd','rd'][player.place - 1] || 'th'}`, '#4ade80', 'the line paid off');
  }
  race.sorted = sorted;

  if (player.finished && race.phase === 'racing') {
    race.phase = 'finished';
    race.results = sorted.map((k, i) => ({
      kart: k, place: i + 1, points: CUP_POINTS[i],
      time: k.finished ? k.finishTime : race.time + (race.laps - k.progress) * 38,
      bestLap: k.bestLap,
    }));
  }
  return race;
}
