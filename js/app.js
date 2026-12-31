{
const $ = id => document.getElementById(id), body = document.body;
const MAX_SHOW = 60, MAX_TEXT = 72, DEFAULT_TEXT = 'Happy New Year 2027', KEY = 'fireworks-maker-1';
const cap = s => s[0].toUpperCase() + s.slice(1);

let design = { spark: 'peony', a: 0, b: 5, size: 1 };
let mine = [];          // The visitor's own launches: { spark, a, b, size, x, y }, x and y from 0 to 1.
let act = null;         // The show that plays now: { show, text, gift }.
let queue = [], dronesAt = 0, drones = null;

const field = new Field($('fx')), preview = new Field($('preview'));
field.onburst = b => Sound.burst(b.f);

/* Share codes hold only letters, digits and hyphens: show-1-<text as hex>-<four characters per launch>. */
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function encode(show, text) {
  const hex = Array.from(new TextEncoder().encode(text), b => b.toString(16).padStart(2, '0')).join('');
  return `show-1-${hex}-` + show.map(f => {
    let n = SPARKS.indexOf(f.spark);
    for (const [v, base] of [[f.a, 8], [f.b ?? 8, 9], [f.size, 3], [Math.round(f.x * 63), 64], [Math.round(f.y * 63), 64]]) n = n * base + v;
    let s = ''; for (let i = 0; i < 4; i++) { s = B62[n % 62] + s; n = Math.floor(n / 62); }
    return s;
  }).join('');
}
function decode(code) {
  const m = /^show-1-((?:[0-9a-f]{2})*)-((?:[0-9A-Za-z]{4})*)$/.exec(code);
  if (!m) return null;
  const text = tidy(new TextDecoder().decode(Uint8Array.from(m[1].match(/../g) || [], h => parseInt(h, 16))));
  const show = (m[2].match(/.{4}/g) || []).slice(0, MAX_SHOW).map(s => {
    let n = 0; for (const c of s) n = n * 62 + B62.indexOf(c);
    const take = base => { const v = n % base; n = Math.floor(n / base); return v; };
    const y = take(64) / 63, x = take(64) / 63, size = take(3), b = take(9), a = take(8);
    return { spark: SPARKS[n], a, b: b === 8 ? null : b, size, x, y };
  });
  return show.every(f => f.spark) ? { show, text } : null;
}
const tidy = s => s.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
const text = () => tidy($('message').value) || DEFAULT_TEXT;

function save() { try { localStorage.setItem(KEY, JSON.stringify({ design, code: encode(mine, $('message').value) })); } catch {} }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)); if (!s) return;
    const d = s.design, was = decode(s.code);
    if (SPARKS.includes(d.spark) && COLORS[d.a] && (d.b === null || COLORS[d.b]) && SIZES[d.size]) design = d;
    if (was) { mine = was.show; $('message').value = was.text; }
  } catch {}
}

/* Controls */
$('sparks').innerHTML = SPARKS.map(s => `<button type="button" id="spark-${s}" data-v="${s}"><svg viewBox="0 0 9 9" aria-hidden="true">${
  ICONS[s].split(' ').map((row, y) => Array.from(row, (c, x) => `<circle cx="${x + .5}" cy="${y + .5}" r=".34"${c === '#' ? ' class="on"' : ''}/>`).join('')).join('')
}</svg>${cap(s)}</button>`).join('');
$('colors').innerHTML = COLORS.map(([n, c], i) => `<button type="button" id="color-${i}" data-v="${i}" aria-label="${n}" title="${n}"><i style="--c:${c}"></i></button>`).join('');
$('sizes').innerHTML = SIZES.map(([n], i) => `<button type="button" id="size-${i}" data-v="${i}">${n}</button>`).join('');

function render() {
  const press = (box, on) => { for (const b of $(box).children) b.setAttribute('aria-pressed', on(b.dataset.v)); };
  press('sparks', v => v === design.spark);
  press('colors', v => +v === design.a || (design.b !== null && +v === design.b));
  press('sizes', v => +v === design.size);
  $('color-names').textContent = [design.a, design.b].filter(i => i !== null).map(i => COLORS[i][0]).join(' + ');
  $('n').textContent = mine.length; $('unit').textContent = mine.length === 1 ? 'firework' : 'fireworks';
  $('undo').disabled = $('clear').disabled = !mine.length;
  $('left').textContent = `${$('message').value.length}/${MAX_TEXT}`;
  // One column for each launch. A larger firework is a taller column.
  const last = mine.slice(-24); let s = '';
  for (let x = 0; x < 24; x++) for (let y = 0; y < 7; y++) {
    const f = last[x], tall = f ? 3 + f.size * 2 : 0, up = 6 - y, on = up < tall;
    const c = on ? COLORS[up >= tall - 1 - f.size && f.b !== null ? f.b : f.a][1] : 'var(--dot)';
    s += `<circle cx="${x * 10 + 5}" cy="${y * 10 + 5}" r="${on ? 3.4 : 2}" fill="${c}"${on ? ' stroke="#14161b" stroke-opacity=".18" stroke-width=".6"' : ''}/>`;
  }
  $('chart').innerHTML = s;
}
function changed() { render(); save(); }
function demo() { preview.clear(); preview.launch(design, preview.w / 2, preview.h * .45, 0, preview.h * 1.25); nextDemo = preview.t + 3.4; }
let nextDemo = 0;

const pick = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { fn(b.dataset.v); changed(); demo(); } });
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
$('undo').onclick = () => { mine.pop(); changed(); };
$('clear').onclick = () => { const old = mine; mine = []; changed(); note('Show cleared.', { label: 'Undo', run() { mine = old; changed(); } }); };
$('tabs').onclick = e => {
  const v = e.target.dataset.tab; if (!v) return;
  body.dataset.tab = v; for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === v);
};

/* Launching. Positions are relative to the open sky between the cards, and play back across the full sky. */
function openSky() {
  const l = $('design').getBoundingClientRect(), r = $('show').getBoundingClientRect(), wide = innerWidth >= 1000;
  return wide ? { x: l.right, w: r.left - l.right } : { x: 0, w: field.w };
}
$('launch').addEventListener('click', e => {
  const s = openSky(), keyboard = e.detail === 0;
  const px = keyboard ? s.x + s.w * rnd(.85, .15) : e.clientX, py = clamp(keyboard ? field.h * rnd(.5, .18) : e.clientY, field.h * .06, field.h * .76);
  field.launch({ ...design }, px, py); $('hint').classList.add('off');
  if (mine.length >= MAX_SHOW) return note(`Your show is full at ${MAX_SHOW} fireworks. Undo one to add another.`);
  mine.push({ ...design, x: clamp((px - s.x) / s.w, 0, 1), y: py / field.h }); changed();
});

/* Playing */
const mode = m => { body.dataset.mode = m; $('cards').inert = m !== 'make'; resize(); };
function play(next) {
  act = next; drones = null; field.clear(); mode('play');
  const gap = clamp(18 / (act.show.length || 1), .32, .95), start = field.t + .6;
  queue = act.show.map((f, i) => ({ f, at: start + i * gap }));
  dronesAt = act.show.length ? start + (act.show.length - 1) * gap + 4 : start;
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
$('skip').onclick = () => { field.clear(); if (!drones) fly(); else drones.t = Math.max(drones.t, 6.2); };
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
  while (queue.length && field.t >= queue[0].at) { const { f } = queue.shift(); field.launch(f, field.w * (.1 + f.x * .8), field.h * f.y); }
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
