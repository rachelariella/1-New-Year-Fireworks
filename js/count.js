// Counts visits and fireworks. It sends a random ID for this visit and one number, and nothing else.
// The database can only take a count from here. It never gives one back. See README.md.

const Count = {
  url: 'https://xpqjkwmohywhsnmcfrye.supabase.co/rest/v1/rpc/count_visit',
  key: 'sb_publishable_ZrmivbWCQ2MltAtTNsH0qA_uQg1H4mK',   // A public key. It is safe to show.
  // Only the real site counts. Copies, previews and automatic browsers do not.
  on: location.hostname === 'rachelariella.github.io' && !navigator.webdriver && !!self.crypto?.randomUUID,
  visit: null, made: 0, sent: -1, timer: 0,

  start() {
    if (!this.on) return;
    // A reload in the same tab is the same visit.
    try { const [id, made] = (sessionStorage.getItem('fireworks-visit') || '').split(' '); if (id) { this.visit = id; this.made = +made || 0; } } catch {}
    this.visit ||= crypto.randomUUID(); this.keep(); this.send();
    addEventListener('pagehide', () => this.send());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.send(); });
  },
  keep() { try { sessionStorage.setItem('fireworks-visit', `${this.visit} ${this.made}`); } catch {} },
  firework() {
    if (!this.on) return;
    this.made++; this.keep(); clearTimeout(this.timer); this.timer = setTimeout(() => this.send(), 1500);
  },
  async send() {
    if (this.sent === this.made) return;
    const made = this.sent = this.made;
    try {
      const r = await fetch(this.url, { method: 'POST', keepalive: true, headers: { apikey: this.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ visit: this.visit, made }) });
      if (!r.ok) throw 0;
    } catch { if (this.sent === made) this.sent = -1; }   // The next firework tries again.
  },
};
Count.start();
