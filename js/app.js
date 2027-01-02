{
const $ = id => document.getElementById(id), body = document.body;
// Shows made when the limit was OLD_MAX still open whole.
const MAX_COLORS = 3, MAX_SHOW = 20, OLD_MAX = 60, MAX_TEXT = 72, MAX_NAME = 24, DEFAULT_TEXT = 'Happy New Year 2027', KEY = 'fireworks-maker-1';
const cap = s => s[0].toUpperCase() + s.slice(1);

// No spark is chosen at first, so the visitor picks the first firework. The first color is white.
// The size is always medium (1). Older shows and links can hold the other sizes.
const FIRST = () => ({ spark: null, c: [7], size: 1, seq: 0 });
let design = FIRST();   // c: up to three places in COLORS.
let mine = [];          // The visitor's own launches: a design with x and y from 0 to 1, and wait (see WAITS).
let city = 0;           // The visitor's skyline: a place in CITIES.
let sel = null;         // The place in `mine` of the firework that the design card edits.
let past = [];          // Earlier copies of `mine`, for Undo.
// The value of `wait` is the place here. An older link can also hold 2: the same as Next, after a pause.
const WAITS = ['Together', 'Next'];
let act = null;         // The show that plays now: { show, text, name, gift }.
let queue = [], dronesAt = Infinity, drones = null;
let run = null;         // While a show plays: { start, rehearsal }.

const field = new Field($('fx')), preview = new Field($('preview'));
Sound.follow(field);
// A phone that can vibrate gives a short bump with each burst. Safari on an iPhone does not let a website vibrate.
// The sound button turns it off too, and so does the setting for less motion.
{ const boom = field.onburst; field.onburst = b => { boom(b); if (wantSound && !calm.matches) navigator.vibrate?.(bump(b)); }; }
// A website can only set how long a bump is, and a shorter one feels softer. Many phones do not feel less than 10 ms.
function bump({ k, f }) { const long = Math.max(10, Math.round([12, 15, 18][f.size] * k ** .5)); return f.spark === 'crackle' ? [long, 110, 6, 80, 6] : [long]; }

/* Share links use the short form 6, see pack(). The visitor's own show is saved in form 4, and all older forms must still open.
   Older codes hold only letters, digits and hyphens: show-4-<city>-<text as hex>-<six characters per launch>.
   Version 5 is version 4 with the sender's name, also as hex, before the launches.
   Versions 1 to 3 had no city, and always show Singapore.
   Version 1 had no sequence or timing. Versions 1 and 2 had two colors from a list of eight, and x left a margin
   at each side. Links in those forms must still open. */
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', NO_COLOR = 15;
const toHex = s => Array.from(new TextEncoder().encode(s), b => b.toString(16).padStart(2, '0')).join('');
const fromHex = s => new TextDecoder().decode(Uint8Array.from(s.match(/../g) || [], h => parseInt(h, 16)));
function encode(show, text, city) {
  return `show-4-${city}-${toHex(text)}-` + show.map(f => {
    let n = SPARKS.indexOf(f.spark);
    const c = i => [f.c[i] ?? NO_COLOR, 16];
    for (const [v, base] of [[f.seq, 6], [f.wait, 3], c(0), c(1), c(2), [f.size, 3], [Math.round(f.x * 63), 64], [Math.round(f.y * 63), 64]]) n = n * base + v;
    let s = ''; for (let i = 0; i < 6; i++) { s = B62[n % 62] + s; n = Math.floor(n / 62); }
    return s;
  }).join('');
}
function decode(code) {
  if (code[0] === '6') return unpack(code.slice(1));
  const named = /^show-5-(\d-(?:[0-9a-f]{2})*)-((?:[0-9a-f]{2})+)(-[0-9A-Za-z]*)$/.exec(code);
  if (named) { const got = decode('show-4-' + named[1] + named[3]); return got && { ...got, name: tidyName(fromHex(named[2])) }; }
  const m = /^show-(?:([123])|4-(\d))-((?:[0-9a-f]{2})*)-([0-9A-Za-z]*)$/.exec(code), version = m && +(m[1] || 4), length = Math.min(6, version + 3);
  if (!m || m[4].length % length) return null;
  const text = tidy(fromHex(m[3]));
  const show = (m[4].match(RegExp(`.{${length}}`, 'g')) || []).slice(0, OLD_MAX).map(s => {
    let n = 0; for (const c of s) n = n * 62 + B62.indexOf(c);
    const take = base => { const v = n % base; n = Math.floor(n / base); return v; };
    const y = take(64) / 63; let x = take(64) / 63; const size = take(3); let c;
    if (version < 3) { x = .1 + x * .8; const b = take(9); c = [take(8), b].filter(i => i !== 8); }
    else c = [take(16), take(16), take(16)].reverse().filter(i => i !== NO_COLOR);
    const wait = version === 1 ? 1 : take(3), seq = version === 1 ? 0 : take(6);
    return { spark: SPARKS[n], c, size, seq, wait, x, y };
  });
  return show.every(f => f.spark && SEQUENCES[f.seq] && f.c.every(i => COLORS[i])) ? { show, text, city: CITIES[m[2]] ? +m[2] : 0 } : null;
}

/* Form 6: a 6, then one very large number in letters and digits. Each value takes only the room that it needs.
   A firework with the same design as the one before stores only its place and timing.
   Old links depend on these lists: never change or reorder them. PHRASES can grow at the end, up to 8. */
const PHRASES = [null, 'HAPPY NEW YEAR 2027'], TEXT_SET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,!?\'"&-+:;()/*#@%=_$♥❤\uFE0F’…'], NAME_SET = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const ANY = 0x110000;   // Any other letter or emoji, by its Unicode number.
function pack(show, text, city, name = '') {
  const out = [], put = (v, base) => out.push([v, base]), look = f => [f.spark, f.seq, f.size, ...f.c].join();
  const spell = (s, set, most) => { const all = [...s]; put(all.length, most + 1); for (const ch of all) { const i = set.indexOf(ch); put(i < 0 ? set.length : i, set.length + 1); if (i < 0) put(ch.codePointAt(0), ANY); } };
  text = tidy(text.toUpperCase()); put(city, 16);
  const phrase = Math.max(0, PHRASES.indexOf(text)); put(phrase, 8); if (!phrase) spell(text, TEXT_SET, MAX_TEXT);
  spell(name, NAME_SET, MAX_NAME); put(show.length, OLD_MAX + 1);
  show.forEach((f, i) => {
    const same = i && look(f) === look(show[i - 1]); if (i) put(+same, 2);
    if (!same) { put(SPARKS.indexOf(f.spark), 16); put(f.seq, 8); put(f.size, 3); put(f.c.length, 4); for (const c of f.c) put(c, 16); }
    put(f.wait, 3); put(Math.round(f.x * 63), 64); put(Math.round(f.y * 63), 64);
  });
  let n = 0n, s = ''; for (const [v, base] of out.reverse()) n = n * BigInt(base) + BigInt(v);
  for (; n; n /= 62n) s = B62[Number(n % 62n)] + s;
  return '6' + s + checkMark(s);
}
// The last character is made from all the others, so a cut or mistyped link does not open a wrong show.
function checkMark(s) { let sum = 7; for (const ch of s) sum = (sum * 31 + B62.indexOf(ch)) % 3721; return B62[sum % 61]; }
function unpack(s) {
  if (!/^[0-9A-Za-z]{1,2000}$/.test(s) || checkMark(s.slice(0, -1)) !== s.at(-1)) return null;
  s = s.slice(0, -1);
  let n = 0n; for (const ch of s) n = n * 62n + BigInt(B62.indexOf(ch));
  const take = base => { const v = Number(n % BigInt(base)); n /= BigInt(base); return v; };
  const spell = (set, most) => Array.from({ length: take(most + 1) }, () => { const i = take(set.length + 1); return i < set.length ? set[i] : String.fromCodePoint(take(ANY)); }).join('');
  const city = take(16), phrase = take(8), text = phrase ? PHRASES[phrase] : spell(TEXT_SET, MAX_TEXT), name = spell(NAME_SET, MAX_NAME), show = [];
  for (let i = 0, count = take(OLD_MAX + 1); i < count; i++) {
    const look = i && take(2) ? { ...show[i - 1], c: [...show[i - 1].c] } : { spark: SPARKS[take(16)], seq: take(8), size: take(3), c: Array.from({ length: take(4) }, () => take(16)) };
    show.push({ ...look, wait: take(3), x: take(64) / 63, y: take(64) / 63 });
  }
  // A whole link ends at zero. Anything else was cut or changed.
  const good = n === 0n && text !== undefined && show.every(f => f.spark && SEQUENCES[f.seq] && f.c.every(i => COLORS[i]));
  return good ? { show, text: tidy(text), name: tidyName(name), city: CITIES[city] ? city : 0 } : null;
}
const tidy = s => s.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
const tidyName = s => s.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
const text = () => tidy($('message').value) || DEFAULT_TEXT;

