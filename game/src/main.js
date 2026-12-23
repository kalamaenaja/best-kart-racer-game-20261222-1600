// main.js — Rubberline boot and frame loop. Screens: title (track cards + cup),
// race (camera follows your kart, rubber layer stamped live), results podium, cup
// champion. ?shot=grid|line|comeback|podium renders one deterministic frame for
// the dossier screenshots; ?seed=N reseeds. Everything else is the real game.
import { TRACKS } from './tracks.js';
import { RACERS } from './racers.js';
import { makeRace, stepRace } from './race.js';
import { renderStaticWorld, makeRubberLayer } from './render-world.js';
import { flushRubberStamps } from './rubber.js';
import { drawKart, drawMagnetLine, drawOilSlick, drawConfettiBurst, drawItemBox, drawBattles, drawNameplates, drawGhostKart } from './render-karts.js';
import { drawHud, hudReservedRects } from './hud.js';
import { drawTitle, drawResults, drawCupChampion, drawPause, drawCupStandings } from './screens.js';
import { makeInput } from './input.js';
import { initAudio, engineSound, engineOff, sfx, setMuted, isMuted, crowdSound } from './audio.js';
import { makeShotScene } from './shots.js';
import { makeParticles } from './particles.js';
import { makeRng } from './random.js';

const W = 1280, H = 800;
const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261223);
const input = makeInput(canvas);

const state = {
  screen: 'title', sel: 3, racerSel: 0, race: null, cup: null, paused: false,
  cam: { x: 0, y: 0, zoom: 0.9 }, layers: null, time: 0, lastCount: 4,
  titleHit: null, particles: makeParticles(), fxRng: makeRng(99),
};

function startRace(track, cup) {
  const race = makeRace(track, seed + (cup ? cup.raceIndex * 104729 : 0), { playerId: RACERS[state.racerSel].id });
  state.race = race;
  state.cup = cup;
  state.layers = {
    world: renderStaticWorld(track, race.geo),
    rubber: null,
  };
  state.layers.rubber = makeRubberLayer(state.layers.world.bounds);
  state.screen = 'race';
  state.paused = false;
  state.rainedConfetti = false;
  state.particles = makeParticles();
  state.lastCount = 4;
  const p = race.player;
  state.cam = { x: p.x, y: p.y, zoom: 0.85 };
  status.textContent = `${track.name}, ${track.laps} laps. Lay your line, then defend it.`;
}

function finishToResults() {
  const race = state.race;
  if (state.cup) {
    for (const res of race.results) {
      state.cup.points[res.kart.racer.id] = (state.cup.points[res.kart.racer.id] || 0) + res.points;
    }
  }
  state.screen = 'results';
  engineOff(); crowdSound(false);
  sfx.cheer();
  status.textContent = `Finished ${race.player.place} of ${race.karts.length}.`;
}

