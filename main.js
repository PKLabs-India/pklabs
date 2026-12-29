/* PKLabs site. No libraries: IntersectionObserver for reveals, one rAF loop for scroll-linked motion. */

// ---- Contact details: fill these in. WhatsApp number with country code, digits only. ----
const CONTACT = {
  email: '',
  whatsapp: '', // e.g. '919800000000'
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

document.querySelector('.year').textContent = new Date().getFullYear();

// ---------- Split headings into words ----------
$$('.split').forEach((el) => {
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const inner = document.createElement('span');
          inner.textContent = part;
          inner.style.setProperty('--i', i++);
          w.append(inner);
          frag.append(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== 'BR') {
        walk(child);
      }
    });
  };
  walk(el);
});

// ---------- Load-in ----------
const markLoaded = () => document.body.classList.add('is-loaded');
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(markLoaded));
setTimeout(markLoaded, 1200);

// ---------- Reveal on scroll ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('is-in');
    if (el.hasAttribute('data-build')) setTimeout(() => el.classList.add('is-built'), 1100);
    io.unobserve(el);
  });
}, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
$$('.reveal, .split, [data-build]').forEach((el, idx) => {
  if (el.closest('.hero')) return;
  // stagger siblings in grids
  const parent = el.parentElement;
  if (parent && (parent.classList.contains('caps-grid') || parent.classList.contains('service-grid'))) {
    el.style.setProperty('--d', `${[...parent.children].indexOf(el) * 0.07}s`);
  }
  io.observe(el);
});

// ---------- Cursor ----------
const cursor = $('.cursor');
let mx = -100, my = -100, cx = -100, cy = -100;
if (finePointer && !reduceMotion) {
  window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; cursor.classList.add('is-on'); }, { passive: true });
  document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
  $$('a, button, .need label, .tilt').forEach((el) => {
    el.addEventListener('pointerenter', () => cursor.classList.add('is-big'));
    el.addEventListener('pointerleave', () => cursor.classList.remove('is-big'));
  });
}

// ---------- Magnetic buttons + tilt cards ----------
if (finePointer && !reduceMotion) {
  $$('.magnetic').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.25;
      const y = (e.clientY - r.top - r.height / 2) * 0.35;
      btn.style.transform = `translate(${x}px, ${y}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });
  $$('.tilt').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--ry', `${(px - 0.5) * 7}deg`);
      card.style.setProperty('--rx', `${(0.5 - py) * 7}deg`);
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });
}

// ---------- Hero: a dot grid that assembles itself and bends around the cursor ----------
const hero = $('.hero');
const canvas = $('.hero-canvas');
const ctx = canvas.getContext('2d');
let dots = [], cw = 0, ch = 0, dpr = 1, heroStart = performance.now(), heroVisible = true;
let hmx = -9999, hmy = -9999;
const pulses = [];

function buildDots() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = hero.clientWidth; ch = hero.clientHeight;
  canvas.width = cw * dpr; canvas.height = ch * dpr;
  const gap = cw < 700 ? 30 : 36;
  dots = [];
  for (let y = gap / 2; y < ch; y += gap) {
    for (let x = gap / 2; x < cw; x += gap) {
      const a = Math.random() * Math.PI * 2, d = 200 + Math.random() * 500;
      dots.push({ hx: x, hy: y, sx: x + Math.cos(a) * d, sy: y + Math.sin(a) * d, x, y, vx: 0, vy: 0, delay: Math.random() * 700 + (x / cw) * 500, glow: 0 });
    }
  }
}
buildDots();
let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(buildDots, 150); });
hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); hmx = e.clientX - r.left; hmy = e.clientY - r.top; });
hero.addEventListener('pointerleave', () => { hmx = hmy = -9999; });
hero.addEventListener('click', (e) => { const r = hero.getBoundingClientRect(); pulses.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }); });
setInterval(() => { if (heroVisible && !document.hidden) pulses.push({ x: cw * (0.55 + Math.random() * 0.4), y: ch * (0.2 + Math.random() * 0.6), t: performance.now() }); }, 3600);
new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(hero);

const easeOut = (t) => 1 - Math.pow(1 - t, 4);
function drawHero(now) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  while (pulses.length && now - pulses[0].t > 2600) pulses.shift();
  for (const d of dots) {
    const t = reduceMotion ? 1 : Math.min(1, Math.max(0, (now - heroStart - d.delay) / 1300));
    const e = easeOut(t);
    let tx = d.sx + (d.hx - d.sx) * e, ty = d.sy + (d.hy - d.sy) * e;
    let glow = 0;
    if (t >= 1 && !reduceMotion) {
      // cursor repulsion
      const dx = d.hx - hmx, dy = d.hy - hmy, dist = Math.hypot(dx, dy);
      if (dist < 160) {
        const f = (1 - dist / 160);
        tx += (dx / (dist || 1)) * f * 38; ty += (dy / (dist || 1)) * f * 38;
        glow = Math.max(glow, f);
      }
      // pulse rings
      for (const p of pulses) {
        const r = (now - p.t) * 0.45, pd = Math.hypot(d.hx - p.x, d.hy - p.y), band = Math.abs(pd - r);
        if (band < 40) {
          const k = (1 - band / 40) * (1 - (now - p.t) / 2600);
          glow = Math.max(glow, k);
          tx += ((d.hx - p.x) / (pd || 1)) * k * 10; ty += ((d.hy - p.y) / (pd || 1)) * k * 10;
        }
      }
      d.vx += (tx - d.x) * 0.16; d.vy += (ty - d.y) * 0.16; d.vx *= 0.68; d.vy *= 0.68;
      d.x += d.vx; d.y += d.vy;
    } else { d.x = tx; d.y = ty; }
    d.glow += (glow - d.glow) * 0.2;
    const a = (0.12 + d.glow * 0.88) * (0.3 + 0.7 * e);
    const size = 1.3 + d.glow * 2.2;
    ctx.fillStyle = d.glow > 0.05 ? `rgba(200,255,61,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(d.x - size / 2, d.y - size / 2, size, size);
  }
}

