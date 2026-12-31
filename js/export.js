// Saves a show as a video or a GIF. Everything happens in the browser, and nothing is uploaded.

// Plays a show on its own canvas, at any size and any speed.
class Reel {
  constructor(act, plan, w, h) {
    const make = (h2 = h) => { const c = document.createElement('canvas'); c.fixed = { w, h: h2 }; return c; };
    Object.assign(this, { act, w, h, canvas: make(), back: make(), city: make(), water: make(waterHeight(h)), t: 0, drones: null });
    this.g = fit(this.canvas).g; fit(this.water); paintCity(this.city, act.city);
    const stars = make(), b = fit(this.back).g, sky = b.createLinearGradient(0, 0, 0, h);
    paintSky(stars); sky.addColorStop(0, '#04070f'); sky.addColorStop(.55, '#081028'); sky.addColorStop(1, '#10204a');
    b.fillStyle = sky; b.fillRect(0, 0, w, h); b.drawImage(stars, 0, 0);
    this.field = new Field(make());
    this.queue = act.show.map((f, i) => ({ f, at: .5 + plan.starts[i] }));
    this.dronesAt = .5 + plan.drones; this.total = this.dronesAt + (calm.matches ? 4 : 8.5);
  }
  get done() { return this.t >= this.total; }
  step(dt) {
    this.t += dt;
    while (this.queue.length && this.t >= this.queue[0].at) { const { f } = this.queue.shift(); this.field.fire(f, this.w * f.x, this.h * f.y); }
    this.field.step(dt);
    if (!this.drones && this.t >= this.dronesAt) {
      this.drones = new Drones(this.act.text, paints(this.act.show.at(-1)?.c || [])[0]); this.drones.place(this.w, this.h);
    }
    this.drones?.step(this.field.g, dt);
    reflect(this.water, this.field, true);
    this.g.drawImage(this.back, 0, 0); this.g.drawImage(this.field.canvas, 0, 0); this.g.drawImage(this.city, 0, 0);
    this.g.drawImage(this.water, 0, this.h - waterHeight(this.h));
  }
}

// Keeps a video small enough to send in a chat: 2.5 megabits a second, and less for a long show, so that it stays near 12 MB.
const videoRate = seconds => Math.round(Math.min(2.5e6, 12e6 * 8 / seconds - 128000));

const VIDEO_TYPES = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];

// Records in real time, because the browser stamps each frame with the clock.
async function recordVideo(reel, job) {
  const type = self.MediaRecorder && reel.canvas.captureStream && VIDEO_TYPES.find(t => MediaRecorder.isTypeSupported(t));
  if (!type) throw new Error('This browser cannot record video. Try a GIF.');
  // A sound track from a sleeping audio system would hold up the whole recording.
  if (Sound.on && Sound.ctx.state !== 'running') await Promise.race([Sound.ctx.resume(), new Promise(r => setTimeout(r, 600))]);
  const loud = Sound.on && Sound.ctx.state === 'running';
  return new Promise((resolve, reject) => {
    const stream = reel.canvas.captureStream(30), parts = []; let tap = null, over = false;
    if (loud) { tap = Sound.ctx.createMediaStreamDestination(); Sound.out.connect(tap); stream.addTrack(tap.stream.getAudioTracks()[0]); Sound.follow(reel.field); }
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: videoRate(reel.total) });
    // A hidden tab draws no frames, so the recording waits for the visitor to come back.
    const watch = () => { if (rec.state !== 'inactive') document.hidden ? rec.pause() : rec.resume(); };
    const end = () => { if (over) return; over = true; document.removeEventListener('visibilitychange', watch); if (tap) Sound.out.disconnect(tap); stream.getTracks().forEach(t => t.stop()); };
    rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    rec.onerror = () => { end(); reject(new Error('The recording stopped. Try again, or try a GIF.')); };
    rec.onstop = () => { end(); job.cancelled ? resolve(null) : resolve(new Blob(parts, { type: type.split(';')[0] })); };
    document.addEventListener('visibilitychange', watch);
    reel.step(0); rec.start(1000);
    let before = performance.now();
    const tick = now => {
      reel.step(clamp((now - before) / 1000, 0, .1)); before = now; job.progress(reel.t / reel.total, reel.total - reel.t);
      if (!reel.done && !job.cancelled) return requestAnimationFrame(tick);
      if (rec.state !== 'inactive') rec.stop();
      // Safari sometimes never hands over the file.
      setTimeout(() => { end(); job.cancelled ? resolve(null) : reject(new Error('The recording stopped. Try again, or try a GIF.')); }, 5000);
    };
    requestAnimationFrame(tick);
  });
}

/* GIF */
const CLEAR = 255;   // The palette place that means "same as the last frame".

// Picks 255 colors by cutting the busiest box of colors in two, again and again.
function choosePalette(samples) {
  const boxes = [samples];
  while (boxes.length < 255) {
    let best = -1, score = 0, axis = 0;
    boxes.forEach((box, i) => { for (let k = 0; k < 3; k++) {
      let lo = 255, hi = 0; for (const p of box) { if (p[k] < lo) lo = p[k]; if (p[k] > hi) hi = p[k]; }
      const s = (hi - lo) * Math.sqrt(box.length); if (hi > lo && s > score) { score = s; best = i; axis = k; }
    } });
    if (best < 0) break;
    const box = boxes[best].sort((a, b) => a[axis] - b[axis]), half = box.length >> 1;
    boxes.splice(best, 1, box.slice(0, half), box.slice(half));
  }
  const out = new Uint8Array(768);
  boxes.forEach((box, i) => { for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.round(box.reduce((s, p) => s + p[k], 0) / box.length); });
  return { colors: out, size: boxes.length };
}

