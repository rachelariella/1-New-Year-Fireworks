{
const $ = id => document.getElementById(id), body = document.body;
const MAX_SHOW = 60, MAX_TEXT = 72, DEFAULT_TEXT = 'Happy New Year 2027', KEY = 'fireworks-maker-1';
const cap = s => s[0].toUpperCase() + s.slice(1);

let design = { spark: 'peony', a: 0, b: 5, size: 1, seq: 0 };
let mine = [];          // The visitor's own launches: a design with x and y from 0 to 1, and wait (see WAITS).
let sel = null;         // The place in `mine` of the firework that the design card edits.
let past = [];          // Earlier copies of `mine`, for Undo.
const WAITS = ['Together', 'Next', 'Pause'];
let act = null;         // The show that plays now: { show, text, gift }.
let queue = [], dronesAt = 0, drones = null;

const field = new Field($('fx')), preview = new Field($('preview'));
field.onburst = b => Sound.burst(b.f);

/* Share codes hold only letters, digits and hyphens: show-2-<text as hex>-<five characters per launch>.
   Version 1 had four characters and no sequence or timing. Links in that form must still open. */
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function encode(show, text) {
  const hex = Array.from(new TextEncoder().encode(text), b => b.toString(16).padStart(2, '0')).join('');
  return `show-2-${hex}-` + show.map(f => {
    let n = SPARKS.indexOf(f.spark);
    for (const [v, base] of [[f.seq, 6], [f.wait, 3], [f.a, 8], [f.b ?? 8, 9], [f.size, 3], [Math.round(f.x * 63), 64], [Math.round(f.y * 63), 64]]) n = n * base + v;
    let s = ''; for (let i = 0; i < 5; i++) { s = B62[n % 62] + s; n = Math.floor(n / 62); }
    return s;
  }).join('');
}
function decode(code) {
  const m = /^show-([12])-((?:[0-9a-f]{2})*)-([0-9A-Za-z]*)$/.exec(code), size = m && (m[1] === '1' ? 4 : 5);
  if (!m || m[3].length % size) return null;
  const text = tidy(new TextDecoder().decode(Uint8Array.from(m[2].match(/../g) || [], h => parseInt(h, 16))));
  const show = (m[3].match(RegExp(`.{${size}}`, 'g')) || []).slice(0, MAX_SHOW).map(s => {
    let n = 0; for (const c of s) n = n * 62 + B62.indexOf(c);
    const take = base => { const v = n % base; n = Math.floor(n / base); return v; };
    const y = take(64) / 63, x = take(64) / 63, size = take(3), b = take(9), a = take(8);
    const wait = m[1] === '1' ? 1 : take(3), seq = m[1] === '1' ? 0 : take(6);
    return { spark: SPARKS[n], a, b: b === 8 ? null : b, size, seq, wait, x, y };
  });
  return show.every(f => f.spark && SEQUENCES[f.seq]) ? { show, text } : null;
}
const tidy = s => s.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
const text = () => tidy($('message').value) || DEFAULT_TEXT;

function save() { try { localStorage.setItem(KEY, JSON.stringify({ design, code: encode(mine, $('message').value) })); } catch {} }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)); if (!s) return;
    const d = s.design, was = decode(s.code);
    if (SPARKS.includes(d.spark) && COLORS[d.a] && (d.b === null || COLORS[d.b]) && SIZES[d.size]) design = { ...d, seq: SEQUENCES[d.seq] ? d.seq : 0 };
    if (was) { mine = was.show; $('message').value = was.text; }
  } catch {}
}