function save() { try { localStorage.setItem(KEY, JSON.stringify({ design, code: encode(mine, $('message').value, city) })); } catch {} }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)); if (!s) return;
    const d = s.design, was = decode(s.code);
    // The visitor's own palms and crosses become bees, and pauses go. Shared links keep theirs.
    const renew = s => /palm|crossette/.test(s) ? 'bees' : s;
    design = { ...FIRST(), seq: SEQUENCE_PICKS.includes(d.seq) ? d.seq : 0 };
    if (was) { mine = was.show.map(f => ({ ...f, spark: renew(f.spark), wait: Math.min(f.wait, 1) })); $('message').value = was.text; city = was.city; }
  } catch {}
}

/* Controls */
const tile = (id, icon, v, name = icon) => `<button type="button" id="${id}" data-v="${v}"><svg viewBox="0 0 9 9" aria-hidden="true">${
  ICONS[icon].split(' ').map((row, y) => Array.from(row, (c, x) => `<circle cx="${x + .5}" cy="${y + .5}" r=".34"${c === '#' ? ' class="on"' : ''}/>`).join('')).join('')
}</svg>${cap(name)}</button>`;
$('sparks').innerHTML = SPARK_PICKS.map(s => tile('spark-' + s, s, s, sparkName(s))).join('');
$('sequences').innerHTML = SEQUENCE_PICKS.map(i => tile('seq-' + i, SEQUENCES[i][0], i)).join('');
$('waits').innerHTML = WAITS.map((n, i) => `<button type="button" id="wait-${i}" data-v="${i}">${n}</button>`).join('');


