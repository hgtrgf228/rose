const canvas = document.getElementById('rose');
const ctx = canvas.getContext('2d');
const TAU = Math.PI * 2;
const coarse = Math.min(screen.width, screen.height) < 820 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

let w = 0, h = 0, dpr = 1, dprScale = 1, quality = coarse ? 0.6 : 1;
let groups = [], burst = false, bloom = 1, last = 0, t0 = 0, acc = 0, frames = 0, resizeRaf = 0;
let rcx = 0, rcy = 0, rfar = 1;

const ASSEMBLE = 2.3;

const PALETTE = [];
for (let r = 0; r < 7; r++) {
  const v = (r + 0.5) / 7;
  const rgb = r === 6
    ? '255,214,226'
    : (176 + Math.floor(v * 79)) + ',' + (14 + Math.floor(v * 44)) + ',' + (46 + Math.floor(v * 74));
  for (let a = 0; a < 4; a++) {
    PALETTE.push('rgba(' + rgb + ',' + (0.34 + ((a + 0.5) / 4) * 0.62).toFixed(3) + ')');
  }
}

function push(x, y, s, z, shade, phase) {
  const ri = shade > 0.82 ? 6 : (shade * 7) | 0;
  const dx = x - rcx, dy = y - rcy;
  const a = Math.atan2(dy, dx);
  const da = 1.05 + Math.random() * 0.65;
  const R = rfar * (0.34 + Math.random() * 0.55);
  const sx = rcx + Math.cos(a + da) * R;
  const sy = rcy + Math.sin(a + da) * R * 0.86;
  const travel = Math.min(1, Math.sqrt(dx * dx + dy * dy) / rfar);
  const delay = Math.random() * 0.24 + (1 - travel) * 0.2;
  const dur = 0.95 + travel * 0.7;
  groups[ri * 4 + ((z * 4) | 0)].list.push({ x: x, y: y, s: s, phase: phase, sx: sx, sy: sy, delay: delay, dur: dur });
}

function makeRose() {
  groups = [];
  for (let i = 0; i < 28; i++) groups.push({ style: PALETTE[i], list: [] });
  const cx = w * 0.5, cy = h * 0.455, base = Math.min(w, h) * 0.0031;
  rcx = cx; rcy = cy; rfar = Math.max(w, h) * 0.75;
  const layers = 9;
  const ribs = 9;
  const steps = 13;
  for (let layer = 0; layer < layers; layer++) {
    const t = layer / (layers - 1);
    const outer = (20 + layer * 8.6) * base;
    const rBase = outer * 0.4;
    const rLen = outer * 0.6;
    const petals = 3 + Math.floor(layer * 0.3);
    const rot = layer * 0.93 + (layer % 2) * 0.4;
    const halfWidth = rLen * (0.34 + 0.34 * t);
    for (let pi = 0; pi < petals; pi++) {
      if (Math.random() > 0.55 + quality * 0.45) continue;
      const theta = rot + pi * TAU / petals;
      const cs = Math.cos(theta), sn = Math.sin(theta);
      for (let ri = 0; ri < ribs; ri++) {
        const u = ribs === 1 ? 0 : -1 + 2 * ri / (ribs - 1);
        const au = Math.abs(u);
        for (let vi = 0; vi < steps; vi++) {
          const v = 0.05 + 0.95 * (vi + Math.random() * 0.6) / steps;
          const R = rBase + rLen * Math.pow(v, 1.25);
          const W = Math.sin(Math.PI * Math.pow(v, 0.72));
          const X = u * W * halfWidth;
          const px = cx + cs * R - sn * X;
          const py = cy + (sn * R + cs * X) * 0.8;
          const edge = Math.max(au * W, v * v * 0.92);
          let shade = 0.1 + 0.72 * edge + 0.2 * Math.random() + 0.14 * (1 - t * 0.6);
          if (shade > 0.99) shade = 0.99;
          const s = 0.5 + 0.6 * edge + 0.3 * Math.random();
          const z = 0.25 + 0.75 * edge;
          push(px, py, s, z, shade, Math.random() * 6.28);
        }
        if (ri === 0 || ri === ribs - 1) {
          for (let vi = 0; vi < 6; vi++) {
            const v = Math.min(0.99, 0.1 + 0.9 * (vi + Math.random()) / 6);
            const R = rBase + rLen * Math.pow(v, 1.25);
            const W = Math.sin(Math.PI * Math.pow(v, 0.72));
            const X = u * W * halfWidth;
            const px = cx + cs * R - sn * X;
            const py = cy + (sn * R + cs * X) * 0.8;
            push(px, py, 0.75 + 0.4 * Math.random(), 0.9, Math.min(0.99, 0.6 + 0.35 * Math.random() + 0.1 * t), Math.random() * 6.28);
          }
        }
      }
    }
  }
  for (let i = 0; i < 420; i++) {
    if (Math.random() > quality) continue;
    const t = i * 0.16, r = (i / 420) * 24 * base;
    push(cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.78, 0.6 + 0.35 * Math.random(), 0.35 + 0.5 * Math.random(), 0.35 + 0.4 * Math.random(), Math.random() * 6.28);
  }
}

