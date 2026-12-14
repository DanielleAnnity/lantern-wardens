// Short-lived feedback in screen space: floating damage and status text, sparks and embers,
// arrows and spell bolts in flight, and a camera shake on crits and collisions.

export function createEffects() {
  return { texts: [], particles: [], projectiles: [], rings: [], shake: 0 };
}

export function floatText(fx, x, y, text, color, opts = {}) {
  fx.texts.push({ x, y, text, color, age: 0, life: opts.life ?? 1.1, size: opts.size ?? 20, sub: opts.sub ?? null });
}

export function burst(fx, x, y, color, count = 12, speed = 90) {
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const v = speed * (0.5 + Math.random() * 0.7);
    fx.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, age: 0, life: 0.5 + Math.random() * 0.3, color, size: 2 + Math.random() * 2 });
  }
}

/** An expanding ellipse on the ground: the shockwave of an area ability. */
export function ring(fx, x, y, color, radius) {
  fx.rings.push({ x, y, color, radius, age: 0, life: 0.9 });
}

export function launch(fx, from, to, kind, duration) {
  fx.projectiles.push({ from, to, kind, age: 0, life: duration });
}

export function updateEffects(fx, dt) {
  for (const t of fx.texts) t.age += dt;
  fx.texts = fx.texts.filter((t) => t.age < t.life);
  for (const p of fx.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 220 * dt;
  }
  fx.particles = fx.particles.filter((p) => p.age < p.life);
  for (const p of fx.projectiles) p.age += dt;
  fx.projectiles = fx.projectiles.filter((p) => p.age < p.life);
  for (const r of fx.rings) r.age += dt;
  fx.rings = fx.rings.filter((r) => r.age < r.life);
  fx.shake = Math.max(0, fx.shake - dt * 20);
}

export function drawEffects(ctx, fx) {
  for (const r of fx.rings) {
    const k = r.age / r.life;
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius * (0.3 + k * 0.7), r.radius * 0.5 * (0.3 + k * 0.7), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const p of fx.projectiles) {
    const k = Math.min(1, p.age / p.life);
    const x = p.from.x + (p.to.x - p.from.x) * k;
    const arc = p.kind === 'ranged' ? Math.sin(k * Math.PI) * 40 : 0;
    const y = p.from.y + (p.to.y - p.from.y) * k - arc;
    if (p.kind === 'ranged') {
      const nx = p.from.x + (p.to.x - p.from.x) * Math.min(1, k + 0.05);
      const ny = p.from.y + (p.to.y - p.from.y) * Math.min(1, k + 0.05) - Math.sin(Math.min(1, k + 0.05) * Math.PI) * 40;
      const ang = Math.atan2(ny - y, nx - x);
      ctx.strokeStyle = '#f0e2c0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(ang) * 12, y - Math.sin(ang) * 12);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      const color = p.kind === 'fire' ? '255, 140, 50' : p.kind === 'gloom' ? '180, 120, 255' : '140, 230, 255';
      const g = ctx.createRadialGradient(x, y, 0, x, y, 12);
      g.addColorStop(0, `rgba(${color}, 1)`);
      g.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const p of fx.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const t of fx.texts) {
    const k = t.age / t.life;
    const y = t.y - 26 * Math.min(1, k * 2.2);
    ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
    ctx.font = `900 ${t.size}px Georgia, serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8, 10, 16, 0.9)';
    ctx.strokeText(t.text, t.x, y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, y);
    if (t.sub) {
      ctx.font = 'bold 11px sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeText(t.sub, t.x, y + 14);
      ctx.fillStyle = '#e9e4d4';
      ctx.fillText(t.sub, t.x, y + 14);
    }
  }
  ctx.globalAlpha = 1;
}
