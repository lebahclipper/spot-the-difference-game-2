// Painting one reef panel: sunlit water, light rays, a sandy floor and every
// creature reef.js placed, drawn as layered vector shapes on canvas.
// Both panels call this with the same code; only the object list differs.

const LAYER = {
  rock: 0, kelp: 1, coral: 2, fan: 2, anemone: 2, chest: 3, clam: 3,
  crab: 3, starfish: 3, shell: 3, jelly: 4, fish: 5, seahorse: 5,
  turtle: 6, bubbles: 7,
};

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

export function paintPanel(ctx, rect, scene, items, time) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.clip();

  paintWater(ctx, rect, scene, time);
  paintSand(ctx, rect, scene);

  const ordered = items.slice().sort((a, b) => (LAYER[a.kind] - LAYER[b.kind]) || (a.y - b.y));
  for (const item of ordered) paintCreature(ctx, rect, item, time);

  // Soft vignette so the panel edge reads as a framed picture.
  const vg = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.45, x + w / 2, y + h / 2, h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(2,30,45,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  ctx.strokeStyle = 'rgba(190,245,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.stroke();
}

function paintWater(ctx, rect, scene, time) {
  const { x, y, w, h } = rect;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, scene.level.water[0]);
  grad.addColorStop(0.55, scene.level.water[1]);
  grad.addColorStop(1, scene.level.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Sun rays slanting down from the surface.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const rx = x + w * (0.08 + i * 0.21) + Math.sin(time * 0.4 + i * 1.7) * 8;
    const ray = ctx.createLinearGradient(rx, y, rx + w * 0.16, y + h);
    ray.addColorStop(0, scene.level.deep ? 'rgba(140,210,255,0.16)' : 'rgba(255,255,220,0.30)');
    ray.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, y);
    ctx.lineTo(rx + w * 0.07, y);
    ctx.lineTo(rx + w * 0.24, y + h);
    ctx.lineTo(rx + w * 0.10, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Distant reef silhouettes for depth.
  ctx.fillStyle = scene.level.deep ? 'rgba(6,40,70,0.55)' : 'rgba(10,90,115,0.35)';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.86);
  for (let i = 0; i <= 8; i++) {
    const px = x + (w / 8) * i;
    const py = y + h * (0.86 - 0.10 * Math.abs(Math.sin(i * 2.3 + scene.level.name.length)));
    ctx.quadraticCurveTo(px - w / 16, py - h * 0.05, px, py);
  }
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Drifting plankton motes.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 46; i++) {
    const mx = x + ((i * 137.5 + Math.sin(time * 0.5 + i) * 6) % w);
    const my = y + ((i * 89.3 + time * 4) % (h * 0.8));
    ctx.beginPath();
    ctx.arc(mx, my, i % 3 === 0 ? 2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintSand(ctx, rect, scene) {
  const { x, y, w, h } = rect;
  const floorY = y + h * 0.845;
  const grad = ctx.createLinearGradient(x, floorY, x, y + h);
  grad.addColorStop(0, scene.level.sand);
  grad.addColorStop(1, shade(scene.level.sand, -42));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, floorY + 6);
  for (let i = 0; i <= 6; i++) {
    ctx.quadraticCurveTo(
      x + (w / 6) * (i - 0.5), floorY - 8 + (i % 2) * 12,
      x + (w / 6) * i, floorY + 4,
    );
  }
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  // Ripple lines in the sand.
  ctx.strokeStyle = 'rgba(160,125,60,0.35)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const px = x + (w / 24) * i;
      const py = y + h * (0.885 + r * 0.04) + Math.sin(i * 1.4 + r * 2) * 3;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function paintCreature(ctx, rect, o, time) {
  const px = rect.x + o.x * rect.w;
  const bob = ['fish', 'turtle', 'jelly', 'seahorse'].includes(o.kind)
    ? Math.sin(time * 1.6 + o.wobble) * rect.h * 0.008 : 0;
  const py = rect.y + o.y * rect.h + bob;
  const s = o.s * rect.w;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(o.flip, 1);
  const paint = PAINTERS[o.kind];
  if (paint) paint(ctx, o, s, time);
  ctx.restore();
}

const PAINTERS = {
  rock(ctx, o, s) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s * 0.22);
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.30, -s * 0.12, -s * 0.34);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.42, s * 0.52, -s * 0.05);
    ctx.quadraticCurveTo(s * 0.6, s * 0.18, s * 0.4, s * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(o.color, 26);
    ctx.beginPath();
    ctx.ellipse(-s * 0.1, -s * 0.18, s * 0.3, s * 0.13, -0.3, 0, Math.PI * 2);
    ctx.fill();
  },

  kelp(ctx, o, s, time) {
    for (let strand = -1; strand <= 1; strand++) {
      const sway = Math.sin(time * 1.1 + o.wobble + strand) * s * 0.06;
      ctx.strokeStyle = strand === 0 ? o.color : shade(o.color, -24);
      ctx.lineWidth = s * 0.045;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(strand * s * 0.07, 0);
      ctx.bezierCurveTo(
        strand * s * 0.10 + sway, -s * 0.35,
        strand * s * 0.02 - sway, -s * 0.65,
        strand * s * 0.09 + sway * 1.6, -s,
      );
      ctx.stroke();
      // Leaves along the strand.
      ctx.fillStyle = shade(o.color, 18);
      for (let i = 1; i <= 4; i++) {
        const ly = -s * i * 0.2;
        const lx = strand * s * 0.07 + Math.sin(time * 1.1 + o.wobble + i) * s * 0.04;
        ctx.beginPath();
        ctx.ellipse(lx + (i % 2 ? s * 0.07 : -s * 0.07), ly, s * 0.075, s * 0.028, i % 2 ? -0.6 : 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  coral(ctx, o, s) {
    ctx.strokeStyle = o.color;
    ctx.lineCap = 'round';
    const branch = (x0, y0, angle, len, width, depth) => {
      const x1 = x0 + Math.sin(angle) * len;
      const y1 = y0 - Math.cos(angle) * len;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.fillStyle = shade(o.color, 55);
      ctx.beginPath();
      ctx.arc(x1, y1, width * 0.75, 0, Math.PI * 2);
      ctx.fill();
      if (depth === 0) return;
      branch(x1, y1, angle - 0.55, len * 0.72, width * 0.72, depth - 1);
      branch(x1, y1, angle + 0.5, len * 0.75, width * 0.72, depth - 1);
      if (depth > 1) branch(x1, y1, angle + 0.05, len * 0.68, width * 0.66, depth - 1);
    };
    branch(0, 0, 0, s * 0.42, s * 0.13, 3);
  },

  fan(ctx, o, s) {
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.55, -s * 0.45, -s * 1.05);
    ctx.quadraticCurveTo(0, -s * 1.3, s * 0.45, -s * 1.05);
    ctx.quadraticCurveTo(s * 0.62, -s * 0.55, 0, 0);
    ctx.fill();
    ctx.strokeStyle = shade(o.color, -45);
    ctx.lineWidth = 1.6;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(i * s * 0.09, -s * 0.6, i * s * 0.115, -s * (1.08 - Math.abs(i) * 0.05));
      ctx.stroke();
    }
    ctx.restore();
  },

  anemone(ctx, o, s, time) {
    ctx.fillStyle = shade(o.color, -30);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.42, s * 0.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = o.color;
    ctx.lineCap = 'round';
    for (let i = 0; i < 13; i++) {
      const a = Math.PI + (i / 12) * Math.PI;
      const sway = Math.sin(time * 2 + o.wobble + i * 0.7) * s * 0.05;
      const tx = Math.cos(a) * s * 0.42 + sway;
      const ty = Math.sin(a) * s * 0.55;
      ctx.lineWidth = s * 0.07;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.2, -s * 0.05);
      ctx.quadraticCurveTo(tx * 0.7, ty * 0.7, tx, ty);
      ctx.stroke();
      ctx.fillStyle = shade(o.color, 70);
      ctx.beginPath();
      ctx.arc(tx, ty, s * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  fish(ctx, o, s, time) {
    const wag = Math.sin(time * 6 + o.wobble) * 0.18;
    // Tail fin.
    ctx.fillStyle = shade(o.color, -28);
    ctx.beginPath();
    ctx.moveTo(-s * 0.32, 0);
    ctx.lineTo(-s * 0.62, -s * (0.30 + wag));
    ctx.quadraticCurveTo(-s * 0.5, 0, -s * 0.62, s * (0.30 - wag));
    ctx.closePath();
    ctx.fill();
    // Body.
    const body = ctx.createLinearGradient(0, -s * 0.3, 0, s * 0.3);
    body.addColorStop(0, shade(o.color, 42));
    body.addColorStop(1, shade(o.color, -26));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.46, s * 0.30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pattern variant: stripes, spots, or a bold band.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.46, s * 0.30, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = o.accent;
    if (o.variant === 0) {
      for (const bx of [-0.18, 0.02, 0.22]) ctx.fillRect(s * bx, -s * 0.32, s * 0.09, s * 0.64);
    } else if (o.variant === 1) {
      for (const [sx, sy] of [[-0.2, -0.1], [0, 0.08], [0.18, -0.12], [-0.05, -0.16]]) {
        ctx.beginPath();
        ctx.arc(s * sx, s * sy, s * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillRect(s * 0.05, -s * 0.32, s * 0.20, s * 0.64);
    }
    ctx.restore();
    // Dorsal fin, eye, smile.
    ctx.fillStyle = shade(o.color, -18);
    ctx.beginPath();
    ctx.moveTo(-s * 0.15, -s * 0.26);
    ctx.quadraticCurveTo(s * 0.05, -s * 0.48, s * 0.22, -s * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(s * 0.30, -s * 0.07, s * 0.085, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#12303f';
    ctx.beginPath(); ctx.arc(s * 0.33, -s * 0.07, s * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(18,48,63,0.7)';
    ctx.lineWidth = Math.max(1.4, s * 0.03);
    ctx.beginPath();
    ctx.arc(s * 0.40, s * 0.06, s * 0.07, 0.2, 1.5);
    ctx.stroke();
  },

  jelly(ctx, o, s, time) {
    const pulse = 1 + Math.sin(time * 2.4 + o.wobble) * 0.07;
    ctx.save();
    ctx.globalAlpha = 0.9;
    const bell = ctx.createRadialGradient(0, -s * 0.2, s * 0.1, 0, 0, s * 0.55);
    bell.addColorStop(0, shade(o.color, 60));
    bell.addColorStop(1, o.color);
    ctx.fillStyle = bell;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.46 * pulse, s * 0.40 / pulse, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(s * 0.3, s * 0.10, 0, s * 0.05);
    ctx.quadraticCurveTo(-s * 0.3, s * 0.10, -s * 0.46 * pulse, 0);
    ctx.fill();
    ctx.strokeStyle = o.color;
    ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      ctx.lineWidth = s * 0.045;
      ctx.beginPath();
      ctx.moveTo(i * s * 0.11, s * 0.04);
      ctx.bezierCurveTo(
        i * s * 0.13 + Math.sin(time * 3 + i) * s * 0.05, s * 0.3,
        i * s * 0.09 - Math.sin(time * 3 + i) * s * 0.05, s * 0.55,
        i * s * 0.12, s * 0.78,
      );
      ctx.stroke();
    }
    ctx.restore();
  },

  turtle(ctx, o, s, time) {
    const paddle = Math.sin(time * 2.2 + o.wobble) * 0.35;
    ctx.fillStyle = shade(o.color, -18);
    for (const [fx, fy, rot] of [[0.30, 0.22, 0.7 + paddle], [-0.34, 0.20, -0.7 - paddle], [0.28, -0.24, -0.6 - paddle], [-0.32, -0.22, 0.6 + paddle]]) {
      ctx.save();
      ctx.translate(s * fx, s * fy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(s * 0.16, 0, s * 0.20, s * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Head.
    ctx.fillStyle = shade(o.color, 24);
    ctx.beginPath();
    ctx.ellipse(s * 0.58, -s * 0.05, s * 0.16, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#12303f';
    ctx.beginPath(); ctx.arc(s * 0.64, -s * 0.09, s * 0.032, 0, Math.PI * 2); ctx.fill();
    // Shell with scute pattern.
    const shell = ctx.createRadialGradient(-s * 0.1, -s * 0.15, s * 0.1, 0, 0, s * 0.55);
    shell.addColorStop(0, shade(o.color, 46));
    shell.addColorStop(1, shade(o.color, -34));
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.52, s * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,60,40,0.55)';
    ctx.lineWidth = Math.max(1.5, s * 0.028);
    for (const [cx, cy, r] of [[0, 0, 0.20], [-0.3, -0.12, 0.13], [0.3, -0.12, 0.13], [-0.3, 0.14, 0.13], [0.3, 0.14, 0.13], [0, -0.24, 0.12], [0, 0.24, 0.12]]) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        const vx = s * (cx + Math.cos(a) * r);
        const vy = s * (cy + Math.sin(a) * r * 0.78);
        if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.stroke();
    }
  },

  seahorse(ctx, o, s, time) {
    const sway = Math.sin(time * 1.8 + o.wobble) * 0.06;
    ctx.save();
    ctx.rotate(sway);
    ctx.strokeStyle = o.color;
    ctx.lineCap = 'round';
    ctx.lineWidth = s * 0.20;
    ctx.beginPath();
    ctx.moveTo(s * 0.1, -s * 0.55);
    ctx.bezierCurveTo(-s * 0.25, -s * 0.2, s * 0.28, s * 0.05, s * 0.05, s * 0.38);
    ctx.bezierCurveTo(-s * 0.12, s * 0.62, s * 0.28, s * 0.72, s * 0.30, s * 0.52);
    ctx.stroke();
    // Belly ridges.
    ctx.strokeStyle = shade(o.color, -42);
    ctx.lineWidth = Math.max(1.4, s * 0.035);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(s * 0.02, -s * 0.32 + i * s * 0.17, s * 0.13, -0.9, 0.9);
      ctx.stroke();
    }
    // Head with coronet and snout.
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.ellipse(s * 0.16, -s * 0.58, s * 0.17, s * 0.14, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(s * 0.26, -s * 0.60, s * 0.24, s * 0.09);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(s * (0.02 + i * 0.09), -s * 0.68);
      ctx.lineTo(s * (0.06 + i * 0.09), -s * 0.84);
      ctx.lineTo(s * (0.11 + i * 0.09), -s * 0.68);
      ctx.fill();
    }
    // Dorsal fin flutter.
    ctx.fillStyle = shade(o.color, 48);
    ctx.beginPath();
    ctx.ellipse(-s * 0.22, -s * 0.12, s * 0.16, s * 0.09, -0.7 + Math.sin(time * 9 + o.wobble) * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#12303f';
    ctx.beginPath(); ctx.arc(s * 0.20, -s * 0.62, s * 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  chest(ctx, o, s) {
    // Gold glow spilling from an open lid.
    if (o.variant === 1) {
      ctx.fillStyle = '#ffd32a';
      for (const [gx, gy, gr] of [[-0.25, -0.30, 0.13], [0, -0.38, 0.16], [0.25, -0.30, 0.13], [-0.12, -0.24, 0.12], [0.14, -0.25, 0.12]]) {
        ctx.beginPath(); ctx.arc(s * gx, s * gy, s * gr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath(); ctx.arc(s * 0.02, -s * 0.42, s * 0.07, 0, Math.PI * 2); ctx.fill();
      // Lid thrown back.
      ctx.save();
      ctx.translate(-s * 0.42, -s * 0.28);
      ctx.rotate(-0.9);
      ctx.fillStyle = shade(o.color, -14);
      ctx.fillRect(0, -s * 0.30, s * 0.86, s * 0.30);
      ctx.restore();
    } else {
      ctx.fillStyle = shade(o.color, -6);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.24, s * 0.44, s * 0.24, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    // Box body with iron bands and a lock.
    ctx.fillStyle = o.color;
    ctx.fillRect(-s * 0.44, -s * 0.24, s * 0.88, s * 0.48);
    ctx.strokeStyle = shade(o.color, -55);
    ctx.lineWidth = Math.max(1.5, s * 0.03);
    for (const ly of [-0.08, 0.08]) {
      ctx.beginPath(); ctx.moveTo(-s * 0.44, s * ly); ctx.lineTo(s * 0.44, s * ly); ctx.stroke();
    }
    ctx.fillStyle = '#57606f';
    for (const bx of [-0.44, -0.06, 0.32]) ctx.fillRect(s * bx, -s * 0.24, s * 0.12, s * 0.48);
    ctx.fillStyle = '#ffd32a';
    ctx.fillRect(-s * 0.09, -s * 0.30, s * 0.18, s * 0.24);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.045, 0, Math.PI * 2); ctx.fill();
  },

  clam(ctx, o, s) {
    // Top shell, open when the pearl is showing.
    ctx.save();
    ctx.translate(-s * 0.3, -s * 0.05);
    ctx.rotate(o.variant === 1 ? -0.65 : -0.08);
    ctx.fillStyle = shade(o.color, 18);
    ctx.beginPath();
    ctx.ellipse(s * 0.3, 0, s * 0.48, s * 0.30, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade(o.color, -40);
    ctx.lineWidth = Math.max(1.4, s * 0.03);
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(s * 0.3, 0);
      ctx.lineTo(s * (0.3 + i * 0.13), -s * (0.28 - Math.abs(i) * 0.035));
      ctx.stroke();
    }
    ctx.restore();
    // Bottom shell and pearl.
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.5, s * 0.30, 0, 0, Math.PI);
    ctx.fill();
    if (o.variant === 1) {
      const pearl = ctx.createRadialGradient(-s * 0.06, -s * 0.16, s * 0.03, 0, -s * 0.08, s * 0.2);
      pearl.addColorStop(0, '#ffffff');
      pearl.addColorStop(1, '#c9d6e8');
      ctx.fillStyle = pearl;
      ctx.beginPath(); ctx.arc(0, -s * 0.08, s * 0.17, 0, Math.PI * 2); ctx.fill();
    }
  },

  crab(ctx, o, s, time) {
    const snap = Math.sin(time * 3 + o.wobble) * 0.15;
    ctx.strokeStyle = shade(o.color, -30);
    ctx.lineCap = 'round';
    ctx.lineWidth = s * 0.07;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(side * s * 0.3, s * 0.05);
        ctx.quadraticCurveTo(side * s * 0.55, -s * 0.05 + i * s * 0.1, side * s * 0.68, s * (0.12 + i * 0.1));
        ctx.stroke();
      }
      // Claw.
      ctx.fillStyle = o.color;
      ctx.save();
      ctx.translate(side * s * 0.48, -s * 0.22);
      ctx.rotate(side * (0.4 + snap));
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.20, s * 0.13, side * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade(o.color, -45);
      ctx.beginPath();
      ctx.moveTo(side * s * 0.08, -s * 0.05);
      ctx.lineTo(side * s * 0.30, -s * 0.16);
      ctx.lineTo(side * s * 0.16, s * 0.02);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.42, s * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(o.color, 34);
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.08, s * 0.3, s * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye stalks.
    ctx.strokeStyle = shade(o.color, -30);
    ctx.lineWidth = s * 0.045;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.12, -s * 0.2);
      ctx.lineTo(side * s * 0.16, -s * 0.42);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(side * s * 0.16, -s * 0.46, s * 0.085, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#12303f';
      ctx.beginPath(); ctx.arc(side * s * 0.16, -s * 0.46, s * 0.042, 0, Math.PI * 2); ctx.fill();
    }
  },

  starfish(ctx, o, s) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + o.wobble;
      const r = i % 2 === 0 ? s * 0.55 : s * 0.24;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r * 0.8;
      if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(o.color, 55);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2 + o.wobble;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.24, s * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, s * 0.08, 0, Math.PI * 2); ctx.fill();
  },

  shell(ctx, o, s) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.55, s * 0.1, -s * 0.45, -s * 0.35);
    ctx.quadraticCurveTo(0, -s * 0.62, s * 0.45, -s * 0.35);
    ctx.quadraticCurveTo(s * 0.55, s * 0.1, 0, s * 0.3);
    ctx.fill();
    ctx.strokeStyle = shade(o.color, -52);
    ctx.lineWidth = Math.max(1.3, s * 0.035);
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.3);
      ctx.quadraticCurveTo(i * s * 0.12, -s * 0.1, i * s * 0.14, -s * (0.42 - Math.abs(i) * 0.05));
      ctx.stroke();
    }
  },

  bubbles(ctx, o, s, time) {
    for (let i = 0; i < 5; i++) {
      const bx = Math.sin(o.wobble + i * 2.1 + time * 1.4) * s * 0.16;
      const by = -i * s * 0.34 + Math.sin(time * 2 + i) * s * 0.03;
      const br = s * (0.10 + i * 0.028);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      ctx.fillStyle = 'rgba(210,245,255,0.20)';
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(bx - br * 0.35, by - br * 0.35, br * 0.28, 0, Math.PI * 2); ctx.fill();
    }
  },
};

// A found-difference marker: gold ring with a check badge, mirrored on both
// panels so the eye can confirm the pair at a glance.
export function paintMarker(ctx, cx, cy, r, time, fresh) {
  const pulse = fresh ? 1 + Math.sin(time * 10) * 0.08 : 1;
  ctx.save();
  ctx.strokeStyle = '#ffd32a';
  ctx.lineWidth = 4.5;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r * pulse + 4, 0, Math.PI * 2);
  ctx.stroke();
  // Check badge at the ring's top-right.
  const bx = cx + r * 0.72;
  const by = cy - r * 0.72;
  ctx.fillStyle = '#2ed573';
  ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx - 5, by);
  ctx.lineTo(bx - 1.5, by + 4);
  ctx.lineTo(bx + 5.5, by - 4);
  ctx.stroke();
  ctx.restore();
}

// Hint ring: a dashed cyan circle that breathes around one unfound spot.
export function paintHintRing(ctx, cx, cy, r, time) {
  ctx.save();
  ctx.strokeStyle = '#54e0ff';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([9, 7]);
  ctx.lineDashOffset = -time * 26;
  ctx.beginPath();
  ctx.arc(cx, cy, r + Math.sin(time * 4) * 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