function renderRace(race, cam, time) {
  const { world, rubber } = state.layers;
  flushRubberStamps(rubber.ctx, race.rubber);
  ctx.fillStyle = race.track.theme.grass;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 - cam.x * cam.zoom, H / 2 - cam.y * cam.zoom);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.fillStyle = race.track.theme.grassDark;
  const stripeW = 150;
  const x0 = Math.floor((cam.x - W / cam.zoom) / stripeW) * stripeW;
  for (let x = x0; x < cam.x + W / cam.zoom; x += stripeW * 2) {
    ctx.fillRect(x, cam.y - H / cam.zoom, stripeW, H * 2 / cam.zoom);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  const b = world.bounds;
  ctx.drawImage(world.canvas, b.minX, b.minY);
  ctx.drawImage(rubber.canvas, b.minX, b.minY);
  for (const o of race.oils) drawOilSlick(ctx, o, time);
  for (const box of race.boxes) drawItemBox(ctx, box, time);
  drawGantry(ctx, race, time);
  if (race.player.lap >= race.laps || race.player.finished) drawCheckeredFlag(ctx, race, time);
  state.particles.draw(ctx);
  drawBattles(ctx, race, time, cam, W, H, hudReservedRects(race, W, H)); // named fights, bracketed under the karts
  for (const k of race.karts) drawMagnetLine(ctx, k, time);
  const sorted = [...race.karts].sort((a, b2) => a.y - b2.y);
  for (const k of sorted) drawKart(ctx, k, time, k === race.player, race.track.id === 'pinewood');
  drawGhostKart(ctx, race, time); // your best lap, there to be beaten
  for (const c of race.confetti) drawConfettiBurst(ctx, c);
  drawSkyLife(ctx, cam, time);
  drawCloudShadows(ctx, cam, time);
  // nameplates last in world space: collision-avoided, clear of every panel
  drawNameplates(ctx, race, cam, W, H, time, hudReservedRects(race, W, H));
  ctx.restore();
  // bright daylight: warm sun wash from the top corner, gentle edge shade
  const sun = ctx.createRadialGradient(W * 0.86, -H * 0.25, 60, W * 0.86, -H * 0.25, W * 1.05);
  sun.addColorStop(0, 'rgba(255,236,170,0.20)');
  sun.addColorStop(0.55, 'rgba(255,236,170,0.05)');
  sun.addColorStop(1, 'rgba(30,60,110,0.10)');
  ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
  // foreground bunting across the top of the frame at the start straight
  if (race.track.id === 'pinewood') {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, 'rgba(255,150,60,0.10)');
    grad.addColorStop(1, 'rgba(90,40,120,0.12)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  }
  drawHud(ctx, race, W, H, time);
}

// start gantry with lights, drawn over the track at the line
function drawGantry(ctx2, race, time) {
  const geo = race.geo;
  const left = geo.pointAt(0, geo.half + 26);
  const right = geo.pointAt(0, -(geo.half + 26));
  ctx2.save();
  // truss: two chords with diagonal cross-bracing, checkered flags on the posts
  const dx = right.x - left.x, dy = right.y - left.y;
  const len = Math.hypot(dx, dy) || 1;
  const px = -dy / len, py = dx / len;
  ctx2.strokeStyle = '#334155'; ctx2.lineWidth = 8; ctx2.lineCap = 'round';
  for (const off of [-15, 15]) {
    ctx2.beginPath();
    ctx2.moveTo(left.x + px * off, left.y + py * off);
    ctx2.lineTo(right.x + px * off, right.y + py * off);
    ctx2.stroke();
  }
  ctx2.strokeStyle = 'rgba(100,116,139,0.9)'; ctx2.lineWidth = 3.5;
  for (let i = 0; i < 12; i++) {
    const t0 = i / 12, t1 = (i + 1) / 12;
    ctx2.beginPath();
    ctx2.moveTo(left.x + dx * t0 + px * -15, left.y + dy * t0 + py * -15);
    ctx2.lineTo(left.x + dx * t1 + px * 15, left.y + dy * t1 + py * 15);
    ctx2.stroke();
  }
  ctx2.fillStyle = '#1e293b';
  for (const end of [left, right]) { ctx2.beginPath(); ctx2.arc(end.x, end.y, 15, 0, 7); ctx2.fill(); }
  for (const end of [left, right]) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      ctx2.fillStyle = (r + c) % 2 ? '#111827' : '#f8fafc';
      ctx2.fillRect(end.x + 6 + c * 11, end.y - 44 + r * 11 + Math.sin(time * 6 + c) * 2.4, 11, 11);
    }
    ctx2.strokeStyle = '#334155'; ctx2.lineWidth = 4;
    ctx2.beginPath(); ctx2.moveTo(end.x + 4, end.y - 8); ctx2.lineTo(end.x + 4, end.y - 48); ctx2.stroke();
  }
  const mid = geo.pointAt(0, 0);
  ctx2.translate(mid.x, mid.y); ctx2.rotate(mid.angle);
  ctx2.fillStyle = '#e63b2e';
  ctx2.fillRect(-19, -118, 38, 236);
  ctx2.fillStyle = '#ffffff';
  ctx2.font = '900 21px system-ui, sans-serif'; ctx2.textAlign = 'center';
  ctx2.save(); ctx2.rotate(Math.PI / 2);
  ctx2.fillText('RUBBERLINE', 0, 9);
  ctx2.restore();
  // lights mirror the countdown
  for (let i = 0; i < 3; i++) {
    const lit = race.phase === 'countdown' && race.countdown <= 3 - i;
    const go = race.phase !== 'countdown';
    ctx2.fillStyle = go ? '#22c55e' : lit ? '#e63b2e' : '#3f4753';
    ctx2.beginPath(); ctx2.arc(0, -64 + i * 64, 14, 0, 7); ctx2.fill();
    ctx2.strokeStyle = '#111827'; ctx2.lineWidth = 3; ctx2.stroke();
  }
  ctx2.restore();
}