class GifWriter {
  constructor(w, h, colors) {
    this.w = w; this.h = h; this.keys = new Int32Array(5003); this.vals = new Int16Array(5003);
    this.parts = [Uint8Array.from([71, 73, 70, 56, 57, 97, w & 255, w >> 8, h & 255, h >> 8, 0xf7, 0, 0]), colors,
      Uint8Array.from([0x21, 0xff, 11, ...'NETSCAPE2.0'].map(c => typeof c === 'string' ? c.charCodeAt(0) : c).concat([3, 1, 0, 0, 0]))];
  }
  add(pixels, hundredths) {
    const { w, h } = this;
    this.parts.push(Uint8Array.from([0x21, 0xf9, 4, 5, hundredths, 0, CLEAR, 0, 0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0, 8]), this.squeeze(pixels));
  }
  // LZW, in blocks of up to 255 bytes.
  squeeze(px) {
    const { keys, vals } = this, out = new Uint8Array(px.length * 2 + 1024); let at = 1, block = 0, bits = 0, held = 0, size = 9, next = 258;
    const byte = b => { out[at++] = b; if (at - block === 256) { out[block] = 255; block = at++; } };
    const emit = code => { held |= code << bits; bits += size; while (bits >= 8) { byte(held & 255); held >>>= 8; bits -= 8; } };
    keys.fill(-1); emit(256);
    let prefix = px[0];
    for (let i = 1; i < px.length; i++) {
      const c = px[i], key = c << 12 | prefix; let slot = (c << 4 ^ prefix) % 5003;
      while (keys[slot] !== -1 && keys[slot] !== key) slot = (slot + 1) % 5003;
      if (keys[slot] === key) { prefix = vals[slot]; continue; }
      emit(prefix);
      if (next === 4096) { emit(256); keys.fill(-1); next = 258; size = 9; }
      else { if (next >= 1 << size) size++; keys[slot] = key; vals[slot] = next++; }
      prefix = c;
    }
    emit(prefix); emit(257); if (bits) byte(held & 255);
    if (at - block > 1) { out[block] = at - block - 1; out[at++] = 0; } else out[block] = 0;
    return out.slice(0, at);
  }
  blob() { return new Blob([...this.parts, Uint8Array.of(0x3b)], { type: 'image/gif' }); }
}

async function recordGif(reel, job) {
  const { w, h } = reel, step = 8, mid = [10, 20, 48], copy = document.createElement('canvas'); copy.width = w; copy.height = h;
  const g = copy.getContext('2d', { willReadFrequently: true });
  const read = () => { g.drawImage(reel.canvas, 0, 0); return g.getImageData(0, 0, w, h).data; };
  reel.step(0);
  // One palette for the whole show: the still scene, then each spark and drone color from dark to white.
  const still = read(), samples = [];
  for (let i = 0; i < still.length; i += 4 * 11) samples.push([still[i], still[i + 1], still[i + 2]]);
  const lights = new Set(['#a9c8ff', '#ffe2b0', '#fff4e0', ...reel.act.show.flatMap(f => paints(f.c))]);
  for (const hex of lights) { const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16)); for (let n = 0; n < 6; n++) for (let q = 1; q <= 24; q++)
    samples.push(c.map((v, k) => Math.round(q <= 16 ? mid[k] + (v - mid[k]) * q / 16 : v + (255 - v) * (q - 16) / 8))); }
  const { colors, size } = choosePalette(samples), gif = new GifWriter(w, h, colors), near = new Int16Array(1 << 18).fill(-1);
  const find = (r, gr, b) => {
    const key = (r >> 2) << 12 | (gr >> 2) << 6 | b >> 2; if (near[key] >= 0) return near[key];
    let best = 0, far = Infinity; for (let i = 0; i < size; i++) { const x = colors[i * 3] - r, y = colors[i * 3 + 1] - gr, z = colors[i * 3 + 2] - b, d = x * x * 2 + y * y * 4 + z * z * 3; if (d < far) { far = d; best = i; } }
    return near[key] = best;
  };
  const last = new Uint8Array(w * h).fill(CLEAR), frame = new Uint8Array(w * h);
  let rest = performance.now();
  while (!reel.done && !job.cancelled) {
    reel.step(step / 100); const d = read();
    for (let i = 0, p = 0; i < frame.length; i++, p += 4) { const c = find(d[p], d[p + 1], d[p + 2]); frame[i] = c === last[i] ? CLEAR : (last[i] = c); }
    gif.add(frame, step);
    if (performance.now() - rest > 40) { job.progress(reel.t / reel.total); await new Promise(r => setTimeout(r)); rest = performance.now(); }
  }
  return job.cancelled ? null : gif.blob();
}

async function saveFile(blob, filename) {
  // Inside a Claude preview the page cannot start a download by itself.
  if (self !== top && self.claude?.use) {
    const downloads = await self.claude.use('downloads');
    if (downloads) return void await downloads.save({ filename, data: blob });
  }
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) return void await navigator.share({ files: [file] });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
