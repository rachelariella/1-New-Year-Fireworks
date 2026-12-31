// The skylines. Each city is built from solid shapes and drawn with a real perspective, from across the water.
// Sizes are close to metres, but very tall towers are shortened so that every city fits under the fireworks.
const waterHeight = h => clamp(h * .09, 24, 78);

// How bright the city lights are, from 0 to 1. Low, so that the fireworks stand out.
const GLOW = .45;
function paintCity(canvas, city = 0) {
  const { g, w, h } = fit(canvas), r = seeded(41 + city * 7), water = waterHeight(h), base = h - water;
  const S = Math.min(h * .29 / 290, w / 1180), D = 1150, CAM = 135, FAR = 760;
  const P = (x, y, z) => { const s = S * D / (D + z); return [w / 2 + x * s, base - ((y - CAM) * s + CAM * S)]; };
  const scene = [], put = (z, draw) => scene.push([z, draw]);
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const poly = (pts, fill, line) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = .7; g.stroke(); } };
  const disc = (p, size, color, a = 1) => { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.arc(p[0], p[1], size, 0, TAU); g.fill(); g.globalAlpha = 1; };
  const dot = (p, size, color, a = 1) => disc(p, size, color, a * GLOW);

  /* Footprints: lists of [x, z]. A smaller z is nearer. */
  const turn = (pts, cx, cz, a) => pts.map(([x, z]) => [cx + x * Math.cos(a) - z * Math.sin(a), cz + x * Math.sin(a) + z * Math.cos(a)]);
  const rect = (cx, cz, a, b, yaw = 0) => turn([[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]], cx, cz, yaw);
  const round = (cx, cz, a, b, n, yaw = 0) => turn(Array.from({ length: n }, (_, i) => [Math.cos((i + .5) / n * TAU) * a / 2, Math.sin((i + .5) / n * TAU) * b / 2]), cx, cz, yaw);

  // near: a landmark that keeps its full light at any distance.
  // A solid from footprint `a` at y0 to footprint `b` at y1. y1 can hold one height for each corner.
  const taken = [], reach = f => [0, 1].flatMap(m => { const v = f.map(p => p[m]); return [Math.min(...v), Math.max(...v)]; });
  function solid(a, b, y0, y1, { lit = .3, tone = 0, order = 0, low = .45, near = false, dense = 1 } = {}) {
    const n = a.length, cx = a.reduce((s, p) => s + p[0], 0) / n, cz = a.reduce((s, p) => s + p[1], 0) / n;
    if (y0 === 0) taken.push(reach(a));
    const top = i => Array.isArray(y1) ? y1[i] : y1, far = near ? 0 : clamp((cz - 50) / 520, 0, 1) ** .75;
    put(cz + order, () => {
      const shade = k => mix(mix('#060b1c', '#38559c', clamp(k + tone, 0, 1)), '#070e25', far * .82);
      // Buildings behind the shore darken toward the ground, so that they stand on the land.
      const foot = cz > 70 && y0 === 0 ? .6 : 0;
      if (!Array.isArray(y1) && y1 < CAM) poly(b.map(([x, z]) => P(x, y1, z)), shade(.62));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, [x1, z1] = a[i], [x2, z2] = a[j], mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        let nx = z2 - z1, nz = x1 - x2; const len = Math.hypot(nx, nz) || 1;
        if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
        if (nx * -mx + nz * (-D - mz) <= 0) continue;
        const face = [P(x1, y0, z1), P(x2, y0, z2), P(b[j][0], top(j), b[j][1]), P(b[i][0], top(i), b[i][1])];
        // The light comes from the left, so each tower has a bright side, a middle front and a dark side.
        const k = (.5 + .5 * (nx * -.92 + nz * -.39) / len) ** 1.7 * .95, down = g.createLinearGradient(0, face[2][1], 0, face[1][1]);
        down.addColorStop(0, shade(k + .08)); down.addColorStop(1, mix(shade(k * low), '#060b1b', foot));
        poly(face, down, down);
        // The sides of a round tower are narrow. Each one has a single column, with fewer lights.
        const across = Math.hypot(face[1][0] - face[0][0], face[1][1] - face[0][1]) / 7.5 * dense, cols = Math.max(across > .4 ? 1 : 0, Math.floor(across)), rows = Math.floor(Math.hypot(face[3][0] - face[0][0], face[3][1] - face[0][1]) / 9 * dense);
        for (let c = 0; c < cols; c++) for (let q = 0; q < rows; q++) if (r() < lit * 1.25 * Math.min(1, across)) {
          const u = (c + .5) / cols, v = (q + .5) / rows, at = m => (face[0][m] * (1 - u) + face[1][m] * u) * (1 - v) + (face[3][m] * (1 - u) + face[2][m] * u) * v;
          dot([at(0), at(1)], 1.05, r() < .72 ? '#ffdc9e' : '#a6c3ff', (.35 + r() * .6) * (1 - far * .6));
        }
      }
    });
  }
  const tower = (x, z, a, b, height, yaw = 0, o) => solid(rect(x, z, a, b, yaw), rect(x, z, a, b, yaw), 0, height, o);

  // Plain buildings are placed last, only where they do not cut into another building. A blocked one moves back, or is left out.
  const later = [], plain = (...args) => later.push(args);
  const fill = () => later.forEach(([x, z, a, b, height, yaw, o]) => {
    for (let i = 0; i < 7; i++, z += 26) {
      const [x0, x1, z0, z1] = reach(rect(x, z, a, b, yaw));
      if (taken.every(k => x1 < k[0] + 2 || x0 > k[1] - 2 || z1 < k[2] || z0 > k[3])) return tower(x, z, a, b, height, yaw, { ...o, lit: z > 300 ? o.lit * .6 : o.lit });
    }
  });

  const line = (p, q, c, width = .8) => { g.strokeStyle = c; g.lineWidth = width; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); };
  // front: how far the mast moves forward in the drawing order, to stay on top of its own building.
  const spire = (x, z, y0, y1, width = 1.6, front = 1) => put(z - front, () => { line(P(x, y0, z), P(x, y1, z), '#8ba2dc', Math.max(.8, width * S * 1.15)); dot(P(x, y1, z), 1.1, '#ffdc9e'); });
  // Joins footprints from the ground up. The parts of a round tower keep one shade, so that no stripes show. Each row is [height, width, depth, turn, shift].
  const stack = (x, z, rows, n = 4, o = {}) => rows.slice(1).forEach((b, i) => {
    const a = rows[i], shape = ([, w1, d1, t = 0, dx = 0]) => n === 4 ? rect(x + dx, z, w1, d1, t) : round(x + dx, z, w1, d1, n, t);
    solid(shape(a), shape(b), a[0], b[0], { low: n > 4 && i ? .95 : .45, ...o, order: (o.order || 0) - i * .1 });
  });
  const dome = (X, y0, Z, a, high, { from = '#5673bd', to = '#0f1c42', lights = 0, order = 0 } = {}) => put(Z + order, () => {
    const arc = Array.from({ length: 25 }, (_, i) => { const t = i / 24 * Math.PI; return P(X - Math.cos(t) * a, y0 + Math.sin(t) * high, Z); });
    const [lx, ly] = P(X - a * .4, y0 + high * .8, Z), gr = g.createRadialGradient(lx, ly, 0, lx, ly, Math.max(a, high) * 1.7 * S);
    gr.addColorStop(0, from); gr.addColorStop(1, to); poly(arc, gr);
    if (lights) for (let lat = .12; lat < 1.5; lat += .34) for (let lon = .12; lon < Math.PI; lon += .32) dot(P(X - Math.cos(lon) * Math.cos(lat) * a, y0 + Math.sin(lat) * high, Z - Math.sin(lon) * Math.cos(lat) * a), .75, '#ffe6b8', .75);
  });
  // A suspension bridge along the shore. ends and legs are x positions.
  const bridge = (Z, ends, legs, deck, high) => {
    for (const x of legs) stack(x, Z, [[0, 15, 26], [high, 9, 20]], 4, { lit: 0, tone: .22 });
    put(Z - 4, () => {
      for (const side of [-9, 9]) {
        const cable = (x0, y0, x1, y1, low) => { let p = null; for (let i = 0; i <= 24; i++) { const u = i / 24, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - low * 4 * u * (1 - u), q = P(x, y, Z + side); if (p) line(p, q, '#7f97d6', .9); if (side < 0 && i % 4 === 2) { line(q, P(x, deck, Z + side), '#5f78b866', .5); dot(q, .8, '#e6eeff', .85); } p = q; } };
        cable(ends[0], deck, legs[0], high, 8); cable(legs[0], high, legs[1], high, high - deck - 6); cable(legs[1], high, ends[1], deck, 8);
      }
      poly([P(ends[0], deck, Z - 9), P(ends[1], deck, Z - 9), P(ends[1], deck - 5, Z - 9), P(ends[0], deck - 5, Z - 9)], '#263c7a');
      for (let x = ends[0]; x < ends[1]; x += 22) dot(P(x, deck, Z - 9), .8, '#ffdc9e', .85);
    });
  };
  // Plain buildings from x0 to x1.
  const block = (x0, x1, gap, z0, z1, low, high, lit = .24) => { for (let x = x0; x < x1; x += gap * (1.2 + r() * .8)) plain(x, z0 + r() * (z1 - z0), 36 + r() * 26, 30, low + r() ** 1.6 * (high - low), r() * .2 + .35, { lit }); };
  const edge = w / 2 / S * 1.7;
  CITIES[city][1]({ g, r, S, P, put, mix, poly, disc, dot, line, turn, rect, round, solid, tower, plain, spire, stack, dome, bridge, block, edge });
  fill();

  /* Draw: land, then the shapes from far to near, then the water */
  const shore = P(0, 0, FAR)[1];
  const land = g.createLinearGradient(0, shore, 0, base); land.addColorStop(0, '#0f1e45'); land.addColorStop(1, '#050a18');
  g.fillStyle = land; g.fillRect(0, shore, w, base - shore + 1);
  scene.filter(s => Number.isFinite(s[0])).sort((a, b) => b[0] - a[0]).forEach(s => s[1]());
  for (let x = 3; x < w; x += 7) dot([x, base - 1.5], .9, '#ffdc9e', .5 + r() * .4);

  const sea = g.createLinearGradient(0, base, 0, h); sea.addColorStop(0, '#0d1b42'); sea.addColorStop(1, '#040817');
  g.fillStyle = sea; g.fillRect(0, base, w, water);
  const d = canvas.width / w, tall = Math.min(base, water * 2.6);
  g.save(); g.globalAlpha = .42; g.translate(0, h); g.scale(1, -1);
  g.drawImage(canvas, 0, (base - tall) * d, canvas.width, tall * d, 0, 0, w, water); g.restore();
  for (let y = base + 3; y < h; y += 3) { g.globalAlpha = .2 + (y - base) / water * .35; g.fillStyle = '#050a1b'; g.fillRect(0, y, w, 1.3); }
  g.globalAlpha = 1;
}