function updateCamera(dt) {
  const p = state.race.player;
  const look = 110;
  const tx = p.x + Math.cos(p.angle) * look + p.vx * 0.16;
  const ty = p.y + Math.sin(p.angle) * look + p.vy * 0.16;
  const k = 1 - Math.pow(0.0015, dt);
  state.cam.x += (tx - state.cam.x) * k;
  state.cam.y += (ty - state.cam.y) * k;
  const speedRatio = Math.min(1, Math.abs(p.speed) / 520);
  const targetZoom = state.race.phase === 'countdown' ? 0.85 : 1.02 - speedRatio * 0.20;
  state.cam.zoom += (targetZoom - state.cam.zoom) * Math.min(1, dt * 2.2);
}

function handleEvents(race) {
  for (const e of race.events) {
    if (e.type === 'pickup' && e.kart === race.player) sfx.pickup();
    else if (e.type === 'item' && e.kart === race.player) sfx.useItem();
    else if (e.type === 'driftBoost' && e.kart === race.player) sfx.boost();
    else if (e.type === 'driftStart' && e.kart === race.player) sfx.drift();
    else if (e.type === 'bump') sfx.bump();
  }
  race.events.length = 0;
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  const time = state.time;

  if (input.anyKey) initAudio();
  if (input.wasPressed('m')) setMuted(!isMuted());

  if (state.screen === 'title') {
    if (input.wasPressed('arrowleft') || input.wasPressed('a')) state.sel = (state.sel + 3) % 4;
    if (input.wasPressed('arrowright') || input.wasPressed('d')) state.sel = (state.sel + 1) % 4;
    if (input.wasPressed('[')) state.racerSel = (state.racerSel + 7) % 8;
    if (input.wasPressed(']')) state.racerSel = (state.racerSel + 1) % 8;
    state.titleHit = drawTitle(ctx, W, H, time, state.sel, state.racerSel);
    try {
      const last = localStorage.getItem('rubberline-last-champion');
      if (last) {
        ctx.fillStyle = 'rgba(8,12,20,0.75)';
        ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
        const label = `last cup champion: ${last}`;
        const w = ctx.measureText(label).width + 28;
        ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 618, w, 28, 8); ctx.fill();
        ctx.fillStyle = '#ffd23f';
        ctx.fillText(label, W / 2, 638);
      }
    } catch {}
    let chosen = -1;
    if (input.wasPressed('enter') || input.wasPressed(' ')) chosen = state.sel;
    if (input.mouse.clicked && state.titleHit) {
      const { cards, cupButton } = state.titleHit;
      cards.forEach((card, i) => {
        if (hit(input.mouse, card)) chosen = i;
      });
      if (hit(input.mouse, cupButton)) chosen = 3;
      state.titleHit.roster.forEach((cell, i) => { if (hit(input.mouse, cell)) state.racerSel = i; });
    }
    if (chosen >= 0 && chosen < 3) startRace(TRACKS[chosen], null);
    else if (chosen === 3) state.championSaved = false; startRace(TRACKS[0], { raceIndex: 0, points: {} });
  } else if (state.screen === 'race') {
    const race = state.race;
    if (input.wasPressed('p') || input.wasPressed('escape')) state.paused = !state.paused;
    if (state.paused) {
      if (input.wasPressed('r')) startRace(race.track, state.cup);
      if (input.wasPressed('q')) { state.screen = 'title'; engineOff(); }
      renderRace(race, state.cam, time);
      drawPause(ctx, W, H, race);
    } else {
      const p = race.player;
      if (input.wasPressed('r') && race.phase === 'racing' && !p.finished) {
        const near = race.geo.nearest(p.x, p.y, p.hint);
        const spot = race.geo.pointAt(near.frac, 0);
        p.x = spot.x; p.y = spot.y; p.angle = spot.angle;
        p.vx = Math.cos(spot.angle) * 120; p.vy = Math.sin(spot.angle) * 120;
        p.spinTime = 0; p.drifting = false;
      }
      const playerScreen = {
        x: W / 2 + (p.x - state.cam.x) * state.cam.zoom,
        y: H / 2 + (p.y - state.cam.y) * state.cam.zoom,
      };
      const pin = input.poll(p.angle, playerScreen);
      // fixed-step physics for stable rubber and laps
      let remaining = dt;
      while (remaining > 0) {
        const step = Math.min(1 / 60, remaining);
        stepRace(race, pin, step);
        pin.useItem = false;
        remaining -= step;
      }
      for (const k of race.karts) state.particles.kartTrail(k, dt, state.fxRng);
      state.particles.step(dt);
      if (race.player.finished && !state.rainedConfetti) {
        state.rainedConfetti = true;
        const fin = race.geo.pointAt(0, 0);
        state.particles.confettiRain(fin.x, fin.y, state.fxRng, 140);
      }
      handleEvents(race);
      const count = Math.ceil(race.countdown);
      if (race.phase === 'countdown' && count !== state.lastCount && count >= 0) {
        state.lastCount = count; sfx.countBeep(false);
      }
      if (race.phase === 'racing' && state.lastCount !== -1) { state.lastCount = -1; sfx.countBeep(true); }
      updateCamera(dt);
      renderRace(race, state.cam, time);
      engineSound(Math.min(1, Math.abs(p.speed) / 520), p.drifting);
      crowdSound(true);
      if (p.roulette > 0 && Math.floor(time * 14) !== state.lastTick) { state.lastTick = Math.floor(time * 14); sfx.tick(); }
      if (p.lap !== state.lastLapAnnounced) {
        state.lastLapAnnounced = p.lap;
        status.textContent = `Lap ${Math.min(p.lap, race.laps)} of ${race.laps}, position ${p.place} of ${race.karts.length}.`;
      }
      if (race.phase === 'finished') finishToResults();
    }
  } else if (state.screen === 'results') {
    const isFinal = !state.cup || state.cup.raceIndex >= TRACKS.length - 1;
    drawResults(ctx, W, H, time, state.race, state.cup, isFinal);
    if (input.wasPressed('enter') || input.wasPressed(' ') || input.mouse.clicked) {
      if (state.cup && !isFinal) {
        state.screen = 'standings';
      } else if (state.cup && isFinal) {
        state.screen = 'champion';
      } else if (input.wasPressed('escape')) {
        state.screen = 'title';
      } else {
        startRace(state.race.track, null);
      }
    }
    if (input.wasPressed('escape')) state.screen = 'title';
  } else if (state.screen === 'standings') {
    drawCupStandings(ctx, W, H, time, state.cup);
    if (input.wasPressed('enter') || input.wasPressed(' ') || input.mouse.clicked) {
      state.cup.raceIndex++;
      startRace(TRACKS[state.cup.raceIndex], state.cup);
    }
  } else if (state.screen === 'champion') {
    if (!state.championSaved) {
      state.championSaved = true;
      try {
        const sorted = [...RACERS].sort((a, b) => (state.cup.points[b.id] || 0) - (state.cup.points[a.id] || 0));
        localStorage.setItem('rubberline-last-champion', sorted[0].name);
      } catch {}
    }
    drawCupChampion(ctx, W, H, time, state.cup);
    if (input.wasPressed('enter') || input.wasPressed(' ') || input.mouse.clicked) {
      state.cup = null; state.screen = 'title';
    }
  }
  input.endFrame();
}

