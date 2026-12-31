// Canvas drawing: bursts, drones, the sky and the city.
const COLORS = [
  ['Gold', '#ffc65c'], ['Coral', '#ff7a59'], ['Red', '#ff4560'], ['Pink', '#ff8fc7'],
  ['Violet', '#a98bff'], ['Blue', '#5b9dff'], ['Mint', '#5fe0b5'], ['White', '#fff4e0'],
];
const SPARKS = ['peony', 'willow', 'ring', 'heart', 'crackle', 'palm'];
const SIZES = [['Small', .17], ['Medium', .26], ['Large', .37]];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const TAU = Math.PI * 2, rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// k: drag. g: gravity. life and tail: seconds. w: line width.
const FEEL = {
  peony: { k: 2.3, g: .34, life: 2, tail: .16, w: 1.8 },
  willow: { k: 1.7, g: .46, life: 3.6, tail: .85, w: 1.4 },
  ring: { k: 2.4, g: .2, life: 2, tail: .1, w: 2.4 },
  heart: { k: 2.6, g: .14, life: 2.4, tail: .1, w: 2.4 },
  crackle: { k: 2.3, g: .3, life: 2.6, tail: .12, w: 1.6 },
  palm: { k: 1.9, g: .5, life: 2.6, tail: .6, w: 3.6 },
};

// Start speeds as unit vectors. `two` marks the sparks that take the second color.
function sparksOf(style) {
  const out = [], add = (x, y, two) => out.push({ x, y, two, b: Math.random() * 3 | 0 });
  const ball = (n, r, two) => { for (let i = 0; i < n; i++) {
    const a = rnd(TAU), z = rnd(1, -1), q = Math.sqrt(1 - z * z) * r * rnd(1, .88); add(Math.cos(a) * q, Math.sin(a) * q, two);
  } };
  if (style === 'peony') { ball(110, 1, false); ball(46, .5, true); }
  if (style === 'willow') { ball(60, .85, false); ball(30, .6, true); }
  if (style === 'crackle') { ball(80, 1, false); ball(50, .8, true); }
  if (style === 'ring') {
    const tilt = rnd(.6, -.6), squash = rnd(1, .55);
    for (const [n, r, two] of [[54, 1, false], [30, .55, true]]) for (let i = 0; i < n; i++) {
      const a = i / n * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r * squash;
      add(x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), two);
    }
  }
  if (style === 'heart') for (const [n, r, two] of [[64, 1, false], [34, .55, true]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU, s = Math.sin(a);
    add(16 * s * s * s / 17 * r, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17 * r, two);
  }
  if (style === 'palm') for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU + rnd(.2), r = rnd(1, .75);
    for (let j = 0; j < 3; j++) add(Math.cos(a + rnd(.05, -.05)) * r * (1 - j * .1), Math.sin(a + rnd(.05, -.05)) * r * (1 - j * .1), i % 2 === 1);
  }
  return out;
}

function fit(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * d; canvas.height = h * d;
  const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  return { g, w, h };
}

class Field {
  constructor(canvas) { this.canvas = canvas; this.t = 0; this.items = []; this.onburst = null; this.resize(); }
  resize() { Object.assign(this, fit(this.canvas)); }
  clear() { this.items = []; }

  // x and y are pixels. A rise of 0 bursts at once.
  launch(f, x, y, rise = .85, unit = Math.min(this.w, this.h * 1.1)) {
    if (calm.matches) rise = 0;
    this.items.push({ f, x, y, from: x + rnd(30, -30), t0: this.t, rise, R: SIZES[f.size][1] * unit, sparks: sparksOf(f.spark), hit: false });
  }

