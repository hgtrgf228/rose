const video = document.getElementById('rose');
const codeEl = document.getElementById('code');
const typedEl = document.getElementById('typed');

const TITLE = 'для тебя:';
const LOOP = 15;
let t0 = 0;
let linePx = 20, codeBox = null, visRows = 9, hlPrev = 0;

function tryPlay() {
  if (!video) return;
  const p = video.play();
  if (p && p.catch) p.catch(function () {});
}
if (video) {
  video.addEventListener('canplay', tryPlay);
  video.addEventListener('loadeddata', tryPlay);
  document.addEventListener('pointerdown', tryPlay, { passive: true });
  document.addEventListener('touchstart', tryPlay, { passive: true });
}

const CODE = [
  'import math',
  'import random',
  'WORD = "для тебя "',
  'LAYERS = [(3, .30), (4, .42), (5, .55), (5, .67), (6, .80)]',
  '',
  'def petal(layer, i, u, v, bloom):',
  '    k, length = LAYERS[layer]',
  '    phi = 2 * math.pi * i / k + layer * 0.07',
  '    tilt = mix(0.06, 0.30 + layer * 0.21, ease(bloom))',
  '    a = tilt + curl(layer, bloom) * u * u',
  '    width = length * math.sin(math.pi * u) ** 0.75',
  '    return rotate(phi, along(u * length, a), v * width)',
  '',
  'def shade(normal, light=(-0.45, -0.70, 0.55)):',
  '    diffuse = max(0.0, dot(normal, light))',
  '    rim = (1 - abs(normal.y)) ** 2 * 0.35',
  '    return 0.10 + 0.78 * diffuse + rim',
  '',
  'def render(screen, t):',
  '    bloom = ease((t - 0.7) / 4.3)',
  '    zbuf = [[math.inf] * screen.cols for _ in range(rows)]',
  '    for layer, (k, _) in enumerate(LAYERS):',
  '        for i in range(k):',
  '            for u, v in grid(16, 13):',
  '                p, n = petal(layer, i, u, v, bloom), normal(layer, i, u, v)',
  '                x, y, depth = project(p, yaw=t * 0.45)',
  '                if depth < zbuf[y][x]:',
  '                    zbuf[y][x] = depth',
  '                    ch = WORD[(x + y * 3) % len(WORD)]',
  '                    screen.put(x, y, ch, pink(shade(n), u, v))',
  '    screen.glow(radius=5, strength=0.55)',
  '',
  'def dissolve(screen, t):',
  '    for p in screen.pixels():',
  '        p.vx += 60 * dt',
  '        p.x += p.vx * dt',
  '        p.y += math.sin(t * 3 + p.phase) * 18 * dt',
  '        p.fade(1.7)',
  '',
  'def main():',
  '    screen = Screen(title="для тебя:")',
  '    while screen.open:',
  '        t = screen.time % 15',
  '        render(screen, t) if t < 10.6 else dissolve(screen, t)',
  '        screen.present()'
];
const KW = { def: 1, for: 1, in: 1, if: 1, else: 1, while: 1, return: 1, import: 1, as: 1, and: 1, or: 1, not: 1, is: 1 };

function hlSource(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const chr = src[i];
    if (chr === '"') {
      let j = i + 1;
      while (j < n && src[j] !== '"') j++;
      out += '<span class="str">' + esc(src.slice(i, Math.min(n, j + 1))) + '</span>';
      i = j + 1;
      continue;
    }
    if (chr >= '0' && chr <= '9') {
      let j = i + 1;
      while (j < n && ((src[j] >= '0' && src[j] <= '9') || src[j] === '.')) j++;
      out += '<span class="num2">' + src.slice(i, j) + '</span>';
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(chr)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
      const w = src.slice(i, j);
      let k = j;
      while (k < n && src[k] === ' ') k++;
      if (KW[w]) out += '<span class="kw">' + w + '</span>';
      else if (k < n && src[k] === '(') out += '<span class="fn">' + w + '</span>';
      else out += w;
      i = j;
      continue;
    }
    out += esc(chr);
    i++;
  }
  return out;
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

let lines = [];
function measureCode() {
  if (!lines.length || !codeBox) return;
  linePx = lines[0].getBoundingClientRect().height || 16;
  visRows = Math.max(4, Math.floor(codeBox.clientHeight / linePx));
}

function buildCode() {
  lines = [];
  codeEl.innerHTML = '';
  codeBox = codeEl.parentElement;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < CODE.length; i++) {
    const div = document.createElement('div');
    div.className = 'line';
    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = String(i + 1);
    const src = document.createElement('span');
    src.className = 'src';
    src.innerHTML = hlSource(CODE[i]) || ' ';
    div.appendChild(num);
    div.appendChild(src);
    frag.appendChild(div);
    lines.push(div);
  }
  codeEl.appendChild(frag);
  measureCode();
}

const HL_SCHEDULE = [[0, 4], [0.85, 6], [1.45, 9], [1.95, 11], [2.7, 12], [3.6, 14], [4.5, 17], [5.2, 20], [6.5, 25], [7.5, 27], [8.6, 29], [9.5, 31], [10.3, 34], [10.6, 38], [11.6, 40], [12.6, 42], [13.4, 44], [15, 44]];
function highlightAt(t) {
  if (t <= 0) return HL_SCHEDULE[0][1];
  for (let i = 0; i < HL_SCHEDULE.length - 1; i++) {
    const a = HL_SCHEDULE[i], b = HL_SCHEDULE[i + 1];
    if (t < b[0]) {
      const k = (t - a[0]) / Math.max(0.001, b[0] - a[0]);
      return Math.round(a[1] + (b[1] - a[1]) * k);
    }
  }
  return HL_SCHEDULE[HL_SCHEDULE.length - 1][1];
}

function setHighlight(hl, force) {
  if (!force && hl === hlPrev) return;
  if (lines[hlPrev - 1]) lines[hlPrev - 1].classList.remove('on');
  if (lines[hl - 1]) lines[hl - 1].classList.add('on');
  hlPrev = hl;
  const top = Math.max(0, Math.min(CODE.length - visRows, hl - 1 - Math.floor(visRows * 0.45)));
  codeEl.style.transform = 'translateY(' + (-top * linePx) + 'px)';
}

function updateTitle(elapsed) {
  const n = Math.max(0, Math.min(TITLE.length, Math.floor(elapsed / 0.09)));
  if (typedEl.textContent.length !== n) typedEl.textContent = TITLE.slice(0, n);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!t0) t0 = now;
  const elapsed = (now - t0) / 1000;
  updateTitle(elapsed);
  let t = elapsed;
  if (video && video.readyState >= 2 && isFinite(video.currentTime)) t = video.currentTime;
  setHighlight(highlightAt(t % LOOP), false);
}

let resizeRaf = 0;
window.addEventListener('resize', () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; measureCode(); setHighlight(hlPrev, true); });
});

buildCode();
setHighlight(4, true);
requestAnimationFrame(frame);