// Left to right: Gardens by the Bay, Marina Bay Sands, ArtScience Museum, the business district, Esplanade, the Flyer.
function singapore({ g, r, S, P, put, mix, poly, dot, line, turn, rect, round, solid, tower, plain, dome, edge }) {
  /* Homes and offices behind the bay, out to both edges */
  for (let x = -edge; x < edge; x += 56 + r() * 40) plain(x, 520 + r() * 180, 40 + r() * 30, 24, 45 + r() * 75, r() * .2 + .35, { lit: .2 });
  for (let x = 640; x < edge; x += 80 + r() * 50) for (const s of [-1, 1]) plain(s * (x + 10), 150 + r() * 260, 38 + r() * 26, 28, 45 + r() * 95, r() * .2 + .35, { lit: .26 });

  /* Marina Bay Sands: three towers that lean in as they rise, under one long deck */
  const MX = -262, MZ = 60, yaw = .14;
  const sands = (o, a, b) => { const [c] = turn([[o, 0]], MX, MZ, yaw); return rect(c[0], c[1], a, b, yaw); };
  for (const o of [-122, -8, 106]) solid(sands(o, 72, 62), sands(o, 64, 28), 0, 194, { lit: .62, dense: 1.3, tone: .46, low: .8, near: true });
  const deck = k => turn(Array.from({ length: 36 }, (_, i) => { const t = i / 36 * TAU, c = Math.cos(t), s = Math.sin(t); return [12 + 186 * k * Math.sign(c) * Math.abs(c) ** .55, 21 * k * Math.sign(s) * Math.abs(s) ** .8]; }), MX, MZ, yaw);
  solid(deck(.93), deck(1), 195, 209, { lit: 0, tone: .7, low: .85, near: true, order: -90 });
  put(MZ - 95, () => { for (let i = 0; i <= 24; i++) { const [p] = turn([[-168 + i * 15, -20]], MX, MZ, yaw); dot(P(p[0], 197, p[1]), .9, '#dfe9ff', .9); } });

  /* The business district */
  tower(-24, 420, 50, 50, 290, .55, { lit: .34 });
  for (const [x, z, a, height] of [[62, 200, 44, 245], [116, 150, 46, 228], [152, 235, 42, 186]]) tower(x, z, a, 44, height, .6, { lit: .4, tone: .08 });
  // The Sail: two slim towers side by side, each with one clean sloping roof.
  for (const [x, z, height] of [[4, 118, 232], [-42, 150, 188]]) { const f = rect(x, z, 34, 28, .5); solid(f, f, 0, f.map(p => height - 15 + (p[0] - x) * .75), { lit: .42, tone: .14 }); }
  // Republic Plaza narrows. UOB Plaza turns as it climbs.
  solid(round(205, 330, 58, 58, 8), round(205, 330, 40, 40, 8), 0, 280, { lit: .34, tone: .06 });
  [[58, 0, 150, 0], [50, 150, 232, .39], [38, 232, 280, 0]].forEach(([a, y0, y1, t], i) => solid(round(268, 290, a, a, 8, t), round(268, 290, a, a, 8, t), y0, y1, { lit: .4, tone: .1, order: -i }));
  const wedge = [[290, 380], [338, 366], [326, 412]]; solid(wedge, wedge, 0, 280, { lit: .34 });
  solid(round(234, 215, 62, 30, 14), round(234, 215, 62, 30, 14), 0, 198, { lit: .3, tone: .1 });
  tower(160, 370, 44, 44, 268, .5, { lit: .3 });
  for (const [x, z, a, height] of [[300, 230, 42, 150], [350, 280, 46, 176], [-60, 330, 44, 150], [400, 330, 50, 110]]) plain(x, z, a, 34, height, r() * .5 + .35, { lit: .36 });
  tower(300, 70, 92, 34, 34, -.1, { lit: .55, tone: .18 });
  tower(120, 60, 120, 26, 18, 0, { lit: .5, tone: .1 });

  /* ArtScience Museum: ten petals, open like a lotus */
  const petals = Array.from({ length: 10 }, (_, i) => i / 10 * TAU + .2).sort((a, b) => Math.sin(b) - Math.sin(a));
  put(5, () => petals.forEach(a => {
    const X = -52, Z = 10, at = (rad, side, y) => P(X + Math.cos(a) * rad - Math.sin(a) * side, y, Z + Math.sin(a) * rad + Math.cos(a) * side);
    const high = 40 + 16 * Math.cos(a + .6), light = .45 - .3 * Math.cos(a - .4);
    const [s, m1, t1, t2, m2] = [at(5, 0, 4), at(27, 12, 12), at(42, 9, high), at(42, -9, high), at(27, -12, 12)];
    g.beginPath(); g.moveTo(...s); g.quadraticCurveTo(...m1, ...t1); g.lineTo(...t2); g.quadraticCurveTo(...m2, ...s);
    g.fillStyle = mix('#22356e', '#a9bdee', light); g.fill(); g.strokeStyle = '#0a1330'; g.lineWidth = .6; g.stroke();
  }));

  /* Esplanade: two domes with spikes */
  for (const [X, Z, a] of [[446, 95, 44], [392, 62, 48]]) dome(X, 0, Z, a, a * .8, { lights: 1 });

  /* Singapore Flyer: two rims with cabins between them */
  put(20, () => {
    const X = 522, Y = 90, Z = 30, R = 75, a = .55, at = (t, rad, side) => P(X + Math.cos(t) * rad * Math.cos(a) - Math.sin(a) * side, Y + Math.sin(t) * rad, Z + Math.cos(t) * rad * Math.sin(a) + Math.cos(a) * side);
    const hub = at(0, 0, 0);
    for (const side of [-24, 24]) for (const x of [-26, 26]) line(hub, P(X + x, 0, Z + side), '#3a5290', 1.6);
    for (let i = 0; i < 14; i++) line(hub, at(i / 14 * TAU, R, 0), '#6f8ad066', .5);
    for (const side of [6, -6]) poly(Array.from({ length: 72 }, (_, i) => at(i / 72 * TAU, R, side)), null, side > 0 ? '#5470b4' : '#c2d2ff');
    for (let i = 0; i < 14; i++) dot(at(i / 14 * TAU, R + 4, 0), Math.max(1, 2.6 * S), '#dfe9ff', .95);
  });

  /* Gardens by the Bay: Supertrees */
  for (const [X, Z, high, wide] of [[-560, 70, 74, 24], [-526, 25, 58, 20], [-590, 20, 52, 18], [-494, 80, 84, 26], [-468, 15, 50, 17]]) put(Z, () => {
    for (let i = 0; i < 10; i++) {
      const t = i / 10 * TAU, c = Math.cos(t), s = Math.sin(t);
      g.strokeStyle = s > 0 ? '#2c417f' : '#8398e0'; g.lineWidth = 1.1; g.beginPath();
      g.moveTo(...P(X + c * 5, 0, Z + s * 5)); g.quadraticCurveTo(...P(X + c * 4, high * .85, Z + s * 4), ...P(X + c * wide, high, Z + s * wide)); g.stroke();
      dot(P(X + c * wide, high, Z + s * wide), .9, '#c9d3ff', .9);
    }
  });
}

