// Singapore from across Marina Bay, built from solid shapes in metres and drawn with a real perspective.
// Left to right: Gardens by the Bay, Marina Bay Sands, ArtScience Museum, the business district, Esplanade, the Flyer.
const waterHeight = h => clamp(h * .09, 24, 78);

function paintCity(canvas) {
  const { g, w, h } = fit(canvas), r = seeded(41), water = waterHeight(h), base = h - water;
  const S = Math.min(h * .29 / 290, w / 1180), D = 1150, CAM = 135, FAR = 760;
  const P = (x, y, z) => { const s = S * D / (D + z); return [w / 2 + x * s, base - ((y - CAM) * s + CAM * S)]; };
  const scene = [], put = (z, draw) => scene.push([z, draw]);
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const poly = (pts, fill, line) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = .7; g.stroke(); } };
  const dot = (p, size, color, a = 1) => { g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.arc(p[0], p[1], size, 0, TAU); g.fill(); g.globalAlpha = 1; };

  /* Footprints: lists of [x, z]. A smaller z is nearer. */
  const turn = (pts, cx, cz, a) => pts.map(([x, z]) => [cx + x * Math.cos(a) - z * Math.sin(a), cz + x * Math.sin(a) + z * Math.cos(a)]);
  const rect = (cx, cz, a, b, yaw = 0) => turn([[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]], cx, cz, yaw);
  const round = (cx, cz, a, b, n, yaw = 0) => turn(Array.from({ length: n }, (_, i) => [Math.cos((i + .5) / n * TAU) * a / 2, Math.sin((i + .5) / n * TAU) * b / 2]), cx, cz, yaw);

  // A solid from footprint `a` at y0 to footprint `b` at y1. y1 can hold one height for each corner.
  function solid(a, b, y0, y1, { lit = .3, tone = 0, order = 0 } = {}) {
    const n = a.length, cx = a.reduce((s, p) => s + p[0], 0) / n, cz = a.reduce((s, p) => s + p[1], 0) / n;
    const top = i => Array.isArray(y1) ? y1[i] : y1, fog = clamp(cz / FAR, 0, 1) * .55;
    put(cz + order, () => {
      const shade = k => mix(mix('#060b1c', '#38559c', clamp(k + tone, 0, 1)), '#13244f', fog);
      if (!Array.isArray(y1) && y1 < CAM) poly(b.map(([x, z]) => P(x, y1, z)), shade(.62));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, [x1, z1] = a[i], [x2, z2] = a[j], mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
        let nx = z2 - z1, nz = x1 - x2; const len = Math.hypot(nx, nz) || 1;
        if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
        if (nx * -mx + nz * (-D - mz) <= 0) continue;
        const face = [P(x1, y0, z1), P(x2, y0, z2), P(b[j][0], top(j), b[j][1]), P(b[i][0], top(i), b[i][1])];
        // The light comes from the left, so each tower has a bright side, a middle front and a dark side.
        const k = (.5 + .5 * (nx * -.92 + nz * -.39) / len) ** 1.7 * .95, down = g.createLinearGradient(0, face[2][1], 0, face[1][1]);
        down.addColorStop(0, shade(k + .08)); down.addColorStop(1, shade(k * .45));
        poly(face, down, n < 9 ? shade(k + .2) : null);
        const cols = Math.floor(Math.hypot(face[1][0] - face[0][0], face[1][1] - face[0][1]) / 4.4), rows = Math.floor(Math.hypot(face[3][0] - face[0][0], face[3][1] - face[0][1]) / 5);
        for (let c = 0; c < cols; c++) for (let q = 0; q < rows; q++) if (r() < lit) {
          const u = (c + .5) / cols, v = (q + .5) / rows, at = m => (face[0][m] * (1 - u) + face[1][m] * u) * (1 - v) + (face[3][m] * (1 - u) + face[2][m] * u) * v;
          dot([at(0), at(1)], .95, r() < .72 ? '#ffdc9e' : '#a6c3ff', (.35 + r() * .6) * (1 - fog * .6));
        }
      }
    });
  }
  const tower = (x, z, a, b, height, yaw = 0, o) => solid(rect(x, z, a, b, yaw), rect(x, z, a, b, yaw), 0, height, o);

  /* Homes and offices behind the bay, out to both edges */
  const edge = w / 2 / S * 1.7;
  for (let x = -edge; x < edge; x += 34 + r() * 26) tower(x, 520 + r() * 180, 26 + r() * 30, 24, 45 + r() * 75, r() * .5 - .25, { lit: .2 });
  for (let x = 640; x < edge; x += 48 + r() * 34) for (const s of [-1, 1]) tower(s * (x + 10), 150 + r() * 260, 30 + r() * 26, 28, 45 + r() * 95, r() * .5 + .3, { lit: .26 });

  /* Marina Bay Sands: three towers that lean in as they rise, under one long deck */
  const MX = -262, MZ = 60, yaw = .14;
  const sands = (o, a, b) => { const [c] = turn([[o, 0]], MX, MZ, yaw); return rect(c[0], c[1], a, b, yaw); };
  for (const o of [-122, -8, 106]) solid(sands(o, 72, 62), sands(o, 64, 28), 0, 194, { lit: .5, tone: .12 });
  const deck = k => turn(Array.from({ length: 36 }, (_, i) => { const t = i / 36 * TAU, c = Math.cos(t), s = Math.sin(t); return [12 + 186 * k * Math.sign(c) * Math.abs(c) ** .55, 21 * k * Math.sign(s) * Math.abs(s) ** .8]; }), MX, MZ, yaw);
  solid(deck(.93), deck(1), 195, 209, { lit: 0, tone: .34, order: -90 });
  put(MZ - 95, () => { for (let i = 0; i <= 48; i++) { const [p] = turn([[-168 + i * 7.5, -20]], MX, MZ, yaw); dot(P(p[0], 197, p[1]), .9, '#dfe9ff', .9); } });

  /* The business district */
  tower(-24, 420, 50, 50, 290, .55, { lit: .34 });
  for (const [x, z, a, height] of [[62, 200, 44, 245], [116, 150, 46, 228], [152, 235, 42, 186]]) tower(x, z, a, 44, height, .6, { lit: .4, tone: .08 });
  // The Sail has roofs that slope to a point.
  for (const [x, z, height] of [[14, 130, 245], [-18, 175, 205]]) { const f = rect(x, z, 34, 30, .5); solid(f, f, 0, [height - 45, height, height - 12, height - 60], { lit: .42, tone: .14 }); }
  // Republic Plaza narrows. UOB Plaza turns as it climbs.
  solid(round(205, 330, 58, 58, 8), round(205, 330, 40, 40, 8), 0, 280, { lit: .34, tone: .06 });
  [[58, 0, 150, 0], [50, 150, 232, .39], [38, 232, 280, 0]].forEach(([a, y0, y1, t], i) => solid(round(268, 290, a, a, 8, t), round(268, 290, a, a, 8, t), y0, y1, { lit: .4, tone: .1, order: -i }));
  const wedge = [[290, 380], [338, 366], [326, 412]]; solid(wedge, wedge, 0, 280, { lit: .34 });
  solid(round(234, 215, 62, 30, 14), round(234, 215, 62, 30, 14), 0, 198, { lit: .3, tone: .1 });
  tower(160, 370, 44, 44, 268, .5, { lit: .3 });
  for (const [x, z, a, height] of [[96, 300, 40, 170], [300, 230, 40, 150], [338, 280, 42, 176], [368, 340, 46, 128], [-60, 330, 44, 150], [-104, 400, 48, 118], [190, 180, 34, 118], [318, 170, 38, 96]]) tower(x, z, a, 34, height, r() * .5 + .35, { lit: .36 });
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
  for (const [X, Z, a] of [[446, 95, 44], [392, 62, 48]]) put(Z, () => {
    const ring = Array.from({ length: 25 }, (_, i) => { const t = i / 24 * Math.PI; return P(X - Math.cos(t) * a, Math.sin(t) * a * .8, Z); });
    const [lx, ly] = P(X - a * .4, a * .7, Z), gr = g.createRadialGradient(lx, ly, 0, lx, ly, a * 1.5 * S);
    gr.addColorStop(0, '#5673bd'); gr.addColorStop(1, '#0f1c42'); poly(ring, gr);
    for (let lat = .12; lat < 1.5; lat += .2) for (let lon = .12; lon < Math.PI; lon += .2) dot(P(X - Math.cos(lon) * Math.cos(lat) * a, Math.sin(lat) * a * .8, Z - Math.sin(lon) * Math.cos(lat) * a), .75, '#ffe6b8', .75);
  });

  /* Singapore Flyer: two rims with cabins between them */
  put(20, () => {
    const X = 522, Y = 90, Z = 30, R = 75, a = .55, at = (t, rad, side) => P(X + Math.cos(t) * rad * Math.cos(a) - Math.sin(a) * side, Y + Math.sin(t) * rad, Z + Math.cos(t) * rad * Math.sin(a) + Math.cos(a) * side);
    const line = (p, q, c, width) => { g.strokeStyle = c; g.lineWidth = width; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); };
    const hub = at(0, 0, 0);
    for (const side of [-24, 24]) for (const x of [-26, 26]) line(hub, P(X + x, 0, Z + side), '#3a5290', 1.6);
    for (let i = 0; i < 28; i++) line(hub, at(i / 28 * TAU, R, 0), '#6f8ad066', .5);
    for (const side of [6, -6]) poly(Array.from({ length: 72 }, (_, i) => at(i / 72 * TAU, R, side)), null, side > 0 ? '#5470b4' : '#c2d2ff');
    for (let i = 0; i < 28; i++) dot(at(i / 28 * TAU, R + 4, 0), Math.max(1, 2.6 * S), '#dfe9ff', .95);
  });

  /* Gardens by the Bay: Supertrees */
  for (const [X, Z, high, wide] of [[-560, 70, 74, 24], [-526, 25, 58, 20], [-590, 20, 52, 18], [-494, 80, 84, 26], [-468, 15, 50, 17]]) put(Z, () => {
    for (let i = 0; i < 16; i++) {
      const t = i / 16 * TAU, c = Math.cos(t), s = Math.sin(t);
      g.strokeStyle = s > 0 ? '#2c417f' : '#8398e0'; g.lineWidth = .8; g.beginPath();
      g.moveTo(...P(X + c * 5, 0, Z + s * 5)); g.quadraticCurveTo(...P(X + c * 4, high * .85, Z + s * 4), ...P(X + c * wide, high, Z + s * wide)); g.stroke();
      dot(P(X + c * wide, high, Z + s * wide), .9, '#c9d3ff', .9);
    }
  });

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

// The bursts and drones, upside down on the bay.
function reflect(canvas, field, active) {
  const g = canvas.getContext('2d'), w = canvas.clientWidth, h = canvas.clientHeight;
  g.clearRect(0, 0, w, h);
  if (!active || !field.canvas.width) return;
  const sky = (field.h - h) / field.h * field.canvas.height;
  g.save(); g.globalAlpha = .4; g.translate(0, h); g.scale(1, -1);
  g.drawImage(field.canvas, 0, 0, field.canvas.width, sky, 0, 0, w, h); g.restore();
}