function render() {
  const press = (box, on) => { for (const b of $(box).children) b.setAttribute('aria-pressed', on(b.dataset.v)); };
  $('demo-empty').hidden = !!design.spark;
  if (design.spark && $('note').classList.contains('ask')) $('note').hidden = true;
  press('sparks', v => v === design.spark);
  press('sequences', v => +v === design.seq);
  // A show from an old link can hold a color that is no longer on offer. Show it while it is in use.
  const swatches = [...PICKS, ...design.c.filter(i => !PICKS.includes(i))], full = design.c.length >= MAX_COLORS, had = document.activeElement?.id;
  $('colors').innerHTML = swatches.map(i => { const [n, hex] = COLORS[i], on = design.c.includes(i);
    return `<button type="button" id="color-${i}" data-v="${i}" aria-label="${n}" title="${n}" aria-pressed="${on}"${full && !on ? ' aria-disabled="true"' : ''}><i style="--c:${hex}"></i></button>`; }).join('');
  if (had?.startsWith('color-')) $(had)?.focus({ preventScroll: true });
  $('color-count').textContent = `${design.c.length}/${MAX_COLORS}`;
  $('color-reset').disabled = design.c.join() === FIRST().c.join();
  $('color-names').textContent = design.c.map(i => COLORS[i][0]).join(' + ');
  $('n').textContent = mine.length; $('unit').textContent = mine.length > MAX_SHOW ? '' : `/${MAX_SHOW}`; $('count').classList.toggle('full', mine.length >= MAX_SHOW);
  if (mine.length < MAX_SHOW && $('note').classList.contains('error')) $('note').hidden = true;
  showHint();
  $('undo').disabled = !past.length && !beforeReset;
  $('left').textContent = `${$('message').value.length}/${MAX_TEXT}`;
  renderStrip(); renderEdit();
}

// The hint shows while the show is empty, but never over a preview.
function showHint() {
  $('hint').textContent = design.spark ? 'Tap anywhere on the sky to blast your fireworks' : 'Choose a firework, then tap the sky';
  $('hint').classList.toggle('off', mine.length > 0 || !!run);
}

// When each firework starts, in seconds from the first one. The visitor's own taps are never timed.
// Together: with the one before. Next: when the one before has nearly faded. Pause: the same, after a quiet moment.
function schedule(show) {
  // Seconds until the next firework. Bees and willows stay in the sky for a long time, so it starts before they fade.
  const shines = f => lasts(f) + ({ peony: 1.8, bees: 2, willow: 2.6 }[f.spark] || FEEL[f.spark].life * .8) + (/ring|heart/.test(f.spark) ? STAGGER * 2 : 0);
  const time = pace => {
    let at = 0, clear = 0, end = 0;
    const starts = show.map((f, i) => {
      if (i && f.wait) at = Math.max(at + .4, clear) + (f.wait === 2 ? 1.8 : 0);
      clear = Math.max(f.wait || !i ? 0 : clear, at + shines(f) * pace); end = Math.max(end, at + lasts(f));
      return at;
    });
    return { starts, drones: show.length ? end + 3.2 : 0 };
  };
  // A very long show closes up, so that it takes about a minute.
  const plan = time(1), last = plan.starts.at(-1) || 0;
  return last > 60 ? time(60 / last) : plan;
}

// The spark's dot icon in its own colors, from the outside in. A larger firework has a larger icon.
function badge(f) {
  const colors = paints(f.c), n = colors.length, px = [18, 23, 28][f.size];
  return `<svg viewBox="0 0 9 9" width="${px}" height="${px}" aria-hidden="true">` + ICONS[f.spark].split(' ').map((row, y) => Array.from(row, (c, x) => {
    if (c !== '#') return '';
    const slot = /palm|willow|crossette|bees/.test(f.spark) ? x % n : f.spark === 'ring' ? Math.floor(y / 9 * n) : n - 1 - Math.min(n - 1, Math.floor(Math.hypot(x - 4, y - 4) / 5 * n));
    return `<circle cx="${x + .5}" cy="${y + .5}" r=".42" fill="${colors[slot]}"/>`;
  }).join('')).join('') + '</svg>';
}

