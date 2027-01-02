// Canvas drawing: bursts, drones, the sky and the city.
// Share codes store a color by its place here, so only add at the end. PICKS are the ones on offer.
const COLORS = [
  ['Gold', '#ffc65c'], ['Coral', '#ff7a59'], ['Red', '#f4707f'], ['Pink', '#ff8fc7'],
  ['Violet', '#a98bff'], ['Blue', '#82b1f8'], ['Mint', '#5fe0b5'], ['White', '#fff4e0'],
  ['Yellow', '#ffd43b'], ['Green', '#80dba0'], ['Purple', '#c096f2'],
];
const PICKS = [7, 2, 5, 9, 10];
const paints = c => c.length ? c.map(i => COLORS[i][1]) : [COLORS[7][1]];
// Share codes store a spark by its place too. Ring, palm and crossette are no longer on offer, but old links still use them.
const SPARKS = ['peony', 'willow', 'ring', 'heart', 'crackle', 'palm', 'crossette', 'bees'];
const SPARK_PICKS = SPARKS.filter(s => !/ring|palm|crossette/.test(s));
const sparkName = s => s === 'crossette' ? 'crosses' : s;
const SIZES = [['Small', .17], ['Medium', .26], ['Large', .37]];
// Name, and the seconds from the first burst to the last. Share codes store the position, so only add at the end.
const SEQUENCES = [['Single', 0], ['Sweep', .88], ['Fan', .64], ['Rise', .9], ['Echo', 1]];
// Sweep and Rise are no longer on offer, but old links and saved shows still use them.
const SEQUENCE_PICKS = [0, 2, 4];
// The bursts of a Fan open one by one, about this many seconds apart, from the middle outward. Hearts take longer.
const CLOSE = .82, FAN = .16, HEARTS = .26;
// Seconds from the first burst of a sequence to the last one.
const lasts = f => f.seq === 2 && f.spark === 'heart' ? HEARTS * 4 : SEQUENCES[f.seq][1];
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
  crossette: { k: 1.9, g: .3, life: 2.5, tail: .34, w: 2.8 },
  bees: { k: 2.6, g: .2, life: 2.9, tail: 1.05, w: 1.3 },
};

// A Sweep crosses the sky from one side to the other. Its sizes, heights, gaps and timing are all uneven.
function sweep(R, r) {
  const WIDE = 4.36, LONG = .88, list = []; let x = 0, at = 0, y = 0;
  for (let i = 0; i < 5; i++) {
    const k = .2 + r() * .28; let dy;
    do dy = r() * 1.2 - .6; while (i && Math.abs(dy - y) < .22);
    if (i) { x += (list[i - 1].k + k) * 1.15 + .04 + r() * .4; at += .1 + r() * .3; }
    y = dy; list.push({ dx: x, dy, k, at, turn: i });
  }
  // Fit the row to the width and the length of every Sweep, and center it. Half of them start on the right.
  const left = -list[0].k * 1.15, right = x + list[4].k * 1.15, fit = Math.min(1, WIDE / (right - left)), mid = (left + right) / 2, way = r() < .5 ? -1 : 1;
  return list.map(s => ({ dx: (s.dx - mid) * fit * R * way, dy: s.dy * R, k: s.k * fit, at: s.at * LONG / at, turn: s.turn }));
}

// A Fan is five large bursts side by side, with uneven sizes, heights, gaps and timing.
// Every second one hangs lower and tucks in between its neighbours, so that all five can be large.
// Neighbours overlap a little at the edges (CLOSE), as in a real show.
// It opens from the middle outward, on either side first.
function fan(R, r, long) {
  const sizes = Array.from({ length: 5 }, () => .62 + r() * .18), ys = [-.1, .42, -.4, .42, -.1].map(y => y + r() * .16 - .08), xs = [0], first = r() < .5 ? 1 : -1, order = [2, 2 + first, 2 - first, 2 + first * 2, 2 - first * 2];
  for (let i = 1; i < 5; i++) xs.push(xs[i - 1] + Math.sqrt(((sizes[i - 1] + sizes[i]) * CLOSE) ** 2 - (ys[i] - ys[i - 1]) ** 2) + r() * .06);
  const mid = (xs[0] - sizes[0] * 1.15 + xs[4] + sizes[4] * 1.15) / 2; let at = 0; const ats = [0, 0, 0, 0, 0];
  order.forEach((i, n) => ats[i] = n ? at += .6 + r() * .8 : 0);
  return xs.map((x, i) => ({ dx: (x - mid) * R, dy: ys[i] * R, k: sizes[i], at: ats[i] / at * long, turn: Math.abs(i - 2), from: 0 }));
}

