const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
menuButton.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
}));

document.getElementById('year').textContent = new Date().getFullYear();

// Reveal sections as they enter the viewport.
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// 4D-inspired rotating tesseract: a 4D hypercube projected onto a 2D canvas.
// This is a visual illusion of a fourth spatial dimension, not literal 4D space.
const canvas = document.getElementById('dimension-canvas');
const ctx = canvas?.getContext('2d');
const heroArt = document.querySelector('.hero-art');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let frame = 0;
let width = 0, height = 0, dpr = 1;

function resizeCanvas() {
  if (!canvas || !heroArt || !ctx) return;
  const rect = heroArt.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas, { passive: true });
resizeCanvas();

const vertices = [];
for (let i = 0; i < 16; i++) {
  vertices.push([
    (i & 1) ? 1 : -1,
    (i & 2) ? 1 : -1,
    (i & 4) ? 1 : -1,
    (i & 8) ? 1 : -1
  ]);
}
const edges = [];
for (let i = 0; i < 16; i++) {
  for (let bit = 0; bit < 4; bit++) {
    const j = i ^ (1 << bit);
    if (i < j) edges.push([i, j, bit]);
  }
}
const stars = Array.from({ length: 75 }, (_, i) => ({
  x: Math.random(), y: Math.random(),
  r: Math.random() * 1.4 + .25,
  phase: Math.random() * Math.PI * 2,
  speed: Math.random() * .7 + .25
}));

function rotatePair(point, a, b, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const x = point[a], y = point[b];
  point[a] = x * c - y * s;
  point[b] = x * s + y * c;
}
function project4D(vertex, time) {
  const p = vertex.slice();
  rotatePair(p, 0, 3, time * .47);
  rotatePair(p, 1, 2, time * .31);
  rotatePair(p, 0, 1, time * .22);
  rotatePair(p, 2, 3, time * .38);
  const perspective4 = 3.4 / (3.4 - p[3] * .72);
  const x3 = p[0] * perspective4;
  const y3 = p[1] * perspective4;
  const z3 = p[2] * perspective4;
  const perspective3 = 3.8 / (3.8 - z3 * .45);
  return {
    x: x3 * perspective3,
    y: y3 * perspective3,
    depth: (p[3] + 1) / 2,
    z: z3
  };
}
function drawDimensionScene(time) {
  if (!ctx || !width || !height) return;
  ctx.clearRect(0, 0, width, height);
  const cx = width * .5, cy = height * .51;
  const scale = Math.min(width, height) * .29;
  // Deep-field particles
  for (const star of stars) {
    const twinkle = .25 + (Math.sin(time * star.speed + star.phase) + 1) * .28;
    ctx.beginPath();
    ctx.fillStyle = `rgba(133,225,232,${twinkle})`;
    ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const points = vertices.map(v => project4D(v, time));
  // Soft outer halo
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, scale * 1.8);
  halo.addColorStop(0, 'rgba(133,105,255,.12)');
  halo.addColorStop(1, 'rgba(133,105,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Connect hypercube vertices; each family of edges gets a distinct hue.
  for (const [a, b, axis] of edges) {
    const pa = points[a], pb = points[b];
    const alpha = .25 + ((pa.depth + pb.depth) / 2) * .55;
    const colors = ['112,239,222', '164,139,255', '231,139,255', '117,177,255'];
    ctx.beginPath();
    ctx.moveTo(cx + pa.x * scale, cy + pa.y * scale);
    ctx.lineTo(cx + pb.x * scale, cy + pb.y * scale);
    ctx.strokeStyle = `rgba(${colors[axis]},${alpha})`;
    ctx.lineWidth = axis === 3 ? 1.5 : 1;
    ctx.shadowBlur = axis === 3 ? 12 : 5;
    ctx.shadowColor = `rgba(${colors[axis]},.55)`;
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // Vertex lights
  points.forEach((p, i) => {
    const x = cx + p.x * scale, y = cy + p.y * scale;
    ctx.beginPath();
    ctx.fillStyle = i % 2 ? '#a994ff' : '#75f2e4';
    ctx.shadowBlur = 12;
    ctx.shadowColor = ctx.fillStyle;
    ctx.arc(x, y, 1.8 + p.depth * 1.3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowBlur = 0;
}
function animate() {
  frame++;
  drawDimensionScene(frame * .012);
  if (!reduceMotion) requestAnimationFrame(animate);
}
if (ctx) {
  resizeCanvas();
  if (reduceMotion) drawDimensionScene(0);
  else requestAnimationFrame(animate);
}

// Gentle 3D tilt on project cards and hero artwork for mouse/trackpad users.
if (window.matchMedia('(pointer:fine)').matches && !reduceMotion) {
  document.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const r = card.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - .5;
      const y = (event.clientY - r.top) / r.height - .5;
      card.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  const glow = document.querySelector('.cursor-glow');
  window.addEventListener('pointermove', event => {
    glow.style.left = `${event.clientX}px`;
    glow.style.top = `${event.clientY}px`;
  }, { passive: true });
}