// Mount Fuji, a pagoda, Shinjuku, Tokyo Tower, the Skytree and the Rainbow Bridge.
function tokyo({ g, S, P, put, poly, dot, line, round, solid, tower, spire, stack, bridge, block, edge }) {
  put(900, () => {
    const at = (u, y) => P(-735 + u * 560, y, 720), side = u => Math.min(285 * (1 - Math.abs(u)) ** 1.75, 252), pts = [];
    for (let i = -40; i <= 40; i++) pts.push(at(i / 40, side(i / 40)));
    poly(pts, '#16264f');
    // The snow runs down both slopes to a point, with a soft zigzag below.
    const snow = []; for (let i = -9; i <= 9; i++) snow.push(at(i / 40, side(i / 40)));
    for (const [u, y] of [[.13, 196], [.08, 176], [.035, 206], [-.02, 170], [-.075, 204], [-.13, 184]]) snow.push(at(u, y));
    poly(snow, '#5f74ad');
  });
  block(-edge, edge, 44, 430, 650, 40, 115, .2); block(-edge, -590, 56, 160, 400, 40, 100); block(600, edge, 56, 160, 400, 40, 100);
  block(-470, 420, 56, 260, 420, 60, 150, .3);
  // Shinjuku: the twin-topped city hall and the Cocoon Tower.
  stack(-330, 230, [[0, 104, 44, .25], [118, 104, 44, .25]], 4, { lit: .42, tone: .06 });
  for (const dx of [-33, 33]) stack(-330 + dx, 228 + dx * .25, [[118, 34, 36, .25], [186, 34, 36, .25], [186.1, 24, 26, .9], [206, 24, 26, .9]], 4, { lit: .42, tone: .1, order: -30 });
  stack(-232, 260, [[0, 40, 40], [50, 52, 50], [110, 54, 52], [165, 44, 42], [200, 26, 26], [218, 8, 8]], 14, { lit: .36, tone: .12 });
  tower(-160, 240, 48, 42, 196, .45, { lit: .36 }); tower(48, 230, 54, 46, 256, .45, { lit: .4, tone: .06 }); tower(122, 250, 48, 44, 196, .45, { lit: .36 });
  tower(204, 230, 50, 44, 228, .45, { lit: .34 }); tower(286, 250, 52, 42, 172, .45, { lit: .36 });
  // Tokyo Tower: two curved legs with a few cross bars
  put(70, () => {
    const X = -52, Z = 80, half = y => 3 + 43 * (1 - Math.min(y, 215) / 215) ** 2.1, warm = '#f2a86e', at = (s, y) => P(X + s * half(y), y, Z);
    for (const s of [-1, 1]) for (let y = 0; y < 212; y += 4) line(at(s, y), at(s, y + 5), warm, Math.max(1.2, (4.6 - y * .012) * S));
    const bars = [30, 58, 84, 106, 132, 158, 184, 212];
    bars.forEach((y, i) => { line(at(-1, y), at(1, y), warm, 1.1); if (i) { line(at(-1, bars[i - 1]), at(1, y), warm + '88', .7); line(at(1, bars[i - 1]), at(-1, y), warm + '88', .7); } });
  });
  stack(-52, 80, [[104, 34, 34], [118, 38, 38]], 12, { lit: .8, tone: .4, order: -20 }); stack(-52, 80, [[176, 15, 15], [186, 16, 16]], 10, { lit: .8, tone: .4, order: -20 });
  spire(-52, 80, 210, 262, 1.4, 23);
  // Tokyo Skytree
  stack(440, 330, [[0, 52, 52], [120, 30, 30], [226, 21, 21]], 12, { lit: .16, tone: .3 });
  stack(440, 330, [[222, 24, 24], [240, 46, 46], [246, 40, 40]], 14, { lit: .7, tone: .46, order: -5 });
  stack(440, 330, [[246, 17, 17], [282, 15, 15], [284, 26, 26], [294, 29, 29]], 12, { lit: .5, tone: .4, order: -8 }); spire(440, 330, 294, 362, 2.4, 13);
  // A five-storey pagoda
  for (let i = 0; i < 5; i++) { const y = i * 15, a = 40 - i * 4; stack(-540, 40, [[y, a * .62, a * .62, .5], [y + 9, a * .62, a * .62, .5]], 4, { lit: .5, tone: .1, order: -i * 2 }); stack(-540, 40, [[y + 9, a * 1.25, a * 1.25, .5], [y + 15, a * .55, a * .55, .5]], 4, { lit: 0, tone: .3, order: -i * 2 - 1 }); }
  spire(-540, 40, 75, 98, 1.2, 13);
  bridge(14, [90, 690], [235, 500], 34, 92);
}