function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 2) * dprScale;
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  makeRose();
}

function downgrade() {
  if (quality > 0.34) {
    quality = Math.max(0.3, quality * 0.62);
  } else if (dprScale > 0.52) {
    dprScale = Math.max(0.5, dprScale * 0.75);
  } else {
    return false;
  }
  layout();
  return true;
}

function drawStem(t) {
  const cx = w * 0.5, baseY = h * 0.455, s = Math.min(w, h) * 0.0031;
  const sway = Math.sin(t * 0.9) * 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 1.5 * s, baseY + 16 * s);
  ctx.quadraticCurveTo(cx + 9 * s + sway, baseY + 52 * s, cx + 2 * s + sway * 1.5, baseY + 92 * s);
  ctx.lineWidth = 3 * s;
  ctx.strokeStyle = 'rgba(64,142,86,.85)';
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + 1 * s, baseY + 34 * s);
  ctx.quadraticCurveTo(cx - 18 * s + sway, baseY + 30 * s, cx - 27 * s + sway, baseY + 42 * s);
  ctx.quadraticCurveTo(cx - 12 * s + sway, baseY + 52 * s, cx + 1 * s, baseY + 38 * s);
  ctx.fillStyle = 'rgba(52,130,78,.8)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 2 * s + sway * 0.7, baseY + 58 * s);
  ctx.quadraticCurveTo(cx + 20 * s + sway, baseY + 54 * s, cx + 30 * s + sway, baseY + 70 * s);
  ctx.quadraticCurveTo(cx + 14 * s + sway, baseY + 78 * s, cx + 2 * s + sway * 0.7, baseY + 62 * s);
  ctx.fillStyle = 'rgba(48,122,74,.74)';
  ctx.fill();
}

function frame(ms) {
  if (!t0) t0 = ms;
  if (!last) last = ms;
  const dt = ms - last;
  last = ms;
  if (dt > 0 && dt < 200) {
    acc += dt;
    frames++;
    if (frames >= 45) {
      const avg = acc / frames;
      acc = 0;
      frames = 0;
      if (avg > 21 && downgrade()) last = ms;
    }
  }
  const time = ms / 1000;
  const asm = (ms - t0) / 1000;
  const assembling = asm < ASSEMBLE;
  const target = burst ? 0.45 : 1;
  bloom += (target - bloom) * 0.13;
  if (Math.abs(bloom - target) < 0.002) bloom = target;
  ctx.clearRect(0, 0, w, h);
  const cx = w * 0.5, cy = h * 0.455;

  if (assembling) {
    const stemA = Math.max(0, Math.min(1, (asm - 1.2) / 0.75));
    if (stemA > 0) {
      ctx.globalAlpha = stemA;
      drawStem(time);
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = Math.min(1, asm / 0.3);
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi];
      const list = g.list;
      if (!list.length) continue;
      ctx.beginPath();
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        let k = (asm - p.delay) / p.dur;
        if (k <= 0) continue;
        if (k > 1) k = 1;
        const u = k - 1;
        k = 1 + 2.35 * u * u * u + 1.35 * u * u;
        const x = p.sx + (p.x - p.sx) * k;
        const y = p.sy + (p.y - p.sy) * k;
        ctx.moveTo(x + p.s, y);
        ctx.arc(x, y, p.s, 0, TAU);
      }
      ctx.fillStyle = g.style;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    drawStem(time);
    const spread = 1 + (bloom - 1) * 0.6;
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi];
      const list = g.list;
      if (!list.length) continue;
      ctx.beginPath();
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        let x = p.x + Math.sin(time * 0.8 + p.phase) * 0.9;
        let y = p.y + Math.cos(time * 0.7 + p.phase) * 0.8;
        if (burst) {
          const dx = p.x - cx, dy = p.y - cy;
          const len = Math.sqrt(dx * dx + dy * dy) || 1;
          const k = (Math.sin(time * 1.7 + p.phase) + 1) * 0.5 * 16;
          x += dx / len * k + Math.sin(time * 2.3 + p.phase) * 1.6;
          y += dy / len * k + Math.cos(time * 2.1 + p.phase) * 1.6;
        }
        x = cx + (x - cx) * spread;
        y = cy + (y - cy) * spread;
        ctx.moveTo(x + p.s, y);
        ctx.arc(x, y, p.s, 0, TAU);
      }
      ctx.fillStyle = g.style;
      ctx.fill();
    }
  }

  for (let i = 0; i < 13; i++) {
    const x = (i * 83 + time * 11) % w;
    const y = (i * 47 + time * 19) % h;
    ctx.fillStyle = 'rgba(255,90,130,' + (0.12 + 0.15 * Math.sin(time + i)).toFixed(3) + ')';
    ctx.fillRect(x, y, 1.4, 1.4);
  }
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', () => {
  if ((performance.now() - t0) / 1000 < ASSEMBLE) return;
  burst = !burst;
}, { passive: true });
window.addEventListener('resize', () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; layout(); });
});
document.addEventListener('visibilitychange', () => { last = 0; });

layout();
requestAnimationFrame(frame);