// The timeline is one row of tiles in playing order. Tiles are larger where people use a finger.
const TILE = matchMedia('(pointer:coarse)').matches ? 40 : 32, GAPS = [8, 10];
let spots = [];         // The x of each tile, then the x of the drones.
function renderStrip() {
  const had = document.activeElement?.closest?.('#track') && document.activeElement.id, { starts } = schedule(mine);
  let s = '', x = 0; spots = [];
  mine.forEach((f, i) => {
    if (i) { const gap = GAPS[f.wait]; if (!f.wait) s += `<i class="link" style="left:${x}px"></i>`; x += gap; }
    spots.push(x);
    s += `<button type="button" id="fw-${i}" data-i="${i}" style="left:${x}px" aria-pressed="${i === sel}" aria-label="Firework ${i + 1} at ${starts[i].toFixed(1)} seconds: ${describe(f)}${i === sel ? '. The arrow keys move it.' : ''}">${badge(f)}</button>`;
    if (i === sel) s += `<button type="button" id="cut" style="left:${x + TILE - 10}px" aria-label="Remove firework ${i + 1}">×</button>`;
    x += TILE;
  });
  if (mine.length) { spots.push(x += 10); s += `<span class="drones" style="left:${x}px">Drones</span>`; } else s = `<p class="empty">${design.spark ? 'Tap the sky to add fireworks' : 'Choose a firework to start'}</p>`;
  $('track').innerHTML = s; $('track').style.width = mine.length ? `${x + 68}px` : 'auto';
  if (had) $(had)?.focus({ preventScroll: true });
}
const describe = f => [SEQUENCES[f.seq][0], sparkName(f.spark)].join(', ').toLowerCase() + ', ' + (f.c.map(c => COLORS[c][0]).join(' and ') || 'white').toLowerCase();

function renderEdit() {
  const on = sel !== null;
  $('title').textContent = on ? `Editing firework ${sel + 1}` : 'Choose a firework';
  $('timing').hidden = !on; $('deck').classList.toggle('editing', on);
  $('waits').hidden = sel === 0; $('first').hidden = sel !== 0;
  $('spot').hidden = !on;
  if (on) { $('spot').style.left = `${mine[sel].x * 100}%`; $('spot').style.top = `${mine[sel].y * 100}%`; }
  if (on) for (const b of $('waits').children) b.setAttribute('aria-pressed', +b.dataset.v === mine[sel].wait);
}
function changed() { if (run?.rehearsal) stop(); render(); save(); }
function demo() { preview.clear(); if (!design.spark) { nextDemo = Infinity; return; } preview.fire(design, preview.w / 2, preview.h * (design.seq === 3 ? .28 : .45), { rise: 0, unit: preview.h * 1.25, seed: 1 + Math.floor(Math.random() * 1e6) }); nextDemo = preview.t + 3.4 + lasts(design); }
let nextDemo = 0;
// Sets off the selected firework at its own place in the sky.
function showChosen() { if (sel === null) return; field.clear(); field.fire({ ...mine[sel] }, mine[sel].x * field.w, mine[sel].y * field.h); }

const pick = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fn(b.dataset.v); if (sel !== null) { keep(); Object.assign(mine[sel], design); } changed(); demo(); showChosen(); });
pick('sequences', v => design.seq = +v);
pick('sparks', v => design.spark = v);
// Back to white only.
$('color-reset').onclick = () => { if (sel !== null) keep(); design.c = FIRST().c; if (sel !== null) mine[sel].c = [...design.c]; changed(); demo(); showChosen(); };
pick('colors', v => {
  v = +v;
  // A firework always has a color: without the last one, it is white again.
  if (design.c.includes(v)) { design.c = design.c.filter(i => i !== v); if (!design.c.length) design.c = FIRST().c; }
  else if (design.c.length < MAX_COLORS) design.c = [...design.c, v];
  else note('Three colors is the most. Tap a chosen color to remove it.');
});
$('message').addEventListener('input', changed);

// The menu is in alphabetical order. Each value is still the city's place in CITIES, because share links use it.
$('city-pick').innerHTML = CITIES.map(([n], i) => [n, i]).sort((a, b) => a[0].localeCompare(b[0], 'en')).map(([n, i]) => `<option value="${i}">${n}</option>`).join('');
const showCity = () => { $('city-pick').value = city; $('city-name').textContent = CITIES[city][0]; };
$('city-pick').onchange = e => { city = +e.target.value; showCity(); if (act && run?.rehearsal) act.city = city; save(); paintCity($('city'), city); };

/* On a phone: hide the menu for a larger sky, and jump between the steps. */
function menu(open) { body.dataset.menu = open ? 'open' : 'closed'; $('menu').ariaLabel = $('menu').title = open ? 'Hide menu' : 'Show menu'; $('menu').setAttribute('aria-expanded', open); }
$('menu').onclick = () => menu(body.dataset.menu !== 'open');
const place = id => $(id).offsetTop - $('steps').offsetTop - $('jump').offsetHeight;
$('jump').onclick = e => { const b = e.target.closest('button'); if (b) $('steps').scrollTo({ top: place(b.dataset.to) + 2, behavior: calm.matches ? 'auto' : 'smooth' }); };
function markStep() {
  const s = $('steps'), all = [...$('jump').querySelectorAll('button')], end = s.scrollTop + s.clientHeight >= s.scrollHeight - 2;
  let now = all[0]; for (const b of all) if (s.scrollTop >= place(b.dataset.to) - 24) now = b;
  if (end && s.scrollTop > 0) now = all.at(-1);
  for (const b of all) b === now ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
}
$('steps').addEventListener('scroll', markStep, { passive: true });