function hit(mouse, rect) {
  return mouse.x >= rect.x && mouse.x <= rect.x + rect.w && mouse.y >= rect.y && mouse.y <= rect.y + rect.h;
}

// ---- screenshot mode: one deterministic frame, then signal readiness ----
const shotName = params.get('shot');
if (shotName === 'title') {
  drawTitle(ctx, W, H, 12.5, 3, 0);
  window.__shotReady = true;
} else if (shotName) {
  const scene = makeShotScene(shotName, seed, params.get('track'));
  if (scene) {
    state.race = scene.race;
    state.cup = scene.cup || null;
    state.layers = {
      world: renderStaticWorld(scene.race.track, scene.race.geo),
      rubber: null,
    };
    state.layers.rubber = makeRubberLayer(state.layers.world.bounds);
    state.cam = scene.cam;
    if (scene.screen === 'results') {
      drawResults(ctx, W, H, 12.5, scene.race, null, true);
    } else {
      renderRace(scene.race, scene.cam, 12.5);
    }
    window.__shotReady = true;
    document.title = 'shot-ready';
  }
} else {
  requestAnimationFrame(frame);
}


// Balloons and birds drifting over the fairground — the world is alive above the race.
function drawSkyLife(ctx2, cam, time) {
  const cols = ['#e63b2e', '#0ea5e9', '#f59e0b', '#ec4899', '#22c55e'];
  for (let i = 0; i < 5; i++) {
    const bx = cam.x + Math.sin(time * 0.05 + i * 2.4) * 900 + (i - 2) * 420;
    const by = cam.y - 620 + Math.cos(time * 0.07 + i * 1.7) * 160 + (i % 3) * 190;
    ctx2.save(); ctx2.translate(bx, by);
    ctx2.fillStyle = 'rgba(0,0,0,0.10)';
    ctx2.beginPath(); ctx2.ellipse(26, 120, 30, 13, 0, 0, 7); ctx2.fill();
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      ctx2.fillStyle = sIdx % 2 ? '#f8fafc' : cols[i];
      ctx2.beginPath();
      ctx2.ellipse(0, 0, 34 - Math.abs(sIdx - 2.5) * 7, 42, 0, 0, 7);
      ctx2.fill();
    }
    ctx2.strokeStyle = 'rgba(60,40,20,0.7)'; ctx2.lineWidth = 2;
    ctx2.beginPath(); ctx2.moveTo(-13, 36); ctx2.lineTo(-8, 56); ctx2.moveTo(13, 36); ctx2.lineTo(8, 56); ctx2.stroke();
    ctx2.fillStyle = '#8a5a33'; ctx2.fillRect(-11, 56, 22, 15);
    ctx2.restore();
  }
  // birds: little double-arcs crossing the frame
  ctx2.strokeStyle = 'rgba(30,41,59,0.75)'; ctx2.lineWidth = 3; ctx2.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = cam.x + ((time * (36 + i * 5) + i * 340) % 1900) - 950;
    const by = cam.y - 480 + (i % 4) * 120 + Math.sin(time * 2 + i) * 14;
    const flap = Math.sin(time * 9 + i * 1.3) * 6;
    ctx2.beginPath();
    ctx2.moveTo(bx - 13, by + flap);
    ctx2.quadraticCurveTo(bx - 4, by - 6, bx, by);
    ctx2.quadraticCurveTo(bx + 4, by - 6, bx + 13, by + flap);
    ctx2.stroke();
  }
}