// The Empire State Building, One World Trade Center, the Chrysler Building and the Statue of Liberty, with a bridge.
function newYork({ P, put, poly, disc, dot, line, rect, solid, tower, spire, stack, bridge, block, edge }) {
  block(-edge, edge, 44, 430, 660, 50, 140, .26); block(-edge, -560, 40, 170, 400, 45, 130); block(560, edge, 40, 170, 400, 45, 130);
  block(-450, 480, 48, 300, 430, 90, 200, .34); block(-440, 470, 62, 90, 200, 45, 110, .36);
  // One World Trade Center: a square that turns into a smaller square, so its sides are triangles.
  const turned = (corner, middle) => Array.from({ length: 8 }, (_, i) => { const t = i / 8 * Math.PI * 2 + .5, q = i % 2 ? middle : corner; return [-96 + Math.cos(t) * q, 130 + Math.sin(t) * q]; });
  solid(turned(42, 30), turned(42, 30), 0, 40, { lit: .5, tone: .14 }); solid(turned(42, 30), turned(21, 30), 40, 296, { lit: .3, tone: .18, order: -1 }); spire(-96, 130, 296, 372, 2.6, 11);
  // The Empire State Building
  stack(-352, 190, [[0, 96, 56, .3], [58, 96, 56, .3], [58.1, 70, 46, .3], [186, 66, 44, .3], [186.1, 50, 36, .3], [232, 48, 34, .3], [232.1, 24, 22, .3], [256, 20, 18, .3], [270, 8, 8, .3]], 4, { lit: .42, tone: .1 }); spire(-352, 190, 268, 322, 2, 15);
  // The Chrysler Building
  stack(300, 190, [[0, 66, 54, .4], [70, 66, 54, .4], [70.1, 42, 40, .4], [206, 40, 38, .4]], 4, { lit: .4, tone: .08 });
  stack(300, 190, [[206, 40, 38, .4], [222, 34, 32, .4], [238, 25, 24, .4], [252, 14, 14, .4], [262, 5, 5, .4]], 8, { lit: .75, tone: .36, order: -5 }); spire(300, 190, 260, 312, 1.8, 13);
  stack(10, 150, [[0, 56, 44, .35], [104, 56, 44, .35], [104.1, 32, 30, .35], [176, 30, 28, .35], [212, 5, 5, .35]], 4, { lit: .42, tone: .1 });
  stack(118, 320, [[0, 40, 26, .4], [200, 34, 24, .4], [318, 9, 20, .4]], 4, { lit: .34, tone: .14 });
  { const f = rect(-222, 210, 48, 44, .5); solid(f, f, 0, [226, 272, 262, 218], { lit: .36, tone: .12 }); }
  tower(72, 200, 52, 40, 196, .4, { lit: .4 }); tower(236, 210, 74, 28, 190, .35, { lit: .42 }); tower(-164, 180, 44, 42, 214, .55, { lit: .38 }); tower(388, 230, 46, 42, 182, .4, { lit: .36 });
  bridge(16, [-720, -330], [-620, -430], 36, 82);
  // The Statue of Liberty stands nearer, so she is larger than life.
  stack(520, 10, [[0, 78, 60, .4], [10, 72, 54, .4], [10.1, 34, 30, .4], [48, 24, 22, .4]], 4, { lit: .1, tone: .26 });
  put(-30, () => {
    const at = (x, y) => P(520 + x, y, 0), body = [[-11, 48], [-9, 78], [-7, 92], [-3.5, 96], [3.5, 96], [6, 90], [9, 74], [11, 48]];
    poly(body.map(p => at(...p)), '#6f8bd0'); poly([[1, 96], [6, 90], [9, 74], [11, 48], [2, 48]].map(p => at(...p)), '#435da3');
    poly([[-7, 88], [-3, 94], [-10, 118], [-14, 117]].map(p => at(...p)), '#88a2e2'); poly([[5, 90], [12, 82], [9, 72], [3, 76]].map(p => at(...p)), '#5a75bd');
    const head = at(0, 101), size = at(4.6, 101)[0] - head[0]; disc(head, size, '#88a2e2');
    for (let i = -3; i <= 3; i++) line(at(i * .8, 104), at(i * 3, 111 - Math.abs(i)), '#a5bbf0', .8);
    poly([[-15.5, 117], [-8.5, 118], [-10, 122], [-14, 121.5]].map(p => at(...p)), '#a5bbf0'); dot(at(-12, 126), size * 2.2, '#ffdc9e', .25); dot(at(-12, 126), size * .8, '#ffe9bd');
  });
}

