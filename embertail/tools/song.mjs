// Offline check of the soundtrack: renders songs, instruments and sound effects through the real engine in Chromium and prints numbers.
//   node tools/song.mjs dune bog …        notation check + full render: loudness per section, peaks, tone balance, melody clarity
//   node tools/song.mjs dune --check      notation only (under a second; no browser)          node tools/song.mjs --check   every song
//   node tools/song.mjs dune --secs 40 --from 3   render only 40 s, starting at order entry 3
//   node tools/song.mjs dune --wav /tmp/x.wav     also write the sound                         --state fever|combo|over|under  with that game state
//   node tools/song.mjs --inst [names]    every instrument: level, brightness, length          node tools/song.mjs --drums [letters]
//   node tools/song.mjs --sfx [names]     every sound effect: level, length, peak              --mix = compare all songs with each other
//   node tools/song.mjs [ids] --loop      whole songs, one line each: loudest and quietest section against the song
//   node tools/song.mjs [ids] --seam      the place where the loop goes back: level before and after it, a gap, a click, voices left over once the song has stopped
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), av = process.argv.slice(2), flag = n => av.includes('--' + n), val = (n, d) => { const i = av.indexOf('--' + n); return i < 0 ? d : av[i + 1]; };
const names = av.filter((a, i) => !a.startsWith('--') && !['--secs', '--from', '--wav', '--state', '--dir'].includes(av[i - 1])), A = path.join(ROOT, 'src/audio');
const src = "'use strict';const TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,T=16,V={},PHA=-1,PHB=-1,tAt=()=>0;\n" + ['audio.js', ...fs.readdirSync(A).filter(f => /^songs_.*\.js$/.test(f)).sort()].map(f => fs.readFileSync(path.join(A, f), 'utf8')).join('\n');
const AU = new Function(src + '\nreturn AU;')(), { songs, compile, parse, inst, drums, lint } = AU._;
const pick = names.length ? names : Object.keys(songs), pad = (s, n) => String(s).padEnd(n), num = (x, n = 6, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-').padStart(n);
if (!flag('inst') && !flag('drums') && !flag('sfx')) {
  let bad = 0; for (const id of pick) { if (!songs[id]) { console.log('no song called ' + id); bad++; continue; } const r = lint(id); for (const m of r.err) { console.log(`  ${id}: ERROR ${m}`); bad++; } for (const m of r.warn) console.log(`  ${id}: note  ${m}`); console.log(`${pad(id, 9)} ${r.err.length ? r.err.length + ' ERRORS' : 'notation ok'} · ${r.bars} bars, ${r.secs.toFixed(0)} s, loop ${r.loop.toFixed(0)} s · melody ${r.lo}-${r.hi} · ${r.info}`); }
  if (flag('check') || bad) process.exit(bad ? 1 : 0);
}
const require = createRequire(import.meta.url), { chromium } = require('playwright'), b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(); p.on('pageerror', e => console.log('PAGE ERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text()); });
await p.goto('about:blank'); await p.evaluate(s => { window.AU = new Function(s + '\nreturn AU;')(); }, src);
await p.evaluate(() => {
  const SR = 48000, dB = x => 10 * Math.log10(x + 1e-12);
  // K-weighting (BS.1770, 48 kHz) in 100 ms blocks of summed channel power
  const blocks = (chs, n0, n1) => { const N = 4800, k = Math.floor((n1 - n0) / N), P = new Float64Array(Math.max(1, k)); for (const d of chs) { let a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, e1 = 0, e2 = 0; for (let i = n0; i < n0 + k * N; i++) { const x = d[i], y = 1.53512485958697 * x - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * b1 - .73248077421585 * b2; a2 = a1; a1 = x; b2 = b1; b1 = y; const z = y - 2 * c1 + c2 + 1.99004745483398 * e1 - .99007225036621 * e2; c2 = c1; c1 = y; e2 = e1; e1 = z; P[(i - n0) / N | 0] += z * z / N; } } return P; };
  const loud = P => { let g = []; for (let i = 0; i + 4 <= P.length; i++) { const m = (P[i] + P[i + 1] + P[i + 2] + P[i + 3]) / 4; if (dB(m) > -69) g.push(m); } if (!g.length) return -99; let a = g.reduce((s, x) => s + x, 0) / g.length; g = g.filter(x => dB(x) > dB(a) - 10); return -.691 + dB(g.reduce((s, x) => s + x, 0) / g.length); };
  // energy in bands with one-pole pairs: rough but steady
  const bands = (d, n0, n1) => { const cut = [120, 400, 1600, 5000], y = [0, 0, 0, 0], E = [0, 0, 0, 0, 0], k = cut.map(f => 1 - Math.exp(-2 * Math.PI * f / SR)); for (let i = n0; i < n1; i++) { const x = d[i]; let lo = 0; for (let j = 0; j < 4; j++) { y[j] += k[j] * (x - y[j]); const v = y[j] - lo; E[j] += v * v; lo = y[j]; } E[4] += (x - lo) * (x - lo); } const s = E.reduce((a, b) => a + b, 0) + 1e-12; return E.map(e => 100 * e / s); };
  const wav = chs => { const n = chs[0].length, B = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, s) => [...s].forEach((c, i) => B.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); B.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); B.setUint32(16, 16, true); B.setUint16(20, 1, true); B.setUint16(22, 2, true); B.setUint32(24, SR, true); B.setUint32(28, SR * 4, true); B.setUint16(32, 4, true); B.setUint16(34, 16, true); w(36, 'data'); B.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) B.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, chs[k][i])) * 32767, true); const u = new Uint8Array(B.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  // render: channels 0-1 what the player hears, 2-3 the same before the final soft clip
  const render = async (secs, prep, each, vol = AU.lv(.7, .9)) => { const c = new OfflineAudioContext({ numberOfChannels: 4, length: Math.ceil(secs * SR), sampleRate: SR }); c.destination.channelInterpretation = 'discrete'; const mg = c.createChannelMerger(4), s1 = c.createChannelSplitter(2), s2 = c.createChannelSplitter(2); s1.connect(mg, 0, 0); s1.connect(mg, 1, 1); s2.connect(mg, 0, 2); s2.connect(mg, 1, 3); mg.connect(c.destination); const E = AU._.engine(c, s1); E.pre.connect(s2); E.vol(...vol); prep(E, c); if (each) for (let t = .2; t < secs; t += .2) c.suspend(t).then(() => { each(E, c); c.resume(); }); const r = await c.startRendering(); return [0, 1, 2, 3].map(k => r.getChannelData(k)); };
  window.song = async (id, o) => {
    const S = AU._.songs[id], sd = 15 / S.bpm / (o.state === 'fever' ? 1.12 : 1), lens = S.o.map((_, k) => AU._.compile(S, k).n * sd); let secs = 0; for (let k = o.from; k < S.o.length; k++) secs += lens[k]; secs = Math.min(secs, o.secs) + .1;
    let marks = [], nv = 0; const go = solo => render(secs, E => { E.pos[id] = o.from; E.play(id); E.D.solo = solo; if (o.state) E.mood({ fever: 0, combo: 0, over: 0, under: 0, [o.state]: o.state === 'combo' ? 9 : 1 }); E.run(.45); }, (E, c) => { E.run(c.currentTime + .45); nv = Math.max(nv, E.nv); });
    const R = await go(null), M = o.solo ? await go(['m', 'u']) : null, rows = []; let t = .06, pk = 0, over = 0, n = R[0].length; for (let i = 0; i < n; i++) { pk = Math.max(pk, Math.abs(R[0][i]), Math.abs(R[1][i])); if (Math.max(Math.abs(R[2][i]), Math.abs(R[3][i])) > .72) over++; }
    for (let k = o.from; k < S.o.length && t < secs - 1; k++) { const a = Math.floor(t * SR), b = Math.min(n, Math.floor((t + lens[k]) * SR)); rows.push([S.o[k], loud(blocks([R[0], R[1]], a, b)), M ? loud(blocks([M[0], M[1]], a, b)) : 0]); t += lens[k]; }
    const mono = R[0].map((x, i) => (x + R[1][i]) / 2); return { rows, all: loud(blocks([R[0], R[1]], 0, n)), mel: M ? loud(blocks([M[0], M[1]], 0, n)) : 0, pk: 20 * Math.log10(pk), over: 100 * over / n, nv, bands: bands(mono, 0, n), wav: o.wav ? wav(R) : null };
  };
  // plays the last entry, goes round the corner, then stops: silence (ms below -45 dB) and the biggest sample-to-sample jump around the corner against the rest
  window.seam = async id => {
    const S = AU._.songs[id], sd = 15 / S.bpm, k = S.o.length - 1, a = AU._.compile(S, k).n * sd, b = Math.min(12, AU._.compile(S, S.lo || 0).n * sd), at = .06 + a; let left = -1, tr = -1, end = -1, nv = 0;
    const R = await render(at + b + 9, E => { E.play(id); E.D.k = k; E.run(.45); }, (E, c) => { const t = c.currentTime; if (t < at + b) { E.run(t + .45); nv = Math.max(nv, E.nv); } else if (end < 0) { E.play('none'); end = t; E.run(t + .45); } else { E.run(t + .45); left = E.nv; tr = E.trash.length; } });
    const lv = (x, y) => loud(blocks([R[0], R[1]], Math.floor(x * SR), Math.floor(y * SR))); let gap = 0, run = 0, j0 = 0, j1 = 0; for (let i = Math.floor(.3 * SR); i < (at + b) * SR - 960; i += 480) { let m = 0, j = 0; for (let q = i; q < i + 480; q++) { m = Math.max(m, Math.abs(R[0][q])); j = Math.max(j, Math.abs(R[0][q] - R[0][q - 1])); } run = m < .0056 ? run + 10 : 0; if (Math.abs(i / SR - at) < 1) { gap = Math.max(gap, run); j1 = Math.max(j1, j); } else j0 = Math.max(j0, j); }
    let tail = 0; for (let i = Math.floor((at + b + 7.5) * SR); i < R[0].length; i++) tail = Math.max(tail, Math.abs(R[0][i]), Math.abs(R[1][i])); return { before: lv(at - Math.min(a, 6), at), after: lv(at, at + Math.min(b, 6)), gap, j0, j1, left, tr, nv, tail: 20 * Math.log10(tail + 1e-9) };
  };
  // one event at a time, dry
  const one = async (secs, f) => { const R = await render(secs, f, null), P = blocks([R[0], R[1]], 0, R[0].length); let m = 0, pk = 0, last = 0; for (let i = 0; i + 2 <= P.length; i++) m = Math.max(m, (P[i] + P[i + 1]) / 2); for (let i = 0; i < R[0].length; i++) { const a = Math.max(Math.abs(R[0][i]), Math.abs(R[1][i])); if (a > pk) pk = a; if (a > .004) last = i; } const b = bands(R[0], 0, R[0].length); return { l: -.691 + dB(m), pk: 20 * Math.log10(pk + 1e-9), len: last / SR, b }; };
  window.inst = async (k, m) => one(1.6, E => E.note(k, m, .5)); window.drum = async k => one(1.6, E => E.drum(k));
  window.fx = async (k, o) => one(3.2, E => { k === 'rail' ? E.rail(o.v || 205) : E.sfx(k, o || {}, 0, 1, 0); });
});
const bs = x => x.map(v => num(v, 3, 0)).join('');
if (flag('inst')) { console.log('instrument   LUFS(A3)  A4    A5   peak  secs   %energy <120 <400 <1.6k <5k >5k'); for (const k of names.length ? names : Object.keys(inst)) { const r = []; for (const m of [57, 69, 81]) r.push(await p.evaluate(([k, m]) => inst(k, m), [k, m])); console.log(pad(k, 11), ...r.map(q => num(q.l)), num(r[1].pk), num(r[1].len, 5, 2), '  ', bs(r[1].b)); } }
else if (flag('drums')) { console.log('letter  LUFS  peak  secs   %energy <120 <400 <1.6k <5k >5k'); for (const k of names.length ? names.join('').split('') : Object.keys(drums)) { const r = await p.evaluate(k => drum(k), k); console.log(pad(k, 6), num(r.l), num(r.pk), num(r.len, 5, 2), '  ', bs(r.b), ' ', drums[k][0]); } }
else if (flag('sfx')) { console.log('sound        LUFS  peak  secs   %energy <120 <400 <1.6k <5k >5k'); const V = { rail: [{ v: 125 }, { v: 205 }, { v: 335 }], ...AU._.sfxTest }; for (const k of names.length ? names : await p.evaluate(() => { const c = new OfflineAudioContext(2, 10, 48000); return Object.keys(AU._.engine(c, c.destination).fx); })) for (const o of V[k] || [{}]) { const r = await p.evaluate(([k, o]) => fx(k, o), [k, o]); console.log(pad(k, 11), num(r.l), num(r.pk), num(r.len, 5, 2), '  ', bs(r.b), ' ', JSON.stringify(o)); } }
else if (flag('seam')) for (const id of pick) {
  const r = await p.evaluate(id => seam(id), id), bad = r.gap > 250 || Math.abs(r.after - r.before) > 5 || r.j1 > r.j0 * 1.5 || r.left > 0 || r.tail > -45;
  console.log(`${pad(id, 9)} before ${num(r.before)} after ${num(r.after)} LUFS · silence at the corner ${num(r.gap, 4, 0)} ms · jump ${r.j1.toFixed(3)} (elsewhere ${r.j0.toFixed(3)}) · stopped: ${r.left} voices, ${r.tr} waiting, ${num(r.tail, 6, 0)} dBFS${bad ? '  <<<' : ''}`);
} else if (flag('loop')) for (const id of pick) {
  const r = await p.evaluate(([id, o]) => song(id, o), [id, { from: 0, secs: 400, state: '', solo: 0 }]), d = r.rows.map(q => q[1] - r.all), w = Math.min(...d), h = Math.max(...d);
  console.log(`${pad(id, 9)} loudness ${num(r.all)} LUFS · peak ${num(r.pk, 5)} · quietest ${num(w)} (${r.rows[d.indexOf(w)][0]}) · loudest ${num(h)} (${r.rows[d.indexOf(h)][0]})${w < -4.5 || h > 3 ? '  <<<' : ''}`);
} else for (const id of pick) {
  const r = await p.evaluate(([id, o]) => song(id, o), [id, { from: +val('from', 0), secs: +val('secs', flag('mix') ? 60 : 400), wav: !!val('wav'), state: val('state', ''), solo: !flag('mix') }]);
  if (!flag('mix')) for (const [o, l, m] of r.rows) console.log('   ' + pad(o, 34), num(l), 'LUFS   melody alone', num(m));
  console.log(`${pad(id, 9)} loudness ${num(r.all)} LUFS · peak ${num(r.pk, 5)} dBFS · in the soft clip ${r.over.toFixed(2)}% · voices ${r.nv}${flag('mix') ? '' : ` · melody ${num(r.mel - r.all, 5)} dB against the whole`} · energy% <120 <400 <1.6k <5k >5k: ${bs(r.bands)}`);
  if (r.wav) { fs.writeFileSync(val('wav'), Buffer.from(r.wav, 'base64')); console.log('wrote ' + val('wav')); }
}
await b.close();