// Cloud shadows drifting over the circuit and the pale clouds that cast them —
// the light moves, so even a still frame reads as a bright day outdoors.
function drawCloudShadows(ctx2, cam, time) {
  for (let i = 0; i < 4; i++) {
    const span = 3000;
    const cx = cam.x + (((time * (26 + i * 6) + i * 613) % span) - span / 2);
    const cy = cam.y + Math.sin(i * 2.3 + time * 0.03) * 560 + (i % 3 - 1) * 300;
    const r = 150 + (i % 3) * 70;
    ctx2.fillStyle = 'rgba(24,58,96,0.07)';
    for (const [dx, dy, rr] of [[0, 0, 1], [0.55, 0.18, 0.72], [-0.55, 0.14, 0.66], [0.16, -0.3, 0.6]]) {
      ctx2.beginPath();
      ctx2.ellipse(cx + dx * r + 46, cy + dy * r + 64, r * rr, r * rr * 0.52, 0, 0, 7);
      ctx2.fill();
    }
    ctx2.fillStyle = 'rgba(255,255,255,0.07)';
    for (const [dx, dy, rr] of [[0, 0, 1], [0.55, 0.18, 0.72], [-0.55, 0.14, 0.66], [0.16, -0.3, 0.6]]) {
      ctx2.beginPath();
      ctx2.ellipse(cx + dx * r, cy + dy * r, r * rr, r * rr * 0.52, 0, 0, 7);
      ctx2.fill();
    }
  }
}