// The city centre and Sydney Tower, the Opera House, and the Harbour Bridge.
function sydney({ g, P, S, put, poly, dot, line, rect, round, solid, tower, spire, stack, block, edge }) {
  block(-edge, edge, 42, 430, 650, 24, 66, .2); block(-edge, -560, 44, 160, 380, 30, 90); block(560, edge, 44, 160, 380, 26, 80);
  block(-520, 40, 34, 330, 430, 90, 175, .3); block(-500, 0, 58, 90, 150, 40, 84, .36);
  // Crown Sydney narrows and turns as it climbs.
  stack(-440, 230, Array.from({ length: 10 }, (_, i) => { const u = i / 9; return [u * 268, 54 - 34 * u ** 1.7, 44 - 27 * u ** 1.7, .3 + u * .5]; }), 12, { lit: .4, tone: .14 });
  tower(-376, 235, 48, 44, 196, .5, { lit: .38 }); tower(-314, 205, 46, 44, 226, .45, { lit: .4, tone: .06 }); tower(-176, 215, 50, 42, 234, .5, { lit: .38, tone: .06 });
  // Chifley Tower steps in at the top.
  stack(-112, 225, [[0, 50, 42, .45], [168, 50, 42, .45], [168.1, 38, 32, .45], [194, 38, 32, .45], [194.1, 24, 20, .45], [208, 22, 18, .45]], 4, { lit: .4, tone: .08 }); spire(-112, 225, 208, 226, 1.4, 5);
  // Aurora Place has one sloping roof.
  { const f = rect(-46, 200, 46, 38, .5); solid(f, f, 0, f.map(p => 172 + (p[0] + 46) * .8), { lit: .4, tone: .12 }); } tower(14, 250, 42, 40, 150, .5, { lit: .36 });
  // Sydney Tower: a thin shaft held by cables, a round turret and a mast
  stack(-245, 170, [[0, 9, 9], [208, 8, 8]], 8, { lit: 0, tone: .26, order: -15 });
  put(130, () => { for (const s of [-1, 1]) line(P(-245 + s * 5, 60, 170), P(-245 + s * 15, 208, 170), '#7f97d699', .6); });
  stack(-245, 170, [[204, 14, 14], [212, 32, 32], [224, 46, 46], [236, 46, 46], [240, 36, 36], [250, 30, 30], [256, 10, 10], [272, 5, 5]], 14, { lit: .7, tone: .32, order: -42 }); spire(-245, 170, 270, 322, 2, 50);
  // The Harbour Bridge: two steel arches with the road hung between stone pylons
  const X0 = 188, X1 = 590, Z = 120, arch = (u, low, high) => low + (high - low) * 4 * u * (1 - u);
  for (const x of [X0 - 12, X1 + 12]) for (const z of [Z - 26, Z + 26]) stack(x, z, [[0, 24, 18, .1], [84, 18, 14, .1]], 4, { lit: 0, tone: .24, order: z < Z ? -40 : 40 });
  for (const side of [20, -20]) put(Z + side, () => {
    const c = side > 0 ? '#3f5796' : '#93a9e4', N = 16; let was = null;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = X0 + (X1 - X0) * u, top = P(x, arch(u, 58, 134), Z + side), low = P(x, arch(u, 14, 116), Z + side), road = P(x, 50, Z + side);
      line(top, low, c, .8); if (arch(u, 14, 116) > 50) line(low, road, c + '88', .6);
      if (was) { line(was[0], top, c, 1.8); line(was[1], low, c, 1.5); line(was[1], top, c, .6); }
      if (side < 0) dot(top, .9, '#e6eeff', .9); was = [top, low];
    }
  });
  put(Z - 22, () => { poly([P(70, 52, Z - 20), P(720, 52, Z - 20), P(720, 45, Z - 20), P(70, 45, Z - 20)], '#2b427f'); for (let x = 74; x < 720; x += 22) dot(P(x, 53, Z - 20), .85, '#ffdc9e', .9); for (let x = 74; x < X0; x += 24) for (const at of [x, x + X1 - 40]) line(P(at, 45, Z - 20), P(at, 0, Z - 20), '#2b427f', 1.6); });
  // The Opera House
  stack(62, 26, [[0, 226, 74], [12, 214, 66]], 4, { lit: .25, tone: .2 });
  const shell = (x, z, wide, high, dir) => put(z, () => {
    const at = (a, y) => P(x + dir * wide * a, 12 + high * y, z), tip = at(.52, 1), back = at(-.62, 0), front = at(.2, 0);
    const [lx] = back, gr = g.createLinearGradient(lx, 0, tip[0], 0); gr.addColorStop(0, dir < 0 ? '#5b74b8' : '#8ea6e2'); gr.addColorStop(1, '#e4ebff');
    g.beginPath(); g.moveTo(...back); g.quadraticCurveTo(...at(-.42, .86), ...tip); g.quadraticCurveTo(...at(.2, .55), ...front); g.closePath(); g.fillStyle = gr; g.fill(); g.strokeStyle = '#24376e'; g.lineWidth = .7; g.stroke();
    g.beginPath(); g.moveTo(...tip); g.quadraticCurveTo(...at(.2, .55), ...front); g.lineTo(...at(.42, 0)); g.quadraticCurveTo(...at(.36, .5), ...tip); g.fillStyle = '#31488a'; g.fill();
    for (let i = 1; i < 5; i++) dot(at(.27 + i * .02, i * .1), .8, '#ffdc9e', .9);
  });
  for (const [x, z, wide, high, dir] of [[118, 44, 44, 42, 1], [84, 42, 50, 54, -1], [46, 40, 50, 46, -1], [10, 38, 44, 36, -1], [138, 8, 56, 50, 1], [96, 6, 62, 70, -1], [44, 4, 60, 58, -1], [-4, 2, 50, 42, -1]]) shell(x, z - 24, wide, high, dir);
}

