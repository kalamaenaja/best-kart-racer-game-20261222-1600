// rival-ai.js — rivals with habits you can read. Vera steals your line (she targets
// the rubber YOU laid), Bruno blocks it (he parks on the rubber ahead of you), Pip
// takes the dirt cut, Mabel is a metronome, Otto drifts wide and smears rubber,
// Rosa hoards her item for the last corner, Gus brakes late and scrubs. Every habit
// is visible in the frame and named in the callouts when it bites.
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function rivalInput(k, ctx) {
  const { geo, rubber, karts, player, rng, raceTime } = ctx;
  const habit = k.racer.habit;
  const skill = k.racer.skill;
  const near = geo.nearest(k.x, k.y, k.hint);
  k.hint = near.index;
  const speed = Math.hypot(k.vx, k.vy);

  // lookahead grows with speed; target lateral chosen by habit
  const look = 0.010 + speed / geo.length * 0.55;
  let targetLat = Math.sin(raceTime * 0.35 + k.wobble) * geo.half * 0.25;
  let wantFrac = near.frac + look;

  // sample the rubber ahead at three lateral offsets — the line is a real choice
  const probe = (lat) => {
    const p = geo.pointAt(near.frac + look * 1.15, lat);
    return rubber.gripAt(p.x, p.y);
  };
  const gripL = probe(-geo.half * 0.45), gripC = probe(0), gripR = probe(geo.half * 0.45);
  const bestLat = gripL > gripC && gripL > gripR ? -geo.half * 0.45 : gripR > gripC ? geo.half * 0.45 : 0;

  if (habit === 'line-thief') {
    // Vera: drive the player's rubber specifically, even if another line grips more
    const p = geo.pointAt(near.frac + look * 1.2, bestLat);
    targetLat = rubber.ownerAt(p.x, p.y) === (player ? player.racer.id : 'you') ? bestLat : bestLat * 0.9;
    if (player && !player.finished) {
      const gap = (player.progress - k.progress);
      if (gap > 0 && gap < 0.05) targetLat = Math.max(-geo.half * 0.6, Math.min(geo.half * 0.6, playerLineLat(player, geo)));
    }
  } else if (habit === 'blocker') {
    // Bruno: if the player is close behind, sit on the rubber between them
    targetLat = bestLat;
    if (player && !player.finished) {
      const gap = k.progress - player.progress;
      if (gap > 0 && gap < 0.045) {
        targetLat = Math.max(-geo.half * 0.62, Math.min(geo.half * 0.62, playerLineLat(player, geo)));
        k.blocking = true;
      } else k.blocking = false;
    }
  } else if (habit === 'shortcut') {
    targetLat = bestLat * 0.7; // Pip still needs the cut handled in race.js waypoints
  } else if (habit === 'metronome') {
    targetLat = Math.sin(near.frac * Math.PI * 2 * 3) * geo.half * 0.22 + bestLat * 0.55; // same line, every lap — and it is the rubbered one
  } else if (habit === 'drifter') {
    targetLat = bestLat + Math.sin(raceTime * 0.8 + k.wobble) * geo.half * 0.35;
  } else if (habit === 'late-braker') {
    targetLat = bestLat * 0.5;
  } else {
    targetLat = bestLat * 0.8 + targetLat * 0.2;
  }

  // Pip's cut: steer through the dirt chord when it is coming up
  let target = geo.pointAt(wantFrac, targetLat);
  k.cutting = false;
  if (habit === 'shortcut' && ctx.shortcutWindow && ctx.shortcutWindow(k)) {
    target = ctx.shortcutTarget(k);
    k.cutting = true;
  }

  // pit call: worn tires buy fresh rubber at limiter speed — the fork is real
  // for rivals too, and you can watch them pay for it on the start straight
  const pitWindow = near.frac > 0.905 || near.frac < 0.075;
  k.inPitLane = false;
  if (k.wantsPit && pitWindow && k.pitTimer <= 0) {
    target = geo.pointAt(near.frac + look * 0.8, -(geo.half + 74));
    k.inPitLane = true;
  }

  const want = Math.atan2(target.y - k.y, target.x - k.x);
  const diff = angleDiff(want, k.angle);
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // braking by curvature ahead; Gus brakes late, Mabel never brakes late
  const ahead = geo.pointAt(near.frac + look * 2.1, 0);
  const curve = Math.abs(ahead.curve);
  const brakeAt = habit === 'late-braker' ? 0.085 : habit === 'metronome' ? 0.045 : 0.06;
  let throttle = 1;
  if (k.inPitLane) throttle = speed > 165 ? -0.4 : 0.55; // limiter, then the box
  else if (curve > brakeAt && speed > 300 * skill + 60) throttle = habit === 'late-braker' ? 0.25 : -0.15;
  if (Math.abs(diff) > 1.15) throttle = Math.min(throttle, 0.2);

  // drift the sharp ones if you are Otto, or anyone with charge to gain
  const drift = !k.inPitLane && ((habit === 'drifter' && curve > 0.05 && speed > 260) ||
                (curve > 0.075 && speed > 330 && Math.abs(steer) > 0.7));

  // mild rubber-banding keeps the pack honest without teleporting anyone
  const leader = Math.max(...karts.map(o => o.progress));
  const behind = leader - k.progress;
  k.pace = skill * (behind > 0.10 ? 1.035 : behind < 0.01 && k.place === 1 ? 0.985 : 1.0);

  // item use: Rosa waits for the final lap's last corners; others use with intent
  let useItem = false;
  if (k.item && k.spinTime <= 0) {
    const finalLap = k.lap >= ctx.laps;
    if (k.item.id === 'taffy' || k.item.id === 'kite') useItem = Math.abs(diff) < 0.25 && curve < 0.04;
    else if (k.item.id === 'oil') useItem = player && (k.progress - player.progress) > 0 && (k.progress - player.progress) < 0.03;
    else if (k.item.id === 'bubble' || k.item.id === 'anchor') useItem = rng.chance(0.01);
    else if (k.item.id === 'confetti' || k.item.id === 'magnet') useItem = rng.chance(0.02);
    if (habit === 'item-hoarder' && !(finalLap && near.frac > 0.72)) useItem = false;
  }

  return { steer, throttle, drift, useItem, targetLat };
}

function playerLineLat(player, geo) {
  const near = geo.nearest(player.x, player.y, player.hint);
  return near.lateral;
}