/* The show editor */
function keep() { past.push(JSON.stringify(mine)); if (past.length > 100) past.shift(); }
// Goes back one step. After a reset, the last step back is the show from before it.
let beforeReset = null;
function undo() {
  if (run) stop();
  if (past.length) { mine = JSON.parse(past.pop()); choose(null); }
  else if (beforeReset) restore(beforeReset);
}
function restore(s) {
  stop(); beforeReset = null;
  ({ mine, design, city } = s); past.splice(0, past.length, ...s.past); $('message').value = s.text;
  showCity(); paintCity($('city'), city); choose(null); demo();
}
function choose(i) {
  sel = i !== null && mine[i] ? i : null;
  if (sel !== null) { const { spark, c, size, seq } = mine[sel]; design = { spark, c: c.length ? c : FIRST().c, size, seq }; demo(); }
  // An old firework can have a spark, a sequence, a color or a size that is no longer on offer. New fireworks do not take it over.
  else {
    if (!SEQUENCE_PICKS.includes(design.seq)) design.seq = 0;
    if (!SPARK_PICKS.includes(design.spark)) design.spark = null;
    design.c = design.c.filter(i => PICKS.includes(i)); if (!design.c.length) design.c = FIRST().c;
    design.size = FIRST().size;
  }
  changed();
}
// Puts firework `from` at place `to`. The selected firework stays selected.
function move(from, to) {
  const chosen = mine[sel]; keep(); mine.splice(to, 0, ...mine.splice(from, 1));
  sel = chosen ? mine.indexOf(chosen) : null; changed(); live.textContent = `Firework moved to place ${to + 1} of ${mine.length}`;
}
let told = false;
$('strip').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'cut') return remove();
  choose(+b.dataset.i === sel ? null : +b.dataset.i); showChosen();
  if (sel !== null && !told) { told = true; note('Tap the sky to move it.'); }
};
function remove() {
  const n = sel + 1; keep(); mine.splice(sel, 1); choose(null);
  note(`Firework ${n} removed.`, { label: 'Undo', run: undo });
}
addEventListener('keydown', e => {
  if (sel === null || body.dataset.mode !== 'make' || e.target.closest('textarea,select,dialog')) return;
  if (/^(Delete|Backspace)$/.test(e.key)) { e.preventDefault(); remove(); }
  const to = sel + (e.key === 'ArrowRight') - (e.key === 'ArrowLeft');
  if (to !== sel && e.target.id === 'fw-' + sel) { e.preventDefault(); if (mine[to]) { move(sel, to); $('fw-' + sel).focus(); } }
});

/* Dragging a tile. A mouse can drag any tile. A finger drags the selected one, because a swipe on the others scrolls the row. */
let drag = null;
$('track').addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-i]'); if (!el || e.button || drag) return;
  if (e.pointerType !== 'mouse' && +el.dataset.i !== sel) return;
  drag = { el, id: e.pointerId, from: +el.dataset.i, to: +el.dataset.i, x: e.clientX, now: e.clientX, scroll: $('strip').scrollLeft, on: false };
});
function dragTo() {
  const { el, from } = drag, last = spots[mine.length - 1], x = clamp(spots[from] + drag.now - drag.x + $('strip').scrollLeft - drag.scroll, 0, last);
  el.style.transform = `translateX(${x - spots[from]}px)`;
  drag.to = spots.slice(0, -1).filter((s, i) => i !== from && (i < from ? s + TILE / 2 < x : s - TILE / 2 < x)).length;
  mine.forEach((_, i) => { if (i !== from) $('fw-' + i).style.transform = `translateX(${(i > from && i <= drag.to ? -1 : i < from && i >= drag.to ? 1 : 0) * (TILE + 10)}px)`; });
}
addEventListener('pointermove', e => {
  if (e.pointerId !== drag?.id) return;
  drag.now = e.clientX;
  if (!drag.on) {
    if (Math.abs(drag.now - drag.x) < 5) return;
    if (run) stop();
    drag.on = true; drag.el.setPointerCapture(drag.id); drag.el.classList.add('held'); $('track').classList.add('drag');
    // Near an edge the row scrolls by itself.
    drag.timer = setInterval(() => { const r = $('strip').getBoundingClientRect(), by = drag.now < r.left + 36 ? -6 : drag.now > r.right - 36 ? 6 : 0; if (by) { $('strip').scrollLeft += by; dragTo(); } }, 16);
  }
  dragTo();
});
function drop(e, done) {
  if (e.pointerId !== drag?.id) return;
  const { on, from, to, timer } = drag; drag = null; if (!on) return;
  clearInterval(timer); $('track').classList.remove('drag');
  // The click that follows a drag does not select or deselect.
  addEventListener('click', skip, { capture: true, once: true }); setTimeout(() => removeEventListener('click', skip, true), 0);
  if (done && from !== to) move(from, to); else renderStrip();
}
const skip = e => e.stopPropagation();
addEventListener('pointerup', e => drop(e, true));
addEventListener('pointercancel', e => drop(e, false));
// A mouse wheel moves the row sideways.
$('strip').addEventListener('wheel', e => { if (!e.deltaX && e.deltaY && $('strip').scrollWidth > $('strip').clientWidth) { e.preventDefault(); $('strip').scrollLeft += e.deltaY; } }, { passive: false });
$('done').onclick = () => choose(null);
$('waits').onclick = e => { const b = e.target.closest('button'); if (b) { keep(); mine[sel].wait = +b.dataset.v; changed(); } };
$('undo').onclick = undo;

