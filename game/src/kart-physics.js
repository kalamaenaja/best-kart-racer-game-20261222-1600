// kart-physics.js — arcade kart feel with intent. Steering turns the nose; velocity
// chases the nose at a rate set by GRIP. Grip comes from the surface and from the
// rubber laid on it: on the dark line the kart bites and corners flat, off it the
// pale dust lets the tail step out. Drift trades grip for angle and banks a boost.
// A hit spins the kart exactly once — one full turn, then control returns.
export const KART = {
  topSpeed: 470,        // world units / second on rubbered asphalt
  accel: 330,
  brake: 520,
  reverseTop: 130,
  turnRate: 2.55,       // rad/s at full lock, scaled by speed
  driftTurnBonus: 1.45,
};

export function makeKartState(racer, x, y, angle) {
  return {
    racer, x, y, angle, vx: 0, vy: 0, speed: 0,
    steer: 0, throttle: 0, drifting: false, driftCharge: 0, driftDir: 0,
    boostTime: 0, boostPower: 0, spinTime: 0, spinAngle: 0, stunTime: 0,
    item: null, roulette: 0, shieldTime: 0, anchorTime: 0, magnetTarget: null, magnetTime: 0,
    lap: 1, progress: 0, lastFrac: 0, place: 8, finished: false, finishTime: 0,
    bestLap: Infinity, lapStart: 0, hint: -1, surface: 'asphalt', grip: 0,
    offLineTime: 0, lineTime: 0, slip: 0, wheelSpin: 0, nameFlash: 0,
    // consequence state: tires wear, bodywork bends, dirt sticks — all of it
    // shows on the kart and all of it costs grip until a pit stop pays it off
    wear: 0, damage: 0, dirt: 0, pits: 0, pitTimer: 0, pitCooldown: 0,
    wantsPit: false, intent: '', intentT: 0, overtakes: 0,
  };
}

// surface grip multipliers: asphalt rewards the rubber line; dust punishes greed.
export function surfaceGrip(kind, rubberGrip, anchor) {
  if (anchor) return 1.0;
  switch (kind) {
    case 'asphalt': return 0.55 + rubberGrip * 0.55;          // 0.55 dusty .. 1.10 on the line
    case 'apron': return 0.48 + rubberGrip * 0.30;
    case 'shortcut-dirt': return 0.54 + rubberGrip * 0.62;    // the cut gets faster as rubber builds
    case 'grass': return 0.34;
    case 'pit': return 0.88;             // pit lane: clean concrete, slow by rule
    default: return 0.5;
  }
}
export function surfaceDrag(kind, anchor) {
  if (anchor) return 0.12;
  return kind === 'grass' ? 1.5 : kind === 'shortcut-dirt' ? 0.24 : kind === 'apron' ? 0.35 : kind === 'pit' ? 0.30 : 0.10;
}

