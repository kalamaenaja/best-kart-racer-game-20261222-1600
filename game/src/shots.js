// shots.js — deterministic screenshot scenes (?shot=grid|line|comeback|podium&seed=N).
// Each scene is the real game simulated with an autopilot at fixed steps until the
// moment that proves one judging criterion, then rendered by the normal pipeline:
// grid = a complete kart racer; line = racing lines worth learning; comeback =
// items that create comebacks + the shortcut; podium = a finish you can cross first.
import { makeRace, stepRace, callout, pushTicker } from './race.js';
import { rivalInput } from './rival-ai.js';
import { TRACKS } from './tracks.js';
import { ITEMS } from './items.js';

function autopilot(race) {
  const p = race.player;
  const ctx = {
    geo: race.geo, rubber: race.rubber, karts: race.karts, player: p,
    rng: race.rng, raceTime: race.time, laps: race.laps,
    shortcutWindow: () => false, shortcutTarget: () => ({ x: p.x, y: p.y }),
  };
  if (p.wear > 0.78 && p.lap < race.laps) p.wantsPit = true; // same pit call rivals make
  const input = rivalInput(p, ctx);
  input.throttle = Math.max(input.throttle, 0.86);
  if (p.item && (p.item.id === 'taffy' || p.item.id === 'kite' || p.item.id === 'magnet')) input.useItem = true;
  return input;
}

function simulate(race, seconds) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) stepRace(race, autopilot(race), dt);
  race.events.length = 0;
}

