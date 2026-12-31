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

const Letters = {
  split: s => self.Intl?.Segmenter ? Array.from(new Intl.Segmenter().segment(s), g => g.segment) : Array.from(s),

  // Returns { w, h, get(char) }. get() gives the [column, row] dots of one character.
  face(text) {
    const plain = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
      .replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[♥❤]\ufe0f?/g, '♥');
    if (/^[ -_♥]*$/.test(plain)) {
      return { text: plain, w: 5, h: 7, get(ch) {
        const hex = ch === '♥' ? HEART : GLYPHS[ch.charCodeAt(0) - 32], out = [];
        for (let c = 0; c < 5; c++) for (let r = 0; r < 7; r++) if (parseInt(hex.substr(c * 2, 2), 16) >> r & 1) out.push([c, r]);
        return out;
      } };
    }
    // The 5x7 set has no such letters (Chinese, Arabic, emoji), so sample the system font.
    const N = 15, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d', { willReadFrequently: true }), seen = {};
    g.font = '14px "Geist Mono",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    return { text, w: N, h: N, get(ch) {
      if (seen[ch]) return seen[ch];
      g.clearRect(0, 0, N, N); g.fillText(ch, N / 2, N / 2 + .5, N);
      const d = g.getImageData(0, 0, N, N).data, out = [];
      for (let i = 0; i < N * N; i++) if (d[i * 4 + 3] > 115) out.push([i % N, i / N | 0]);
      return seen[ch] = out;
    } };
  },

  wrap(chars, max) {
    const lines = []; let line = [], word = [];
    const put = () => {
      if (!word.length) return;
      if (line.length && line.length + 1 + word.length > max) { lines.push(line); line = []; }
      if (line.length) line.push(' ');
      line.push(...word); word = [];
      while (line.length > max) lines.push(line.splice(0, max));
    };
    for (const ch of chars) ch === ' ' ? put() : word.push(ch);
    put(); if (line.length) lines.push(line);
    return lines;
  },

  // Finds the line breaks that give the largest letters in the box, and avoids split words.
  layout(text, box) {
    const face = this.face(text), chars = this.split(face.text);
    const longest = Math.max(1, ...face.text.split(' ').map(w => this.split(w).length));
    let best;
    const search = from => {
      for (let max = from; max <= Math.max(from, chars.length); max++) {
        const lines = this.wrap(chars, max), cols = Math.max(1, ...lines.map(l => l.length));
        const cell = Math.min(box.w / (cols * (face.w + 1) - 1), box.h / (lines.length * (face.h + 3) - 3));
        if (!best || cell > best.cell + .01) best = { lines, cell };
      }
    };
    search(longest);
    if (best.cell < 2.6) search(1);
    const cell = Math.min(best.cell, box.max || 15), pts = [], H = (best.lines.length * (face.h + 3) - 3) * cell;
    best.lines.forEach((line, r) => {
      const W = (line.length * (face.w + 1) - 1) * cell;
      line.forEach((ch, c) => { for (const [x, y] of face.get(ch)) pts.push({
        x: box.x + (box.w - W) / 2 + (c * (face.w + 1) + x + .5) * cell,
        y: box.y + (box.h - H) / 2 + (r * (face.h + 3) + y + .5) * cell }); });
    });
    return { pts, cell };
  },
};
