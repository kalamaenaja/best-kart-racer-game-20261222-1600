// track-geometry.js — turns a track's control points into a sampled centerline and
// answers the questions physics and AI ask every tick: where am I on the lap, how far
// from the asphalt edge, which way does the road point, what surface is under me.
export function buildGeometry(track) {
  const sc = track.scale || 1;
  const pts = track.points.map(([x, y]) => [x * sc, y * sc]);
  const samples = [];
  const per = 26; // samples per control segment
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      samples.push({ x, y });
    }
  }
  const n = samples.length;
  let length = 0;
  for (let i = 0; i < n; i++) {
    const a = samples[i], b = samples[(i + 1) % n];
    const dx = b.x - a.x, dy = b.y - a.y;
    const seg = Math.hypot(dx, dy);
    a.seg = seg; a.dist = length; length += seg;
    a.angle = Math.atan2(dy, dx);
    a.nx = -dy / (seg || 1); a.ny = dx / (seg || 1); // left normal
  }
  // curvature per sample (signed), smoothed — AI braking and corner names read this
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let k = -4; k <= 4; k++) {
      const a = samples[(i + k + n) % n], b = samples[(i + k + 1 + n) % n];
      let d = b.angle - a.angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      c += d;
    }
    samples[i].curve = c / 9;
  }
  const half = track.width / 2;
  // coarse spatial grid for nearest-sample lookups
  const cell = 90;
  const grid = new Map();
  samples.forEach((s, i) => {
    const key = Math.floor(s.x / cell) + ',' + Math.floor(s.y / cell);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(i);
  });

  function nearest(x, y, hint = -1) {
    let best = -1, bestD = Infinity;
    const consider = (i) => {
      const s = samples[i];
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    };
    if (hint >= 0) { for (let k = -30; k <= 30; k++) consider((hint + k + n) % n); }
    else {
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      for (let r = 0; r <= 6 && best < 0; r++) {
        for (let gx = cx - r; gx <= cx + r; gx++) for (let gy = cy - r; gy <= cy + r; gy++) {
          const arr = grid.get(gx + ',' + gy);
          if (arr) arr.forEach(consider);
        }
      }
      if (best < 0) for (let i = 0; i < n; i += 4) consider(i);
    }
    const s = samples[best];
    const lateral = (x - s.x) * s.nx + (y - s.y) * s.ny;
    return { index: best, sample: s, lateral, dist: s.dist, frac: s.dist / length, off: Math.abs(lateral) - half };
  }

  function pointAt(frac, lateral = 0) {
    const target = ((frac % 1) + 1) % 1 * length;
    let lo = 0, hi = n - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (samples[mid].dist < target) lo = mid + 1; else hi = mid; }
    const s = samples[lo];
    return { x: s.x + s.nx * lateral, y: s.y + s.ny * lateral, angle: s.angle, index: lo, curve: s.curve };
  }

  // shortcut: a dirt chord between two lap fractions; surface query knows it
  const scA = pointAt(track.shortcut.from, 0), scB = pointAt(track.shortcut.to, 0);
  function shortcutDist(x, y) {
    const vx = scB.x - scA.x, vy = scB.y - scA.y;
    const t = Math.max(0, Math.min(1, ((x - scA.x) * vx + (y - scA.y) * vy) / (vx * vx + vy * vy)));
    const px = scA.x + vx * t, py = scA.y + vy * t;
    return { d: Math.hypot(x - px, y - py), t };
  }

  function surfaceAt(x, y, hint = -1) {
    const near = nearest(x, y, hint);
    if (near.off <= 6) return { kind: 'asphalt', near };
    // pit lane: the painted lane inside the start straight (frac wraps past 0),
    // where the garages stand — fresh rubber lives here, at limiter speed
    const inPitFrac = near.frac > 0.938 || near.frac < 0.072;
    if (inPitFrac && near.lateral < -(half + 42) && near.lateral > -(half + 112)) {
      return { kind: 'pit', near };
    }
    const sc = shortcutDist(x, y);
    if (sc.d < half * 0.72) return { kind: 'shortcut-dirt', near, sc };
    if (near.off <= 26) return { kind: 'apron', near };
    return { kind: 'grass', near };
  }

  return { samples, length, half, nearest, pointAt, surfaceAt, shortcutEnds: { a: scA, b: scB }, shortcutDist };
}
