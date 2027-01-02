// Dot patterns: the spark icons, and the 5x7 letters that the drones form.
const ICONS = {
  peony: '....#.... .#..#..#. ..#.#.#.. ...#.#... ###...### ...#.#... ..#.#.#.. .#..#..#. ....#....',
  willow: '....#.... ..#####.. .#..#..#. #..#.#..# #..#.#..# #..#.#..# #..#.#..# ...#.#... .........',
  ring: '...###... .##...##. .#.....#. #.......# #.......# #.......# .#.....#. .##...##. ...###...',
  heart: '......... .##...##. ####.#### ######### ######### .#######. ..#####.. ...###... ....#....',
  crackle: '#...#...# ..#...#.. ....#.... .#.....#. #..#.#..# .#.....#. ....#.... ..#...#.. #...#...#',
  crossette: '.#.....#. ###...### .#.#.#.#. ...#.#... ....#.... ...#.#... .#.#.#.#. ###...### .#.....#.',
  bees: '.#.....#. #..#.#..# ...#.#... .##.#.##. #..###..# ..#.#.#.. .#..#..#. .#..#..#. #...#...#',
  Single: '......... ......... ....#.... ...###... ..#####.. ...###... ....#.... ......... .........',
  Sweep: '......... ......... .......#. ......### ....#..#. ...###... .#..#.... ###...... .#.......',
  Fan: '#...#...# ##..#..## .#..#..#. .##.#.##. ..#.#.#.. ...###... ...###... ....#.... ....#....',
  Rise: '....#.... ...###... ....#.... ......... ....#.... ...###... ....#.... ......... ....#....',
  Echo: '..#####.. .#.....#. #..###..# #.#...#.# #.#.#.#.# #.#...#.# #..###..# .#.....#. ..#####..',
  palm: '.##...##. #..#.#..# #...#...# #..#.#..# ..#.#.#.. ..#.#.#.. .#..#..#. ....#.... ....#....',
};

// Five column bytes for each character from space to underscore. Bit 0 is the top row.
const GLYPHS = ('0000000000 00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649562050 0008070300 001c224100 0041221c00 ' +
  '2a1c7f1c2a 08083e0808 0050300000 0808080808 0000606000 2010080402 3e5149453e 00427f4000 4261514946 2141454b31 ' +
  '1814127f10 2745454539 3c4a494930 0171090503 3649494936 064949291e 0036360000 0056360000 0814224100 1414141414 ' +
  '0041221408 0201510906 324979413e 7e1111117e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090901 3e4149497a ' +
  '7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f020c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e ' +
  '7f09192946 4649494931 01017f0101 3f4040403f 1f2040201f 3f4038403f 6314081463 0708700807 6151494543 007f414100 ' +
  '0204081020 0041417f00 0402010204 4040404040').split(' ');
const HEART = '0e1f3e1f0e';

const SPACE = 4;   // The width of a space between words, in dots.

const Letters = {
  split: s => self.Intl?.Segmenter ? Array.from(new Intl.Segmenter().segment(s), g => g.segment) : Array.from(s),

  // Turns a message into glyphs: { w, dots }. Letters are always capitals from the 5x7 set.
  // Only a character that the set does not have (Chinese, Arabic, emoji) comes from the system font.
  read(text) {
    const plain = text.normalize('NFD').replace(/([A-Za-z])[\u0300-\u036f]+/g, '$1').normalize('NFC').toUpperCase()
      .replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[♥❤]\ufe0f?(?![\ufe0f\u200d])/g, '♥');
    return this.split(plain).map(ch => ch === ' ' ? null : ch === '♥' || /^[!-_]$/.test(ch) ? this.small(ch) : this.drawn(ch));
  },
  small(ch) {
    const hex = ch === '♥' ? HEART : GLYPHS[ch.charCodeAt(0) - 32], dots = [];
    for (let c = 0; c < 5; c++) for (let r = 0; r < 7; r++) if (parseInt(hex.substr(c * 2, 2), 16) >> r & 1) dots.push([c, r]);
    return { w: 5, dots };
  },
  // Fifteen dots high, but closer together, so that it is about as tall as the letters beside it. Empty sides are cut off.
  drawn(ch) {
    if (this.seen[ch]) return this.seen[ch];
    const N = 15, STEP = .7, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.font = '14px "Geist Mono",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, N / 2, N / 2 + .5, N);
    const d = g.getImageData(0, 0, N, N).data, pick = test => Array.from({ length: N * N }, (_, i) => i).filter(i => d[i * 4 + 3] > 115 && test(i)).map(i => [i % N, i / N | 0]);
    let on = pick(() => true);
    // Some emoji are a full picture (🎆). Only their brighter parts show, or they would be a solid square.
    if (on.length > N * N * .75) {
      const light = i => d[i * 4] * .3 + d[i * 4 + 1] * .6 + d[i * 4 + 2] * .1, mean = on.reduce((n, [x, y]) => n + light(y * N + x), 0) / on.length, part = pick(i => light(i) > mean * 1.1);
      if (part.length > 12) on = part;
    }
    const left = Math.min(N, ...on.map(p => p[0])), right = Math.max(0, ...on.map(p => p[0]));
    return this.seen[ch] = { w: on.length ? (right - left + 1) * STEP : 3, dots: on.map(([x, y]) => [(x - left) * STEP, (y - 7) * STEP + 3]), tall: true };
  },
  seen: {},

  wide: line => line.reduce((n, g) => n + (g ? g.w : SPACE) + 1, -1),

  wrap(glyphs, max) {
    const lines = []; let line = [], word = [];
    const put = () => {
      if (!word.length) return;
      if (line.length && this.wide([...line, null, ...word]) > max) { lines.push(line); line = []; }
      if (line.length) line.push(null);
      for (const g of word) { if (line.length && this.wide([...line, g]) > max) { lines.push(line); line = []; } line.push(g); }
      word = [];
    };
    for (const g of glyphs) g ? word.push(g) : put();
    put(); if (line.length) lines.push(line);
    return lines;
  },

  // Finds the line breaks that give the largest letters in the box, and avoids split words.
  layout(text, box) {
    const glyphs = this.read(text), all = Math.max(5, this.wide(glyphs)), high = glyphs.some(g => g?.tall) ? 8.5 : 7;
    let longest = 5, word = [];
    for (const g of [...glyphs, null]) if (g) word.push(g); else { longest = Math.max(longest, this.wide(word)); word = []; }
    let best;
    const search = from => {
      for (let max = from; ; max += 3) {
        const lines = this.wrap(glyphs, max), W = Math.max(5, ...lines.map(l => this.wide(l)));
        const cell = Math.min(box.w / W, box.h / (lines.length * (high + 3) - 3));
        if (!best || cell > best.cell + .01) best = { lines, cell };
        if (max >= all) break;
      }
    };
    search(longest);
    if (best.cell < 2.6) search(11);
    const cell = Math.min(best.cell, box.max || 15), pts = [], H = (best.lines.length * (high + 3) - 3) * cell, top = (high - 7) / 2;
    best.lines.forEach((line, r) => {
      let at = 0; const W = this.wide(line) * cell;
      for (const g of line) {
        for (const [x, y] of g?.dots || []) pts.push({
          fine: g.tall, x: box.x + (box.w - W) / 2 + (at + x + .5) * cell,
          y: box.y + (box.h - H) / 2 + (r * (high + 3) + top + y + .5) * cell });
        at += (g ? g.w : SPACE) + 1;
      }
    });
    return { pts, cell };
  },
};
