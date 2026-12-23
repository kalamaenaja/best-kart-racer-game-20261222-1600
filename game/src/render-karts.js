// render-karts.js — every racer individually drawn: fixed number, kart build
// (Bruno wide, Pip small, Vera long), livery, driver gear (crescent, horns, leaf,
// bun, fin, rose, beard, star). State readable at a glance: boost flames, drift
// smoke, shield, magnet line, spin stars — and consequence: worn tires pale,
// dirt sticks, scuffs multiply, a bent wing smokes. Name tag carries place,
// number, style and tire wear; intent banners name what a rival is doing now.
export function drawKart(ctx, k, time, isPlayer, dusk = false) {
  const r = k.racer;
  ctx.save();
  ctx.translate(k.x, k.y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(4, 7, 30, 19, 0, 0, 7); ctx.fill();

  // boost flames behind, length by power — boost that reads
  if (k.boostTime > 0) {
    const flick = 0.75 + Math.sin(time * 42 + k.x) * 0.25;
    const len = (44 + k.boostPower * 34) * flick;
    ctx.save(); ctx.rotate(k.angle);
    for (const off of [-11, 11]) {
      const grad = ctx.createLinearGradient(-24, off, -24 - len, off);
      if (k.boostPower > 1.1) { grad.addColorStop(0, '#eaf6ff'); grad.addColorStop(0.35, '#7dd3fc'); grad.addColorStop(0.7, '#2563eb'); grad.addColorStop(1, 'rgba(37,99,235,0)'); }
      else { grad.addColorStop(0, '#fff7cc'); grad.addColorStop(0.35, '#ffb020'); grad.addColorStop(0.7, '#ff5d2e'); grad.addColorStop(1, 'rgba(255,60,20,0)'); }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-22, off - 7); ctx.lineTo(-24 - len, off); ctx.lineTo(-22, off + 7);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  if (dusk) {
    ctx.save(); ctx.rotate(k.angle);
    const grad = ctx.createLinearGradient(30, 0, 190, 0);
    grad.addColorStop(0, 'rgba(255,240,180,0.34)');
    grad.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(30, -13); ctx.lineTo(195, -52); ctx.lineTo(195, 52); ctx.lineTo(30, 13);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.rotate(k.angle + (k.spinTime > 0 ? k.spinAngle : 0));
  const build = r.build || [1, 1];
  ctx.scale(build[0], build[1]); // Bruno is a wall, Pip is a whisper
  const steerVis = (k.steer || 0) * 0.42;

  // wheels (front pair steers) — worn tires go pale and bald, tread fades out
  const wear = k.wear || 0, damage = k.damage || 0;
  const tireCol = wear > 0.75 ? '#6b6257' : wear > 0.5 ? '#4a4238' : wear > 0.28 ? '#2c2c30' : '#15181d';
  const wheel = (x, y, steer) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(steer);
    ctx.fillStyle = tireCol;
    ctx.fillRect(-9, -5.5, 18, 11);
    if (wear < 0.72) { // tread blocks, gone when the tire is gone
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      for (let tx = -7; tx <= 7; tx += 4.6) ctx.fillRect(tx, -5.5, 2, 11);
    }
    ctx.fillStyle = r.stripe; ctx.fillRect(-3, -5.5, 6, 11); // team-colour hub
    ctx.fillStyle = '#e8edf3'; ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
    ctx.restore();
  };
  wheel(17, -19, steerVis); wheel(17, 19, steerVis);
  wheel(-17, -20, 0); wheel(-17, 20, 0);

  // body: nose, side pods, seat, wing — painted per racer
  ctx.fillStyle = r.kart;
  roundRect(ctx, -24, -17, 50, 34, 10); ctx.fill();
  ctx.fillStyle = shade(r.kart, -28);
  roundRect(ctx, -24, -17, 50, 9, 5); ctx.fill();
  roundRect(ctx, -24, 8, 50, 9, 5); ctx.fill();
  // paint pattern per racer: flames, stars, checker, bolts — distinct at a glance
  ctx.save();
  roundRect(ctx, -24, -17, 50, 34, 10); ctx.clip();
  if (r.id === 'you') {
    ctx.fillStyle = '#ffd23f'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const [sx, sy] of [[-15, -8], [0, 9], [13, -7]]) ctx.fillText('★', sx, sy + 5);
    ctx.strokeStyle = 'rgba(255,210,63,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-24, 13); ctx.lineTo(24, -13); ctx.stroke();
  } else if (r.id === 'otto') {
    ctx.fillStyle = '#f97316';
    for (const fy of [-12, -4, 4, 12]) {
      ctx.beginPath();
      ctx.moveTo(-24, fy - 4); ctx.quadraticCurveTo(-2, fy, 16, fy + 1);
      ctx.quadraticCurveTo(-2, fy + 5, -24, fy + 4); ctx.closePath(); ctx.fill();
    }
  } else if (r.id === 'rosa') {
    ctx.fillStyle = '#fbcfe8'; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const [sx, sy] of [[-14, -9], [2, 8], [12, -8], [-6, 0]]) ctx.fillText('★', sx, sy + 4);
  } else if (r.id === 'gus') {
    for (let cx = 0; cx < 6; cx++) for (let cy = 0; cy < 4; cy++) {
      if ((cx + cy) % 2) continue;
      ctx.fillStyle = 'rgba(248,250,252,0.5)';
      ctx.fillRect(-24 + cx * 9, -17 + cy * 9, 9, 9);
    }
  } else if (r.id === 'vera') {
    ctx.strokeStyle = '#c9a7ff'; ctx.lineWidth = 3;
    for (const off of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(-24, off); ctx.lineTo(-6, off - 6); ctx.lineTo(2, off + 2); ctx.lineTo(20, off - 4);
      ctx.stroke();
    }
  } else if (r.id === 'pip') {
    ctx.fillStyle = '#bbf7d0';
    for (const [sx, sy] of [[-16, 8], [-2, -10], [10, 9], [16, -4]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 4.4, 0, 7); ctx.fill();
    }
  } else if (r.id === 'mabel') {
    ctx.strokeStyle = 'rgba(186,230,253,0.85)'; ctx.lineWidth = 3.4;
    for (const off of [-9, 0, 9]) {
      ctx.beginPath();
      for (let x = -24; x <= 24; x += 8) ctx.lineTo(x, off + Math.sin(x / 7) * 3.4);
      ctx.stroke();
    }
  } else if (r.id === 'bruno') {
    ctx.fillStyle = 'rgba(253,230,138,0.85)';
    for (const [sx, sy] of [[-15, -8], [0, 9], [13, -7]]) {
      ctx.beginPath(); ctx.ellipse(sx, sy, 7, 4.6, 0.5, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
  // nose cone + stripe
  ctx.fillStyle = r.kart;
  ctx.beginPath(); ctx.moveTo(24, -11); ctx.lineTo(38, 0); ctx.lineTo(24, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = r.stripe;
  ctx.fillRect(6, -4, 30, 8);
  ctx.fillRect(-22, -3, 12, 6);
  // rear wing — bends further with every hit, and stays bent until the pit
  ctx.save(); ctx.translate(-27, 0); ctx.rotate(damage * 0.38);
  ctx.fillStyle = shade(r.kart, -40);
  roundRect(ctx, -5, -21, 9, 42, 3); ctx.fill();
  ctx.fillStyle = r.stripe; ctx.fillRect(-5, -21, 9, 6); ctx.fillRect(-5, 15, 9, 6);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.save(); ctx.rotate(-Math.PI / 2);
  ctx.fillText(String(r.number ?? k.gridSlot ?? ''), 0, 4);
  ctx.restore(); ctx.restore();
  // number roundel on the nose + twin exhausts
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(17, 0, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#111827'; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(r.number ?? k.gridSlot ?? ''), 17, 4.5);
  // side-pod number roundels, both flanks
  for (const sy of [-12.5, 12.5]) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(-8, sy, 6.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.font = '900 8.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(r.number ?? ''), -8, sy + 3);
  }
  ctx.fillStyle = '#9aa5b1';
  ctx.fillRect(-30, -13, 7, 5); ctx.fillRect(-30, 8, 7, 5);
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(-31, -12, 3, 3); ctx.fillRect(-31, 9, 3, 3);
  // seat + driver torso/arms/helmet
  ctx.fillStyle = '#1f2937';
  roundRect(ctx, -16, -12, 24, 24, 7); ctx.fill();
  ctx.fillStyle = r.suit;
  ctx.beginPath(); ctx.ellipse(-4, 0, 11, 12.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = r.suit; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(13, -7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(13, 7); ctx.stroke();
  // steering wheel
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(15, 0, 4.5, 8.5, 0, 0, 7); ctx.stroke();
  // helmet with stripe + visor
  ctx.fillStyle = r.helmet;
  ctx.beginPath(); ctx.arc(-3, 0, 10.5, 0, 7); ctx.fill();
  ctx.fillStyle = r.kart;
  ctx.beginPath(); ctx.arc(-3, 0, 10.5, -0.5, 0.5); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  ctx.beginPath(); ctx.ellipse(3.5, 0, 4.6, 7.6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.arc(-7, -5, 3.4, 0, 7); ctx.fill();
  drawDriverGear(ctx, r, time);
  // scarf fluttering behind the helmet, faster = flatter
  const scarfLen = 12 + Math.min(20, Math.abs(k.speed) * 0.045);
  ctx.strokeStyle = r.suit; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(-11 - scarfLen * 0.6, Math.sin(time * 11 + k.x * 0.05) * 5, -11 - scarfLen, Math.sin(time * 13 + k.y * 0.05) * 7);
  ctx.stroke();

  // consequence on the bodywork: dirt splatter, scuffs, a cracked nose
  const dirt = k.dirt || 0;
  if (dirt > 0.08) {
    ctx.fillStyle = `rgba(120,88,48,${0.25 + dirt * 0.5})`;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996 + (r.number || 0);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (10 + (i % 4) * 5), Math.sin(a) * (6 + (i % 3) * 5), 2 + (i % 3) * 1.6, 0, 7);
      ctx.fill();
    }
  }
  if (damage > 0.12) {
    ctx.strokeStyle = 'rgba(20,20,24,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    const scuffs = Math.min(7, 1 + Math.floor(damage * 7));
    for (let i = 0; i < scuffs; i++) {
      const a = i * 2.39996 + (r.number || 0) * 1.7;
      const sx = Math.cos(a) * 17, sy = Math.sin(a) * 11;
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy - 3); ctx.lineTo(sx + 5, sy + 4);
      ctx.moveTo(sx - 4, sy + 4); ctx.lineTo(sx + 6, sy - 2);
      ctx.stroke();
    }
    if (damage > 0.5) { // cracked nose cone
      ctx.beginPath();
      ctx.moveTo(36, 0); ctx.lineTo(27, -4); ctx.lineTo(30, 3); ctx.lineTo(22, 6);
      ctx.stroke();
    }
  }
  ctx.restore();

  // bent and smoking: a grey trail that says the pit fork is coming due
  if ((k.damage > 0.5 || k.wear > 0.85) && Math.abs(k.speed) > 60) {
    const bx = k.x - Math.cos(k.angle) * 34, by = k.y - Math.sin(k.angle) * 34;
    for (let i = 0; i < 4; i++) {
      const t = (time * 1.7 + i * 0.25 + (r.number || 0) * 0.13) % 1;
      ctx.fillStyle = `rgba(90,90,98,${0.34 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(bx - Math.cos(k.angle) * t * 46, by - Math.sin(k.angle) * t * 46 - t * 14, 5 + t * 11, 0, 7);
      ctx.fill();
    }
  }

  // drift smoke + charge sparks (world space, behind the kart)
  if (k.drifting) {
    const bx = k.x - Math.cos(k.angle) * 24, by = k.y - Math.sin(k.angle) * 24;
    ctx.fillStyle = 'rgba(240,240,245,0.35)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(bx + (Math.sin(time * 30 + i * 2.1) * 7), by + (Math.cos(time * 26 + i * 1.7) * 7), 7 + i * 3.5, 0, 7);
      ctx.fill();
    }
    if (k.driftCharge > 0.45) {
      ctx.fillStyle = k.driftCharge > 1.05 ? '#ff8a2e' : '#ffd23f';
      for (let i = 0; i < 5; i++) {
        const a = time * 18 + i * 1.26;
        ctx.beginPath();
        ctx.arc(bx + Math.cos(a) * 13, by + Math.sin(a) * 13, 2.6, 0, 7);
        ctx.fill();
      }
    }
  }

  // rubber anchor planted: ring of grip under the kart
  if (k.anchorTime > 0) {
    ctx.save(); ctx.translate(k.x, k.y);
    ctx.strokeStyle = 'rgba(14,165,233,0.8)'; ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]); ctx.lineDashOffset = -time * 60;
    ctx.beginPath(); ctx.ellipse(0, 4, 46, 30, k.angle, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '26px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⚓', 0, -44);
    ctx.restore();
  }
  // tailwind kite towing above-behind
  if (k.kiteTime > 0) {
    const sway = Math.sin(time * 3.1 + k.x * 0.01) * 26;
    const kx = k.x - Math.cos(k.angle) * 95 + sway, ky = k.y - Math.sin(k.angle) * 95 - 46;
    ctx.strokeStyle = 'rgba(30,41,59,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(k.x, k.y);
    ctx.quadraticCurveTo((k.x + kx) / 2, (k.y + ky) / 2 + 18, kx, ky); ctx.stroke();
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(Math.sin(time * 3.1) * 0.24);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, 0); ctx.lineTo(0, 38); ctx.lineTo(-22, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#166534'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, 38); ctx.quadraticCurveTo(10, 58, -6, 74); ctx.stroke();
    ctx.restore();
  }
  // shield bubble
  if (k.shieldTime > 0) {
    const pulse = 1 + Math.sin(time * 5) * 0.04;
    ctx.strokeStyle = 'rgba(125,211,252,0.9)'; ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(125,211,252,0.16)';
    ctx.beginPath(); ctx.arc(k.x, k.y, 40 * pulse, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(k.x - 15, k.y - 17, 6, 0, 7); ctx.fill();
  }

  // anchor grip ring
  if (k.anchorTime > 0) {
    ctx.strokeStyle = 'rgba(14,165,233,0.85)'; ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time * 40;
    ctx.beginPath(); ctx.arc(k.x, k.y, 36, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }

  // spin stars — exactly one turn, stars say so
  if (k.spinTime > 0) {
    ctx.font = '17px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = time * 9 + i * 2.09;
      ctx.fillText('★', k.x + Math.cos(a) * 24, k.y - 26 + Math.sin(a) * 6);
    }
  }

  // name tag: place + name, player ringed
  if (isPlayer) {
    ctx.strokeStyle = 'rgba(255,210,63,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(k.x, k.y, 44 + Math.sin(time * 4) * 2.5, 0, 7); ctx.stroke();
  }
  // held item, individually drawn on the kart — you can see what Rosa is saving
  if (k.item && k.roulette <= 0) {
    const bx = k.x - Math.cos(k.angle) * 44 - Math.sin(k.angle) * 27;
    const by = k.y - Math.sin(k.angle) * 44 + Math.cos(k.angle) * 27;
    ctx.fillStyle = 'rgba(8,12,20,0.88)';
    ctx.beginPath(); ctx.arc(bx, by, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = k.item.color; ctx.lineWidth = 2.6; ctx.stroke();
    drawItemGlyph(ctx, k.item.id, bx, by, 10);
  }
  // turbo taffy: pink elastic strands stretching behind, about to snap
  if (k.boostTime > 0 && k.boostKind === 'taffy') {
    const ax = k.x - Math.cos(k.angle) * (86 + Math.sin(time * 22) * 10);
    const ay = k.y - Math.sin(k.angle) * (86 + Math.sin(time * 22) * 10);
    ctx.strokeStyle = 'rgba(255,93,143,0.9)'; ctx.lineCap = 'round';
    for (const off of [-13, 0, 13]) {
      ctx.lineWidth = off === 0 ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(k.x - Math.cos(k.angle) * 26 - Math.sin(k.angle) * off,
                 k.y - Math.sin(k.angle) * 26 + Math.cos(k.angle) * off);
      ctx.quadraticCurveTo((k.x + ax) / 2, (k.y + ay) / 2 + off, ax, ay);
      ctx.stroke();
    }
    drawItemGlyph(ctx, 'taffy', ax, ay, 13);
  }
}

// One glyph per item, drawn not emoji'd — the same mark on the kart, in the
// HUD slot and at the moment it lands on its victim.
export function drawItemGlyph(ctx, id, x, y, r) {
  ctx.save(); ctx.translate(x, y);
  const u = r / 10;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (id === 'taffy') {
    ctx.fillStyle = '#ff5d8f';
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(d * 4 * u, 0); ctx.lineTo(d * 10 * u, -5 * u); ctx.lineTo(d * 10 * u, 5 * u); ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, 5.6 * u, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd6e4'; ctx.beginPath(); ctx.arc(-1.8 * u, -1.8 * u, 1.8 * u, 0, 7); ctx.fill();
  } else if (id === 'oil') {
    ctx.fillStyle = '#1f2937'; roundRect(ctx, -5.5 * u, -7 * u, 11 * u, 14 * u, 2.4 * u); ctx.fill();
    ctx.fillStyle = '#475569'; ctx.fillRect(-5.5 * u, -2.6 * u, 11 * u, 2 * u); ctx.fillRect(-5.5 * u, 2.4 * u, 11 * u, 2 * u);
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath(); ctx.moveTo(0, -4.6 * u); ctx.quadraticCurveTo(3 * u, 0, 0, 1.4 * u); ctx.quadraticCurveTo(-3 * u, 0, 0, -4.6 * u); ctx.fill();
  } else if (id === 'bubble') {
    ctx.fillStyle = 'rgba(125,211,252,0.28)';
    ctx.beginPath(); ctx.arc(0, 0, 8.4 * u, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2.2 * u; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(-3 * u, -3.4 * u, 1.9 * u, 0, 7); ctx.fill();
  } else if (id === 'magnet') {
    ctx.strokeStyle = '#e63b2e'; ctx.lineWidth = 5 * u;
    ctx.beginPath(); ctx.arc(0, -1 * u, 5.6 * u, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5.6 * u, -1 * u); ctx.lineTo(-5.6 * u, 6 * u);
    ctx.moveTo(5.6 * u, -1 * u); ctx.lineTo(5.6 * u, 6 * u); ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-8 * u, 4.6 * u, 4.8 * u, 3.6 * u); ctx.fillRect(3.2 * u, 4.6 * u, 4.8 * u, 3.6 * u);
  } else if (id === 'confetti') {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(-3 * u, 8 * u); ctx.lineTo(3 * u, 8 * u); ctx.lineTo(6.4 * u, -2 * u); ctx.lineTo(-6.4 * u, -2 * u); ctx.closePath(); ctx.fill();
    const cols = ['#e63b2e', '#22c55e', '#0ea5e9', '#ec4899'];
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.save(); ctx.translate((i - 1.5) * 4.6 * u, (-5 - (i % 2) * 3.4) * u); ctx.rotate(i * 0.9);
      ctx.fillRect(-2.2 * u, -1.1 * u, 4.4 * u, 2.2 * u); ctx.restore();
    });
  } else if (id === 'anchor') {
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6 * u;
    ctx.beginPath(); ctx.arc(0, -6.4 * u, 2.8 * u, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -3.6 * u); ctx.lineTo(0, 7.4 * u);
    ctx.moveTo(-5 * u, -0.6 * u); ctx.lineTo(5 * u, -0.6 * u); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 1.4 * u, 6.4 * u, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    for (const d of [-1, 1]) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(d * 6.4 * u, 3.4 * u); ctx.lineTo(d * 8.6 * u, 0.2 * u); ctx.lineTo(d * 3.6 * u, 0.6 * u); ctx.closePath(); ctx.fill();
    }
  } else if (id === 'kite') {
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.moveTo(0, -9 * u); ctx.lineTo(6.4 * u, 0); ctx.lineTo(0, 9 * u); ctx.lineTo(-6.4 * u, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.moveTo(0, -9 * u); ctx.lineTo(6.4 * u, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#166534'; ctx.lineWidth = 1.8 * u;
    ctx.beginPath(); ctx.moveTo(0, 9 * u); ctx.quadraticCurveTo(4 * u, 12 * u, -2 * u, 14 * u); ctx.stroke();
  }
  ctx.restore();
}

// Nameplates with collision avoidance: intent is a strip inside the plate
// (never a second banner), plates stagger to candidate slots around their
// kart with a leader line, stay inside the frame, and keep out of the HUD
// panels whose screen rects the caller reserves. Player first, then anyone
// with an intent to read, then race order.
export function drawNameplates(ctx, race, cam, W, H, time, reserved = []) {
  const zoom = cam.zoom || 1;
  const s = Math.max(1, Math.min(1.38, 0.98 / zoom)); // readable at grid zoom
  const view = {
    x0: cam.x - W / 2 / zoom, x1: cam.x + W / 2 / zoom,
    y0: cam.y - H / 2 / zoom, y1: cam.y + H / 2 / zoom,
  };
  const blocked = reserved.map(r => ({
    x0: cam.x + (r.x - W / 2) / zoom, x1: cam.x + (r.x + r.w - W / 2) / zoom,
    y0: cam.y + (r.y - H / 2) / zoom, y1: cam.y + (r.y + r.h - H / 2) / zoom,
  }));
  const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0))
    * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const order = [...race.karts].sort((a, b) =>
    ((b === race.player) - (a === race.player))
    || ((b.intent ? 1 : 0) - (a.intent ? 1 : 0))
    || (a.place - b.place));
  const placed = [];
  const offsets = [
    [0, -84], [0, -138], [0, -192], [-132, -98], [132, -98],
    [-132, -152], [132, -152], [0, 56], [-132, 46], [132, 46],
    [0, -246], [-205, -118], [205, -118], [-205, -176], [205, -176],
    [-275, -92], [275, -92], [0, -302], [-275, -196], [275, -196],
  ];
  for (const k of order) {
    const sx = W / 2 + (k.x - cam.x) * zoom, sy = H / 2 + (k.y - cam.y) * zoom;
    if (sx < -90 || sx > W + 90 || sy < -70 || sy > H + 70) continue;
    const r = k.racer;
    const label = `${k.place} · #${r.number ?? ''} ${r.name}`;
    const sub = `${r.style || ''}${k.item && k.roulette <= 0 ? ' · ' + k.item.name : ''}`;
    ctx.font = `800 ${14 * s}px system-ui, sans-serif`;
    let w = ctx.measureText(label).width;
    ctx.font = `700 ${10.5 * s}px system-ui, sans-serif`;
    w = Math.max(w, ctx.measureText(sub).width + 58 * s);
    if (k.intent) {
      ctx.font = `900 ${11.5 * s}px system-ui, sans-serif`;
      w = Math.max(w, ctx.measureText(k.intent).width + 14 * s);
    }
    w += 26 * s;
    const h = (k.intent ? 55 : 36) * s;
    let best = null;
    offsets.forEach(([ox, oy], idx) => {
      let cx = k.x + ox * s, top = k.y + oy * s;
      cx = Math.max(view.x0 + w / 2 + 6, Math.min(view.x1 - w / 2 - 6, cx));
      top = Math.max(view.y0 + 6, Math.min(view.y1 - h - 6, top));
      const box = { x0: cx - w / 2, x1: cx + w / 2, y0: top, y1: top + h };
      let score = idx * 900 + Math.hypot(cx - k.x, top + h / 2 - k.y) * 2.2;
      for (const b of placed) score += overlap(box, b) * 42;
      for (const b of blocked) score += overlap(box, b) * 48;
      // never cover another kart's body if a slot elsewhere is free
      for (const o of race.karts) {
        if (o !== k && o.x > box.x0 - 24 && o.x < box.x1 + 24 && o.y > box.y0 - 18 && o.y < box.y1 + 18) score += 4200;
      }
      if (!best || score < best.score) best = { cx, top, box, score, idx };
    });
    placed.push(best.box);
    const { cx, top } = best;
    const isPlayer = k === race.player;
    // leader line when the plate had to move away from its kart
    if (best.idx > 0 || Math.abs(cx - k.x) > 26) {
      ctx.strokeStyle = isPlayer ? 'rgba(255,210,63,0.9)' : 'rgba(248,250,252,0.55)';
      ctx.lineWidth = 1.8 * s; ctx.setLineDash([5 * s, 4 * s]);
      ctx.beginPath();
      ctx.moveTo(cx, top + (top + h < k.y ? h : 0));
      ctx.lineTo(k.x, k.y - 30 * (top + h < k.y ? 1 : -1));
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = isPlayer ? '#ffd23f' : '#f8fafc';
      ctx.beginPath(); ctx.arc(k.x, k.y - 30 * (top + h < k.y ? 1 : -1), 3 * s, 0, 7); ctx.fill();
    }
    ctx.fillStyle = isPlayer ? 'rgba(122,20,8,0.94)' : 'rgba(10,14,20,0.84)';
    roundRect(ctx, cx - w / 2, top, w, h, 7 * s); ctx.fill();
    if (isPlayer) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2 * s;
      roundRect(ctx, cx - w / 2, top, w, h, 7 * s); ctx.stroke();
    }
    ctx.fillStyle = r.kart; ctx.fillRect(cx - w / 2, top + 3 * s, 6 * s, h - 6 * s);
    let ty = top;
    if (k.intent) {
      ctx.fillStyle = r.kart === '#111827' ? '#c2410c' : r.kart;
      roundRect(ctx, cx - w / 2 + 8 * s, ty + 3.5 * s, w - 12 * s, 16.5 * s, 4 * s); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
      ctx.font = `900 ${11.5 * s}px system-ui, sans-serif`;
      ctx.fillText(k.intent, cx + 2 * s, ty + 15.8 * s, w - 18 * s);
      ty += 20 * s;
    }
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = `800 ${14 * s}px system-ui, sans-serif`;
    ctx.fillText(label, cx + 3 * s, ty + 16 * s, w - 16 * s);
    // style left, tire pips right — separated so neither covers the other
    ctx.fillStyle = '#cbd5e1'; ctx.textAlign = 'left';
    ctx.font = `700 ${10.5 * s}px system-ui, sans-serif`;
    ctx.fillText(sub, cx - w / 2 + 11 * s, ty + 29 * s, w - 58 * s);
    const worn = Math.round((k.wear || 0) * 5);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < worn ? (worn >= 4 ? '#ef4444' : '#f59e0b') : '#4ade80';
      ctx.beginPath();
      ctx.arc(cx + w / 2 - 38 * s + i * 8 * s, ty + 26 * s, 2.9 * s, 0, 7);
      ctx.fill();
    }
  }
  ctx.textAlign = 'left';
}

// Your best lap as a translucent kart to race — the ghost line made visible.
export function drawGhostKart(ctx, race, time) {
  const g = race.player.ghostPos;
  if (!g || race.phase !== 'racing') return;
  ctx.save();
  ctx.translate(g.x, g.y); ctx.rotate(g.angle);
  ctx.globalAlpha = 0.34 + Math.sin(time * 5) * 0.05;
  ctx.fillStyle = '#fef9c3';
  roundRect(ctx, -24, -17, 50, 34, 10); ctx.fill();
  ctx.beginPath(); ctx.moveTo(24, -11); ctx.lineTo(38, 0); ctx.lineTo(24, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#713f12';
  ctx.beginPath(); ctx.arc(-3, 0, 10.5, 0, 7); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  const label = 'GHOST — YOUR BEST LAP';
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(69,26,3,0.82)';
  roundRect(ctx, g.x - w / 2, g.y + 30, w, 19, 6); ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.fillText(label, g.x, g.y + 43.5);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawMagnetLine(ctx, k, time) {
  if (k.magnetTime <= 0 || !k.magnetTarget) return;
  const t = k.magnetTarget;
  ctx.strokeStyle = '#e63b2e'; ctx.lineWidth = 3.5;
  ctx.setLineDash([9, 7]); ctx.lineDashOffset = -time * 90;
  ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(t.x, t.y); ctx.stroke();
  ctx.setLineDash([]);
  const mx = k.x + (t.x - k.x) * 0.22, my = k.y + (t.y - k.y) * 0.22 - 18;
  const label = `MAGNET → ${t.racer.name}`;
  ctx.font = '900 12.5px system-ui, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(label).width + 38;
  ctx.fillStyle = 'rgba(122,20,8,0.92)';
  roundRect(ctx, mx - w / 2, my - 13, w, 24, 7); ctx.fill();
  ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 1.6;
  roundRect(ctx, mx - w / 2, my - 13, w, 24, 7); ctx.stroke();
  drawItemGlyph(ctx, 'magnet', mx - w / 2 + 15, my - 1, 9);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, mx + 11, my + 3.5);
}

export function drawOilSlick(ctx, o, time) {
  const wob = 1 + Math.sin(time * 3 + o.x) * 0.06;
  ctx.fillStyle = 'rgba(15,18,28,0.88)';
  ctx.beginPath(); ctx.ellipse(o.x, o.y, 31 * wob, 24 * wob, o.x % 3, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(125,211,252,0.35)';
  ctx.beginPath(); ctx.ellipse(o.x - 9, o.y - 6, 13, 7, -0.5, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(236,72,153,0.30)';
  ctx.beginPath(); ctx.ellipse(o.x + 10, o.y + 7, 10, 6, 0.4, 0, 7); ctx.fill();
  if (o.ownerName) {
    const label = `OIL · ${o.ownerName}`;
    ctx.font = '900 10.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 26;
    ctx.fillStyle = 'rgba(8,12,20,0.85)';
    roundRect(ctx, o.x - w / 2, o.y + 24, w, 18, 6); ctx.fill();
    drawItemGlyph(ctx, 'oil', o.x - w / 2 + 11, o.y + 33, 7);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(label, o.x + 8, o.y + 37);
    ctx.textAlign = 'left';
  }
}

export function drawConfettiBurst(ctx, c) {
  const cols = ['#e63b2e', '#f59e0b', '#22c55e', '#0ea5e9', '#ec4899', '#ffd23f'];
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996, d = c.t * 190 * (0.4 + (i % 7) / 9);
    ctx.save();
    ctx.translate(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d - c.t * 26);
    ctx.rotate(a + c.t * 9);
    ctx.globalAlpha = Math.max(0, 1 - c.t / 1.1);
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(-5, -2.5, 10, 5);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawItemBox(ctx, b, time) {
  if (!b.active) return;
  const bob = Math.sin(time * 3.2 + b.bob) * 4;
  ctx.save(); ctx.translate(b.x, b.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 20 - bob, 20, 8, 0, 0, 7); ctx.fill();
  const grad = ctx.createLinearGradient(-19, -19, 19, 19);
  grad.addColorStop(0, '#fff3c4'); grad.addColorStop(0.5, '#ffd23f'); grad.addColorStop(1, '#ff9d2e');
  ctx.fillStyle = grad;
  roundRect(ctx, -19, -19, 38, 38, 8); ctx.fill();
  ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3;
  roundRect(ctx, -19, -19, 38, 38, 8); ctx.stroke();
  ctx.fillStyle = '#7c2d12';
  ctx.font = '900 27px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('?', 0, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(-11, -12, 4, 0, 7); ctx.fill();
  const ids = ['taffy', 'oil', 'bubble', 'magnet', 'confetti', 'anchor', 'kite'];
  drawItemGlyph(ctx, ids[Math.floor(time * 2.2 + (b.bob || 0)) % ids.length], 11, 12, 8);
  ctx.restore();
}

// driver gear: the silhouette that names the driver before the tag does
export function drawDriverGear(ctx, r, time = 0) {
  ctx.save();
  switch (r.gear) {
    case 'crescent': // Vera: violet crescent + sharp side fins
      ctx.fillStyle = '#2a0a52';
      ctx.beginPath(); ctx.arc(-6, 0, 6.5, 0, 7); ctx.fill();
      ctx.fillStyle = r.helmet;
      ctx.beginPath(); ctx.arc(-3.4, 0, 5.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#7b2ff7';
      for (const sy of [-11, 11]) {
        ctx.beginPath();
        ctx.moveTo(-8, sy); ctx.lineTo(-20, sy * 1.5); ctx.lineTo(-4, sy * 0.72);
        ctx.closePath(); ctx.fill();
      }
      break;
    case 'horns': // Bruno: hay-bale horns, broad as his kart
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-4, sy * 8);
        ctx.quadraticCurveTo(-12, sy * 17, -4, sy * 20);
        ctx.stroke();
      }
      ctx.fillStyle = '#5b3a1e';
      ctx.beginPath(); ctx.ellipse(2, 0, 5, 8.6, 0, 0, 7); ctx.fill(); // beard
      break;
    case 'leaf': // Pip: a leaf antenna that never stops wobbling
      ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-3, 0);
      ctx.quadraticCurveTo(-8, -8, -13 + Math.sin(time * 9) * 3, -13);
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      ctx.save(); ctx.translate(-14 + Math.sin(time * 9) * 3, -14); ctx.rotate(-0.7);
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.6, 0, 0, 7); ctx.fill(); ctx.restore();
      break;
    case 'bun': // Mabel: neat bun + ticking metronome stripe
      ctx.fillStyle = '#0c2d48';
      ctx.beginPath(); ctx.arc(-13, 0, 5.6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(6, 0); ctx.stroke();
      break;
    case 'fin': // Otto: mohawk fin, always mid-drift
      ctx.fillStyle = '#f97316';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(-12 + i * 4.6, -2.6);
        ctx.lineTo(-10 + i * 4.6, -11 - (i === 2 ? 3 : 0));
        ctx.lineTo(-7 + i * 4.6, 2.6);
        ctx.closePath(); ctx.fill();
      }
      break;
    case 'rose': // Rosa: a rose pinned to the helmet
      ctx.fillStyle = '#166534';
      ctx.beginPath(); ctx.ellipse(-9, -8, 5, 2.8, -0.6, 0, 7); ctx.fill();
      ctx.fillStyle = '#e11d48';
      for (let i = 0; i < 5; i++) {
        const a = i * 1.256;
        ctx.beginPath(); ctx.arc(-7 + Math.cos(a) * 3.4, -9 + Math.sin(a) * 3.4, 3.2, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#fda4af';
      ctx.beginPath(); ctx.arc(-7, -9, 2.4, 0, 7); ctx.fill();
      break;
    case 'beard': // Gus: grey beard + cracked visor
      ctx.fillStyle = '#a8a29e';
      ctx.beginPath(); ctx.ellipse(1, 0, 6.4, 9.4, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(248,250,252,0.8)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(6, -1); ctx.lineTo(3, 4); ctx.stroke();
      break;
    default: // you: rookie gold star
      ctx.fillStyle = '#ffd23f'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('★', -5, 5);
  }
  ctx.restore();
}

// named position battles in the frame: adjacent karts inside half a second
// get a dashed bracket and a label — the fight has a name and a price (the gap)
export function drawBattles(ctx, race, time, cam, W, H, reserved = []) {
  if (race.phase !== 'racing') return;
  const sorted = race.sorted || [...race.karts].sort((a, b) => a.place - b.place);
  const zoom = cam ? cam.zoom : 1;
  const blocked = reserved.map(r => ({
    x0: cam.x + (r.x - W / 2) / zoom, x1: cam.x + (r.x + r.w - W / 2) / zoom,
    y0: cam.y + (r.y - H / 2) / zoom, y1: cam.y + (r.y + r.h - H / 2) / zoom,
  }));
  // approximate nameplate boxes (above each kart) so labels keep clear
  for (const k of race.karts) blocked.push({ x0: k.x - 105, x1: k.x + 105, y0: k.y - 150, y1: k.y - 8 });
  const overlap = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0))
    * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const placedLabels = [];
  for (let i = 0; i + 1 < sorted.length; i++) {
    const a = sorted[i], b = sorted[i + 1];
    const gapS = (a.progress - b.progress) * race.geo.length / 430;
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (gapS > 0.5 || dist > 620 || a.finished || b.finished) continue;
    const involvesPlayer = a === race.player || b === race.player;
    ctx.save();
    ctx.strokeStyle = involvesPlayer ? 'rgba(255,210,63,0.95)' : 'rgba(255,255,255,0.55)';
    ctx.lineWidth = involvesPlayer ? 3.4 : 2.4;
    ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time * 70;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
    // bracket lines for every fight; the written label only for yours —
    // the tower and ticker name the rest without fighting the plates
    if (!involvesPlayer) { ctx.restore(); continue; }
    const label = `BATTLE FOR ${i + 1}${['st', 'nd', 'rd'][i] || 'th'} · ${gapS.toFixed(1)}s`;
    ctx.font = '900 13px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 22;
    const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2;
    let best = null;
    [[0, 62], [0, 104], [-175, 62], [175, 62], [-175, 104], [175, 104], [0, -96], [-190, -30], [190, -30]]
      .forEach(([ox, oy], idx) => {
        const mx = midX + ox, my = midY + oy;
        const box = { x0: mx - w / 2, x1: mx + w / 2, y0: my - 15, y1: my + 9 };
        let score = idx * 700;
        for (const bl of blocked) score += overlap(box, bl) * 12;
        for (const bl of placedLabels) score += overlap(box, bl) * 16;
        if (!best || score < best.score) best = { mx, my, box, score };
      });
    placedLabels.push(best.box);
    const { mx, my } = best;
    ctx.fillStyle = involvesPlayer ? 'rgba(122,20,8,0.92)' : 'rgba(10,14,20,0.82)';
    roundRect(ctx, mx - w / 2, my - 15, w, 24, 7); ctx.fill();
    ctx.strokeStyle = involvesPlayer ? '#ffd23f' : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.8;
    roundRect(ctx, mx - w / 2, my - 15, w, 24, 7); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.fillText(label, mx, my + 2);
    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}
