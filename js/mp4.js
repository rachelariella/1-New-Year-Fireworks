// Makes an MP4 file frame by frame, without the browser's recorder. It does not run in real time, and it cannot get stuck at the end.

const FPS = 30, RATE = 48000, AAC = 1024;   // AAC: samples in one packet of sound.
const VIDEO_CODEC = (w, h, seconds) => ({ codec: 'avc1.42E01F', width: w, height: h, bitrate: videoRate(seconds), framerate: FPS, avc: { format: 'avc' } });
const SOUND_CODEC = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 128000 };
const supports = async (Encoder, config) => { try { return !!Encoder && (await Encoder.isConfigSupported(config)).supported === true; } catch { return false; } };
const inTime = (work, seconds, message) => { let timer; return Promise.race([work, new Promise((_, no) => { timer = setTimeout(() => no(new Error(message)), seconds * 1000); })]).finally(() => clearTimeout(timer)); };

/* The file. An MP4 is a tree of boxes: a length, a four-letter name, then the content. */
const join = parts => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const u32 = (...v) => { const d = new DataView(new ArrayBuffer(v.length * 4)); v.forEach((n, i) => d.setUint32(i * 4, n)); return new Uint8Array(d.buffer); };
const u16 = (...v) => { const d = new DataView(new ArrayBuffer(v.length * 2)); v.forEach((n, i) => d.setUint16(i * 2, n)); return new Uint8Array(d.buffer); };
const letters = s => Uint8Array.from(s, c => c.charCodeAt(0));
const atom = (name, ...parts) => { const body = join(parts); return join([u32(body.length + 8), letters(name), body]); };
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

// video and sound: { packets: [{ data, key }], setup }. Every second of the file holds the video and the sound of that second.
function writeMp4(video, sound, w, h) {
  const tracks = [{ ...video, rate: FPS, step: 1, kind: 'vide' }]; if (sound) tracks.push({ ...sound, rate: RATE, step: AAC, kind: 'soun' });
  const long = Math.max(...tracks.map(t => t.packets.length * t.step / t.rate)), order = [];
  for (const t of tracks) t.groups = [];
  for (let second = 0; second < long; second++) for (const t of tracks) {
    const from = Math.ceil(second * t.rate / t.step), group = t.packets.slice(from, Math.ceil((second + 1) * t.rate / t.step));
    if (group.length) { const g = { count: group.length, size: group.reduce((n, p) => n + p.data.length, 0), at: 0 }; t.groups.push(g); order.push([g, group]); }
  }
  const head = atom('ftyp', letters('isom'), u32(512), letters('isomiso2avc1mp41'));
  const entry = t => t.kind === 'vide'
    ? atom('avc1', u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), atom('avcC', t.setup))
    : atom('mp4a', u32(0), u16(0, 1), u32(0, 0), u16(2, 16, 0, 0), u32(RATE * 65536), atom('esds', u32(0), describe4(t.setup)));
  const describe4 = setup => { const tag = (n, ...p) => { const body = join(p); return join([Uint8Array.of(n, body.length), body]); };
    return tag(3, u16(2), Uint8Array.of(0), tag(4, Uint8Array.of(0x40, 0x15, 0, 0, 0), u32(SOUND_CODEC.bitrate, SOUND_CODEC.bitrate), tag(5, setup)), tag(6, Uint8Array.of(2))); };
  const trak = (t, i) => {
    const see = t.kind === 'vide', ms = Math.round(t.packets.length * t.step / t.rate * 1000);
    const keys = t.packets.flatMap((p, n) => p.key ? [n + 1] : []);
    return atom('trak', atom('tkhd', u32(3, 0, 0, i + 1, 0, ms, 0, 0), u16(0, 0, see ? 0 : 0x100, 0), MATRIX, u32(see ? w * 65536 : 0, see ? h * 65536 : 0)),
      atom('mdia', atom('mdhd', u32(0, 0, 0, t.rate, t.packets.length * t.step), u16(0x55c4, 0)), atom('hdlr', u32(0, 0), letters(t.kind), u32(0, 0, 0), letters('Fireworks\0')),
        atom('minf', see ? atom('vmhd', u32(1, 0, 0)) : atom('smhd', u32(0, 0)), atom('dinf', atom('dref', u32(0, 1), atom('url ', u32(1)))),
          atom('stbl', atom('stsd', u32(0, 1), entry(t)), atom('stts', u32(0, 1, t.packets.length, t.step)), ...(see ? [atom('stss', u32(0, keys.length, ...keys))] : []),
            atom('stsc', u32(0, t.groups.length, ...t.groups.flatMap((g, n) => [n + 1, g.count, 1]))), atom('stsz', u32(0, 0, t.packets.length, ...t.packets.map(p => p.data.length))),
            atom('stco', u32(0, t.groups.length, ...t.groups.map(g => g.at)))))));
  };
  const index = () => atom('moov', atom('mvhd', u32(0, 0, 0, 1000, Math.round(long * 1000), 0x10000), u16(0x100, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, tracks.length + 1)), ...tracks.map(trak));
  // The places of the groups depend on the length of the index, which stays the same.
  let at = head.length + index().length + 8; for (const [g] of order) { g.at = at; at += g.size; }
  const body = order.flatMap(([, group]) => group.map(p => p.data));
  return new Blob([head, index(), u32(order.reduce((n, [g]) => n + g.size, 8)), letters('mdat'), ...body], { type: 'video/mp4' });
}