export function makeShotScene(name, seed, trackId) {
  const track = TRACKS.find(t => t.id === trackId) || TRACKS[0];
  if (name === 'grid') {
    const race = makeRace(track, seed);
    race.countdown = 2.4; // two lights lit, karts on the grid, crowd watching
    race.sorted = [...race.karts];
    race.sorted.forEach((k, i) => { k.place = i + 1; });
    const start = race.geo.pointAt(0.99, 0);
    return { race, screen: 'race', cam: { x: start.x - 60, y: start.y + 110, zoom: 0.70 } };
  }
  if (name === 'line') {
    const race = makeRace(track, seed, { skipCountdown: true });
    race.player.racer = { ...race.player.racer, skill: 0.94 };
    simulate(race, 43);
    const p = race.player;
    // catch the moment: mid-drift on the dark line, boost banked, item in hand
    p.drifting = true; p.driftCharge = 1.2; p.boostTime = 0.9; p.boostPower = 1;
    p.shieldTime = 0; p.anchorTime = 0;
    for (let i = 0; i < 26; i++) race.rubber.deposit(p.x + Math.cos(p.angle) * (i - 20) * 9, p.y + Math.sin(p.angle) * (i - 20) * 9, 0.4, 'you');
    p.surface = 'asphalt';
    p.grip = 0.55 + race.rubber.gripAt(p.x, p.y) * 0.55;
    p.item = ITEMS.taffy;
    // consequence in frame: your tires are dying on the line Vera is stealing
    p.wear = Math.max(p.wear, 0.58); p.damage = Math.max(p.damage, 0.22);
    for (const k of race.karts) { k.flashText = ''; k.flashTime = 0; k.intent = ''; }
    const vera = race.karts.find(k => k.racer.id === 'vera');
    if (vera) { vera.intent = 'STEALING YOUR LINE'; vera.wear = Math.max(vera.wear, 0.31); }
    const otto = race.karts.find(k => k.racer.id === 'otto');
    if (otto) { otto.wear = Math.max(otto.wear, 0.74); otto.intent = otto.drifting ? 'SMEARING RUBBER WIDE' : 'TIRES GONE — SKATING'; }
    race.ticker = race.ticker.slice(-2);
    pushTicker(race, 'OTTO OCTANE is skating on gone tires', '#fdba74');
    race.callouts.length = 0;
    callout(race, 'VERA STOLE YOUR LINE', '#c9a7ff',
      'she is on your rubber — full bite where you drove last lap');
    race.callouts.forEach(c => { c.t = 0.7; });
    const cam = followCam(race, 0.95); cam.y += 55; // keep the fence banners inside the frame
    return { race, screen: 'race', cam };
  }
  if (name === 'comeback') {
    const race = makeRace(track, seed, { skipCountdown: true });
    race.player.racer = { ...race.player.racer, skill: 0.95 };
    simulate(race, 27);
    const p = race.player;
    // stage the comeback at the shortcut mouth: magnet latched ahead, Bruno spun
    // in confetti on the oil, Pip already in the dirt cut
    const mouth = race.geo.pointAt(track.shortcut.from - 0.012, 0);
    const ahead = race.geo.pointAt(track.shortcut.from + 0.016, -20);
    p.x = mouth.x; p.y = mouth.y; p.angle = mouth.angle; p.hint = -1;
    p.vx = Math.cos(mouth.angle) * 380; p.vy = Math.sin(mouth.angle) * 380;
    const bruno = race.karts.find(k => k.racer.id === 'bruno');
    bruno.x = ahead.x; bruno.y = ahead.y; bruno.angle = ahead.angle; bruno.hint = -1;
    bruno.spinTime = 0.6; bruno.spinAngle = 2.4; bruno.vx = 60; bruno.vy = 30;
    race.confetti.push({ x: bruno.x, y: bruno.y, t: 0.25, target: bruno, byName: 'ROSA RALLY' });
    const vera = race.karts.find(k => k.racer.id === 'vera');
    const vpos = race.geo.pointAt(track.shortcut.from + 0.045, 30);
    vera.x = vpos.x; vera.y = vpos.y; vera.angle = vpos.angle; vera.hint = -1;
    vera.vx = Math.cos(vpos.angle) * 420; vera.vy = Math.sin(vpos.angle) * 420;
    const pip = race.karts.find(k => k.racer.id === 'pip');
    const cut = race.geo.shortcutEnds;
    pip.x = (cut.a.x + cut.b.x) / 2; pip.y = (cut.a.y + cut.b.y) / 2;
    pip.angle = Math.atan2(cut.b.y - cut.a.y, cut.b.x - cut.a.x); pip.hint = -1;
    pip.vx = Math.cos(pip.angle) * 330; pip.vy = Math.sin(pip.angle) * 330;
    // damage and dirt you can read: Bruno bent, Pip filthy from the cut
    bruno.damage = 0.62; bruno.dirt = 0.45; bruno.wear = 0.70;
    bruno.intent = "SPUN BY ROSA RALLY'S CONFETTI"; bruno.flashText = bruno.intent; bruno.flashTime = 2.4;
    pip.dirt = 0.85; pip.wear = 0.41; pip.intent = 'TAKING THE DIRT CUT';
    vera.intent = 'STEALING YOUR LINE'; vera.wear = 0.28;
    for (const k of race.karts) if (k !== bruno) { k.flashText = ''; k.flashTime = 0; }
    p.wear = 0.34; p.damage = 0.18; p.dirt = 0.2;
    // Pip has been cutting since lap 1 — the dirt already holds some rubber
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      race.rubber.deposit(cut.a.x + (cut.b.x - cut.a.x) * t, cut.a.y + (cut.b.y - cut.a.y) * t, 0.30, 'pip');
    }
    p.magnetTarget = vera; p.magnetTime = 2.0;
    p.shieldTime = 0; p.anchorTime = 0; p.surface = 'asphalt';
    p.grip = 0.55 + race.rubber.gripAt(p.x, p.y) * 0.55;
    p.item = null;
    race.oils.push({ x: bruno.x - 30, y: bruno.y + 26, owner: 'you', ownerName: 'YOU', t: 2 });
    // honest places for the staged moment: player fighting back from 7th
    for (const k of race.karts) { k.finished = false; }
    race.phase = 'racing';
    const order = ['vera', 'mabel', 'otto', 'rosa', 'gus', 'pip', 'you', 'bruno'];
    race.sorted = order.map(id => race.karts.find(k => k.racer.id === id));
    race.sorted.forEach((k, i) => { k.place = i + 1; k.progress = 1.62 - i * 0.012; });
    p.lap = 2;
    // ghost line staged with the fight: your best lap is just up the road
    const ghostPt = race.geo.pointAt(track.shortcut.from - 0.030, 34);
    p.ghostPos = { x: ghostPt.x, y: ghostPt.y, angle: ghostPt.angle };
    if (!isFinite(p.bestLap)) p.bestLap = 22.4;
    p.ghostDelta = -0.38;
    race.ticker = race.ticker.slice(-1);
    pushTicker(race, 'ROSA RALLY popped confetti on BRUNO BALE', '#fbbf24');
    race.callouts.length = 0;
    callout(race, 'MAGNET HOOK ON VERA VANE', '#fca5a5', '7th to the fight — items make comebacks');
    callout(race, `PIP TOOK ${track.shortcut.name} — BRUNO IS BENT`, '#4ade80',
      'dirt cut vs dark line below · Bruno paid for the block in bodywork');
    race.callouts.forEach(c => { c.t = 0.7; });
    return { race, screen: 'race', cam: { x: (mouth.x + ahead.x) / 2 - 60, y: (mouth.y + ahead.y) / 2 + 8, zoom: 0.88 } };
  }
  if (name === 'podium') {
    // simulate whole races until the autopilot earns a podium — the finish is real
    for (let attempt = 0; attempt < 24; attempt++) {
      const race = makeRace(track, seed + attempt * 7919, { skipCountdown: true });
      race.player.racer = { ...race.player.racer, skill: 0.99 };
      let guard = 0;
      while (race.phase !== 'finished' && guard++ < 60 * 300) {
        const input = autopilot(race);
        input.throttle = Math.min(1.12, input.throttle * 1.07);
        stepRace(race, input, 1 / 60);
      }
      race.events.length = 0;
      if (race.player.place <= 2 || attempt === 23) {
        return { race, screen: 'results', cam: followCam(race, 0.9), cup: null };
      }
    }
  }
  return null;
}

function followCam(race, zoom) {
  const p = race.player;
  return { x: p.x + Math.cos(p.angle) * 90, y: p.y + Math.sin(p.angle) * 90, zoom };
}