/* Controls */
const tile = (id, icon, v) => `<button type="button" id="${id}" data-v="${v}"><svg viewBox="0 0 9 9" aria-hidden="true">${
  ICONS[icon].split(' ').map((row, y) => Array.from(row, (c, x) => `<circle cx="${x + .5}" cy="${y + .5}" r=".34"${c === '#' ? ' class="on"' : ''}/>`).join('')).join('')
}</svg>${cap(icon)}</button>`;
$('sparks').innerHTML = SPARKS.map(s => tile('spark-' + s, s, s)).join('');
$('sequences').innerHTML = SEQUENCES.map(([n], i) => tile('seq-' + i, n, i)).join('');
$('waits').innerHTML = WAITS.map((n, i) => `<button type="button" id="wait-${i}" data-v="${i}">${n}</button>`).join('');
$('colors').innerHTML = COLORS.map(([n, c], i) => `<button type="button" id="color-${i}" data-v="${i}" aria-label="${n}" title="${n}"><i style="--c:${c}"></i></button>`).join('');
$('sizes').innerHTML = SIZES.map(([n], i) => `<button type="button" id="size-${i}" data-v="${i}">${n}</button>`).join('');

function render() {
  const press = (box, on) => { for (const b of $(box).children) b.setAttribute('aria-pressed', on(b.dataset.v)); };
  press('sparks', v => v === design.spark);
  press('sequences', v => +v === design.seq);
  press('colors', v => +v === design.a || (design.b !== null && +v === design.b));
  press('sizes', v => +v === design.size);
  $('color-names').textContent = [design.a, design.b].filter(i => i !== null).map(i => COLORS[i][0]).join(' + ');
  $('n').textContent = mine.length; $('unit').textContent = mine.length === 1 ? 'firework' : 'fireworks';
  $('undo').disabled = !past.length; $('clear').disabled = !mine.length;
  $('left').textContent = `${$('message').value.length}/${MAX_TEXT}`;
  renderStrip(); renderEdit();
}

// Each firework is two columns of dots. A larger one is taller, and its second color sits on top.
function renderStrip() {
  const had = document.activeElement?.closest?.('#strip') && document.activeElement.id;
  let s = '';
  for (let i = 0; i < Math.max(12, mine.length); i++) {
    const f = mine[i], tall = f ? 3 + f.size * 2 : 0; let dots = '';
    for (let c = 0; c < 2; c++) for (let up = 0; up < 7; up++) {
      const on = up < tall, color = on ? COLORS[f.b !== null && up >= tall - 1 - f.size ? f.b : f.a][1] : 'var(--dot)';
      dots += `<circle cx="${c * 10 + 5}" cy="${65 - up * 10}" r="${on ? 3.4 : 2}" fill="${color}"${on ? ' stroke="#14161b" stroke-opacity=".18" stroke-width=".6"' : ''}/>`;
    }
    const svg = `<svg viewBox="0 0 20 70" aria-hidden="true">${dots}</svg>`;
    s += f ? `<button type="button" id="fw-${i}" data-i="${i}" class="${i ? ['with', '', 'pause'][f.wait] : ''}" aria-pressed="${i === sel}" aria-label="Firework ${i + 1}: ${describe(f)}">${svg}</button>` : `<span>${svg}</span>`;
  }
  $('strip').innerHTML = s;
  if (had) $(had)?.focus({ preventScroll: true });
}
const describe = f => [SEQUENCES[f.seq][0], f.spark, SIZES[f.size][0]].join(', ').toLowerCase() + ', ' + [f.a, f.b].filter(c => c !== null).map(c => COLORS[c][0]).join(' and ').toLowerCase();

function renderEdit() {
  const on = sel !== null;
  $('edit-box').hidden = !on; $('pick').hidden = on || !mine.length;
  $('title').textContent = on ? `Editing firework ${sel + 1}` : 'Design a firework';
  if (!on) return;
  $('edit-name').textContent = `Firework ${sel + 1}`;
  $('earlier').disabled = sel === 0; $('later').disabled = sel === mine.length - 1;
  $('timing').hidden = sel === 0;
  for (const b of $('waits').children) b.setAttribute('aria-pressed', +b.dataset.v === mine[sel].wait);
}
function changed() { render(); save(); }
function demo() { preview.clear(); preview.fire(design, preview.w / 2, preview.h * (design.seq === 3 ? .28 : .45), { rise: 0, unit: preview.h * 1.25 }); nextDemo = preview.t + 3.4 + SEQUENCES[design.seq][1]; }
let nextDemo = 0;