  step(dt) {
    this.t += dt;
    const { g } = this;
    g.clearRect(0, 0, this.w, this.h);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    this.items = this.items.filter(b => this.draw(b, this.t - b.t0));
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  draw(b, age) {
    const { g } = this, c1 = COLORS[b.f.a][1], c2 = COLORS[b.f.b ?? b.f.a][1];
    if (age < b.rise) {
      const at = q => { const e = 1 - (1 - q) ** 2; return [b.from + (b.x - b.from) * e, this.h + (b.y - this.h) * e]; };
      const q = age / b.rise;
      g.strokeStyle = '#ffe2b0'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        g.globalAlpha = (1 - i / 5) * .8 * (1 - q * .5); g.beginPath();
        g.moveTo(...at(Math.max(0, q - i * .03))); g.lineTo(...at(Math.max(0, q - (i + 1) * .03))); g.stroke();
      }
      return true;
    }
    if (!b.hit) { b.hit = true; this.onburst?.(b); }
    const F = FEEL[b.f.spark], real = age - b.rise;
    if (real > F.life) return false;
    // Reduced motion: hold one open burst and fade it in and out.
    const t = calm.matches ? F.life * .4 : real;
    const fade = calm.matches ? Math.sin(real / F.life * Math.PI) : 1;

    const glow = Math.max(0, 1 - real / 1.1) * fade;
    if (glow > 0) {
      const r = b.R * 1.7, gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      gr.addColorStop(0, c1 + '55'); gr.addColorStop(.35, c1 + '18'); gr.addColorStop(1, c1 + '00');
      g.globalAlpha = glow; g.fillStyle = gr; g.fillRect(b.x - r, b.y - r, r * 2, r * 2);
    }

    // The path has a closed form, so a tail is the same formula at an earlier time.
    const speed = b.R * F.k, fall = b.R * F.g / F.k, scale = clamp(b.R / 150, .55, 1.3);
    const pos = (s, t) => { const e = (1 - Math.exp(-F.k * t)) / F.k; return [b.x + s.x * speed * e, b.y + s.y * speed * e + fall * (t - e)]; };
    for (const two of [false, true]) for (let k = 0; k < 3; k++) {
      const life = F.life * (.76 + k * .12), q = t / life;
      if (q >= 1) continue;
      const alpha = (q < .5 ? 1 : (1 - q) * 2) * fade, group = b.sparks.filter(s => s.two === two && s.b === k);
      const popping = b.f.spark === 'crackle' && t > .75;
      g.strokeStyle = two ? c2 : c1;
      const lines = (from, to, width, a) => {
        g.globalAlpha = a; g.lineWidth = width * scale; g.beginPath();
        for (const s of group) { g.moveTo(...pos(s, Math.max(0, t - to))); g.lineTo(...pos(s, Math.max(0, t - (from + to) / 2))); g.lineTo(...pos(s, Math.max(0, t - from))); }
        g.stroke();
      };
      if (!popping) {
        lines(0, F.tail, F.w * 3.2, alpha * .13);
        lines(F.tail * .4, F.tail, F.w * .6, alpha * .4);
        lines(0, F.tail * .4, F.w, alpha * .95);
      }
      g.globalAlpha = alpha; g.fillStyle = popping || b.f.spark === 'palm' ? '#fff8ea' : g.strokeStyle;
      for (const s of group) {
        if (popping && !calm.matches && Math.random() > .3) continue;
        const [x, y] = pos(s, t), r = F.w * scale * (popping ? rnd(1.5, .6) : .75);
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        if (popping) { g.fillStyle = Math.random() < .6 ? '#fff8ea' : (two ? c2 : c1); }
      }
    }
    return true;
  }
}

function sprite(color) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.2, color); gr.addColorStop(.32, color + '50'); gr.addColorStop(1, color + '00');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
}