// Starts again from nothing: the show, the message, the design and the city.
$('reset').onclick = () => {
  // A second reset in a row keeps the show from before the first one.
  const empty = !mine.length && !past.length && !$('message').value;
  const was = empty && beforeReset || { mine, design, city, past: past.slice(), text: $('message').value };
  restore({ mine: [], design: FIRST(), city: 0, past: [], text: '' });
  beforeReset = was; changed();
  $('steps').scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  note('Everything is reset.', { label: 'Undo', run: () => restore(was) });
};

/* Launching. x and y are parts of the whole sky, so the finale repeats what the visitor saw. */
$('launch').addEventListener('click', e => {
  const box = $('stage').getBoundingClientRect(), keyboard = e.detail === 0;
  const px = keyboard ? field.w * rnd(.85, .15) : e.clientX - box.left, py = clamp(keyboard ? field.h * rnd(.5, .18) : e.clientY - box.top, field.h * .06, field.h * .76);
  // With a firework selected, the tap moves that firework. It does not add a new one.
  if (sel !== null) {
    if (run) stop();
    keep(); Object.assign(mine[sel], { x: clamp(px / field.w, 0, 1), y: py / field.h }); changed(); showChosen();
    return void (live.textContent = `Firework ${sel + 1} moved`);
  }
  // A full show takes no more taps: nothing goes off, and a preview that is playing goes on.
  if (mine.length >= MAX_SHOW) return note(`Your show is full at ${MAX_SHOW} fireworks. Remove ${mine.length > MAX_SHOW ? 'some' : 'one'} to add another.`, null, true);
  // The next tap on the sky closes this note again.
  if (!design.spark) { const n = $('note'), open = !n.hidden && n.classList.contains('ask'); if (open) n.hidden = true; else { note('Choose a firework first.'); n.classList.add('ask'); } return; }
  if (run) stop();
  field.fire({ ...design }, px, py);
  keep(); mine.push({ ...design, wait: 1, x: clamp(px / field.w, 0, 1), y: py / field.h }); choose(null); $('strip').scrollLeft = 1e5; Count.firework();
});

/* Playing */
const mode = m => { body.dataset.mode = m; $('cards').inert = m !== 'make'; resize(); };
function start(next, rehearsal) {
  act = next; drones = null; field.clear();
  if (!rehearsal) mode('play');
  const plan = schedule(act.show), t0 = field.t + .6;
  run = { start: t0, rehearsal }; showHint();
  queue = act.show.map((f, i) => ({ f, at: t0 + plan.starts[i] }));
  dronesAt = t0 + plan.drones;
}
function play(next) {
  start(next, false);
  $('edit').lastElementChild.textContent = act.gift ? 'Make your own' : 'Edit show';
  delete body.dataset.bar;
}
// A tap or a key during the finale shows the bar for a few seconds.
let barTimer;
function showBar() {
  if (body.dataset.mode !== 'play') return;
  body.dataset.bar = 'on'; clearTimeout(barTimer);
  barTimer = setTimeout(() => { delete body.dataset.bar; }, 4000);
}
addEventListener('pointerup', showBar);
function stop() {
  run = null; drones = null; queue = []; dronesAt = Infinity; field.clear();
  showHint(); $('head').hidden = true; $('rehearse').textContent = 'Preview';
}
// A preview plays beside the panel, and a line on the timeline shows the place in the show.
$('rehearse').onclick = () => {
  if (run) return stop();
  choose(null); start({ show: mine.slice(), text: text(), city }, true);
  $('rehearse').textContent = 'Stop'; $('head').hidden = false; $('strip').scrollLeft = 0; marks = timeMarks();
};
// The line on the timeline goes from tile to tile, and reaches each one as it starts.
let marks = [];
function timeMarks() { const { starts, drones } = schedule(mine); return [...starts, drones].map((t, i) => [t, (spots[i] || 0) + (i < mine.length ? TILE / 2 : 4)]); }
function moveHead() {
  const strip = $('strip'), t = drones ? Infinity : field.t - run.start, i = marks.findLastIndex(m => m[0] <= t), a = marks[Math.max(i, 0)], b = marks[i + 1];
  const x = i < 0 || !b ? a[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
  $('head').style.transform = `translateX(${x}px)`;
  if (x > strip.scrollLeft + strip.clientWidth - 90) strip.scrollLeft = x - 90;
}
function fly() {
  queue = []; dronesAt = Infinity;
  const f = act.show[act.show.length - 1];
  drones = new Drones(act.text, paints(f ? f.c : design.c)[0]); drones.place(field.w, field.h);
}
function back() {
  if (act?.gift && location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; } }
  stop(); act = null; mode('make');
}
$('skip').onclick = () => { field.clear(); if (!drones) fly(); else drones.hurry(); };
$('again').onclick = () => play(act);
$('edit').onclick = back;
$('gift-play').onclick = () => play(act);
addEventListener('keydown', e => {
  if (e.key === 'Escape' && /play|end/.test(body.dataset.mode)) return back();
  if (body.dataset.mode === 'play' && !body.dataset.bar) { showBar(); $('skip').focus({ preventScroll: true }); e.preventDefault(); } else showBar();
});

