// ============================================================================
// save.js : progress persistence. Every change is written immediately.
// ============================================================================
const SKEY = 'embertail.save.v1';
const newSave = () => ({
  v: 1, coins: 0, earned: 0, last: '1-1', unlocked: { '1-1': 1 }, secrets: {},
  stages: {},                                       // id → {c:cleared, r:relic bits, t:best ms, s:hi-score, k:best combo, d:deaths}
  skins: ['ember'], trails: ['spark'], skin: 'ember', trail: 'spark', done: 0, seen: {},
  stats: { deaths: 0, kills: 0, time: 0, combo: 0, fever: 0 },
  opts: { music: .7, sfx: .9, mute: 0, haptic: 1, shake: 1, quality: 'auto', q: 1, stick: 0, size: 1, alpha: .55, swap: 0, assist: 0, ghost: 1, timer: 1, speed: 1 },
});
const Save = {
  d: newSave(), ok: true,
  load() {
    try { const s = localStorage.getItem(SKEY); if (s) this.d = this.fix(JSON.parse(s)); localStorage.setItem(SKEY + '.t', '1'); this.ok = localStorage.getItem(SKEY + '.t') === '1'; } catch (e) { this.ok = false; }
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
    return this.d;
  },
  fix(o) { const n = newSave(); if (!o || typeof o !== 'object') return n; const r = { ...n, ...o, opts: { ...n.opts, ...(o.opts || {}) }, stats: { ...n.stats, ...(o.stats || {}) } }; r.unlocked = { '1-1': 1, ...(o.unlocked || {}) }; if (!Array.isArray(r.skins) || !r.skins.length) r.skins = ['ember']; if (!Array.isArray(r.trails) || !r.trails.length) r.trails = ['spark']; if (!r.skins.includes('ember')) r.skins.unshift('ember'); if (!r.trails.includes('spark')) r.trails.unshift('spark'); return r; },
  write() { try { localStorage.setItem(SKEY, JSON.stringify(this.d)); this.ok = true; } catch (e) { this.ok = false; } },
  st(id) { return this.d.stages[id] || (this.d.stages[id] = { c: 0, r: 0, t: 0, s: 0, k: 0, d: 0 }); },
  relicCount(w) { let n = 0; for (const id in this.d.stages) if (!w || +id[0] === w) { const r = this.d.stages[id].r; n += (r & 1) + (r >> 1 & 1) + (r >> 2 & 1); } return n; },
  medal(id, ms) { const t = ms !== undefined ? ms : (this.d.stages[id] || {}).t, p = PAR[id]; if (!t || !p) return 0; return t <= p[0] * 1000 ? 3 : t <= p[1] * 1000 ? 2 : t <= p[2] * 1000 ? 1 : 0; },
  unlock(id) { if (id && STAGES[id] && !this.d.unlocked[id]) { this.d.unlocked[id] = 1; return 1; } return 0; },
  next(id) { const i = STAGE_IDS.indexOf(id); return i >= 0 && i < 31 ? STAGE_IDS[i + 1] : null; },
  // ---- portable save codes: EMBER1.<payload>.<checksum>
  code() {
    const d = this.d, b = n => Math.max(0, Math.round(n || 0)).toString(36);
    const st = STAGE_IDS.map(id => { const s = d.stages[id] || {}, f = (s.c ? 1 : 0) | (s.r || 0) << 1 | (d.unlocked[id] ? 16 : 0) | (d.secrets[id] ? 32 : 0); return f ? [b(f), b(s.t), b(s.s), b(s.k), b(s.d)].join(',').replace(/(,0)+$/, '') : ''; }).join(';');
    const raw = JSON.stringify({ c: d.coins, e: d.earned, l: d.last, z: st, k: d.skins, a: d.trails, u: d.skin, w: d.trail, f: d.done, s: d.stats, o: d.opts, n: d.seen });
    const p = btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return 'EMBER1.' + p + '.' + this.sum(p);
  },
  sum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); },
  parse(code) {                                     // returns save object or throws Error(message)
    const m = String(code).replace(/\s+/g, '').match(/^EMBER1\.([\w-]+)\.(\w+)$/); if (!m) throw new Error('That does not look like an Embertail code.'); if (this.sum(m[1]) !== m[2]) throw new Error('The code is incomplete or was changed. Copy all of it and try again.');
    const o = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))), n = v => parseInt(v || '0', 36) || 0, d = newSave();
    d.coins = +o.c || 0; d.earned = +o.e || 0; d.last = STAGES[o.l] ? o.l : '1-1'; d.skins = o.k; d.trails = o.a; d.skin = o.u; d.trail = o.w; d.done = o.f; d.stats = o.s; d.opts = o.o; d.seen = o.n || {};
    String(o.z).split(';').forEach((q, i) => { if (!q) return; const id = STAGE_IDS[i], v = q.split(',').map(n), f = v[0]; if (f & 16) d.unlocked[id] = 1; if (f & 32) d.secrets[id] = 1; if (v.length > 1 || f & 15) d.stages[id] = { c: f & 1, r: f >> 1 & 7, t: v[1] || 0, s: v[2] || 0, k: v[3] || 0, d: v[4] || 0 }; });
    return this.fix(d);
  },
  // ---- best-run ghosts (not part of the code; purely a bonus)
  ghost(id) { try { const s = localStorage.getItem('embertail.ghost.' + id); return s ? s.split(',').map(v => parseInt(v, 36)) : null; } catch (e) { return null; } },
  setGhost(id, a) { try { localStorage.setItem('embertail.ghost.' + id, a.map(v => Math.max(0, Math.round(v)).toString(36)).join(',')); } catch (e) {} },
};