// The drones lift off as a flat grid, then fly to their places in the message.
class Drones {
  constructor(text, tint) { this.text = text; this.t = 0; this.ice = sprite('#a9c8ff'); this.tint = sprite(tint); }
  place(w, h) {
    const m = Math.max(18, w * .07), box = { x: m, y: h * .1, w: w - m * 2, h: h * .6 };
    const { pts, cell } = Letters.layout(this.text, box);
    this.w = w; this.cell = cell;
    const cols = Math.ceil(Math.sqrt(pts.length * 3.2)), gap = Math.min((w - m * 2) / cols, 16), rows = Math.ceil(pts.length / cols);
    // Sort by column so that near drones get near places and few paths cross.
    pts.sort((a, b) => a.x - b.x);
    this.list = pts.map((p, i) => {
      const c = i / rows | 0, r = i % rows;
      return { x: p.x, y: p.y, gx: w / 2 + (c - (Math.ceil(pts.length / rows) - 1) / 2) * gap, gy: h * .62 - r * gap,
        sy: h * .98, d1: rnd(.7), d2: p.x / w * .9 + rnd(.35), ph: rnd(TAU) };
    });
  }
  get settled() { return this.t > (calm.matches ? 1.2 : 6.2); }
  step(g, dt) {
    this.t += dt;
    const ease = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); }, t = this.t, still = calm.matches;
    const size = clamp(this.cell * 2.5, 6, 30), band = ((t - 7) * .32 % 2.2) * this.w * 1.2 - this.w * .1;
    g.globalCompositeOperation = 'lighter';
    for (const d of this.list) {
      const up = still ? 1 : ease((t - d.d1) / 2), go = still ? 1 : ease((t - 2.7 - d.d2) / 2.2);
      const arc = Math.sin(go * Math.PI) * 26 * Math.sin(d.ph), bob = still ? 0 : Math.sin(t * 1.4 + d.ph) * this.cell * .07;
      const x = d.gx + (d.x - d.gx) * go + arc, y0 = d.sy + (d.gy - d.sy) * up, y = y0 + (d.y - y0) * go + bob;
      g.globalAlpha = still ? clamp(t, 0, 1) : clamp(up * 2, 0, 1) * (.45 + .55 * go);
      const img = !still && t > 7 && Math.abs(x - band) < this.w * .09 ? this.tint : this.ice;
      g.drawImage(img, x - size / 2, y - size / 2, size, size);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
}

// The same seed each time, so a resize does not move the stars.
function seeded(s) { return () => (s = s * 16807 % 2147483647) / 2147483647; }

function paintSky(canvas) {
  const { g, w, h } = fit(canvas), r = seeded(77);
  for (let i = 0; i < 130; i++) {
    const x = r() * w, y = r() ** 1.4 * h * .8, s = r();
    g.globalAlpha = .15 + s * .5; g.fillStyle = '#cfdcff'; g.beginPath(); g.arc(x, y, .4 + s * .8, 0, TAU); g.fill();
  }
}
function paintCity(canvas) {
  const { g, w, h } = fit(canvas), top = clamp(h * .17, 44, 150);
  for (const [seed, color, tall, win] of [[11, '#0b1838', 1, .05], [29, '#050a18', .66, .2]]) {
    const r = seeded(seed);
    for (let x = -10; x < w;) {
      const bw = 22 + r() * 40, bh = top * tall * (.35 + r() * .65), y = h - bh;
      g.fillStyle = color; g.fillRect(x, y, bw + .5, bh);
      if (r() > .75) g.fillRect(x + bw / 2 - 1, y - top * .16, 2, top * .16);
      for (let wx = x + 6; wx < x + bw - 4; wx += 6) for (let wy = y + 7; wy < h; wy += 7) if (r() < win) {
        g.fillStyle = r() < .7 ? '#ffd99a' : '#8fb0f5'; g.globalAlpha = .3 + r() * .4;
        g.beginPath(); g.arc(wx, wy, 1, 0, TAU); g.fill(); g.globalAlpha = 1;
      }
      x += bw;
    }
  }
}

const Sound = {
  on: false, ctx: null,
  toggle() {
    this.on = !this.on;
    if (this.on) {
      if (!this.ctx) {
        const A = self.AudioContext || self.webkitAudioContext;
        if (!A) { this.on = false; return; }
        this.ctx = new A(); const n = this.ctx.sampleRate * 2;
        this.noise = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
        const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.out = this.ctx.createDynamicsCompressor(); this.out.connect(this.ctx.destination);
      }
      this.ctx.resume();
    }
  },
  hit(at, freq, len, vol, type = 'lowpass') {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, at);
    if (type === 'lowpass') f.frequency.exponentialRampToValueAtTime(50, at + len);
    v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.0008, at + len);
    s.connect(f).connect(v).connect(this.out); s.start(at, Math.random()); s.stop(at + len);
  },
  burst(f) {
    if (!this.on) return;
    const t = this.ctx.currentTime + .08;
    this.hit(t, 420 - f.size * 90, .9 + f.size * .35, .45 + f.size * .15);
    if (f.spark === 'crackle') for (let i = 0; i < 26; i++) this.hit(t + .75 + Math.random() * 1.3, 3500, .035, .1, 'highpass');
  },
};