// Sound is on unless the visitor turned it off. Browsers allow no sound before a first click, so it starts then.
const QUIET = KEY + '-quiet';
let wantSound = true;
try { wantSound = !localStorage.getItem(QUIET); } catch {}
function showSound() {
  $('sound').title = $('sound-word').textContent = wantSound ? 'Sound on' : 'Sound off';
  for (const b of [$('sound'), $('gift-sound')]) b.setAttribute('aria-pressed', wantSound);
}
showSound();
addEventListener('click', e => {
  if (wantSound && !Sound.on && !e.target.closest?.('#sound,#gift-sound')) Sound.toggle(); else Sound.wake();
}, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) Sound.wake(false); });
for (const id of ['sound', 'gift-sound']) $(id).onclick = () => {
  wantSound = !wantSound;
  if (Sound.on !== wantSound) Sound.toggle();
  try { wantSound ? localStorage.removeItem(QUIET) : localStorage.setItem(QUIET, '1'); } catch {}
  showSound();
};

/* Sharing */
let noteTimer;
function note(msg, action, error = false) {
  const n = $('note'); n.textContent = msg; n.classList.toggle('error', error); n.classList.remove('ask'); n.hidden = false;
  // Each note slides in, also when it takes the place of another one. The style sheet slides it out.
  if (!calm.matches) n.animate([{ opacity: 0, translate: '0 -20px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' });
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action.label; b.style.cssText = 'margin-left:14px;text-decoration:underline'; b.onclick = () => { action.run(); n.hidden = true; }; n.append(b); }
  clearTimeout(noteTimer); noteTimer = setTimeout(() => n.hidden = true, 3000);
}
/* Saving a video or a GIF */
const SHAPES = [['Wide', 16, 9], ['Tall', 9, 16]];
let shape = 0, job = null, file = null;
$('shapes').innerHTML = SHAPES.map(([n], i) => `<button type="button" id="shape-${i}" data-v="${i}" aria-pressed="${i === shape}">${n}</button>`).join('');
$('shapes').onclick = e => { const b = e.target.closest('button'); if (!b) return; shape = +b.dataset.v; for (const x of $('shapes').children) x.setAttribute('aria-pressed', x === b); };
async function make(kind) {
  if (run) stop();
  const show = mine.slice(), [, a, b] = SHAPES[shape], long = kind === 'GIF' ? 480 : 1280, w = a > b ? long : long * 9 / 16, h = a > b ? long * 9 / 16 : long;
  const act2 = { show, text: text(), city }, fresh = () => { const reel = new Reel(act2, schedule(show), w, h); $('export-view').replaceChildren(reel.canvas); return reel; }, box = $('export'), mine2 = job = { cancelled: false, progress(q, left) {
    $('bar-fill').style.width = `${Math.min(100, q * 100)}%`;
    if (left !== undefined) $('export-note').textContent = left > 0 ? `About ${Math.ceil(left)} seconds left. Keep this page open.` : 'Almost done. Keep this page open.';
  } };
  file = null; $('export-title').textContent = `Making your ${kind === 'GIF' ? 'GIF' : 'video'}`; $('export-note').textContent = 'Keep this page open.';
  $('bar-fill').style.width = 0; $('bar-track').hidden = false; $('export-save').hidden = true; $('export-close').textContent = 'Cancel';
  box.showModal();
  try {
    const blob = await (kind === 'GIF' ? recordGif(fresh(), mine2) : makeVideo(fresh, mine2));
    if (!blob || mine2.cancelled) return;
    file = { blob, name: `fireworks-show.${blob.type.split('/')[1]}` };
    const view = document.createElement(kind === 'GIF' ? 'img' : 'video'); view.src = URL.createObjectURL(blob);
    if (kind === 'GIF') view.alt = 'Your fireworks show'; else { view.controls = view.loop = view.autoplay = view.playsInline = true; view.muted = !Sound.on; }
    $('export-view').replaceChildren(view); $('export-title').textContent = `Your ${kind === 'GIF' ? 'GIF' : 'video'} is ready`;
    $('export-note').textContent = `${(blob.size / 1e6).toFixed(1)} MB, ${file.name.split('.').pop().toUpperCase()}${mine2.silent ? '. This browser could not add the sound.' : ''}`;
    $('export-save').textContent = kind === 'GIF' ? 'Save GIF' : 'Save video'; $('export-save').hidden = false;
  } catch (e) { $('export-title').textContent = 'That did not work'; $('export-note').textContent = e.message; }
  $('bar-track').hidden = true; $('export-close').textContent = 'Close';
}
$('make-video').onclick = () => make('video');
$('make-gif').onclick = () => make('GIF');
$('export-close').onclick = () => $('export').close();
$('export').addEventListener('close', () => { if (job) job.cancelled = true; const v = $('export-view').firstChild; if (v?.src) URL.revokeObjectURL(v.src); $('export-view').replaceChildren(); });
$('export-save').onclick = async () => {
  try { await saveFile(file.blob, file.name); }
  catch (e) { if (e.name !== 'AbortError') $('export-note').textContent = 'The file was not saved. Try again.'; }
};