// Collects what an encoder makes. finish() waits for the last packet.
function collect(Encoder, config) {
  const packets = []; let setup = null, fault = null;
  const encoder = new Encoder({
    output(chunk, info) { const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); packets.push({ data, key: chunk.type === 'key' }); const d = info?.decoderConfig?.description; if (d) setup = ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d).slice(); },
    error(e) { fault = e; },
  });
  encoder.configure(config);
  return { encoder, check() { if (fault) throw fault; }, close() { if (encoder.state !== 'closed') encoder.close(); },
    async finish() { await inTime(encoder.flush(), 20, 'The video did not finish.'); if (fault) throw fault; return { packets, setup }; } };
}

// The sound of the show, made in one go from the list of launches and bursts. It works with the site's own sound off too.
async function encodeSound(events, seconds) {
  const c = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE), mix = Object.create(Sound);
  mix.setup(c); for (const [name, b, where, at] of events) { mix.at = at; mix[name](b, where); }
  const heard = await inTime(c.startRendering(), 30, 'The sound did not finish.'), sides = [heard.getChannelData(0), heard.getChannelData(1)];
  if (await supports(self.AudioEncoder, SOUND_CODEC)) try { return await browserAac(sides); } catch (e) { console.warn(e); }
  return inTime(ownAac(sides), 60, 'The sound did not finish.');
}

async function browserAac(sides) {
  const out = collect(AudioEncoder, SOUND_CODEC), length = sides[0].length;
  try {
    for (let i = 0; i < length; i += RATE / 2) {
      const n = Math.min(RATE / 2, length - i), data = new Float32Array(n * 2); sides.forEach((s, k) => data.set(s.subarray(i, i + n), k * n));
      const part = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / RATE * 1e6), data });
      out.encoder.encode(part); part.close(); out.check();
    }
    const made = await out.finish(); if (!made.packets.length) throw new Error('No sound came back.'); made.setup ||= AAC_SETUP; return made;
  } finally { out.close(); }
}
const AAC_SETUP = Uint8Array.of(0x11, 0x90);   // AAC-LC, 48 kHz, two channels.

// Many iPhones cannot make AAC sound for a web page. This encoder comes with the site. See js/aac/README.md.
async function ownAac(sides) {
  const worker = new Worker('js/aac/worker.js'), waiting = new Map(); let id = 0;
  const fail = message => { for (const [, no] of waiting.values()) no(new Error(message)); waiting.clear(); };
  worker.onerror = () => fail('The sound encoder did not start.');
  worker.onmessage = ({ data }) => { const [yes, no] = waiting.get(data.id) || []; waiting.delete(data.id); data.success ? yes?.(data.data) : no?.(data.error); };
  const ask = (type, data, move = []) => new Promise((yes, no) => { waiting.set(++id, [yes, no]); worker.postMessage({ id, command: { type, data } }, move); });
  try {
    const { ctx, frameSize, extradata } = await ask('init', { numberOfChannels: 2, sampleRate: RATE, bitrate: SOUND_CODEC.bitrate }), jobs = [];
    if (frameSize !== AAC) throw new Error('The sound encoder is not the right one.');
    for (let at = 0; at < sides[0].length; at += AAC) {
      const block = new Float32Array(AAC * 2); for (let i = 0; i < AAC; i++) { block[i * 2] = sides[0][at + i] || 0; block[i * 2 + 1] = sides[1][at + i] || 0; }
      jobs.push(ask('encode', { ctx, audioData: block.buffer, timestamp: at }, [block.buffer]));
    }
    jobs.push(ask('flush', { ctx }));
    const packets = (await Promise.all(jobs)).flatMap(r => r.packets).map(p => ({ data: new Uint8Array(p.encodedData), key: true }));
    if (!packets.length) throw new Error('No sound came back.');
    return { packets, setup: new Uint8Array(extradata) };
  } finally { worker.terminate(); }
}

async function encodeVideo(reel, job) {
  const { w, h, field } = reel, out = collect(VideoEncoder, VIDEO_CODEC(w, h, reel.total)), events = [], where = b => b.x / field.w * 2 - 1, frames = Math.ceil(reel.total * FPS);
  field.onlaunch = b => events.push(['lift', b, where(b), reel.t]); field.onburst = b => events.push(['burst', b, where(b), reel.t]);
  try {
    for (let i = 0; i < frames; i++) {
      if (job.cancelled) return null;
      reel.step(i ? 1 / FPS : 0);
      const frame = new VideoFrame(reel.canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      out.encoder.encode(frame, { keyFrame: i % (FPS * 4) === 0 }); frame.close();
      job.progress(i / frames * .95);
      // Lets the page draw, and lets the encoder catch up.
      const since = performance.now(); do { await new Promise(r => setTimeout(r)); out.check(); if (performance.now() - since > 15000) throw new Error('The video did not finish.'); } while (out.encoder.encodeQueueSize > 4 && !job.cancelled);
    }
    const video = await out.finish(), seconds = frames / FPS;
    // A video without its sound is better than no video.
    const sound = events.length ? await encodeSound(events, seconds).catch(e => { console.warn(e); job.silent = true; return null; }) : null;
    if (!video.setup || video.packets.length !== frames) throw new Error('The video did not finish.');
    job.progress(1); return job.cancelled ? null : writeMp4(video, sound, w, h);
  } finally { out.close(); }
}

// The browser's recorder is only for a browser that cannot make the video itself. fresh() gives a new reel for each try.
async function makeVideo(fresh, job) {
  const first = fresh(), sees = await supports(self.VideoEncoder, VIDEO_CODEC(first.w, first.h, first.total));
  if (sees) try { return await encodeVideo(first, job); } catch (e) { console.warn(e); }
  return recordVideo(fresh(), job);
}