// The Sheikh Zayed Grand Mosque, the round Aldar building, Capital Gate, the city towers, Etihad Towers and Emirates Palace.
function abuDhabi({ P, put, poly, dot, line, rect, round, solid, tower, spire, stack, dome, block, edge }) {
  block(-edge, edge, 40, 430, 650, 26, 92, .24); block(-edge, -640, 50, 180, 400, 24, 70); block(620, edge, 46, 170, 400, 30, 110);
  block(-300, 420, 56, 280, 420, 60, 150, .34);
  // The mosque, in pale stone
  const pale = { from: '#eef3ff', to: '#4d66ac' };
  tower(-462, 60, 268, 60, 30, 0, { lit: .3, tone: .42 }); tower(-462, 50, 110, 60, 42, 0, { lit: .3, tone: .46, order: -4 });
  for (const [x, a, y] of [[-462, 34, 48], [-508, 20, 40], [-416, 20, 40], [-548, 15, 30], [-376, 15, 30], [-578, 11, 30], [-346, 11, 30]]) { stack(x, 40, [[y - 6, a * 1.7, a * 1.7], [y + 3, a * 1.7, a * 1.7]], 12, { lit: .3, tone: .46, order: -3 }); dome(x, y + 3, 36, a, a * 1.12, pale); spire(x, 36, y + 3 + a * 1.1, y + 10 + a * 1.4, 1, 7); }
  for (const [x, z] of [[-606, 20], [-318, 20], [-586, 110], [-338, 110]]) { stack(x, z, [[0, 15, 15], [46, 14, 14], [46.1, 18, 18], [50, 18, 18], [50.1, 11, 11], [84, 10, 10], [84.1, 14, 14], [88, 14, 14], [88.1, 7, 7], [106, 6, 6]], 8, { lit: .2, tone: .5 }); spire(x, z, 106, 122, 1.2, 7); }
  // Aldar: a round building that stands on its edge
  put(70, () => {
    const X = -204, R = 56, ring = (z, q) => Array.from({ length: 48 }, (_, i) => { const t = i / 48 * Math.PI * 2; return P(X + Math.cos(t) * q, 54 + Math.sin(t) * q, z); });
    for (let z = 104; z > 72; z -= 4) poly(ring(z, R), '#1a2c5f'); poly(ring(70, R), '#2f4b92', '#a9bdf0');
    for (let k = -8; k <= 8; k += 2) for (const lean of [1, -1]) { const at = q => [k * 13 + lean * q * .5, q], pts = []; for (let q = -R; q <= R; q += 4) { const [x, y] = at(q); if (Math.hypot(x, y) < R - 2) pts.push(P(X + x, 54 + y, 69)); } if (pts.length > 1) line(pts[0], pts.at(-1), '#7f97d699', .6); }
  });
  // Capital Gate leans.
  stack(-104, 100, [[0, 40, 34], [40, 42, 36, 0, 4], [80, 40, 34, 0, 13], [120, 34, 30, 0, 27], [158, 22, 20, 0, 44]], 14, { lit: .42, tone: .16 });
  for (const x of [-18, 26]) stack(x, 170, [[0, 34, 34], [60, 42, 42], [105, 38, 38], [138, 22, 22], [146, 6, 6]], 12, { lit: .5, tone: .14 });
  stack(-46, 300, [[0, 58, 50, .3], [180, 54, 46, .3], [270, 40, 34, .3], [316, 12, 12, .3]], 12, { lit: .34, tone: .1 });
  tower(84, 250, 30, 64, 292, .35, { lit: .36, tone: .1 }); tower(108, 236, 26, 56, 300, .35, { lit: .1, tone: .02 });
  tower(160, 230, 46, 42, 214, .5, { lit: .38 }); tower(40, 330, 42, 40, 236, .4, { lit: .36 });
  // Etihad Towers: five curved blades with sloped tops
  for (const [x, z, a, high] of [[222, 150, 44, 205], [272, 180, 48, 262], [326, 140, 50, 292], [380, 175, 46, 244], [430, 145, 42, 218]]) {
    const n = 12, low = round(x, z, a, a * .7, n, .4), mid = round(x + 3, z, a * 1.08, a * .74, n, .4), top = round(x + 8, z, a * .8, a * .52, n, .4);
    solid(low, mid, 0, high * .5, { lit: .36, tone: .16 }); solid(mid, top, high * .5, top.map(p => high - 26 + (p[0] - x) / a * 52), { lit: .36, tone: .2, order: -1, low: .95 });
  }
  // Emirates Palace
  tower(520, 40, 226, 44, 24, 0, { lit: .55, tone: .3 }); tower(520, 30, 72, 44, 38, 0, { lit: .5, tone: .36, order: -4 });
  dome(520, 38, 10, 24, 26, pale); for (const x of [-94, -62, 62, 94]) dome(520 + x, 24, 14, 10, 12, pale); spire(520, 10, 63, 76, 1, 5);
}