// ---------- Hero art: particles that rebuild into a browser, a phone, a rocket and "PK" ----------
const morph = (() => {
  const art = $('.hero-art');
  const mc = $('.morph-canvas');
  const mctx = mc.getContext('2d');
  const chips = $$('.orbit-chip');
  const labelEl = $('.ml-text');
  const S = 400; // shapes are drawn in a 400×400 box
  const N = window.innerWidth < 700 ? 650 : 1100;
  const shapes = [];
  const parts = [];
  let size = 0, mdpr = 1, shapeIdx = 0, lastSwitch = 0, ready = false;

  const draw = {
    website(c) {
      c.lineWidth = 5;
      c.beginPath(); c.roundRect(14, 62, 372, 270, 22); c.stroke();
      c.beginPath(); c.moveTo(14, 104); c.lineTo(386, 104); c.stroke();
      [40, 62, 84].forEach((x) => { c.beginPath(); c.arc(x, 83, 6, 0, Math.PI * 2); c.fill(); });
      c.beginPath(); c.roundRect(112, 74, 240, 18, 9); c.stroke();
      c.fillRect(42, 132, 150, 16); c.fillRect(42, 158, 110, 16);
      c.fillRect(42, 190, 140, 6); c.fillRect(42, 204, 120, 6);
      c.beginPath(); c.roundRect(42, 222, 76, 24, 12); c.fill();
      c.beginPath(); c.roundRect(214, 126, 146, 124, 14); c.stroke();
      c.beginPath(); c.arc(312, 168, 18, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(226, 238); c.lineTo(262, 190); c.lineTo(290, 222); c.lineTo(310, 204); c.lineTo(348, 238); c.stroke();
      [42, 154, 266].forEach((x) => { c.beginPath(); c.roundRect(x, 268, 94, 44, 10); c.stroke(); });
    },
    app(c) {
      c.lineWidth = 5;
      c.beginPath(); c.roundRect(112, 14, 176, 372, 36); c.stroke();
      c.beginPath(); c.roundRect(170, 30, 60, 14, 7); c.fill();
      c.beginPath(); c.arc(146, 72, 12, 0, Math.PI * 2); c.fill();
      c.fillRect(166, 66, 70, 10);
      c.beginPath(); c.roundRect(132, 98, 136, 100, 16); c.stroke();
      c.beginPath(); c.arc(236, 128, 16, 0, Math.PI * 2); c.fill();
      c.fillRect(146, 176, 60, 8);
      c.beginPath(); c.roundRect(132, 212, 64, 54, 12); c.stroke();
      c.beginPath(); c.roundRect(204, 212, 64, 54, 12); c.stroke();
      c.fillRect(132, 282, 136, 6); c.fillRect(132, 296, 100, 6);
      c.beginPath(); c.roundRect(132, 330, 136, 34, 17); c.stroke();
      [156, 186, 216, 246].forEach((x) => { c.beginPath(); c.arc(x, 347, 5, 0, Math.PI * 2); c.fill(); });
    },
    launch(c) {
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(200, 20); c.bezierCurveTo(262, 70, 268, 170, 250, 260); c.lineTo(150, 260); c.bezierCurveTo(132, 170, 138, 70, 200, 20); c.closePath(); c.stroke();
      c.beginPath(); c.arc(200, 130, 26, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(200, 130, 12, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(150, 200); c.lineTo(104, 262); c.lineTo(104, 296); c.lineTo(156, 258); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(250, 200); c.lineTo(296, 262); c.lineTo(296, 296); c.lineTo(244, 258); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(170, 274); c.lineTo(200, 370); c.lineTo(230, 274); c.stroke();
      c.beginPath(); c.moveTo(186, 276); c.lineTo(200, 330); c.lineTo(214, 276); c.stroke();
      [[70, 90], [330, 60], [340, 200], [60, 220], [300, 350], [96, 340]].forEach(([x, y]) => { c.fillRect(x - 2, y - 10, 4, 20); c.fillRect(x - 10, y - 2, 20, 4); });
    },
    pklabs(c) {
      c.font = `800 250px 'Bricolage Grotesque', 'Avenir Next', sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('PK', 200, 196);
      c.fillRect(80, 318, 240, 8);
    },
  };
  const order = [['website', 'building website'], ['app', 'building ios + android app'], ['launch', 'shipping to the stores'], ['pklabs', 'pklabs · ready when you are']];

  function sample(fn) {
    const off = document.createElement('canvas');
    off.width = off.height = S;
    const c = off.getContext('2d');
    c.fillStyle = c.strokeStyle = '#fff';
    c.lineCap = c.lineJoin = 'round';
    fn(c);
    const data = c.getImageData(0, 0, S, S).data;
    const pts = [];
    for (let y = 0; y < S; y += 3) for (let x = 0; x < S; x += 3) if (data[(y * S + x) * 4 + 3] > 120) pts.push([x / S, y / S]);
    for (let i = pts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    const out = [];
    for (let i = 0; i < N; i++) { const p = pts[i % pts.length]; out.push(i < pts.length ? p : [p[0] + (Math.random() - 0.5) * 0.01, p[1] + (Math.random() - 0.5) * 0.01]); }
    return out;
  }

  function resize() {
    mdpr = Math.min(window.devicePixelRatio || 1, 2);
    size = art.clientWidth;
    mc.width = mc.height = size * mdpr;
  }

  function setShape(i, now) {
    shapeIdx = i; lastSwitch = now;
    const pts = shapes[i];
    parts.forEach((p, k) => { p.tx = pts[k][0]; p.ty = pts[k][1]; p.wait = now + Math.random() * 450; });
    typeLabel(order[i][1]);
  }

  let typeTimer;
  function typeLabel(text) {
    clearInterval(typeTimer);
    let n = 0;
    typeTimer = setInterval(() => { labelEl.textContent = text.slice(0, ++n); if (n >= text.length) clearInterval(typeTimer); }, 28);
  }

  function init() {
    order.forEach(([k]) => shapes.push(sample(draw[k])));
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.3 + Math.random() * 0.5;
      parts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, vx: 0, vy: 0, tx: 0.5, ty: 0.5, z: Math.random() * 2 - 1, wait: 0, hue: Math.random() });
    }
    resize();
    window.addEventListener('resize', resize);
    setShape(0, performance.now() + 500);
    if (reduceMotion) { setShape(3, 0); parts.forEach((p) => { p.x = p.tx; p.y = p.ty; }); }
    ready = true;
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(init);

  return function frameMorph(now) {
    if (!ready || !size) return;
    if (!reduceMotion && now - lastSwitch > 3600) setShape((shapeIdx + 1) % shapes.length, now);
    const ar = art.getBoundingClientRect(), hr = hero.getBoundingClientRect();
    const mxN = (hmx + hr.left - ar.left) / size, myN = (hmy + hr.top - ar.top) / size;
    const theta = reduceMotion ? 0 : Math.sin(now * 0.0005) * 0.42;
    const cosT = Math.cos(theta), sinT = Math.sin(theta);
    mctx.setTransform(mdpr, 0, 0, mdpr, 0, 0);
    mctx.clearRect(0, 0, size, size);

    // orbit ring (back half first)
    const cx = size / 2, cy = size * 0.5, rx = size * 0.5, ry = size * 0.12;
    const tilt = -0.18;
    mctx.save();
    mctx.translate(cx, cy); mctx.rotate(tilt);
    mctx.setLineDash([3, 7]); mctx.strokeStyle = 'rgba(200,255,61,0.22)'; mctx.lineWidth = 1;
    mctx.beginPath(); mctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); mctx.stroke();
    mctx.restore();

    mctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (now >= p.wait && !reduceMotion) {
        let tx = p.tx + Math.sin(now * 0.0016 + i) * 0.0025, ty = p.ty + Math.cos(now * 0.0013 + i * 1.3) * 0.0025;
        const dx = p.x - mxN, dy = p.y - myN, d = Math.hypot(dx, dy);
        if (d < 0.16) { const f = (1 - d / 0.16) * 0.09; tx += (dx / (d || 1)) * f; ty += (dy / (d || 1)) * f; }
        p.vx += (tx - p.x) * 0.06; p.vy += (ty - p.y) * 0.06;
        p.vx *= 0.82; p.vy *= 0.82;
        p.x += p.vx; p.y += p.vy;
      }
      // fake 3D: rotate around the vertical axis, each particle with its own depth
      const px = 0.5 + (p.x - 0.5) * cosT + p.z * 0.05 * sinT;
      const sx = px * size, sy = p.y * size;
      const speed = Math.min(1, Math.hypot(p.vx, p.vy) * 60);
      const r = (1.25 + (p.z + 1) * 0.45) * (size / 520);
      const a = 0.5 + (p.z + 1) * 0.22;
      mctx.fillStyle = p.hue > 0.82 ? `rgba(243,241,236,${a})` : `rgba(200,255,61,${a})`;
      if (speed > 0.25) {
        mctx.fillRect(sx - p.vx * size * 2, sy - p.vy * size * 2, r * 1.6, r * 1.6);
      }
      mctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    mctx.globalCompositeOperation = 'source-over';

    // chips orbit the sculpture: in front they're big and bright, behind small and faint
    chips.forEach((chip, i) => {
      const ang = now * 0.00035 + (i * Math.PI * 2) / chips.length;
      const ex = Math.cos(ang) * rx, ey = Math.sin(ang) * ry;
      const x = cx + ex * Math.cos(tilt) - ey * Math.sin(tilt);
      const y = cy + ex * Math.sin(tilt) + ey * Math.cos(tilt);
      const depth = Math.sin(ang);
      const sc = 0.78 + (depth + 1) * 0.14;
      chip.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      chip.style.opacity = (0.25 + (depth + 1) * 0.375).toFixed(2);
      chip.style.zIndex = depth > 0 ? 2 : 0;
    });
  };
})();

// ---------- Process: pinned, scroll picks the step ----------
const processEl = $('.process');
const stage = $('.process-stage');
const steps = $$('.step');
const bar = $('.process-bar');
const confetti = $('.confetti');
const confColors = ['#c8ff3d', '#f3f1ec', '#6fe0b0', '#ff8a5b', '#ebc56e'];
for (let i = 0; i < 46; i++) {
  const c = document.createElement('i');
  const ang = Math.random() * Math.PI * 2, dist = 160 + Math.random() * 260;
  c.style.setProperty('--x', `${Math.cos(ang) * dist}px`);
  c.style.setProperty('--y', `${Math.sin(ang) * dist}px`);
  c.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
  c.style.background = confColors[i % confColors.length];
  c.style.animationDelay = `${Math.random() * 0.15}s`;
  confetti.append(c);
}
let currentStep = -1;
function updateProcess(vh) {
  const r = processEl.getBoundingClientRect();
  const total = r.height - vh;
  const p = Math.min(1, Math.max(0, -r.top / total));
  processEl.classList.toggle('is-pre', r.top > vh * 0.4);
  bar.style.setProperty('--p', p.toFixed(3));
  const step = Math.min(3, Math.floor(p * 4.0001));
  if (step !== currentStep) {
    currentStep = step;
    stage.dataset.step = step;
    steps.forEach((s, i) => s.classList.toggle('is-active', i === step));
  }
}
steps.forEach((s, i) => s.addEventListener('click', () => {
  const r = processEl.getBoundingClientRect();
  const total = r.height - window.innerHeight;
  window.scrollTo({ top: window.scrollY + r.top + total * (i + 0.5) / 4, behavior: 'smooth' });
}));

// ---------- Project themes + parallax ----------
const themeIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) document.body.dataset.theme = e.target.dataset.theme;
    else if (document.body.dataset.theme === e.target.dataset.theme) delete document.body.dataset.theme;
  });
}, { rootMargin: '-45% 0px -45% 0px' });
$$('.project').forEach((p) => themeIO.observe(p));
const parallaxEls = $$('.parallax');

// ---------- Nav ----------
const nav = $('.nav');
let lastY = window.scrollY;

// ---------- Footer fill ----------
const footerBig = $('.footer-big');

// ---------- Main loop ----------
function frame(now) {
  const vh = window.innerHeight;
  const y = window.scrollY;
  if (heroVisible) { drawHero(now); morph(now); }

  if (finePointer && !reduceMotion) {
    cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
  }

  nav.classList.toggle('is-scrolled', y > 40);
  if (Math.abs(y - lastY) > 8) {
    nav.classList.toggle('is-hidden', y > lastY && y > 600);
    lastY = y;
  }

  updateProcess(vh);

  if (!reduceMotion) {
    for (const el of parallaxEls) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const offset = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
      el.style.setProperty('--py', `${offset.toFixed(1)}px`);
    }
  }

  const fr = footerBig.getBoundingClientRect();
  const fill = Math.min(1, Math.max(0, (vh - fr.top) / (fr.height + 60)));
  footerBig.style.setProperty('--fill', `${(fill * 100).toFixed(1)}%`);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- Wand Remote demo: spells drawn on the phone move the TV ----------
(function wandDemo() {
  const visual = $('.wand-visual');
  const trail = $('.wp-trail');
  const tctx = trail.getContext('2d');
  const castEl = $('.wp-cast');
  const wordEl = $('.wp-word');
  const actionEl = $('.wp-action');
  const tiles = $$('.tile');
  const vol = $('.tv-vol');
  const flash = $('.tv-flash');
  let focus = 0, volume = 40, running = false, raf = 0, tw = 0, th = 0, tdpr = 1;

  const paths = {
    right: (t) => ({ x: -0.55 + Math.sin(t * Math.PI * 0.5) * 1.2, y: Math.sin(t * Math.PI) * -0.08 }),
    left: (t) => ({ x: 0.55 - Math.sin(t * Math.PI * 0.5) * 1.2, y: Math.sin(t * Math.PI) * -0.08 }),
    jab: (t) => ({ x: 0, y: 0.35 - t * 0.55 }),
    twist: (t) => { const a = -Math.PI * 0.9 + t * Math.PI * 1.3; return { x: Math.cos(a) * 0.5, y: Math.sin(a) * 0.4 }; },
    circle: (t) => { const a = -Math.PI / 2 + t * Math.PI * 2.1; return { x: Math.cos(a) * 0.55, y: Math.sin(a) * 0.45 }; },
  };
  const setFocus = (i) => { focus = (i + tiles.length) % tiles.length; tiles.forEach((t, k) => t.classList.toggle('is-focus', k === focus)); };
  const spells = [
    { word: 'Vela', action: 'Right', path: 'right', run: () => setFocus(focus + 1) },
    { word: 'Vela', action: 'Right', path: 'right', run: () => setFocus(focus + 1) },
    { word: 'Punctum', action: 'Select', path: 'jab', run: () => { const t = tiles[focus]; t.classList.remove('is-pressed'); void t.offsetWidth; t.classList.add('is-pressed'); restart(flash); } },
    { word: 'Crescendo', action: 'Volume up', path: 'twist', run: () => { volume = Math.min(90, volume + 25); vol.style.setProperty('--vol', `${volume}%`); vol.classList.add('is-on'); setTimeout(() => vol.classList.remove('is-on'), 1600); } },
    { word: 'Vela', action: 'Left', path: 'left', run: () => setFocus(focus - 1) },
    { word: 'Domus', action: 'Home', path: 'circle', run: () => { setFocus(0); restart(flash); volume = 40; vol.style.setProperty('--vol', '40%'); } },
  ];
  function restart(el, cls = 'is-on') { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function size() {
    tdpr = Math.min(window.devicePixelRatio || 1, 2);
    tw = trail.clientWidth; th = trail.clientHeight;
    trail.width = tw * tdpr; trail.height = th * tdpr;
  }
  size();
  window.addEventListener('resize', size);
  setFocus(0);

  let idx = 0, spellStart = 0, cast = false;
  const history = [];
  const sparks = [];
  const DRAW = 750, HOLD = 1650;

  function tick(now) {
    if (!running) return;
    if (!spellStart) spellStart = now;
    const spell = spells[idx];
    const el = now - spellStart;
    tctx.setTransform(tdpr, 0, 0, tdpr, 0, 0);
    tctx.clearRect(0, 0, tw, th);
    const toPx = (p) => ({ x: tw / 2 + p.x * tw * 0.42, y: th * 0.42 + p.y * th * 0.36 });

    if (el < DRAW) {
      const t = el / DRAW;
      const head = toPx(paths[spell.path](1 - Math.pow(1 - t, 2)));
      history.push(head);
      if (history.length > 26) history.shift();
      for (let i = 0; i < 2; i++) sparks.push({ x: head.x, y: head.y, vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6 + 0.4, life: 1 });
    } else {
      if (history.length) history.shift();
      if (!cast) {
        cast = true;
        wordEl.textContent = spell.word;
        actionEl.textContent = spell.action;
        restart(castEl);
        spell.run();
      }
    }
    // trail
    history.forEach((p, i) => {
      const k = (i + 1) / history.length;
      const r = 2 + k * 7;
      tctx.beginPath();
      tctx.fillStyle = i === history.length - 1 ? 'rgba(255,244,214,1)' : `rgba(235,197,110,${k * 0.85})`;
      tctx.shadowColor = '#ebc56e';
      tctx.shadowBlur = i === history.length - 1 ? 18 : 8;
      tctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      tctx.fill();
    });
    tctx.shadowBlur = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.life -= 0.025;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      tctx.fillStyle = `rgba(255,236,180,${s.life * 0.8})`;
      tctx.fillRect(s.x, s.y, 1.6, 1.6);
    }
    if (el > DRAW + HOLD) { idx = (idx + 1) % spells.length; spellStart = now; cast = false; history.length = 0; }
    raf = requestAnimationFrame(tick);
  }

  if (reduceMotion) { wordEl.textContent = 'Vela'; actionEl.textContent = 'Right'; castEl.style.opacity = 1; castEl.style.transform = 'none'; setFocus(1); return; }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; spellStart = 0; size(); raf = requestAnimationFrame(tick); }
    else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
  }, { threshold: 0.2 }).observe(visual);
})();

// ---------- Contact ----------
(function contact() {
  const form = $('.contact-form');
  const note = $('.form-note');
  const waLink = (text) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;
  const mailLink = (subject, body) => `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  // footer links
  const fe = $('.js-email'), fw = $('.js-wa');
  if (CONTACT.email) fe.href = `mailto:${CONTACT.email}`; else fe.remove();
  if (CONTACT.whatsapp) { fw.href = `https://wa.me/${CONTACT.whatsapp}`; fw.target = '_blank'; fw.rel = 'noopener'; } else fw.remove();
  if (!CONTACT.whatsapp) form.querySelector('[data-via="whatsapp"]').remove();
  if (!CONTACT.email) form.querySelector('[data-via="email"]').remove();
  if (!CONTACT.email && !CONTACT.whatsapp) note.textContent = 'Contact details are on their way. Check back soon.';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const via = e.submitter?.dataset.via || (CONTACT.whatsapp ? 'whatsapp' : 'email');
    const data = new FormData(form);
    const name = (data.get('name') || '').toString().trim();
    const reach = (data.get('reach') || '').toString().trim();
    const msg = (data.get('message') || '').toString().trim();
    const need = data.get('need');
    let ok = true;
    [['name', name], ['reach', reach]].forEach(([n, v]) => {
      const f = form.querySelector(`[name="${n}"]`).closest('.field');
      f.classList.toggle('is-error', !v);
      if (!v) ok = false;
    });
    if (!ok) { note.textContent = 'Add your name and a way to reach you.'; return; }
    const text = `Hi PKLabs! I'm ${name}. I need: ${need}.${msg ? `\n\n${msg}` : ''}\n\nReach me at: ${reach}`;
    if (via === 'whatsapp' && CONTACT.whatsapp) window.open(waLink(text), '_blank', 'noopener');
    else if (CONTACT.email) window.location.href = mailLink(`New project: ${need}`, text);
    note.textContent = 'Opening your app to send it… thanks!';
  });
})();