// An Echo is one large burst, then four smaller ones close around it. Their sizes, places and timing are all random.
function echo(R, r) {
  const list = [{ x: r() * .5 - .25, y: r() * .24 - .12, k: .9 + r() * .12, at: 0 }]; let at = 0;
  // Two on each side, in a random order, so that the sky stays filled.
  const sides = [-1, -1, 1, 1].map(s => [r(), s]).sort((a, b) => a[0] - b[0]);
  for (const [, side] of sides) {
    let s, k = .5 + r() * .14, tries = 0;
    // Looks for a free place. A burst that finds none gets smaller.
    do { s = { x: side * (.7 + r() * .95), y: r() * 1.7 - .85, k }; if (++tries % 40 === 0) k *= .85; }
    while (list.some(o => Math.hypot(o.x - s.x, o.y - s.y) < (o.k + s.k) * CLOSE));
    at += .3 + r() * .6; list.push({ ...s, at });
  }
  return list.map((s, i) => ({ dx: s.x * R, dy: s.y * R, k: s.k, at: s.at / at, turn: i, bloom: i > 0 }));
}

// The shells of one sequence. dx, dy: offset. k: size. at: delay. turn: start from a later color.
function shells(seq, R, seed = 1, spark = '') {
  // A burst of size k is up to 1.15 k wide on each side. The random patterns keep neighbours apart.
  const r = seeded(seed);
  if (seq === 1) return sweep(R, r);
  if (seq === 2) return fan(R, r, (spark === 'heart' ? HEARTS : FAN) * 4);
  if (seq === 3) return [.4, .5, .62, .75].map((k, i) => ({ dx: 0, dy: (3 - i) * R * .5, k, at: i * .3, turn: i }));
  if (seq === 4) return echo(R, r);
  return [{ dx: 0, dy: 0, k: 1, at: 0 }];
}