function drawCheckeredFlag(ctx2, race, time) {
  const mid = race.geo.pointAt(0, race.geo.half + 60);
  ctx2.save(); ctx2.translate(mid.x, mid.y);
  ctx2.strokeStyle = '#334155'; ctx2.lineWidth = 6; ctx2.lineCap = 'round';
  ctx2.beginPath(); ctx2.moveTo(0, 40); ctx2.lineTo(0, -70); ctx2.stroke();
  const wave = Math.sin(time * 7) * 7;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    ctx2.fillStyle = (r + c) % 2 ? '#111827' : '#f8fafc';
    const fx = c * 13, fy = -70 + r * 13 + Math.sin(time * 7 + c * 0.7) * 4;
    ctx2.fillRect(fx, fy, 13, 13);
  }
  ctx2.restore();
}


function drawHarborLife(ctx2, race, time) {
  // sailboats tacking the infield water, wakes trailing
  const cx = race.geo.bounds.minX + (race.geo.bounds.maxX - race.geo.bounds.minX) / 2;
  const cy = race.geo.bounds.minY + (race.geo.bounds.maxY - race.geo.bounds.minY) / 2;
  for (let i = 0; i < 4; i++) {
    const ang = time * 0.045 * (i % 2 ? 1 : -1) + i * 1.7;
    const rx = 420 + i * 130, ry = 300 + i * 90;
    const x = cx + Math.cos(ang) * rx, y = cy + Math.sin(ang) * ry;
    const heading = ang + (i % 2 ? -Math.PI / 2 : Math.PI / 2);
    ctx2.save(); ctx2.translate(x, y); ctx2.rotate(heading);
    ctx2.strokeStyle = 'rgba(255,255,255,0.4)'; ctx2.lineWidth = 3;
    ctx2.beginPath(); ctx2.moveTo(-52, -8); ctx2.lineTo(-16, 0); ctx2.lineTo(-52, 8); ctx2.stroke();
    ctx2.fillStyle = ['#e63b2e', '#0ea5e9', '#f59e0b', '#f8fafc'][i];
    ctx2.beginPath(); ctx2.moveTo(34, 0); ctx2.lineTo(-24, -13); ctx2.lineTo(-24, 13); ctx2.closePath(); ctx2.fill();
    ctx2.fillStyle = 'rgba(248,250,252,0.95)';
    ctx2.beginPath(); ctx2.moveTo(26, 0); ctx2.lineTo(-16, -30); ctx2.lineTo(-16, 0); ctx2.closePath(); ctx2.fill();
    ctx2.fillStyle = 'rgba(226,232,240,0.9)';
    ctx2.beginPath(); ctx2.moveTo(26, 0); ctx2.lineTo(-16, 24); ctx2.lineTo(-16, 0); ctx2.closePath(); ctx2.fill();
    ctx2.restore();
  }
  // gulls wheeling over the quay
  ctx2.strokeStyle = 'rgba(30,41,59,0.55)'; ctx2.lineWidth = 2.6; ctx2.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const gx = cx + Math.cos(time * 0.11 + i * 2.4) * (500 + i * 60);
    const gy = cy + Math.sin(time * 0.13 + i * 1.9) * (380 + i * 40);
    const flap = Math.sin(time * 6 + i * 2) * 6;
    ctx2.beginPath();
    ctx2.moveTo(gx - 13, gy + flap); ctx2.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx2.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx2.stroke();
  }
}
