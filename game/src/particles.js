// particles.js — dust off the pale line, rubber smoke in a drift, exhaust putts,
// boost sparks, finish-line confetti rain. Particles say what the surface is doing
// to the kart before the grip meter does.
export function makeParticles() {
  const pool = [];
  return {
    pool,
    emit(x, y, vx, vy, life, size, color, grow = 1.6) {
      if (pool.length > 900) pool.splice(0, pool.length - 900);
      pool.push({ x, y, vx, vy, life, maxLife: life, size, color, grow });
    },
    // called per kart per frame from the race loop
    kartTrail(k, dt, rng) {
      const spd = Math.hypot(k.vx, k.vy);
      if (spd < 90) return;
      const bx = k.x - Math.cos(k.angle) * 22, by = k.y - Math.sin(k.angle) * 22;
      const px = -Math.sin(k.angle), py = Math.cos(k.angle);
      if (k.surface === 'grass' || k.surface === 'shortcut-dirt' || (k.surface === 'asphalt' && k.grip < 0.72)) {
        // dust: pale off the line, brown on dirt, green on grass
        const color = k.surface === 'grass' ? 'rgba(110,180,80,' : k.surface === 'shortcut-dirt' ? 'rgba(201,161,94,' : 'rgba(232,220,192,';
        for (const side of [-13, 13]) {
          if (rng.next() < 0.75) {
            this.emit(bx + px * side, by + py * side,
              -k.vx * 0.22 + rng.range(-26, 26), -k.vy * 0.22 + rng.range(-26, 26),
              rng.range(0.4, 0.85), rng.range(5, 10), color, 2.4);
          }
        }
      }
      if (k.drifting) {
        for (const side of [-14, 14]) {
          this.emit(bx + px * side, by + py * side,
            -k.vx * 0.16 + rng.range(-18, 18), -k.vy * 0.16 + rng.range(-18, 18),
            rng.range(0.35, 0.7), rng.range(6, 11), 'rgba(245,245,250,', 2.8);
        }
        if (k.driftCharge > 0.45 && rng.next() < 0.8) {
          this.emit(bx, by, rng.range(-90, 90), rng.range(-90, 90),
            0.28, 3, k.driftCharge > 1.05 ? 'rgba(255,138,46,' : 'rgba(255,210,63,', 0.6);
        }
      }
      if (k.boostTime > 0 && rng.next() < 0.9) {
        this.emit(bx, by, -k.vx * 0.5 + rng.range(-30, 30), -k.vy * 0.5 + rng.range(-30, 30),
          0.32, rng.range(4, 8), 'rgba(255,176,32,', 1.8);
      }
    },
    confettiRain(x, y, rng, n = 90) {
      const cols = ['rgba(230,59,46,', 'rgba(245,158,11,', 'rgba(34,197,94,', 'rgba(14,165,233,', 'rgba(236,72,153,', 'rgba(255,210,63,'];
      for (let i = 0; i < n; i++) {
        this.emit(x + rng.range(-160, 160), y + rng.range(-60, 60),
          rng.range(-70, 70), rng.range(-40, 90), rng.range(0.9, 1.9),
          rng.range(3.5, 6.5), cols[i % cols.length], 0.9);
      }
    },
    step(dt) {
      for (let i = pool.length - 1; i >= 0; i--) {
        const p = pool[i];
        p.life -= dt;
        if (p.life <= 0) { pool.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= Math.pow(0.35, dt); p.vy *= Math.pow(0.35, dt);
        p.size *= 1 + (p.grow - 1) * dt * 2.2;
      }
    },
    draw(ctx) {
      for (const p of pool) {
        const a = Math.max(0, Math.min(0.5, p.life / p.maxLife * 0.55));
        ctx.fillStyle = p.color + a + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
      }
    },
  };
}