// Start speeds as unit vectors. c is the color slot. With three colors each shape gets a third layer.
const LAYERS = {
  peony: [[[110, 1], [46, .5]], [[96, 1], [58, .67], [34, .34]]],
  willow: [[[60, .85], [30, .6]], [[42, .85], [30, .64], [22, .42]]],
  crackle: [[[120, 1], [80, .72]], [[92, 1], [64, .76], [44, .5]]],
  ring: [[[54, 1], [40, .7], [26, .4]], [[54, 1], [40, .7], [26, .4]]],
  heart: [[[64, 1], [46, .69], [28, .4]], [[64, 1], [46, .69], [28, .4]]],
};
// Seconds from the burst of a Crackle to its first snaps.
const SNAP = .3;
// Seconds between the layers of a ring or a heart, which open one after another from the outside in.
const STAGGER = .34;
// The flight of one bee, as a point every BEAT seconds in parts of the burst size. It shoots out, then wanders off on its own curve and sinks.
const BEAT = .05;
function bee(a) {
  const path = [[0, 0]], push = rnd(2.7, .6), roam = rnd(.42, .2), sway = rnd(2.6, 1.2) * (Math.random() < .5 ? -1 : 1), beat = rnd(5, 2.4), late = rnd(TAU); let x = 0, y = 0;
  for (let t = 0; t < FEEL.bees.life; t += BEAT) {
    const v = push * Math.exp(-FEEL.bees.k * t) + roam * Math.min(1, t * 2), turn = Math.min(1, t * 1.6);
    a += (sway * .55 + sway * Math.sin(t * beat + late)) * turn * BEAT;
    // Near the edge a bee flies slower, so that it stays inside its burst.
    const room = Math.max(0, 1 - Math.hypot(x, y) ** 6);
    x += Math.cos(a) * v * room * BEAT; y += (Math.sin(a) * v * room + .17 * t * room) * BEAT; path.push([x, y]);
  }
  return [path, 0];
}
function sparksOf(style, colors) {
  const out = [], add = (x, y, c) => out.push({ x, y, c, b: Math.random() * 3 | 0 });
  if (style === 'palm') {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + rnd(.2), r = rnd(1, .75);
      for (let j = 0; j < 3; j++) add(Math.cos(a + rnd(.05, -.05)) * r * (1 - j * .1), Math.sin(a + rnd(.05, -.05)) * r * (1 - j * .1), i % Math.max(1, colors));
    }
    return out;
  }
  if (style === 'crossette') {
    for (const [n, r, off] of [[13, 1, 0], [7, .52, .4]]) for (let i = 0; i < n; i++) {
      const a = (i + off) / n * TAU + rnd(.12, -.12), q = r * rnd(1.05, .88);
      add(Math.cos(a) * q, Math.sin(a) * q, i % Math.max(1, colors));
    }
    return out;
  }
  if (style === 'bees') {
    for (let i = 0; i < 48; i++) add(...bee(i / 48 * TAU + rnd(.2, -.2)), i % Math.max(1, colors));
    return out.map(({ x, ...s }) => ({ ...s, path: x }));
  }
  const tilt = rnd(.6, -.6), squash = rnd(1, .55);
  LAYERS[style][colors > 2 ? 1 : 0].forEach(([n, r], c) => { for (let i = 0; i < n; i++) {
    const a = (i + (style === 'ring' ? c / 2 : 0)) / n * TAU, s = Math.sin(a);
    if (style === 'ring') {
      const x = Math.cos(a) * r, y = s * r * squash;
      add(x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), c);
    } else if (style === 'heart') {
      add(16 * s * s * s / 17 * r, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17 * r, c);
    } else {
      const b = rnd(TAU), z = rnd(1, -1), q = Math.sqrt(1 - z * z) * r * rnd(1, .88);
      add(Math.cos(b) * q, Math.sin(b) * q, c);
    }
  } });
  return out;
}

// A canvas that is not on the page has its size in `fixed`.
const sizeOf = c => c.fixed ? { ...c.fixed, d: 1 } : { w: c.clientWidth, h: c.clientHeight, d: Math.min(devicePixelRatio || 1, 2) };
function fit(canvas) {
  const { w, h, d } = sizeOf(canvas);
  canvas.width = w * d; canvas.height = h * d;
  const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  return { g, w, h };
}

class Field {
  constructor(canvas) { this.canvas = canvas; this.t = 0; this.items = []; this.onlaunch = this.onburst = null; this.resize(); }
  resize() { Object.assign(this, fit(this.canvas)); }
  clear() { this.items = []; }

  // Launches each shell of a firework. x and y are pixels. left and right keep a wide sequence in view.
  fire(f, x, y, { rise = .85, unit = Math.min(this.w, this.h * 1.1), left = 0, right = this.w, seed = 7919 * (1 + Math.round(x / this.w * 63) * 64 + Math.round(y / this.h * 63)) } = {}) {
    // The seed comes from the place of the tap, so the finale and a shared link repeat the same pattern.
    let R = SIZES[f.size][1] * unit, list = shells(f.seq, R, seed, f.spark);
    const wide = () => Math.max(...list.map(s => Math.abs(s.dx) + s.k * R * 1.15)), room = (right - left) / 2;
    // A wide sequence shrinks to fit a narrow sky, and its gaps shrink with it.
    if (f.seq && wide() > room) { const fit = room / wide(); R *= fit; unit *= fit; list = shells(f.seq, R, seed, f.spark); }
    const reach = wide();
    const low = Math.max(...list.map(s => s.dy));
    if (/[124]/.test(f.seq)) x = clamp(x, left + reach, Math.max(left + reach, right - reach));
    // A large Fan or Echo moves down a little when its top would leave the sky.
    if (/[24]/.test(f.seq)) y = Math.max(y, Math.min(this.h * .5, Math.max(...list.map(s => s.k * R * .9 - s.dy))));
    if (f.seq === 3) y = Math.max(this.h * .12, Math.min(y, this.h * .8 - low));
    for (const s of list) {
      const n = f.c.length, by = n ? (s.turn || 0) % n : 0, g = { ...f, c: [...f.c.slice(by), ...f.c.slice(0, by)] };
      this.launch(g, x + s.dx, y + s.dy, s.bloom ? 0 : rise, unit * s.k, s.at + (s.bloom ? rise : 0), s.from === undefined ? undefined : x, /[24]/.test(f.seq) ? s.k * .6 : s.k);   // Five bursts together stay soft in sound.
    }
  }

