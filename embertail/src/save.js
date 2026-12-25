// ============================================================================
// save.js : progress persistence. Every change is written immediately.
// ============================================================================
const SKEY = 'embertail.save.v1';
for (const id of STAGE_IDS) if (!PAR[id]) PAR[id] = [60, 90, 150];
// what the 32-stage release can wear and trail: an open tab of it puts plain ember on for anything else
const OLD32 = 'ember sprout moss aviator snow witch ghost diver clock astro shadow robot gold star aurora hollow spark petal bubble note pixel ink rainbow comet lantern'.split(' ');
const newSave = () => ({
  v: 1, id: Math.random().toString(36).slice(2, 12) || 'j', coins: 0, earned: 0, last: '1-1', unlocked: { '1-1': 1 }, secrets: {},
  stages: {},                                       // the first id is the journey's own: another one begins with every New journey, Erase and loaded code. Stages: id → {c:cleared, r:relic bits, t:best ms, s:hi-score, k:best combo, d:deaths, g:all five letters}
  skins: ['ember'], trails: ['spark'], skin: 'ember', trail: 'spark', done: 0, seen: {}, charms: [], worn: [], feats: {}, rec: {},      // charms owned / equipped · feats unlocked · records of the side modes
  stats: { deaths: 0, kills: 0, time: 0, combo: 0, fever: 0 },
  opts: { music: .7, sfx: .9, mute: 0, haptic: 1, shake: 1, quality: 'auto', q: 1, stick: 0, size: 1, alpha: .55, swap: 0, assist: 0, ghost: 1, timer: 1, speed: 1 },
});
const Save = {
  d: newSave(), ok: true, raw: null, lost: 0, tab: 0,       // raw = the text this tab last read or wrote; lost = the stored journey could not be read; tab = no storage, but this tab's address keeps the journey
  load() {
    let s = null, b = null; try { s = this.raw = localStorage.getItem(SKEY); b = localStorage.getItem(SKEY + '.bak'); } catch (e) {}
    if (s !== null || b) try { const o = JSON.parse(s); if (!o || !o.stages || typeof o.stages !== 'object') throw 0; this.d = this.far(this.fix(o)); } catch (e) { this.lost = 1; try { this.d = this.far(this.fix(JSON.parse(localStorage.getItem(SKEY + '.bak')))); } catch (x) {} }
    this.ok = this.probe(); this.unlink(s); if (this.ok && s) try { localStorage.setItem(SKEY + (this.lost ? '.bad' : '.bak'), s); } catch (e) {} if (this.ok && this.lost) this.write();
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
    return this.d;
  },
  spare() { if (this.ok) try { localStorage.setItem(SKEY + '.bak', this.raw); } catch (e) {} },      // after an erase or a loaded code: the spare copy must not bring the old journey back
  probe() { try { localStorage.setItem(SKEY + '.t', '1'); return localStorage.getItem(SKEY + '.t') === '1'; } catch (e) { return false; } },
  // no storage at all (as on some phones when the file is opened from Downloads): the journey rides along in the page's own address, so a reload brings it back.
  // Behind it stands the sum of what the storage still held: if that is there unchanged when the storage works again, or if it is empty, the journey in the address is the newer one and moves in
  link(now) { clearTimeout(this.lt); const n = Date.now(); if (!now && !document.hidden && n - (this.ln || 0) < 400) { this.lt = setTimeout(() => this.link(1), 400); return; } this.ln = n; try { history.replaceState(history.state, '', '#' + this.code() + '~' + this.sum(this.raw || '')); this.tab = window.parent === window ? 1 : 0; } catch (e) { this.tab = 0; } },
  unlink(s) { const m = /^#(EMBER1\.[\w-]+\.\w+)(?:~(\w+))?$/.exec(location.hash); if (m && (!this.ok || !s || m[2] === this.sum(s))) try { this.d = this.parse(m[1]); this.lost = 0; if (this.ok) this.write(); } catch (e) {} if (!this.ok) this.link(1); else this.bare(); },
  bare() { if (/^#EMBER1\./.test(location.hash)) try { history.replaceState(history.state, '', location.href.split('#')[0]); } catch (e) {} },
  // any object → a playable save: wrong types fall back to defaults, fields from a newer version are kept
  fix(o) {
    const n = newSave(), ob = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, num = (v, d = 0, a = 0, b = 1e12) => typeof v === 'object' || !Number.isFinite(+v) ? d : clamp(+v, a, b), int = (v, d, a, b) => Math.floor(num(v, d, a, b)); o = ob(o);
    const r = { ...n, ...o, unlocked: { '1-1': 1 }, secrets: {}, stages: {}, seen: { ...ob(o.seen) }, feats: {}, rec: {}, stats: { ...ob(o.stats) }, opts: { ...n.opts, ...ob(o.opts) } }, own = (k, id) => Object.prototype.hasOwnProperty.call(ob(o[k]), id) ? o[k][id] : 0; r.coins = int(o.coins); r.earned = Math.max(r.coins, int(o.earned)); r.done = int(o.done, 0, 0, 2); for (const k in ob(o.feats)) if (/^\w{1,24}$/.test(k) && o.feats[k]) r.feats[k] = 1; for (const k in ob(o.rec)) if (/^[\w-]{1,24}$/.test(k)) r.rec[k] = int(o.rec[k]); for (const k in n.stats) r.stats[k] = num(r.stats[k]);
    for (const id of STAGE_IDS) { if (own('unlocked', id)) r.unlocked[id] = 1; if (own('secrets', id)) r.secrets[id] = 1; const s = own('stages', id); if (s && typeof s === 'object') r.stages[id] = { ...s, c: s.c ? 1 : 0, r: int(s.r) & 7, t: int(s.t), s: int(s.s), k: int(s.k), d: int(s.d), g: s.g ? 1 : 0 }; }
    this.relink(r); const cs = q => [...new Set((Array.isArray(q) ? q : []).filter(c => typeof c === 'string' && /^\w{1,16}$/.test(c)))]; r.charms = cs(o.charms); r.worn = cs(o.worn).filter(c => r.charms.includes(c)).slice(0, 3);
    for (const [k, one, L, d] of [['skins', 'skin', SKINS, 'ember'], ['trails', 'trail', TRAILS, 'spark']]) { r[k] = [...new Set([d, ...(Array.isArray(o[k]) ? o[k] : []).filter(q => typeof q === 'string')])]; if (!r[k].includes(o[one]) || !L.some(q => q.id === o[one])) r[one] = d; }
    if (!STAGE_IDS.includes(r.last) || !r.unlocked[r.last]) r.last = '1-1';
    const q = r.opts, lim = { music: [0, 1], sfx: [0, 1], q: [.4, 1], size: [.8, 1.35], alpha: [.15, 1], speed: [.7, 1] }; for (const k in lim) q[k] = num(q[k], n.opts[k], ...lim[k]); for (const k of ['mute', 'haptic', 'shake', 'stick', 'swap', 'assist', 'ghost', 'timer', 'sprint']) q[k] = q[k] && q[k] !== '0' ? 1 : 0; if (!['auto', 'ultra', 'high', 'battery'].includes(q.quality)) q.quality = 'auto';
    if (!/^\w{1,16}$/.test(r.id) || typeof r.id !== 'string') r.id = n.id; const P = ob(q.pos); q.pos = Object.keys(P).length ? { lx: num(P.lx, 0, -1, 1), ly: num(P.ly, 0, -1, 1), rx: num(P.rx, 0, -1, 1), ry: num(P.ry, 0, -1, 1) } : null; return r;
  },
  // a full storage gives up the best-run ghosts before it gives up the journey
  room() { let n = 0; for (const k of Object.keys(localStorage)) if (k.startsWith('embertail.ghost.')) { localStorage.removeItem(k); n++; } return n; },
  write() {
    const d = this.d; d.now = [d.skin, d.trail, d.last]; const s = JSON.stringify(d), put = () => { localStorage.setItem(SKEY, s); this.raw = s; if (!this.ok) { clearTimeout(this.lt); this.bare(); } this.ok = true; };
    try { try { put(); } catch (e) { if (!this.room()) throw e; put(); } } catch (e) { if (this.ok) UI.toast('Saving stopped working. Copy your save code in Settings', 6); this.ok = false; this.link(); return; }
    const q = { i: d.id, z: d.done, g: {}, u: [], x: [] }; for (const id of STAGE_IDS.slice(32)) { if (d.stages[id]) q.g[id] = d.stages[id]; if (d.unlocked[id]) q.u.push(id); if (d.secrets[id]) q.x.push(id); } try { localStorage.setItem(SKEY + '.far', JSON.stringify(q)); } catch (e) {}      // only a second copy: no harm if it does not fit
  },
  // another tab may have written a newer journey: take it over before changing anything, so an old tab can never bring back old progress
  sync() { try { const s = localStorage.getItem(SKEY); if (!s || s === this.raw) return 0; this.d = this.far(this.fix(JSON.parse(s))); this.raw = s; return 1; } catch (e) { return 0; } },
  // a tab still running the 32-stage release drops what it does not know when it saves: the new lands are kept a second time and come back, but only to the journey they belong to (that release keeps the journey's id, and drops it when it begins anew or loads a code). It also keeps d.now untouched: the outfit, trail and stage it did not know and took off
  far(d) { try { const q = JSON.parse(localStorage.getItem(SKEY + '.far')); if (q && q.i === d.id) { const f = this.fix({ stages: q.g, unlocked: Object.fromEntries(q.u.map(i => [i, 1])), secrets: Object.fromEntries(q.x.map(i => [i, 1])), done: q.z }); for (const id of STAGE_IDS.slice(32)) { if (!d.stages[id] && f.stages[id]) d.stages[id] = f.stages[id]; if (f.unlocked[id]) d.unlocked[id] = 1; if (f.secrets[id]) d.secrets[id] = 1; } d.done = Math.max(d.done, f.done); } } catch (e) {} const [a, b, c] = Array.isArray(d.now) ? d.now : []; if (d.skin === 'ember' && !OLD32.includes(a) && d.skins.includes(a)) d.skin = a; if (d.trail === 'spark' && !OLD32.includes(b) && d.trails.includes(b)) d.trail = b; if (d.last === '1-1' && STAGE_IDS.indexOf(c) > 31 && d.unlocked[c]) d.last = c; return d; },
  st(id) { return this.d.stages[id] || (this.d.stages[id] = { c: 0, r: 0, t: 0, s: 0, k: 0, d: 0, g: 0 }); },
  // every cleared stage has opened the roads behind it: this also opens new lands to a journey saved before they existed
  relink(d) { for (const id in d.stages) if (d.stages[id].c) for (const n of nextOf(id)) if (STAGES[n]) d.unlocked[n] = 1; },
  relicCount(w, deep) { let n = 0; for (const id in this.d.stages) if ((!w || wOf(id) === w) && (deep === undefined || isDeep(id) === !!deep)) { const r = this.d.stages[id].r; n += (r & 1) + (r >> 1 & 1) + (r >> 2 & 1); } return n; },
  medal(id, ms) { const t = ms !== undefined ? ms : (this.d.stages[id] || {}).t, p = PAR[id]; if (!t || !p) return 0; return t <= p[0] * 1000 ? 3 : t <= p[1] * 1000 ? 2 : t <= p[2] * 1000 ? 1 : 0; },
  unlock(id) { if (id && STAGES[id] && !this.d.unlocked[id]) { this.d.unlocked[id] = 1; return 1; } return 0; },
  next(id) { return nextOf(id).find(n => STAGES[n]) || null; },
  // where the journey goes on when a win opens nothing new (a Depths guardian, or roads a secret exit has opened before): the road ahead, else the next open stage not cleared yet
  onward(id) { const o = i => wOf(i) * 10 + nOf(i), L = STAGE_IDS.filter(i => STAGES[i] && this.d.unlocked[i] && !(this.d.stages[i] || {}).c).sort((a, b) => o(a) - o(b)); return nextOf(id).find(i => L.includes(i)) || L.find(i => o(i) > o(id)) || L[0] || id; },
  // ---- portable save codes: EMBER1.<payload>.<checksum>
  code() {
    const d = this.d, b = n => Math.max(0, Math.round(n || 0)).toString(36);
    const st = STAGE_IDS.map(id => { const s = d.stages[id] || {}, f = (s.c ? 1 : 0) | (s.r || 0) << 1 | (d.unlocked[id] ? 16 : 0) | (d.secrets[id] ? 32 : 0) | (s.g ? 64 : 0); return f ? [b(f), b(s.t), b(s.s), b(s.k), b(s.d)].join(',').replace(/(,0)+$/, '') : ''; }).join(';');
    const raw = JSON.stringify({ y: d.id, c: d.coins, e: d.earned, l: d.last, z: st, k: d.skins, a: d.trails, u: d.skin, w: d.trail, f: d.done, s: d.stats, o: d.opts, n: d.seen, h: d.charms, i: d.worn, j: d.feats, q: d.rec });
    const p = btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return 'EMBER1.' + p + '.' + this.sum(p);
  },
  sum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); },
  parse(code) {                                     // returns save object or throws Error(message)
    // chat apps break it into lines, wrap it in quotes or invisible marks, people paste it twice or with a greeting around it: the first whole code in the text counts
    const q = String(code).replace(/[\s\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]+/g, ''), m = q.split('EMBER1.').slice(1).map(k => /^([\w-]+)\.([0-9a-z]+)/.exec(k)).find(k => k && k[2].startsWith(this.sum(k[1]))); if (!/EMBER1\./.test(q)) throw new Error('That does not look like an Embertail code.'); if (!m) throw new Error('The code is incomplete or was changed. Copy all of it and try again.');
    const o = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))) || {}, n = v => parseInt(v || '0', 36) || 0, d = newSave();
    if (o.y) d.id = o.y; d.coins = +o.c || 0; d.earned = +o.e || 0; d.last = STAGES[o.l] ? o.l : '1-1'; d.skins = o.k; d.trails = o.a; d.skin = o.u; d.trail = o.w; d.done = o.f; d.stats = o.s; d.opts = o.o; d.seen = o.n || {}; d.charms = o.h; d.worn = o.i; d.feats = o.j; d.rec = o.q;
    String(o.z).split(';').forEach((q, i) => { if (!q || !STAGE_IDS[i]) return; const id = STAGE_IDS[i], v = q.split(',').map(n), f = v[0]; if (f & 16) d.unlocked[id] = 1; if (f & 32) d.secrets[id] = 1; if (v.length > 1 || f & 79) d.stages[id] = { c: f & 1, r: f >> 1 & 7, t: v[1] || 0, s: v[2] || 0, k: v[3] || 0, d: v[4] || 0, g: f & 64 ? 1 : 0 }; });
    return this.fix(d);
  },
  // ---- best-run ghosts (not part of the code; purely a bonus)
  ghost(id) { try { const s = localStorage.getItem('embertail.ghost.' + id); return s ? s.split(',').map(v => parseInt(v, 36)) : null; } catch (e) { return null; } },
  setGhost(id, a) { try { localStorage.setItem('embertail.ghost.' + id, a.map(v => Math.max(0, Math.round(v)).toString(36)).join(',')); } catch (e) {} },
};