export function stepKart(k, input, env, dt) {
  // worn tires and bent bodywork tax every corner; the anchor still plants you
  const wearTax = k.anchorTime > 0 ? 0.35 : 1;
  const grip = surfaceGrip(env.surface, env.rubberGrip, k.anchorTime > 0)
    * (1 - (k.wear * 0.24 + k.damage * 0.10) * wearTax);
  k.grip = grip; k.surface = env.surface;
  const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
  const fwdSpeed = k.vx * fx + k.vy * fy;
  k.speed = fwdSpeed;

  if (k.spinTime > 0) {
    k.spinTime -= dt;
    k.spinAngle += dt * Math.PI * 2 / 0.85; // exactly one full turn
    k.vx *= Math.pow(0.25, dt); k.vy *= Math.pow(0.25, dt);
    if (k.spinTime <= 0) { k.spinAngle = 0; k.stunTime = 0.25; }
  } else if (k.stunTime > 0) {
    k.stunTime -= dt;
    k.vx *= Math.pow(0.4, dt); k.vy *= Math.pow(0.4, dt);
  } else {
    // steering: less authority at crawl, full in the band, calmer flat-out
    const speedBand = Math.min(1, Math.abs(fwdSpeed) / 130) * (1 - Math.max(0, Math.abs(fwdSpeed) - 380) / 700);
    const wantDrift = input.drift && Math.abs(input.steer) > 0.25 && fwdSpeed > 190;
    if (wantDrift && !k.drifting) { k.drifting = true; k.driftDir = Math.sign(input.steer); k.driftCharge = 0; }
    if (k.drifting) {
      if (!input.drift || fwdSpeed < 130) {
        // release: banked charge becomes boost — drift with intent, boost that reads
        if (k.driftCharge > 0.45) { const tier2 = k.driftCharge > 1.2; k.boostTime = Math.max(k.boostTime, 0.55 + k.driftCharge * 0.5); k.boostPower = tier2 ? 1.4 : 1; }
        k.drifting = false; k.driftCharge = 0;
      } else {
        k.driftCharge = Math.min(1.6, k.driftCharge + dt * (0.55 + grip * 0.5));
      }
    }
    const turn = KART.turnRate * speedBand * (k.drifting ? KART.driftTurnBonus : 1) * (0.72 + grip * 0.38);
    k.angle += input.steer * turn * dt * (fwdSpeed < 0 ? -1 : 1);
    k.steer = input.steer;

    // engine — in the pit box the crew holds you; in the lane the limiter does
    if (k.pitTimer > 0) input = { ...input, throttle: fwdSpeed > 12 ? -1 : 0, steer: 0, drift: false };
    const boost = k.boostTime > 0 ? 260 * k.boostPower : 0;
    let top = KART.topSpeed * (0.82 + grip * 0.26) * (1 - k.wear * 0.07 - k.damage * 0.05) + boost;
    if (env.surface === 'pit') top = Math.min(top, 175);
    if (input.throttle > 0) {
      const a = KART.accel * input.throttle * (1 - Math.max(0, fwdSpeed) / (top * 1.15));
      k.vx += fx * a * dt; k.vy += fy * a * dt;
    } else if (input.throttle < 0) {
      if (fwdSpeed > 24) { k.vx -= fx * KART.brake * dt; k.vy -= fy * KART.brake * dt; }
      else if (fwdSpeed > -KART.reverseTop) { k.vx -= fx * 190 * dt; k.vy -= fy * 190 * dt; }
    }
    if (k.boostTime > 0) { k.boostTime -= dt; k.vx += fx * 300 * dt; k.vy += fy * 300 * dt; }
  }

  // lateral grip: velocity rotates toward the nose; rubber makes it snap, dust lets it slide
  const nfx = Math.cos(k.angle), nfy = Math.sin(k.angle);
  const fwd = k.vx * nfx + k.vy * nfy;
  const lat = -k.vx * nfy + k.vy * nfx;
  const latKill = Math.min(1, (k.drifting ? 1.6 : 7.5) * grip * dt);
  const newLat = lat * (1 - latKill);
  k.slip = Math.abs(lat);
  const drag = surfaceDrag(env.surface, k.anchorTime > 0);
  const dragF = Math.pow(Math.max(0.05, 1 - drag * 0.55), dt);
  k.vx = (nfx * fwd - nfy * newLat) * dragF;
  k.vy = (nfy * fwd + nfx * newLat) * dragF;

  k.x += k.vx * dt; k.y += k.vy * dt;
  k.wheelSpin += fwd * dt * 0.06;
  if (k.pitCooldown > 0) k.pitCooldown -= dt;
  if (k.intentT > 0) k.intentT -= dt;
  if (k.shieldTime > 0) k.shieldTime -= dt;
  if (k.roulette > 0) k.roulette -= dt;
  if (k.kiteTime > 0) k.kiteTime -= dt;
  if (k.anchorTime > 0) k.anchorTime -= dt;
  if (k.anchorTime > 0) k.anchorTime -= dt;
  if (k.nameFlash > 0) k.nameFlash -= dt;
  return grip;
}

// A hit: shield pops and saves you, otherwise exactly one spin.
export function hitKart(k, cause) {
  if (k.spinTime > 0 || k.finished) return 'already';
  if (k.shieldTime > 0) { k.shieldTime = 0; return 'shielded'; }
  k.spinTime = 0.85; k.spinAngle = 0; k.drifting = false; k.driftCharge = 0;
  k.boostTime = 0; k.lastHitBy = cause;
  k.damage = Math.min(1, k.damage + 0.16);   // the spin bends something — it shows
  k.wear = Math.min(1, k.wear + 0.05);
  return 'spun';
}
