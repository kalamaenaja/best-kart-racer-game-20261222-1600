// render-karts.js — karts distinct by colour, driver visible, state readable at a
// glance: boost flames, drift smoke and charge sparks, shield bubble, magnet line,
// spin stars, name tag with place. If it matters in the race, it shows on the kart.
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
  const steerVis = (k.steer || 0) * 0.42;

  // wheels (front pair steers)
  ctx.fillStyle = '#15181d';
  const wheel = (x, y, steer) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(steer);
    ctx.fillRect(-9, -5.5, 18, 11);
    ctx.fillStyle = '#3f4753'; ctx.fillRect(-3, -5.5, 6, 11);
    ctx.fillStyle = '#15181d';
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
  if (r.id === 'otto') {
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
  // rear wing
  ctx.fillStyle = shade(r.kart, -40);
  roundRect(ctx, -32, -21, 9, 42, 3); ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.save(); ctx.translate(-27.5, 0); ctx.rotate(-Math.PI / 2);
  ctx.fillText(String(k.gridSlot || ''), 0, 4);
  ctx.restore();
  // number roundel on the nose + twin exhausts
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(17, 0, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#111827'; ctx.font = '900 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(k.gridSlot || ''), 17, 4.5);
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
  // scarf fluttering behind the helmet, faster = flatter
  const scarfLen = 12 + Math.min(20, Math.abs(k.speed) * 0.045);
  ctx.strokeStyle = r.suit; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(-11 - scarfLen * 0.6, Math.sin(time * 11 + k.x * 0.05) * 5, -11 - scarfLen, Math.sin(time * 13 + k.y * 0.05) * 7);
  ctx.stroke();

  ctx.restore();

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
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(k.x, k.y - 58 + Math.sin(time * 4) * 3);
    ctx.lineTo(k.x - 9, k.y - 72 + Math.sin(time * 4) * 3);
    ctx.lineTo(k.x + 9, k.y - 72 + Math.sin(time * 4) * 3);
    ctx.closePath(); ctx.fill();
  }
  const label = `${k.place} ${r.name}`;
  ctx.font = '800 14px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = isPlayer ? 'rgba(122,20,8,0.88)' : 'rgba(10,14,20,0.72)';
  roundRect(ctx, k.x - w / 2, k.y - 52, w, 21, 6); ctx.fill();
  ctx.fillStyle = r.kart; ctx.fillRect(k.x - w / 2, k.y - 52, 6, 21);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
  ctx.fillText(label, k.x + 2, k.y - 37);
}

export function drawMagnetLine(ctx, k, time) {
  if (k.magnetTime <= 0 || !k.magnetTarget) return;
  const t = k.magnetTarget;
  ctx.strokeStyle = '#e63b2e'; ctx.lineWidth = 3.5;
  ctx.setLineDash([9, 7]); ctx.lineDashOffset = -time * 90;
  ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(t.x, t.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '22px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('🧲', (k.x + t.x) / 2, (k.y + t.y) / 2 - 8);
}

export function drawOilSlick(ctx, o, time) {
  const wob = 1 + Math.sin(time * 3 + o.x) * 0.06;
  ctx.fillStyle = 'rgba(15,18,28,0.88)';
  ctx.beginPath(); ctx.ellipse(o.x, o.y, 31 * wob, 24 * wob, o.x % 3, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(125,211,252,0.35)';
  ctx.beginPath(); ctx.ellipse(o.x - 9, o.y - 6, 13, 7, -0.5, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(236,72,153,0.30)';
  ctx.beginPath(); ctx.ellipse(o.x + 10, o.y + 7, 10, 6, 0.4, 0, 7); ctx.fill();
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
  ctx.restore();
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