const pick = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fn(b.dataset.v); if (sel !== null) { keep(); Object.assign(mine[sel], design); } changed(); demo(); });
pick('sequences', v => design.seq = +v);
pick('sparks', v => design.spark = v);
pick('sizes', v => design.size = +v);
pick('colors', v => {
  v = +v;
  if (v === design.a) { if (design.b !== null) { design.a = design.b; design.b = null; } }
  else if (v === design.b) design.b = null;
  // A new color joins the most recent one, so two taps always give a fresh pair.
  else { design.a = design.b ?? design.a; design.b = v; }
});
$('message').addEventListener('input', changed);

/* The show editor */
function keep() { past.push(JSON.stringify(mine)); if (past.length > 100) past.shift(); }
function undo() { if (past.length) { mine = JSON.parse(past.pop()); choose(null); } }
function choose(i) {
  sel = i !== null && mine[i] ? i : null;
  if (sel !== null) { const { spark, a, b, size, seq } = mine[sel]; design = { spark, a, b, size, seq }; demo(); }
  changed();
}
function move(by) { const to = sel + by; keep(); [mine[sel], mine[to]] = [mine[to], mine[sel]]; sel = to; changed(); $('fw-' + sel).scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
$('strip').onclick = e => { const b = e.target.closest('button'); if (b) choose(+b.dataset.i === sel ? null : +b.dataset.i); };
$('earlier').onclick = () => move(-1);
$('later').onclick = () => move(1);
$('remove').onclick = () => { keep(); mine.splice(sel, 1); choose(mine.length ? Math.min(sel, mine.length - 1) : null); };
$('done').onclick = () => choose(null);
$('waits').onclick = e => { const b = e.target.closest('button'); if (b) { keep(); mine[sel].wait = +b.dataset.v; changed(); } };
$('undo').onclick = undo;
$('clear').onclick = () => { keep(); mine = []; choose(null); note('Show cleared.', { label: 'Undo', run: undo }); };

/* Launching. Positions are relative to the open sky beside the panel, and play back across the full sky. */
function openSky() {
  const x = innerWidth >= 760 ? $('cards').getBoundingClientRect().right : 0;
  return { x, w: field.w - x };
}
$('launch').addEventListener('click', e => {
  const s = openSky(), keyboard = e.detail === 0;
  const px = keyboard ? s.x + s.w * rnd(.85, .15) : e.clientX, py = clamp(keyboard ? field.h * rnd(.5, .18) : e.clientY, field.h * .06, field.h * .76);
  field.fire({ ...design }, px, py, { left: s.x, right: s.x + s.w }); $('hint').classList.add('off');
  if (mine.length >= MAX_SHOW) return note(`Your show is full at ${MAX_SHOW} fireworks. Undo one to add another.`);
  keep(); mine.push({ ...design, wait: 1, x: clamp((px - s.x) / s.w, 0, 1), y: py / field.h }); choose(null); $('strip').scrollLeft = 1e4;
});

/* Playing */
const mode = m => { body.dataset.mode = m; $('cards').inert = m !== 'make'; resize(); };
function play(next) {
  act = next; drones = null; field.clear(); mode('play');
  const gap = clamp(18 / (act.show.length || 1), .32, .95), start = field.t + .6;
  // Together: with the one before. Next: after it. Pause: after it and a quiet moment.
  let at = start, end = start;
  queue = act.show.map((f, i) => {
    if (i && f.wait) at = Math.max(at + gap, end + gap * .5) + (f.wait === 2 ? 1.8 : 0);
    end = Math.max(end, at + SEQUENCES[f.seq][1]);
    return { f, at };
  });
  dronesAt = act.show.length ? end + 4 : start;
  $('edit').textContent = act.gift ? 'Make your own' : 'Edit show';
  $('skip').focus({ preventScroll: true });
}
function fly() {
  queue = []; dronesAt = Infinity;
  const f = act.show[act.show.length - 1];
  drones = new Drones(act.text, COLORS[f ? f.a : design.a][1]); drones.place(field.w, field.h);
}
function back() {
  if (act?.gift && location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; } }
  act = null; drones = null; queue = []; field.clear(); mode('make');
}
$('play').onclick = () => play({ show: mine.slice(), text: text() });
$('skip').onclick = () => { field.clear(); if (!drones) fly(); else drones.hurry(); };
$('again').onclick = () => play(act);
$('edit').onclick = back;
$('gift-play').onclick = () => play(act);
addEventListener('keydown', e => { if (e.key === 'Escape' && /play|end/.test(body.dataset.mode)) back(); });