// Istiqlal Mosque, the National Monument (Monas), Wisma 46, the towers of Sudirman and Thamrin, and the main stadium.
function jakarta({ g, P, mix, line, put, poly, disc, dot, rect, round, solid, tower, spire, stack, dome, block, edge }) {
  block(-edge, edge, 46, 430, 650, 36, 105, .36); block(-edge, -600, 58, 160, 400, 34, 90, .4); block(610, edge, 58, 160, 400, 34, 90, .4);
  block(-330, 440, 58, 300, 420, 70, 150, .5);
  // Istiqlal Mosque: a wide hall, one great dome and one thin minaret
  tower(-440, 70, 210, 60, 34, 0, { lit: .42, tone: .4 }); tower(-440, 56, 84, 50, 44, 0, { lit: .28, tone: .44, order: -4 });
  dome(-440, 44, 40, 38, 40, { from: '#eef3ff', to: '#4d66ac' }); spire(-440, 40, 83, 98, 1, 5);
  stack(-312, 60, [[0, 12, 12], [112, 9, 9], [112.1, 14, 14], [117, 14, 14], [117.1, 6, 6], [136, 2, 2]], 8, { lit: 0, tone: .5 });
  // Monas: a cup, a tall white shaft and a golden flame
  stack(-170, 40, [[0, 30, 30, .4], [12, 30, 30, .4], [12.1, 34, 34, .4], [30, 92, 92, .4], [35, 92, 92, .4]], 4, { lit: 0, tone: .4 });
  stack(-170, 40, [[35, 22, 22, .4], [70, 13, 13, .4], [168, 8, 8, .4]], 4, { lit: 0, tone: .56, order: -20, low: .9 });
  stack(-170, 40, [[168, 12, 12, .4], [173, 20, 20, .4], [178, 20, 20, .4]], 4, { lit: 0, tone: .5, order: -24 });
  put(10, () => {
    const at = (x, y) => P(-170 + x, y, 40), [cx, cy] = at(0, 188);
    disc([cx, cy], at(22, 188)[0] - cx, '#ffcf7a', .12);
    g.beginPath(); g.moveTo(...at(-7, 178)); g.bezierCurveTo(...at(-17, 190), ...at(-3, 196), ...at(2, 208)); g.bezierCurveTo(...at(5, 198), ...at(15, 192), ...at(7, 178)); g.closePath(); g.fillStyle = '#f5c26b'; g.fill();
  });
  // BNI 46, also called Wisma 46: a pale tower with a strip of glass, under a crown like the nib of a pen.
  const BX = -40, BZ = 190;
  tower(BX, BZ, 60, 44, 196, 0, { lit: .6, dense: 1.15, tone: .3, low: .7, near: true });
  put(BZ - 23, () => {
    const at = (x, y) => P(BX + x, y, BZ - 22), curve = (side, fill) => {
      g.beginPath(); g.moveTo(...at(0, 194)); g.lineTo(...at(side * 30, 194)); g.bezierCurveTo(...at(side * 30, 226), ...at(side * 14, 246), ...at(0, 272)); g.closePath(); g.fillStyle = fill; g.fill();
    };
    const glass = g.createLinearGradient(0, at(0, 196)[1], 0, at(0, 0)[1]); glass.addColorStop(0, '#1a2c62'); glass.addColorStop(1, '#0a1533');
    poly([at(-9, 0), at(9, 0), at(9, 196), at(-9, 196)], glass);
    for (let y = 12; y < 190; y += 11) for (const x of [-4.5, 4.5]) if ((y * 7 + x * 2) % 4 > 1) dot(at(x, y), 1.05, '#a6c3ff', .8);
    curve(-1, '#6f8bd2'); curve(1, '#3a5299');
    // The slit and the round hole of the nib.
    line(at(0, 226), at(0, 270), '#0a1430', 1.6); disc(at(0, 224), Math.max(1.4, at(4, 0)[0] - at(0, 0)[0]), '#0a1430');
    for (const [x, y] of [[-24, 201], [-16, 201], [-8, 201], [8, 201], [16, 201], [24, 201]]) dot(at(x, y), 1.05, '#ffdc9e', .9);
  });
  spire(BX, BZ, 270, 300, 1.8, 24);
  tower(38, 240, 48, 42, 204, .45, { lit: .50 });
  // Autograph Tower, the tallest, narrows near the top.
  stack(118, 220, [[0, 58, 48, .45], [226, 56, 46, .45], [226.1, 44, 36, .45], [286, 42, 34, .45], [286.1, 28, 22, .45], [312, 26, 20, .45]], 4, { lit: .56, tone: .1 }); spire(118, 220, 312, 330, 1.6, 6);
  { const f = rect(202, 210, 48, 40, .45); solid(f, f, 0, f.map(p => 214 + (p[0] - 202) * .7), { lit: .53, tone: .1 }); }
  // Gama Tower: round, with a soft crown
  stack(284, 230, [[0, 52, 46], [210, 52, 46], [240, 44, 38], [258, 28, 24]], 12, { lit: .50, tone: .14 });
  tower(362, 240, 48, 42, 166, .45, { lit: .50 });
  // The Gelora Bung Karno stadium: a wide bowl under a ring roof
  solid(round(500, 70, 190, 80, 28), round(500, 70, 206, 88, 28), 0, 26, { lit: .70, tone: .2 });
  solid(round(500, 70, 216, 92, 28), round(500, 70, 176, 72, 28), 26, 42, { lit: 0, tone: .42, order: -3 });
}

// Share codes store a city by its place here, so only add at the end.
const CITIES = [['Singapore', singapore], ['Tokyo', tokyo], ['New York', newYork], ['Sydney', sydney], ['Abu Dhabi', abuDhabi], ['Jakarta', jakarta]];

// The bursts and drones, upside down on the bay.
function reflect(canvas, field, active) {
  const g = canvas.getContext('2d'), { w, h } = sizeOf(canvas);
  g.clearRect(0, 0, w, h);
  if (!active || !field.canvas.width) return;
  const sky = (field.h - h) / field.h * field.canvas.height;
  g.save(); g.globalAlpha = .4; g.translate(0, h); g.scale(1, -1);
  g.drawImage(field.canvas, 0, 0, field.canvas.width, sky, 0, 0, w, h); g.restore();
}
