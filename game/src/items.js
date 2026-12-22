// items.js — named items that read before they hit. Item boxes sit in rows across the
// track; what you draw depends on where you run: leaders get defence, the back of the
// field gets comebacks. Every item announces itself in the world and in the tower.
export const ITEMS = {
  taffy:   { id: 'taffy',   name: 'TURBO TAFFY',   icon: '🍬', color: '#ff5d8f', desc: 'A chewy boost. Stretches, then snaps you forward.' },
  oil:     { id: 'oil',     name: 'OIL TIN',       icon: '🛢', color: '#334155', desc: 'Drop a slick. Whoever crosses it spins — exactly once.' },
  bubble:  { id: 'bubble',  name: 'SOAP BUBBLE',   icon: '🫧', color: '#7dd3fc', desc: 'One clean shield. Pops on the first hit, saves the spin.' },
  magnet:  { id: 'magnet',  name: 'MAGNET HOOK',   icon: '🧲', color: '#e63b2e', desc: 'Latch onto the kart ahead and reel yourself to their bumper.' },
  confetti:{ id: 'confetti',name: 'CONFETTI POP',  icon: '🎉', color: '#f59e0b', desc: 'A party cannon for the kart ahead. They spin in the streamers.' },
  anchor:  { id: 'anchor',  name: 'RUBBER ANCHOR', icon: '⚓', color: '#0ea5e9', desc: 'Plant grip anywhere: full traction for six seconds, any surface.' },
  kite:    { id: 'kite',    name: 'TAILWIND KITE', icon: '🪁', color: '#22c55e', desc: 'A kite catches the fairground wind. Long, gentle, relentless.' },
};

// weighted draw by race position (1 = leading). Comebacks live at the back.
const TABLES = {
  front: [['oil', 30], ['bubble', 30], ['taffy', 25], ['anchor', 15]],
  mid:   [['taffy', 30], ['confetti', 20], ['bubble', 20], ['oil', 15], ['kite', 15]],
  back:  [['magnet', 30], ['kite', 30], ['taffy', 25], ['confetti', 15]],
};
export function drawItem(rng, place, fieldSize) {
  const table = place <= 2 ? TABLES.front : place >= fieldSize - 2 ? TABLES.back : TABLES.mid;
  let total = 0; for (const [, w] of table) total += w;
  let roll = rng.next() * total;
  for (const [id, w] of table) { roll -= w; if (roll <= 0) return ITEMS[id]; }
  return ITEMS.taffy;
}

// Item boxes: rows across the asphalt at the track's item fractions.
export function makeItemBoxes(geo, track) {
  const boxes = [];
  for (const frac of track.itemRows) {
    for (const lat of [-0.55, -0.18, 0.18, 0.55]) {
      const p = geo.pointAt(frac, lat * geo.half);
      boxes.push({ x: p.x, y: p.y, frac, active: true, respawn: 0, bob: Math.random() * 6 });
    }
  }
  return boxes;
}

export function updateItemBoxes(boxes, dt, karts, rng, onPickup) {
  for (const b of boxes) {
    if (!b.active) {
      b.respawn -= dt;
      if (b.respawn <= 0) b.active = true;
      continue;
    }
    for (const k of karts) {
      if (k.item || k.finished) continue;
      const d = Math.hypot(k.x - b.x, k.y - b.y);
      if (d < 34) {
        b.active = false; b.respawn = 4.5;
        k.item = drawItem(rng, k.place, karts.length); k.roulette = 0.75;
        onPickup && onPickup(k, k.item);
        break;
      }
    }
  }
}

// Dropped hazards (oil) and travelling effects live in the race state; these helpers
// describe their look so render and physics agree.
export const OIL_RADIUS = 30;
export const CONFETTI_RANGE = 340;
export const MAGNET_RANGE = 560;