  // Launches one shell. A rise of 0 bursts at once.
  launch(f, x, y, rise, unit, delay = 0, from = x + rnd(30, -30), k = 1) {
    if (calm.matches) rise = 0;
    this.items.push({ f, x, y, from, k, t0: this.t + delay, rise, R: SIZES[f.size][1] * unit, sparks: sparksOf(f.spark, f.c.length), hit: false });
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
    const { g } = this, colors = paints(b.f.c), c1 = colors[0];
    if (age < 0) return true;
    if (age < b.rise) {
      if (!b.up) { b.up = true; this.onlaunch?.(b); }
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
    const wait = /ring|heart/.test(b.f.spark) && !calm.matches ? STAGGER : 0;
    if (real > F.life + wait * 2) return false;
    // Reduced motion: hold one open burst and fade it in and out.
    const age0 = calm.matches ? F.life * .4 : real;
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
    if (b.f.spark === 'crossette') { this.comets(b, age0, colors, fade, scale, pos); return true; }
    if (b.f.spark === 'bees') { this.swarm(b, age0, colors, fade, scale); return true; }
    for (let slot = 0; slot < 3; slot++) for (let k = 0; k < 3; k++) {
      const t = age0 - slot * wait;
      if (t <= 0) continue;
      const life = F.life * (.76 + k * .12), q = t / life;
      if (q >= 1) continue;
      const alpha = (q < .5 ? 1 : (1 - q) * 2) * fade, group = b.sparks.filter(s => s.c === slot && s.b === k), color = colors[slot % colors.length];
      if (!group.length) continue;
      const popping = b.f.spark === 'crackle' && t > SNAP;
      g.strokeStyle = color;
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
        if (popping && !calm.matches && Math.random() > .5) continue;
        const [x, y] = pos(s, t), r = F.w * scale * (popping ? rnd(1.5, .6) : .75);
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        if (popping) {
          // Tiny snaps jump around each spark, and a few of them flash as a small star.
          if (!calm.matches) for (let m = 0; m < 3; m++) if (Math.random() < .6) {
            const a = rnd(TAU), far = b.R * rnd(.1, .015), u = x + Math.cos(a) * far, v = y + Math.sin(a) * far, p = scale * rnd(1.9, .8);
            g.fillRect(u - p / 2, v - p / 2, p, p);
            if (Math.random() < .12) { const l = scale * rnd(7, 3); g.fillRect(u - l, v - .4, l * 2, .8); g.fillRect(u - .4, v - l, .8, l * 2); }
          }
          g.fillStyle = Math.random() < .6 ? '#fff8ea' : color;
        }
      }
    }
    return true;
  }

