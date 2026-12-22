// rubber.js — the law of this world. Every kart lays rubber where it drives; the
// track remembers. Rubbered asphalt grips: you corner faster on a laid line and
// skate on the dusty pale stuff off it. Fresh rubber (this lap) grips most; it
// cures darker and keeps most of its bite. The grid is the memory, the offscreen
// canvas is how the player reads it — a dark ribbon growing lap by lap.
export const RUBBER_CELL = 26;

export function makeRubberField(geo) {
  const cells = new Map(); // "cx,cy" -> {amount 0..1, fresh 0..1, owner}
  const stamps = [];       // draw queue for the persistent layer
  let totalLaid = 0;

  function key(x, y) { return Math.floor(x / RUBBER_CELL) + ',' + Math.floor(y / RUBBER_CELL); }

  function deposit(x, y, strength, ownerId) {
    const k = key(x, y);
    let c = cells.get(k);
    if (!c) { c = { amount: 0, fresh: 0, owner: ownerId, shares: {} }; cells.set(k, c); }
    const before = c.amount;
    c.amount = Math.min(1, c.amount + strength);
    c.fresh = Math.min(1, c.fresh + strength * 1.6);
    c.shares[ownerId] = (c.shares[ownerId] || 0) + strength;
    if (c.shares[ownerId] >= (c.shares[c.owner] || 0)) c.owner = ownerId;
    totalLaid += c.amount - before;
    stamps.push({ x, y, a: Math.min(0.62, 0.17 + strength * 9), fresh: c.fresh });
    if (stamps.length > 4000) stamps.splice(0, stamps.length - 4000);
  }

  // grip bonus 0..1 at a point, averaged over the kart's footprint
  function gripAt(x, y) {
    let sum = 0, wsum = 0;
    for (const [dx, dy, w] of [[0, 0, 2], [18, 0, 1], [-18, 0, 1], [0, 18, 1], [0, -18, 1]]) {
      const c = cells.get(key(x + dx, y + dy));
      if (c) sum += (c.amount * 0.75 + c.fresh * 0.45) * w;
      wsum += w;
    }
    return Math.min(1, sum / wsum * 1.35);
  }

  function ownerAt(x, y) {
    const c = cells.get(key(x, y));
    return c && c.amount > 0.25 ? c.owner : null;
  }

  // fresh rubber cures over time; cured rubber stays for the whole race
  function cure(dt) {
    for (const c of cells.values()) if (c.fresh > 0) c.fresh = Math.max(0, c.fresh - dt * 0.012);
  }

  // pre-lay a faint historic line (last year's final) so lap 1 already has a choice:
  // follow the ghosts' line for grip, or lay your own somewhere braver.
  function seedHistoricLine(geoRef, rng) {
    const n = geoRef.samples.length;
    for (let i = 0; i < n; i += 2) {
      const s = geoRef.samples[i];
      const lat = Math.sin(i / n * Math.PI * 6) * geoRef.half * 0.42 + rng.range(-8, 8);
      const x = s.x + s.nx * lat, y = s.y + s.ny * lat;
      const k = key(x, y);
      let c = cells.get(k);
      if (!c) { c = { amount: 0, fresh: 0, owner: 'ghost', shares: { ghost: 0.3 } }; cells.set(k, c); }
      c.amount = Math.min(0.72, c.amount + 0.42);
      stamps.push({ x, y, a: 0.24, fresh: 0 });
    }
  }

  return { cells, stamps, deposit, gripAt, ownerAt, cure, seedHistoricLine, get totalLaid() { return totalLaid; } };
}

// Draws queued rubber stamps onto the persistent world layer (called once per frame).
export function flushRubberStamps(layerCtx, field) {
  const ctx = layerCtx;
  for (const s of field.stamps) {
    ctx.fillStyle = s.fresh > 0.35 ? `rgba(18,16,22,${s.a})` : `rgba(30,28,36,${s.a * 0.8})`;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 27, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  field.stamps.length = 0;
}