for (const id of ['sound', 'gift-sound']) $(id).onclick = () => {
  Sound.toggle();
  for (const b of [$('sound'), $('gift-sound')]) { b.textContent = Sound.on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', Sound.on); }
};

/* Sharing */
let noteTimer;
function note(msg, action) {
  const n = $('note'); n.textContent = msg; n.hidden = false;
  if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action.label; b.style.cssText = 'margin-left:14px;text-decoration:underline'; b.onclick = () => { action.run(); n.hidden = true; }; n.append(b); }
  clearTimeout(noteTimer); noteTimer = setTimeout(() => n.hidden = true, 6000);
}
let ownHash = '';
async function share(show, msg) {
  ownHash = '#' + encode(show, msg);
  // Inside a preview frame the page cannot see its public address.
  if (self !== top) { location.hash = ownHash; return note('Your show is now in the page address. Copy it from the address bar.'); }
  try { await navigator.clipboard.writeText(location.href.split('#')[0] + ownHash); note('Link copied. It replays your show and message.'); }
  catch { location.hash = ownHash; note('Copy the link from the address bar.'); }
}
$('share').onclick = () => share(mine, text());
$('share2').onclick = () => share(act.show, act.text);
function open() {
  if (location.hash === ownHash) return;
  const got = decode(location.hash.slice(1));
  if (got) { act = { ...got, text: got.text || DEFAULT_TEXT, gift: true }; drones = null; queue = []; field.clear(); mode('gift'); }
}
addEventListener('hashchange', open);

/* Frame loop */
function resize() {
  field.resize(); preview.resize(); paintSky($('sky')); paintCity($('city'));
  drones?.place(field.w, field.h);
}
let before = 0;
function frame(now) {
  const dt = Math.min((now - before) / 1000, .05); before = now;
  while (queue.length && field.t >= queue[0].at) { const { f } = queue.shift(); field.fire(f, field.w * (.1 + f.x * .8), field.h * f.y); }
  field.step(dt);
  if (body.dataset.mode === 'play' && !drones && field.t >= dronesAt) fly();
  if (drones) {
    drones.step(field.g, dt);
    if (drones.settled && body.dataset.mode === 'play') { body.dataset.mode = 'end'; $('again').focus({ preventScroll: true }); sayMessage(); }
  }
  if (body.dataset.mode === 'make' && preview.w) { if (preview.t >= nextDemo) demo(); preview.step(dt); }
  requestAnimationFrame(frame);
}
const live = document.createElement('p'); live.setAttribute('role', 'status'); live.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; body.append(live);
function sayMessage() { live.textContent = ''; live.textContent = 'The drones spell: ' + act.text; }

load(); render(); resize(); open();
if (mine.length) $('hint').classList.add('off');
new ResizeObserver(resize).observe($('stage'));
requestAnimationFrame(t => { before = t; frame(t); });
}