  // Many points of light that fly off in different directions. Each one draws a long curved line behind it.
  swarm(b, t, colors, fade, scale) {
    const { g } = this, F = FEEL.bees, PARTS = 5;
    const at = (s, t) => { const i = clamp(t / BEAT, 0, s.path.length - 1.001), n = Math.floor(i), q = i - n, [x, y] = s.path[n], [u, v] = s.path[n + 1]; return [b.x + (x + (u - x) * q) * b.R, b.y + (y + (v - y) * q) * b.R]; };
    colors.forEach((color, slot) => { for (let k = 0; k < 3; k++) {
      const q = t / (F.life * (.76 + k * .12)), group = b.sparks.filter(s => s.c === slot && s.b === k); if (q >= 1 || !group.length) continue;
      const alpha = (q < .55 ? 1 : (1 - q) / .45) * fade; g.strokeStyle = color;
      // The line is brightest at the bee, and fades toward its old end.
      for (let p = 0; p < PARTS; p++) {
        const to = t - F.tail * p / PARTS, from = Math.max(0, t - F.tail * (p + 1) / PARTS); if (to <= 0) break;
        g.beginPath();
        for (const s of group) { g.moveTo(...at(s, from)); for (let m = 1; m <= 4; m++) g.lineTo(...at(s, from + (to - from) * m / 4)); }
        const light = alpha * (1 - p / PARTS);
        g.globalAlpha = light * .1; g.lineWidth = F.w * 3.6 * scale; g.stroke();
        g.globalAlpha = light * .85; g.lineWidth = F.w * (1 - p * .1) * scale; g.stroke();
      }
      g.globalAlpha = alpha; g.fillStyle = '#fff8ea'; g.beginPath();
      for (const s of group) { const [x, y] = at(s, t), r = F.w * scale; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
      g.fill();
    } });
  }

  // Comets that drop embers as they fly. Each one then splits into a cross of four.
  comets(b, t, colors, fade, scale, pos) {
    const { g } = this, split = .85, step = .045, glowFor = 1.15, drag = 3, F = FEEL.crossette;
    const path = (at, width, alpha) => { g.globalAlpha = alpha * fade; g.lineWidth = width * scale; g.beginPath(); at.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); };
    b.sparks.forEach((s, n) => {
      const own = colors[s.c % colors.length], next = colors[(s.c + 1) % colors.length], noise = i => { const v = Math.sin(n * 71.3 + i * 37.7) * 9301; return v - Math.floor(v); };
      g.fillStyle = own;
      for (let i = 0, born = 0; born < Math.min(t, split); i++, born += step) for (const j of [0, 1]) {
        const old = t - born, q = 1 - old / (glowFor * (.6 + noise(i + j * 50) * .4)); if (q <= 0) continue;
        const [x, y] = pos(s, born), side = (noise(i + j * 90 + 9) - .5) * b.R * (.035 + old * .05), px = (1 + noise(i + j * 20) * 1.5) * scale;
        g.globalAlpha = q * fade * (calm.matches ? .7 : rnd(1, .3)); g.fillRect(x + side - px / 2, y + side * .6 + old * old * b.R * .1 - px / 2, px, px);
      }
      if (t < split) {
        const at = [0, .5, 1].map(q => pos(s, Math.max(0, t - F.tail * q)));
        g.strokeStyle = own; path(at, F.w * 3.4, .13); path(at, F.w * .7, .5); path(at.slice(0, 2), F.w, .95);
        g.globalAlpha = fade; g.fillStyle = '#fff8ea'; g.beginPath(); g.arc(...at[0], F.w * .85 * scale, 0, TAU); g.fill();
        return;
      }
      const u = t - split, life = 1.2 + s.b * .2, alpha = u < life * .4 ? 1 : (1 - u / life) / .6; if (alpha <= 0) return;
      const [x, y] = pos(s, split), turn = noise(3) * TAU / 4;
      g.strokeStyle = next;
      for (let m = 0; m < 4; m++) {
        const a = turn + m * TAU / 4, go = v => { const e = (1 - Math.exp(-drag * v)) * b.R * .3; return [x + Math.cos(a) * e, y + Math.sin(a) * e + v * v * b.R * .09]; };
        const at = [go(u), go(Math.max(0, u - .12)), go(Math.max(0, u - .24))];
        path(at, F.w * 2.4, alpha * .13); path(at, F.w * .6, alpha * .9);
        g.globalAlpha = alpha * fade; g.fillStyle = '#fff8ea'; g.beginPath(); g.arc(...at[0], F.w * .5 * scale, 0, TAU); g.fill();
      }
      if (u < .14) { g.globalAlpha = (1 - u / .14) * fade; g.beginPath(); g.arc(x, y, F.w * 2.2 * scale, 0, TAU); g.fill(); }
    });
  }
}

function sprite(color) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.2, color); gr.addColorStop(.32, color + '50'); gr.addColorStop(1, color + '00');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
}