let ownHash = '';
async function share(show, msg, city, name, to) {
  ownHash = '#' + pack(show, msg, city, name);
  // Inside a preview frame the page cannot see its public address.
  if (self !== top) { location.hash = ownHash; return note('Your show is now in the page address. Copy it from the address bar.'); }
  try { await navigator.clipboard.writeText(`${letter(to, name)}\n\n${location.href.split('#')[0]}${ownHash}`); note('Message and link copied. Paste it in a chat.'); }
  catch { location.hash = ownHash; note('Copy the link from the address bar.'); }
}
// The name goes into the link, and the card that opens the show says who made it. The browser keeps it for the next link.
const NAME = KEY + '-name', madeBy = name => `${name || 'Someone'} has made you a fireworks show`;
// The words copied above the link. The recipient's name is only in these words, not in the link.
const letter = (to, name) => (to ? `Dear ${to.replace(/[,\s]+$/, '')},\n` : '') + (name ? madeBy(name) : 'Here is a fireworks show for you');
const showName = () => { $('send-as').textContent = `${letter(tidyName($('to').value), tidyName($('name').value))}\n\n(Link)`; };
$('name').oninput = $('to').oninput = showName;
$('share').onclick = () => { try { $('name').value = localStorage.getItem(NAME) || ''; } catch {} $('to').value = ''; showName(); $('send').showModal(); $('to').focus(); };
$('send-close').onclick = () => $('send').close();
$('send').querySelector('form').onsubmit = () => {
  const name = tidyName($('name').value); try { localStorage.setItem(NAME, name); } catch {}
  share(mine, text(), city, name, tidyName($('to').value));
};
$('share2').onclick = () => share(act.show, act.text, act.city, act.name);
function open() {
  if (location.hash === ownHash) return;
  const got = decode(location.hash.slice(1));
  if (got) { act = { ...got, text: got.text || DEFAULT_TEXT, gift: true }; $('l-gift').textContent = madeBy(act.name); stop(); mode('gift'); }
}
addEventListener('hashchange', open);

/* Frame loop */
function resize() {
  field.resize(); preview.resize(); paintSky($('sky')); $('stage').style.setProperty('--water', waterHeight(field.h) + 'px'); fit($('water')); paintCity($('city'), body.dataset.mode === 'make' ? city : act.city);
  drones?.place(field.w, field.h);
}
let before = 0;
function frame(now) {
  const dt = Math.min((now - before) / 1000, .05); before = now;
  while (queue.length && field.t >= queue[0].at) { const { f } = queue.shift(); field.fire(f, field.w * f.x, field.h * f.y); }
  field.step(dt);
  if (run && !drones && field.t >= dronesAt) fly();
  if (drones) {
    drones.step(field.g, dt);
    if (drones.settled && body.dataset.mode === 'play') { body.dataset.mode = 'end'; $('again').focus({ preventScroll: true }); sayMessage(); }
  }
  if (run?.rehearsal) { moveHead(); if (drones && drones.t > (calm.matches ? 5 : 9)) stop(); }
  reflect($('water'), field, field.items.length || drones);
  if (body.dataset.mode === 'make' && preview.w) { if (preview.t >= nextDemo) demo(); preview.step(dt); }
  requestAnimationFrame(frame);
}
const live = document.createElement('p'); live.setAttribute('role', 'status'); live.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; body.append(live);
function sayMessage() { live.textContent = ''; live.textContent = 'The drones spell: ' + act.text; }

markStep(); load(); showCity(); render(); resize(); open();
new ResizeObserver(resize).observe($('stage'));
requestAnimationFrame(t => { before = t; frame(t); });
}