// The drones take off from all over, drift apart like fireflies, then gather into the message.
// Each stage starts before the last one ends, so no drone stops on the way.
class Drones {
  constructor(text, tint) { this.text = text; this.t = 0; this.rate = 1; this.ice = sprite('#a9c8ff'); this.glint = sprite(tint); }
  place(w, h) {
    const m = Math.max(18, w * .07), wide = Math.min(w - m * 2, Math.max(w * .42, w < 600 ? w * .6 : 310));
    let { pts, cell } = Letters.layout(this.text, { x: (w - wide) / 2, y: h * .14, w: wide, h: h * .3, max: 6.6 });
    // A long message gets more of the sky, so that its letters stay readable.
    if (cell < 3.6) ({ pts, cell } = Letters.layout(this.text, { x: m, y: h * .1, w: w - m * 2, h: h * .6, max: 3.6 }));
    Object.assign(this, { w, h, cell });
    const r = seeded(97);
    this.list = pts.map(p => {
      // Most drones rise from the ground, and some come in from the sides.
      const side = r() < .3 ? Math.sign(r() - .5) || 1 : 0;
      return {
        x: p.x, y: p.y, small: p.fine ? .7 : 1,   // The dots of an emoji sit closer together.
        sx: side ? w * (.5 + side * .54) : w * (r() * 1.1 - .05), sy: side ? h * (.25 + r() * .6) : h * 1.03,
        gx: w * (.05 + r() * .9), gy: h * (.07 + r() * .62),
        late: r() * 1, join: r() * .8, a: r() * TAU, b: r() * TAU, v: .5 + r() * .7, reach: .02 + r() * .035,
      };
    });
  }
  get settled() { return this.t > (calm.matches ? 1.2 : 5); }
  hurry() { this.rate = 3; }
  step(g, dt) {
    const still = calm.matches;
    this.t += this.settled ? dt : dt * this.rate;
    // This curve starts and ends with no speed and no acceleration.
    const ease = q => { q = clamp(q, 0, 1); return q * q * q * (q * (q * 6 - 15) + 10); };
    const t = this.t, full = clamp(this.cell * 2.5, 6, 30), near = this.w * .13;
    const band = ((t - 6) * .22 % 1.7) * this.w * 1.2 - this.w * .2;
    g.globalCompositeOperation = 'lighter';
    for (const d of this.list) {
      const size = full * d.small, up = still ? 1 : ease((t - d.late) / 2), go = still ? 1 : ease((t - 1.6 - d.join) / 2.4);
      const fx = d.gx + Math.sin(t * d.v + d.a) * this.w * d.reach, fy = d.gy + Math.cos(t * d.v * .8 + d.b) * this.h * d.reach;
      const x0 = d.sx + (fx - d.sx) * up, y0 = d.sy + (fy - d.sy) * up;
      // The finished message floats as one sheet, so its letters keep their shape.
      const float = still ? 0 : Math.sin(t * .9 + d.x / this.w * 2.5) * this.cell * .35;
      const x = x0 + (d.x - x0) * go, y = y0 + (d.y + float - y0) * go;
      const light = still ? clamp(t, 0, 1) : ease(up * 1.6) * (.5 + .5 * go);
      const glint = still || t < 6 ? 0 : ease(1 - Math.abs(d.x - band) / near);
      g.globalAlpha = light * (1 - glint * .75); g.drawImage(this.ice, x - size / 2, y - size / 2, size, size);
      if (glint > .01) { g.globalAlpha = light * glint; g.drawImage(this.glint, x - size / 2, y - size / 2, size, size); }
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
const LOUD = .75;
const Sound = {
  on: false, ctx: null, woke: 0, tried: false,
  toggle() {
    this.on = !this.on;
    if (this.on && !this.ctx) {
      const A = self.AudioContext || self.webkitAudioContext;
      if (!A) { this.on = false; return; }
      // Without this, an iPhone in silent mode plays nothing. The site has its own sound button.
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      // Safari wants the start inside the tap, so it comes before the slow work.
      const c = new A(); this.start(c); this.setup(c);
    }
    if (!this.ctx) return;
    this.wake();
    this.bus.gain.setTargetAtTime(this.on ? LOUD : 0, this.ctx.currentTime, .04);
  },

  start(c) { this.woke = performance.now(); c.resume()?.then?.(() => { if (c === this.ctx) this.tried = false; }, () => {}); },
  // An iPhone stops the sound after a call, a lock or a visit to another app. Each tap starts it again.
  wake(tap = true) {
    if (!this.on || !this.ctx || this.ctx.state === 'running') return;
    // The last try did not help, so make a new audio system.
    if (tap && this.tried && performance.now() - this.woke > 1500) {
      const old = this.ctx, c = new old.constructor(); this.tried = false; this.start(c); this.setup(c); old.close()?.catch?.(() => {}); return;
    }
    this.tried = tap; this.start(this.ctx);
  },
  // While the sound sleeps, the clock stands still. Sounds set now would all play at once later.
  get ready() { return this.on && (this.ctx.state === 'running' || performance.now() - this.woke < 1000); },

  // Every sound is made here once and then replayed, so a busy show stays light on a phone.
  setup(c) {
    const rate = c.sampleRate, noise = () => Math.random() * 2 - 1;
    const make = (secs, fill, channels = 1) => {
      const b = c.createBuffer(channels, Math.ceil(secs * rate), rate);
      for (let k = 0; k < channels; k++) { const d = b.getChannelData(k), next = fill(k); for (let i = 0; i < d.length; i++) d[i] = next(i / rate); }
      return b;
    };
    // A low-pass filter whose cutoff can change with time.
    const low = () => { let y = 0; return (x, hz) => y += (x - y) * (1 - Math.exp(-TAU * hz / rate)); };
    this.ctx = c;
    // A shell that opens, heard from across the water: a soft pop, a warm thud, then a rumble that rolls away.
    // The first few milliseconds fade in, so that no burst starts with a click.
    this.booms = [0, 1, 2].map(n => make(3, () => {
      const a = low(), b = low(), r1 = low(), r2 = low(), roll = low(); let phase = 0;
      return t => {
        phase += TAU * (44 + n * 5 + 95 * Math.exp(-t / .045)) / rate;
        const x = noise(), crack = a(x, 3000) * Math.exp(-t / .028) * .9, body = b(x, 170 + 1100 * Math.exp(-t / .11)) * Math.exp(-t / .22) * 2.5;
        const rumble = r2(r1(noise(), 170), 170) * (1 - Math.exp(-t / .06)) * Math.exp(-t / .62) * (3 + 44 * roll(noise(), 4));
        return Math.tanh((crack + body + Math.sin(phase) * Math.exp(-t / .3) * .9 + rumble) * .85) * .9 * Math.min(1, t / .009) * Math.min(1, (3 - t) * 2);
      };
    }));
    // The mortar: a hollow thump from the ground.
    this.thump = make(.5, () => { const f = low(); let phase = 0; return t => { phase += TAU * (62 + 90 * Math.exp(-t / .03)) / rate; return (Math.sin(phase) * Math.exp(-t / .07) + f(noise(), 320) * Math.exp(-t / .06) * 1.2) * .7 * Math.min(1, t / .006); }; });
    this.hiss = make(2, () => noise);
    // Hundreds of tiny snaps, thick at first and then thinner.
    const snaps = (secs, perSecond, decay) => () => { let v = 0, f = .5; const h = low(); return t => { if (Math.random() < perSecond * Math.exp(-t / secs * 2.2) / rate) { v = .25 + Math.random() ** 3 * .75; f = decay * (.5 + Math.random()); } v *= Math.exp(-1 / (rate * f)); const x = noise() * v; return x - h(x, 1400); }; };
    this.crackle = make(2.4, snaps(2.4, 170, .0035)); this.sizzle = make(2.8, snaps(2.8, 420, .0012));

    this.bus = c.createGain(); this.bus.gain.value = LOUD; this.out = c.createWaveShaper();
    const press = c.createDynamicsCompressor(), half = c.createGain();
    Object.entries({ threshold: -20, knee: 24, ratio: 3.5, attack: .006, release: .35 }).forEach(([k, v]) => press[k].value = v);
    // Many bursts at once bend softly toward the top level, and never clip. The curve takes levels up to 2, so they are halved first.
    this.out.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1) * 2, a = Math.abs(x); return Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); });
    half.gain.value = .5; press.connect(half).connect(this.out);
    // The echo of a city: a few faint returns from the buildings, inside a long soft tail.
    const room = c.createConvolver(), wet = c.createGain(), slaps = [[.15, .2], [.29, .16], [.48, .12], [.76, .08]], air = c.createBiquadFilter();
    room.buffer = make(2.6, side => { const f = low(); return t => {
      let a = .16 * Math.exp(-t / .75) * Math.min(1, t / .08);
      for (const [at, v] of slaps) { const d = t - at - side * .017; if (d > 0) a += v * Math.min(1, d / .006) * Math.exp(-d / .035); }
      return f(noise() * a, 1700 * Math.exp(-t / .9) + 220);
    }; }, 2);
    wet.gain.value = .5;
    // Distance takes the sharp edge off everything.
    air.type = 'highshelf'; air.frequency.value = 2600; air.gain.value = -5;
    this.bus.connect(air); air.connect(press); air.connect(room).connect(wet).connect(press); this.out.connect(c.destination);
  },

  // Plays one sound. where: -1 left to 1 right. shape: a filter as [type, from, to, seconds].
  play(buffer, at, vol, where, { rate = 1, shape, fade } = {}) {
    const c = this.ctx, s = c.createBufferSource(), v = c.createGain(); let end = s;
    s.buffer = buffer; s.playbackRate.value = rate; v.gain.setValueAtTime(vol, at);
    if (shape) { const f = c.createBiquadFilter(), [type, a, b, secs] = shape; f.type = type; f.Q.value = 1.2; f.frequency.setValueAtTime(a, at); f.frequency.exponentialRampToValueAtTime(b, at + secs); end = end.connect(f); }
    if (fade) { v.gain.setValueAtTime(.0001, at); v.gain.exponentialRampToValueAtTime(vol, at + fade * .35); v.gain.exponentialRampToValueAtTime(.0001, at + fade); }
    end = end.connect(v);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(where, -1, 1) * .65; end = end.connect(p); }
    end.connect(this.bus); s.start(at); if (fade) s.stop(at + fade);
  },

  follow(field) {
    const where = b => b.x / field.w * 2 - 1;
    field.onlaunch = b => this.ready && this.lift(b, where(b)); field.onburst = b => this.ready && this.burst(b, where(b));
  },
  // `at` is set only while a video file is being made.
  now() { return this.at ?? this.ctx.currentTime; },
  lift(b, where) {
    const t = this.now() + .02, vol = .2 + b.f.size * .07;
    this.play(this.thump, t, vol * b.k ** .5, where * .5, { rate: rnd(1.12, .9) });
    this.play(this.hiss, t + .05, .035, where, { shape: ['bandpass', 800, rnd(2300, 1700), b.rise], fade: b.rise });
  },
  burst(b, where) {
    // Light arrives before sound, so the boom is a little late.
    const { size, spark } = b.f, t = this.now() + rnd(.13, .08), big = [.6, .8, 1][size] * b.k ** .6;
    const boom = (at, vol, rate) => this.play(this.booms[Math.floor(Math.random() * 3)], at, vol, where, { rate: rate * rnd(1.08, .93) });
    boom(t, big, (/willow|palm/.test(spark) ? .85 : 1) * (1.5 - big * .55));
    if (/ring|heart/.test(spark)) for (const n of [1, 2]) boom(t + STAGGER * n, big * (.5 - n * .1), 1.5 + n * .2);
    // A swarm hums as it flies off.
    if (spark === 'bees') for (const n of [0, 1]) this.play(this.hiss, t + .1 + n * .35, .05 * b.k ** .5, where, { shape: ['bandpass', 420 + n * 160, 760 + n * 240, 1.4], fade: 1.6 });
    if (spark === 'crossette') for (let i = 0; i < 4; i++) boom(t + .85 + i * rnd(.035, .015), big * .24, 2.1);
    if (spark === 'crackle') this.play(this.crackle, t + SNAP - .1, .5 * b.k ** .5, where, { rate: rnd(1.1, .9) });
    else this.play(this.sizzle, t + .15, (/willow|palm|crossette/.test(spark) ? .24 : .08) * b.k ** .5, where, { rate: /willow|palm/.test(spark) ? .9 : 1.3 });
  },
};
