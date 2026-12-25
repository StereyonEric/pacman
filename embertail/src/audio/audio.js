// ============================================================================
// audio/audio.js : the whole soundtrack, synthesised live with Web Audio.
//   AUB  drum & noise recipes, rendered once into small buffers
//   AUI  instruments (wave + envelopes) · AUD song data in a mini ABC notation
//   auEngine(ctx,out)  mixer, look-ahead sequencer, adaptive layers, sfx
//   AU   the public API used by the game (every call is safe at any time)
// The engine only needs a BaseAudioContext, so tests render it offline (AU._).
// ============================================================================
const auHz = m => 440 * 2 ** ((m - 69) / 12);
let auSeed = 77; const auRnd = () => { auSeed = auSeed * 16807 % 2147483647; return auSeed / 1073741823.5 - 1; };   // cheap noise, -1..1

// ---------------------------------------------------------------- noise & drum recipes: name:[seconds, rate divisor, dt => t => sample]
const auHP = (f, dt) => { const k = 1 / (1 + TAU * f * dt); let x0 = 0, y = 0; return x => { y = k * (y + x - x0); x0 = x; return y; }; };
const auLP = (f, dt) => { const k = 1 - Math.exp(-TAU * f * dt); let y = 0; return x => y += k * (x - y); };
const auBP = (q, dt) => { let lo = 0, bd = 0; return (x, f) => { const g = 2 * Math.sin(Math.PI * Math.min(f * dt, .16)); lo += g * bd; bd += g * (x - lo - q * bd); return bd; }; };   // state-variable band-pass
const auOsc = dt => { let p = 0; return f => { p += f * dt; return Math.sin(p * TAU); }; };
const auEx = Math.exp;
const AUB = {
  noise: [1.3, 1, () => () => auRnd()],
  kick: [.3, 1, dt => { const o = auOsc(dt), l = auLP(5000, dt); return t => Math.tanh(o(54 + 190 * auEx(-t * 32)) * 2.8 * auEx(-t * 13)) + l(auRnd()) * .55 * auEx(-t * 220); }],
  snare: [.22, 1, dt => { const o = auOsc(dt), p = auOsc(dt), h = auHP(1500, dt), l = auLP(8500, dt); return t => (o(182 + 90 * auEx(-t * 60)) * .8 + p(331) * .35) * auEx(-t * 26) + l(h(auRnd())) * .95 * auEx(-t * 19); }],
  gate: [.3, 1, dt => { const o = auOsc(dt), h = auHP(700, dt), l = auLP(6500, dt); return t => Math.tanh(o(160 + 80 * auEx(-t * 50)) * 1.2 * auEx(-t * 16) + l(h(auRnd())) * 1.5 * (t < .19 ? .75 + .25 * auEx(-t * 40) : auEx(-(t - .19) * 60))); }],
  clap: [.24, 1, dt => { const b = auBP(.9, dt); return t => b(auRnd(), 1500) * (t < .03 ? 1 - t % .01 * 85 : 1.1 * auEx(-(t - .03) * 24)); }],
  hat: [.07, 1, dt => { const a = auHP(6500, dt), b = auHP(5000, dt); return t => b(a(auRnd())) * auEx(-t * 75); }],
  ohat: [.34, 1, dt => { const a = auHP(6000, dt), b = auHP(4500, dt); return t => b(a(auRnd())) * auEx(-t * 13); }],
  shake: [.11, 1, dt => { const b = auBP(.8, dt); return t => b(auRnd(), 5200) * Math.min(1, t / .018) * auEx(-Math.max(0, t - .018) * 42); }],
  sleigh: [.2, 1, dt => { const o = [5230, 6470, 7390, 8210].map(f => { const s = auOsc(dt); return () => s(f); }), h = auHP(5000, dt); return t => (o[0]() + o[1]() * .8 + o[2]() * .7 + o[3]() * .5) * .3 * auEx(-t * 24) * (1 + .6 * Math.sin(t * 340)) + h(auRnd()) * .35 * auEx(-t * 45); }],
  tom: [.42, 2, dt => { const o = auOsc(dt), l = auLP(1800, dt); return t => Math.tanh(o(98 + 75 * auEx(-t * 22)) * 1.8 * auEx(-t * 9)) + l(auRnd()) * .4 * auEx(-t * 60); }],
  timp: [1.1, 2, dt => { const o = [1, 1.5, 1.99, 2.44].map(r => { const s = auOsc(dt); return () => s(98 * r); }), l = auLP(900, dt); return t => o[0]() * auEx(-t * 3.4) + o[1]() * .6 * auEx(-t * 4.5) + o[2]() * .42 * auEx(-t * 6) + o[3]() * .25 * auEx(-t * 8) + l(auRnd()) * 1.4 * auEx(-t * 40); }],
  anvil: [.55, 2, dt => { const o = [1, 1.483, 2.32, 2.93, 3.79, 5.07].map(r => { const s = auOsc(dt); return () => s(760 * r); }); return t => o.reduce((a, f, i) => a + f() * auEx(-t * (8 + i * 6)) / (1 + i * .5), 0) + auRnd() * .5 * auEx(-t * 150); }],
  wood: [.07, 1, dt => { const o = auOsc(dt), p = auOsc(dt); return t => (o(1180) + p(1930) * .5) * auEx(-t * 95) + auRnd() * .25 * auEx(-t * 500); }],
  crash: [1.5, 1, dt => { const h = auHP(3200, dt), l = auLP(9000, dt); return t => l(h(auRnd())) * (auEx(-t * 3.2) + .7 * auEx(-t * 30)); }],
  boom: [1.25, 2, dt => { const o = auOsc(dt), l = auLP(420, dt), m = auLP(1500, dt); return t => Math.tanh(o(34 + 95 * auEx(-t * 9)) * 2.4 * auEx(-t * 3.6) + l(auRnd()) * 4 * auEx(-t * 4) + m(auRnd()) * 1.6 * auEx(-t * 14)); }],
  thud: [.17, 2, dt => { const o = auOsc(dt), l = auLP(900, dt); return t => Math.tanh(o(72 + 95 * auEx(-t * 40)) * 1.7) * auEx(-t * 24) + l(auRnd()) * 1.3 * auEx(-t * 38); }],
  crunch: [.34, 1, dt => { const b = auBP(.7, dt), l = auLP(3400, dt); let a = 1, n = 0; return t => { if (--n < 0) { n = (.006 + .014 * Math.abs(auRnd())) / dt; a = .25 + Math.abs(auRnd()); } return (b(auRnd(), 780) * 1.2 + l(auRnd()) * .7) * a * auEx(-t * 13); }; }],
  shatter: [.75, 2, dt => { const o = Array.from({ length: 13 }, (_, i) => ({ s: auOsc(dt), f: 1700 + 5200 * Math.abs(auRnd()), t: i < 5 ? 0 : .22 * Math.abs(auRnd()), d: 9 + 14 * Math.abs(auRnd()) })), h = auHP(2500, dt); return t => { let y = h(auRnd()) * .7 * auEx(-t * 30); for (const q of o) if (t >= q.t) y += q.s(q.f) * .22 * auEx(-(t - q.t) * q.d); return y; }; }],
  splash: [.55, 1, dt => { const b = auBP(.6, dt), o = auOsc(dt); return t => b(auRnd(), 700 + 1700 * auEx(-t * 8)) * Math.min(1, t / .012) * auEx(-t * 8) + o(420 + 900 * (t * 7 % 1)) * .16 * auEx(-t * 7) * (t > .08 ? 1 : 0); }],
  crackle: [.3, 1, dt => { const b = auBP(.4, dt); let a = 0; return t => { if (auRnd() > 1 - dt * 180) a = 1; a *= 1 - dt * 700; return b(auRnd() * a, 2600) * auEx(-t * 5); }; }],
  rumble: [.9, 2, dt => { const l = auLP(240, dt), m = auLP(600, dt), o = auOsc(dt); return t => (l(auRnd()) * 5 + m(auRnd()) * 1.2) * (.7 + .3 * o(17)) * Math.min(1, t / .06) * auEx(-t * 3.2); }],
  roar: [1.15, 2, dt => { let p = 0, q = 0; const l = auLP(30, dt), a = auBP(.35, dt), b = auBP(.4, dt), fl = auOsc(dt); return t => { const f = (62 + 60 * Math.min(1, t * 9)) * auEx(-t * .75) * (1 + 1.6 * l(auRnd())); p = (p + f * dt) % 1; q = (q + f * 1.51 * dt) % 1; const s = Math.tanh(((p * 2 - 1) + (q * 2 - 1) * .6 + auRnd() * .55) * 1.6) * (1 + .45 * fl(27)); return (a(s, 330 + 420 * Math.sin(Math.min(1, t * 1.25) * Math.PI)) * 1.1 + b(s, 1150) * .5 + s * .12) * Math.min(1, t / .05) * auEx(-Math.max(0, t - .45) * 4.6); }; }],
  // ---- second campaign: hand drums, big rooms, electricity, paper, water
  na: [.5, 1, dt => { const o = [390, 781, 1172, 1561].map(f => { const s = auOsc(dt); return () => s(f); }), h = auHP(1800, dt); return t => o[0]() * .45 * auEx(-t * 15) + o[1]() * .9 * auEx(-t * 10) + o[2]() * .55 * auEx(-t * 14) + o[3]() * .28 * auEx(-t * 20) + h(auRnd()) * .7 * auEx(-t * 260); }],
  tin: [.6, 1, dt => { const o = [294, 589, 884].map(f => { const s = auOsc(dt); return () => s(f); }), l = auLP(3000, dt); return t => (o[0]() * auEx(-t * 7) + o[1]() * .55 * auEx(-t * 9) + o[2]() * .2 * auEx(-t * 13)) * Math.min(1, t / .002) + l(auRnd()) * .5 * auEx(-t * 160); }],
  ge: [.75, 2, dt => { const o = auOsc(dt), p = auOsc(dt), l = auLP(700, dt); return t => { const f = 74 + 110 * auEx(-t * 60) + 44 * (1 - auEx(-t * 6)); return Math.tanh((o(f) + p(f * 2) * .22) * 1.8 * auEx(-t * 4.8)) + l(auRnd()) * 1.4 * auEx(-t * 60); }; }],
  ka: [.09, 1, dt => { const a = auBP(.6, dt), b = auBP(.5, dt), o = auOsc(dt); return t => (a(auRnd(), 950) * 1.2 + b(auRnd(), 2300) * .8 + o(430) * .4) * auEx(-t * 62); }],
  frame: [.6, 2, dt => { const o = [92, 147, 196, 243].map(f => { const s = auOsc(dt); return k => s(f + k); }), l = auLP(1400, dt); return t => { const k = 34 * auEx(-t * 45); return o[0](k) * auEx(-t * 6.5) + o[1](k) * .5 * auEx(-t * 10) + o[2](k) * .3 * auEx(-t * 14) + o[3](k) * .2 * auEx(-t * 19) + l(auRnd()) * .8 * auEx(-t * 70); }; }],
  jing: [.26, 1, dt => { const o = [3170, 4390, 5610, 7230, 8870].map(f => { const s = auOsc(dt); return () => s(f); }), h = auHP(4200, dt); return t => { const a = auEx(-t * 17) * (.55 + .45 * Math.abs(Math.sin(t * 190))); let y = h(auRnd()) * .75; for (const q of o) y += q() * .22; return y * a; }; }],
  conga: [.4, 2, dt => { const o = auOsc(dt), p = auOsc(dt), l = auLP(2400, dt); return t => o(196 + 46 * auEx(-t * 70)) * auEx(-t * 10.5) + p(392) * .22 * auEx(-t * 20) + l(auRnd()) * .7 * auEx(-t * 130); }],
  room: [.42, 1, dt => { const o = auOsc(dt), h = auHP(420, dt), l = auLP(7600, dt), m = auBP(1.1, dt); return t => { const n = auRnd(), g = t < .27 ? .72 + .5 * auEx(-t * 30) : auEx(-(t - .27) * 90); return Math.tanh((o(172 + 120 * auEx(-t * 55)) * 1.5 * auEx(-t * 13) + (l(h(n)) * 1.05 + m(n, 1900) * .5) * g) * 1.25); }; }],
  deep: [.85, 2, dt => { const o = auOsc(dt); return t => Math.tanh(o(47 + 150 * auEx(-t * 48)) * 2.2 * auEx(-t * 4.2)); }],
  pew: [.3, 1, dt => { const o = auOsc(dt), l = auLP(5000, dt); return t => Math.tanh(o(95 + 900 * auEx(-t * 24)) * 1.7) * auEx(-t * 13) + l(auRnd()) * .2 * auEx(-t * 90); }],
  cow: [.24, 1, dt => { let p = 0, q = 0; const b = auBP(.7, dt); return t => { p = (p + 566 * dt) % 1; q = (q + 846 * dt) % 1; return b((p < .5 ? 1 : -1) + (q < .5 ? .8 : -.8), 1150) * (auEx(-t * 60) * .7 + auEx(-t * 15) * .6); }; }],
  page: [.24, 1, dt => { const b = auBP(.55, dt), h = auHP(900, dt); return t => h(b(auRnd(), 1500 + 5200 * Math.min(1, t * 7))) * (t < .09 ? (t / .09) ** 2 : auEx(-(t - .09) * 30)) * (1 + .5 * Math.sin(t * 260)); }],
  type: [.08, 1, dt => { const b = auBP(.5, dt), o = auOsc(dt); return t => (b(auRnd(), 3100) * 1.2 + o(1750) * .3) * (auEx(-t * 210) + (t > .022 ? .55 * auEx(-(t - .022) * 190) : 0)); }],
  glint: [.5, 1, dt => { const o = [3136, 4871, 6980, 9130].map(f => { const s = auOsc(dt); return () => s(f); }); return t => o[0]() * auEx(-t * 11) + o[1]() * .6 * auEx(-t * 15) + o[2]() * .35 * auEx(-t * 24) + o[3]() * .2 * auEx(-t * 38); }],
  drip: [.16, 1, dt => { const o = auOsc(dt); return t => o(520 + 1500 * Math.min(1, t * 9) ** 2) * Math.min(1, t / .003) * auEx(-t * 27); }],
  rail: [.5, 1, dt => { const b = auBP(.25, dt), d = auBP(.12, dt), h = auHP(2600, dt), w = auOsc(dt), v = auOsc(dt); return t => { const n = auRnd(), q = t % .25, k = auEx(-q * 60) + .7 * auEx(-Math.abs(q - .06) * 90); return b(n, 1150) * .75 + d(n, 2650) * .3 + h(n) * .1 + (w(1240) + v(2170) * .5) * .24 * k; }; }],
  plop: [.12, 1, dt => { const o = auOsc(dt), l = auLP(1200, dt); return t => o(210 + 620 * Math.min(1, t * 16)) * Math.min(1, t / .002) * auEx(-t * 38) + l(auRnd()) * .3 * auEx(-t * 150); }],
};

// ---------------------------------------------------------------- wave tables: harmonic amplitude recipes with a gentle top-end roll-off
const auPul = (d, r) => n => 2 / (n * Math.PI) * Math.sin(n * Math.PI * d) * auEx(-n / r), auTab = a => n => a[n - 1] || 0;
const AUW = {
  p50: auPul(.5, 16), p25: auPul(.25, 16), p12: auPul(.125, 14), saw: n => auEx(-n / 20) / n, soft: n => auEx(-n / 6) / n, sine: auTab([1]),
  bass: auTab([1, .62, .5, .34, .24, .16, .1, .07, .05, .03]), tri: n => (n & 1 ? 1 / (n * n) : .12 / n) * auEx(-n / 14), flute: auTab([1, .3, .13, .05, .02]), oca: auTab([1, .06, .16, .02, .04]),
  harp: auTab([1, .5, .3, .2, .1, .07, .04, .02]), choir: auTab([.9, .75, .5, .62, .5, .22, .12, .16, .1, .05]), box: auTab([1, 0, .1, .16, 0, .03]), reed: auTab([.7, .55, .9, .5, .6, .3, .22, .16, .1, .06, .04]),
  sit: n => (.5 + .5 * Math.cos(n * .82)) * auEx(-n / 20) / n ** .42, fair: auTab([.9, .7, .28, .52, .08, .3, .03, .3, 0, .06, 0, .1]), aah: n => auEx(-n / 22) / n ** .7, glh: auTab([1, .03, .09, 0, .025]), odd: n => (n & 1 ? 1 : .05) * auEx(-n / 9) / n ** .72,
  mar: auTab([1, 0, 0, .3, 0, 0, 0, 0, 0, .05]), vibe: auTab([1, .02, 0, .2]), bow: n => (n === 1 ? .7 : 1) * auEx(-n / 13) / n ** .9, pipe: auTab([1, .72, .3, .5, .12, .22, .04, .28, 0, .05, 0, .06, 0, 0, 0, .12]), horn: auTab([1, .8, .55, .34, .2, .1, .06, .03]),
};
// w/w2 waves, dt detune (cents), a attack, d decay, s sustain (0 = struck), r release, v level, f [open×, close×, tau, min Hz] filter sweep, q resonance, vib cents, fm [ratio, index, decay]
// k:2.6 = made for chords (pads) · wow cents of tape wobble · bend [cents, tau] pitch at the attack · trm tremolo depth · puff breath/click noise · drv distortion · fmt [[Hz, q, level]…] vowel formants
const AUI = {
  lead: { w: 'p25', w2: 'p50', dt: 8, a: .006, d: .2, s: .55, r: .05, v: .215, vib: 15 },
  sq: { w: 'p50', a: .004, d: .12, s: .4, r: .04, v: .33, vib: 10 },
  chip: { w: 'p12', a: .002, d: .085, s: 0, v: .38 },
  saw: { w: 'saw', w2: 'saw', dt: 13, a: .009, d: .3, s: .7, r: .07, v: .106, f: [9, 4.2, .2, 900], q: 1.4, vib: 18 },
  brass: { w: 'saw', w2: 'saw', dt: 9, a: .022, d: .2, s: .8, r: .06, v: .106, f: [1.8, 5, .06, 700], q: .8, vib: 12 },
  reed: { w: 'reed', w2: 'p25', dt: 6, a: .02, d: .2, s: .8, r: .06, v: .166, vib: 16 },
  flute: { w: 'flute', w2: 'sine', dt: 5, a: .035, d: .3, s: .82, r: .08, v: .111, vib: 17, puff: .05 },
  oca: { w: 'oca', w2: 'tri', dt: 6, a: .014, d: .16, s: .72, r: .05, v: .107, vib: 13, puff: .04 },
  bell: { w: 'sine', a: .002, d: .42, s: 0, v: .169, fm: [3.01, 1.9, .16] },
  box: { w: 'box', a: .002, d: .3, s: 0, v: .203, fm: [4, .8, .05] },
  ting: { w: 'box', a: .001, d: .12, s: 0, v: .23, fm: [4, 1.1, .04] },
  tack: { w: 'harp', w2: 'p25', dt: 15, a: .003, d: .22, s: 0, v: .207, f: [12, 3, .1, 900], q: .6 },
  pluck: { w: 'p25', a: .003, d: .13, s: 0, v: .33, f: [11, 2, .05, 500], q: 1 },
  harp: { w: 'harp', a: .003, d: .3, s: 0, v: .222 },
  pizz: { w: 'tri', w2: 'harp', dt: 4, a: .003, d: .1, s: 0, v: .198 },
  bass: { w: 'bass', a: .005, d: .22, s: .6, r: .04, v: .207, f: [12, 5, .1, 500], q: .6 },
  synb: { w: 'saw', w2: 'p50', dt: 7, a: .003, d: .14, s: .45, r: .03, v: .162, f: [13, 4, .06, 420], q: 5 },
  sub: { w: 'harp', a: .02, d: .5, s: .75, r: .12, v: .162 },
  pad: { w: 'soft', a: .28, d: .4, s: .85, r: .22, v: .058, dt: 7, k: 2.6 },
  glass: { w: 'flute', a: .35, d: .4, s: .85, r: .3, v: .057, dt: 5, k: 2.6 },
  choir: { w: 'choir', a: .2, d: .4, s: .85, r: .22, v: .079, dt: 8, k: 2.6 },
  strg: { w: 'saw', a: .09, d: .4, s: .85, r: .12, v: .056, dt: 10, k: 2.6 },
  // ---- second campaign: plucked & struck
  sitar: { w: 'sit', w2: 'sit', dt: 6, a: .002, d: .36, s: 0, v: .184, f: [17, 3, .3, 900], q: 2.2, bend: [-70, .025] },
  oud: { w: 'harp', w2: 'sit', dt: 7, a: .002, d: .2, s: 0, v: .2, f: [9, 2, .09, 500], q: 1, bend: [-35, .02] },
  kal: { w: 'mar', a: .001, d: .27, s: 0, v: .24, fm: [5.42, .9, .022], puff: .05 },
  mar: { w: 'mar', a: .002, d: .15, s: 0, v: .3, puff: .04 },
  vibes: { w: 'vibe', a: .002, d: .5, s: 0, v: .224, trm: .3 },
  banj: { w: 'p12', w2: 'sit', dt: 9, a: .001, d: .12, s: 0, v: .345, f: [14, 4, .06, 1400], q: 1.6 },
  stab: { w: 'saw', w2: 'p50', dt: 16, a: .003, d: .11, s: 0, v: .245, f: [11, 2, .09, 500], q: 3 },
  // ---- sung & blown
  tape: { w: 'saw', w2: 'p50', dt: 12, a: .018, d: .3, s: .75, r: .09, v: .12, f: [6, 3.2, .3, 600], q: .8, vib: 10, wow: 24, puff: .03 },
  fair: { w: 'fair', w2: 'oca', dt: 11, a: .012, d: .1, s: .92, r: .035, v: .112, trm: .2, puff: .08 },
  acc: { w: 'reed', w2: 'reed', dt: 17, a: .03, d: .2, s: .88, r: .05, v: .141, f: [7, 6, .2, 1200] },
  clar: { w: 'odd', a: .022, d: .2, s: .85, r: .06, v: .11, vib: 9, puff: .03 },
  whis: { w: 'sine', w2: 'flute', dt: 3, a: .04, d: .2, s: .9, r: .07, v: .088, vib: 26, puff: .09, bend: [-90, .03] },
  ether: { w: 'sine', w2: 'soft', dt: 4, a: .07, d: .3, s: .9, r: .14, v: .088, vib: 34, bend: [-160, .06] },
  glh: { w: 'glh', w2: 'sine', dt: 4, a: .11, d: .5, s: .8, r: .32, v: .103, vib: 7, fm: [2.76, .1, .5], trm: .12 },
  bow: { w: 'bow', w2: 'bow', dt: 8, a: .06, d: .25, s: .85, r: .1, v: .112, f: [7, 5, .2, 900], vib: 20 },
  horn: { w: 'horn', w2: 'soft', dt: 6, a: .04, d: .25, s: .85, r: .1, v: .104, f: [2.5, 5, .09, 500], vib: 9 },
  // ---- low end
  dist: { w: 'saw', w2: 'p50', dt: 8, a: .003, d: .16, s: .6, r: .03, v: .104, f: [13, 4, .08, 380], q: 4, drv: 7 },
  reese: { w: 'saw', w2: 'saw', dt: 26, a: .01, d: .3, s: .85, r: .05, v: .101, f: [5, 3.4, .2, 260], q: 1 },
  upr: { w: 'harp', a: .004, d: .26, s: 0, v: .246, f: [9, 2.5, .07, 300], q: .7, puff: .03 },
  // ---- pads
  aah: { w: 'aah', a: .26, d: .4, s: .85, r: .26, v: .103, dt: 9, k: 2.6, fmt: [[700, 4, 1], [1150, 5, .6], [2700, 6, .35]] },
  ooh: { w: 'aah', a: .32, d: .4, s: .85, r: .3, v: .093, dt: 7, k: 2.6, fmt: [[360, 3.5, 1], [800, 5, .4], [2500, 7, .06]] },
  organ: { w: 'pipe', a: .05, d: .3, s: .95, r: .1, v: .06, dt: 4, k: 2.6 },
  haze: { w: 'saw', a: .5, d: .5, s: .85, r: .5, v: .05, dt: 14, k: 2.6, fmt: [[480, .8, 1], [1500, 1.4, .3]] },
};
// drum letters: [buffer, level, pan, playback rate, choke-free tail]
const AUK = {
  k: ['kick', .62, 0, 1], s: ['snare', .4, .04, 1], g: ['gate', .42, 0, 1], c: ['clap', .4, -.1, 1], h: ['hat', .22, .25, 1], H: ['ohat', .17, .25, 1], q: ['shake', .22, -.3, 1], j: ['sleigh', .2, .3, 1],
  r: ['wood', .2, -.22, 1], R: ['wood', .2, .22, .74], t: ['tom', .42, .25, 1.35], T: ['tom', .46, -.25, .92], a: ['anvil', .2, .3, 1], A: ['anvil', .22, -.3, .67], C: ['crash', .24, .15, 1], m: ['timp', .5, 0, 1], b: ['boom', .34, 0, 1], v: ['snare', .13, .12, 1.5],
  n: ['na', .24, .2, 1], N: ['tin', .26, .16, 1], B: ['ge', .42, -.12, 1], K: ['ka', .3, -.2, 1], f: ['frame', .46, 0, 1], l: ['jing', .16, .3, 1], u: ['conga', .36, .24, 1], U: ['conga', .38, -.2, .75], G: ['room', .42, 0, 1], E: ['deep', .5, 0, 1],
  z: ['pew', .26, .25, 1], Z: ['pew', .28, -.25, .62], i: ['cow', .16, .2, 1], w: ['page', .24, -.2, 1], y: ['type', .22, .22, 1], e: ['glint', .08, .3, 1], D: ['drip', .16, -.3, 1], p: ['plop', .22, .2, 1],
};

// ---------------------------------------------------------------- songs
// Melodies m/c: ABC-style. C-B octave 4, c-b octave 5, ' up, , down · number = length in units of u steps (16ths), / halves · ^ _ = accidentals
//   (this note only) · z rest · . staccato · ! accent · ~ slide in · | bar check. c:'@x---' lets the counter-line find its own guide tones.
// Bass b (one char per step): digit = degree over the chord, - hold, n = step into the next chord. Arp a: digit = chord tone, # = strum.
// Drums d: 'letter pattern …' (X loud, x normal, o ghost). Order o: 'section -dropLayers l:lead u:unison o:octave d: a: b: f(ill) X(crash)'.
// 1-2-5 | 4-3-1-2 is the Ember motif: title, final, win and the fanfares all grow out of it.
const AUD = {
  title: {
    bpm: 84, sh: 2, root: 2, md: 0, i: { m: 'flute', c: 'strg', a: 'harp', b: 'sub', p: 'pad' }, rev: .5, dly: [3, .34, .3], ar: 62, v: { m: 1, c: 0.42, a: 0.75, b: 0.94, p: 0.41, d: 1.42 }, g: 0.65,
    D: { soft: 'q ..o...x...o...x. r ........o.......', full: 'k x.....o.x....... v ....x.......x... q ..x...x...x...xo' },
    S: {
      I: { ch: 'D | Gmaj7/D | D | Asus4 A', m: "z4 a4 | z4 b4 | z4 d'4 | z4 a2 e2", b: '1---------------', a: '0.1.2.3.4.3.2.1.' },
      A: { ch: 'D | Bm7 | Gmaj7 | Asus4 A | D/F# | G | Em7 A | D', m: 'D2 E2 A4 | G F D2 E4 | D2 E2 B4 | A2 G F E4 | D2 E2 A4 | B2 A G d4 | c B G2 A2 E2 | D6 z2', b: '1-------5---8-n-', a: '0.2.3.2.4.3.2.1.', c: '@x-------x-------' },
      B: { ch: 'G | A/G | F#m7 | Bm7 | G | A | Bb C | D', m: "g4 f2 d2 | e3 f/g/ a4 | a4 c'2 a2 | b3 a/f/ d4 | g2 f2 g2 b2 | a2 g2 a2 c'2 | d'4 =c'2 g2 | a6 z2", b: '1-----1-5---8-n-', a: '0.1.2.3.4.3.2.3.', c: '@x---------------' },
      E: { ch: 'Bm7 | F#m7 | G | D/F# | Em7 | D/F# | G | Asus4 A', m: "z2 d'2 c'2 b2 | a4 f4 | z2 b2 a2 g2 | f4 d2 e2 | g4 f2 e2 | a4 d2 f2 | b4 a2 g2 | e4 z4", b: '1-----------5-n-', a: '0.2.4.2.3.2.4.2.', c: '@x-------x-------' },
    },
    o: ['I -bd', 'A -dc l:bell o:12', 'A d:soft u:box', 'B d:soft u:bell f', 'A o:12 u:box d:full X', 'E l:bell d:soft', 'B d:full u:bell X', 'A l:box o:12 -d'],
  },
  map: {
    bpm: 114, gt: .76, sh: -1, root: 5, md: 0, sw: .62, i: { m: 'oca', c: 'pizz', a: 'pluck', b: 'bass', p: 'glass' }, rev: .16, dly: [4, .2, .14], v: { m: 1, c: 0.9, a: 1.23, b: 1.12, p: 0.39, d: 1.14 }, g: 0.56,
    D: { a: 'k x.......x....... s ....o.......o... q ..x...x...x...x. r x..x..o...x.o...', b: 'k x.....x.x....... v ....x.......x..o q ..x...x...x...x. r ..x...x...x...x.', c: 'r x...o...x...o... R ..x...x...x...x. q ....x.......x...' },
    S: {
      A: { ch: 'F | Dm | Gm | C7 | F | D7 | Gm C7 | F', m: 'A c z f e c A2 | d A z d c A F2 | G A B d c B A G | c2 .G .G c2 z2 | A c z f e c A2 | d ^f z a g ^f d2 | g f d B A2 G2 | F2 .A .c f2 z2', b: '1-..5-..8-..5-n-', a: '....#..#....#.#.', c: '@....x-......x-..' },
      A2: { of: 'A', m: "A c z f e c A2 | d A z d f a d2 | b a g f e d c B | c2 .G .G c2 .e .g | a c' z a g f c2 | d ^f z a c' a ^f2 | g a b d' c'2 g2 | f2 .c .A F2 z2" },
      B: { ch: 'Bb | F/A | Gm7 | C | Bb | F/A | G7 | C7', m: 'f3 d B2 d2 | c3 A F2 A2 | B A G A B c d e | c4 z .e .g .e | f3 d B2 d2 | c3 f a2 f2 | g2 f2 =B2 d2 | c2 d e c2 z2', b: '1-1.5-5.8-8.5-n.', a: '..#...#...#...#.', c: '@x-------x---x---' },
      C: { ch: 'Dm | A7 | Dm | D7 | Gm | F | G7 | C7', m: ".d z .d e f2 d2 | .^c z .^c d e2 ^c2 | .d z .f a g2 f2 | ^f2 a ^f d4 | .g z .g a b2 g2 | .a z .f g a2 f2 | =b2 a g f2 d2 | e2 g2 c'2 z2", b: '1...5...1.5.n...', a: '....#.......#...' },
    },
    o: ['A d:a -c', 'A2 d:a', 'B d:b u:box f', 'A d:b u:box X', 'C d:c l:tack u:pizz', 'C d:c l:oca u:pizz f', 'B d:b l:reed X', 'A2 d:b u:box f'],
  },
  vale: {
    bpm: 138, pump: .22, gt: .78, sh: 1, root: 7, md: 0, i: { m: 'lead', c: 'flute', a: 'pluck', b: 'bass', p: 'glass' }, rev: .15, dly: [3, .26, .16], v: { m: 1, c: 0.54, a: 1.01, b: 1.21, p: 0.46, d: 1.12 }, g: 0.50,
    D: { a: 'k x.....x.x....... s ....x.......x..o h x.o.x.o.x.o.x.o.', b: 'k x..x..x...x.x... s ....x..o....x..o h x.x.x.x.x.x.x.x. H ..............x. q ..x...x...x...x.', c: 'k x.........x..... r ....x..x....x.o. q ..x...x...x...x.', d: 'k x...x...x...x... c ....x.......x... h ..x...x...x...x. q x.xxx.xxx.xxx.xx' },
    S: {
      A: { ch: 'G | C | G | D | Em | C | Am D | G', m: 'G A B d z e d2 | e d c A z G A2 | B d g b z a g2 | a f d e f2 .d .d | g2 f e z B e2 | e f g a z g e2 | c e a g f e d f | g2 .d .B G2 z2', b: '1-.1..5-8-.5..n-', a: '..#...#..#..#.#.', c: '@x-----x-----x---' },
      A2: { of: 'A', m: "G A B d z e d2 | e d c A z G A2 | B d g b z a g2 | a f d e f2 .d .d | g2 f e z B e2 | e f g a z b c'2 | b a g e f g a f | g2 .b .d' g2 z2" },
      B: { ch: 'C | D | Bm | Em | C | D | F | D7', m: "e3 g e2 c2 | f3 a f2 d2 | d2 f2 b2 a f | g4 z e f g | a2 g e c2 e2 | f2 a2 d'2 c' a | =f2 a2 c'2 a2 | d' c' a f d2 z2", b: '1-5-8-5-1-5-8-n-', a: '0.1.2.3.4.3.2.1.', c: '@x-------x-------' },
      C: { ch: 'Em | Bm | C | G | Am | Em | C | D', m: "b4 g2 e2 | f4 d2 B2 | e4 c2 e2 | d6 z2 | c' b a g a2 e2 | b a g f g2 e2 | a g e c e2 g2 | a4 z d e f", b: '1-------5---8-n-', a: '0.2.4.2.0.2.4.2.', c: '@x---x---x---x---' },
      D: { ch: 'G | F | C | G | G | F | C | D7', m: '.g z .g a z g d2 | .f z =f g z =f c2 | e d c e z g2 e | d4 z .B .d .g | b2 .a .g z a g2 | a2 .g .=f z g c2 | e f g a z g e g | f2 a2 d2 z2', b: '1.1.5.1.8.1.5.n.', a: '#..#..#...#.#...', c: '@..x---..x---..x-' },
    },
    o: ['A d:a -c', 'A2 d:a f', 'B d:b X', 'A d:b u:box X', 'C d:c l:flute -a', 'D d:d f', 'A2 d:b l:flute u:chip X', 'B d:d u:box f', 'C d:c l:box u:flute', 'D d:b l:reed X f'],
  },
  cave: {
    bpm: 98, sh: 1, root: 4, md: 1, i: { m: 'bell', c: 'glass', a: 'box', b: 'sub', p: 'pad' }, rev: .55, dly: [3, .46, .5], ar: 71, uw: 1500, v: { m: 1, c: 0.56, a: 0.54, b: 1.19, p: 0.44, d: 0.9 }, g: 0.56,
    D: { a: 'r ......o......... R ............o...', b: 'k x.....x...x..... T ............x.o. r ....x..x....x... q ..o...o...o...o.', c: 'k x..x..x...x..x.. v ....x.......x... h ..x.o.x...x.o.x. r ...x......x..o..' },
    S: {
      A: { ch: 'Em | Em9 | C | Am6 | Em | Bm | C | B7', m: 'B4 z2 e f | g3 f e2 B2 | c4 z2 g e | f6 z2 | B4 z2 e f | a3 g f2 d2 | e3 d c2 G2 | ^d6 z2', b: '1---------------', a: '0...2.1.3...2...', c: '@x---------------' },
      B: { ch: 'G | D/F# | F | Em | Am | Em/G | F#7 | B7', m: "d2 g2 b4 | a3 g f4 | a2 =f2 c'4 | b3 a g4 | e2 a2 c'3 b | b2 g2 e4 | e2 ^c2 ^a3 b | b4 a2 f2", b: '1-----1-----5-n-', a: '0.1.2.3.2.1.2.1.', c: '@x-------x-------' },
      C: { ch: 'Em | G | A | C | Em | G | A | Bsus4 B7', m: "e2 B e z g a g | d4 z B d g | ^c2 A ^c z e ^c A | c4 z B A G | e2 B e z g a g | d'4 b g d2 | a2 e a z ^c' b a | b6 z2", b: '1..1..8...1..5n-', a: '0.2.1.3.2.1.3.2.', c: '@....x---....x---' },
    },
    o: ['A -b', 'A d:a u:glass', 'B d:b', 'C d:c l:harp u:bell', 'C d:c u:box X f', 'A d:b', 'B d:c u:glass X', 'A d:a l:box o:12'],
  },
  sky: {
    bpm: 114, bar: 12, sh: 0, root: 5, md: 0, i: { m: 'flute', c: 'strg', a: 'harp', b: 'bass', p: 'pad' }, rev: .34, dly: [4, .32, .26], ar: 65, v: { m: 1, c: 0.63, a: 0.75, b: 1.44, p: 0.56, d: 1.25 }, g: 0.49,
    D: { a: 'q x...o.x...o. r ......o.....', b: 'k x.....o..... s ......x..... h x.o.x.x.o.x. q ..x...x...x.', c: 'k x.....x...x. s ......x....o h x.x.x.x.x.x. H ..........x.' },
    S: {
      A: { ch: 'F | G/F | F | G/F | Am | G | F | G', m: "c2 f ~a3 | b3 g2 d | ~c'3 b2 a | b5 z | c'2 b a2 e | g2 a b3 | a2 g f2 c | d5 z", b: '1---5-8---5-', a: '0.1.2.3.2.1.', c: '@x-----------' },
      A2: { of: 'A', ch: 'F | G/F | F | G/F | Dm7 | Em7 | G | F', m: "c2 f ~a3 | b3 g2 d | ~c'3 b2 a | b5 z | f2 a ~d'3 | e'2 d' b3 | a2 g a2 b | c'5 z" },
      B: { ch: 'Am | Em | F | C | Dm | Am | Bb | G', m: "a2 e c2 e | g2 e B2 e | f2 c A2 c | e3 g3 | a2 f d2 f | e2 a c'2 a | d'2 _b f2 _b | d'3 b2 g", b: '1-1.5.8-8.n.', a: '0.2.1.3.2.4.', c: '@x-----x-----' },
      C: { ch: 'F | Eb/F | F | Eb/F | Db | Eb | F | G', m: "a6 | _b3 g3 | c'6 | _e'3 _b3 | _a3 f3 | g3 _b3 | a3 c'3 | b3 d'3", b: '1-----------', a: '0.1.2.3.4.5.', c: '@x-----------' },
    },
    o: ['A d:a -c', 'A2 d:b u:box', 'B d:b X', 'A2 d:c l:lead X f', 'C d:a l:bell u:flute -c', 'A d:a l:box u:flute', 'A2 d:c u:lead X', 'B d:c l:lead u:box f'],
  },
  forge: {
    bpm: 126, pump: .35, gt: .86, sh: 0, root: 4, md: 1, i: { m: 'brass', c: 'saw', a: 'chip', b: 'synb', p: 'strg' }, rev: .16, dly: [3, .28, .14], ar: 64, v: { m: 1, c: 0.42, a: 0.79, b: 1.1, p: 0.36, d: 0.93 }, g: 0.56,
    D: { a: 'k x...x...x...x.x. s ....x.......x... a ....x..x......x. A x.........x..... h ..x...x...x...x.', b: 'k x..x..x.x..x..x. s ....x.......x..o a ..x...x...x..x.. A x.......x....... H ..x...x...x...x. T ..............xx', c: 'k x.......x....... a x..x..x.x..x..x. A ....x.......x... T ......x.......x. b x...............' },
    S: {
      R: { ch: 'Em | Em | Em | F', m: 'z8 | z8 | z8 | z8', b: '1.11.1.21.1.3.21', a: '................' },
      A: { ch: 'Em | Em | F | Em | Em | Em | F | F Em', m: 'E2 z E G2 F E | ~B4 z A G F | A3 G F2 ~c2 | B6 z2 | E2 z E G2 F E | ~e4 z d c B | c3 B A2 F2 | G A F2 E4', b: '1.11.1.21.1.3.21', a: '0..1..2...0..1..', c: '@x-------x-------' },
      B: { ch: 'Am | Em | F | G | Am | Em | F | E', m: 'e3 c A2 c2 | B3 G E2 G2 | A3 c f2 e c | d6 z2 | e3 c A2 c2 | B3 e g2 e2 | f3 e c2 A2 | ^G2 B2 e2 z2', b: '1.1.8.1.1.8.5.n.', a: '0.1.2.1.3.1.2.1.', c: '@x-----------x---' },
      C: { ch: 'Em | F | Em | Dm | Em | F | G | F E', m: '.E .E z .E z .E .F z | .F .F z .F z .A .G z | .E .E z .E z .G .B z | d3 c A2 F2 | .E .E z .E z .E .F z | .F .A z .c z .f .e z | .d .d z .B z .d .g z | f2 c2 ^G2 B2', b: '1.1..1.1..1.1.8.', a: '3210321032103210' },
    },
    o: ['R d:c -a', 'A d:a -c', 'B d:a', 'A d:b u:saw X', 'C d:c', 'C d:b l:lead u:brass f', 'B d:b u:lead X', 'A d:b l:saw f'], lo: 1,
  },
  reef: {
    bpm: 102, bar: 12, sh: 2, root: 2, md: 0, i: { m: 'flute', c: 'glass', a: 'harp', b: 'sub', p: 'choir' }, rev: .5, dly: [6, .4, .34], ar: 66, uw: 3000, v: { m: 1, c: 0.72, a: 0.84, b: 1.22, p: 0.46, d: 0.89 }, g: 0.53,
    D: { a: 'q ....o.......', b: 'k x.........o. q ....x...x... r ........o.o.', c: 'k x.......o... v ....o...x... q ..o.x.o.x.o. H ........o...' },
    S: {
      A: { ch: 'Dmaj7 | Gmaj7 | Dmaj7 | Gmaj7 | Bm7 | F#m7 | Gmaj7 | Asus4 A', m: "a4 f2 | g f d4 | a4 ~c'2 | b6 | ~d'4 b2 | a2 e2 c2 | d3 e f2 | e6", b: '1-------5---', a: '0.1.2.3.4.3.', c: '@x-----------' },
      A2: { of: 'A', ch: 'Dmaj7 | Gmaj7 | Dmaj7 | Gmaj7 | Bm7 | F#m7 | Em7 A | Dmaj7', m: "a4 f2 | g f d4 | a4 ~c'2 | b5 z | ~d'4 c'2 | c'2 b2 a2 | g3 f e2 | d6" },
      B: { ch: 'Bbmaj7 | C | Am7 | D7 | Gm7 | C | Fmaj7 | A7', m: "=f2 a2 d'2 | =c'4 g2 | g2 e2 =c2 | f4 a2 | _b3 a g2 | =c'2 _b2 g2 | a4 e2 | g3 f e2", b: '1---5---8-n-', a: '0.2.1.3.2.4.', c: '@x-------x---' },
      C: { ch: 'G | D/F# | Em7 | D | G | D/F# | Em7 | A', m: "z2 b2 d'2 | f'4 d'2 | z2 b2 e'2 | d'5 z | z2 g2 b2 | a4 f2 | e2 g2 b2 | a6", b: '1-----------', a: '0.1.2.1.2.3.', c: '@x-----------' },
    },
    o: ['A d:a', 'A2 d:b u:box', 'B d:b l:reed', 'A d:c l:bell u:flute', 'C d:a l:box', 'A2 d:c X', 'B d:c l:flute u:bell', 'C d:b l:flute u:box'],
  },
  clock: {
    bpm: 132, gt: .74, sh: -2, root: 7, md: 1, sw: .64, i: { m: 'tack', c: 'reed', a: 'pluck', b: 'bass', p: 'glass' }, rev: .24, dly: [6, .24, .16], ar: 58, v: { m: 1, c: 0.54, a: 1.6, b: 1.44, p: 0.41, d: 0.97 }, g: 0.56,
    D: { a: 'r x.......x....... R ....x.......x...', b: 'r x.......x....... R ....x.......x... k x.......x....... v ....x.o.....x.o. q ..x...x...x...x.', c: 'r x...x...x...x... R ..x...x...x...x. k x.....x.x....... s ....o..x....x..o' },
    S: {
      A: { ch: 'Gm | D7 | Gm | D7 | Gm | Cm | D7 | Gm', m: "d ^c d g z d B G | A ^G A d z c A ^F | B A B g z f d B | ^f2 a2 d2 z2 | d ^c d g z d B G | e d e g z c' g e | ^f a c' a ^f d c A | B2 .d .^f g2 z2", b: '1-......5-......', a: '....#.......#...', c: '@x---------------' },
      A2: { of: 'A', m: "d ^c d g z d B G | A ^G A d z c A ^F | B d g b z a g d | ^f a d' a ^f2 z2 | b a b g z d B G | c' =b c' g z e c g | a ^g a ^f z d c A | G2 .B .d g2 z2" },
      B: { ch: 'Eb | Bb/D | F7 | Bb | Eb | Edim | Bb/F D7 | Gm D7', m: "g3 e B2 e2 | f3 d B2 d2 | e d c A F2 A2 | B4 z .d .f .^f | g3 e B2 e2 | b3 g _d2 =e2 | f2 d2 ^f2 a2 | g2 ^f2 d2 z2", b: '1-..5-..8-..5-n.', a: '....#.......#.#.', c: '@x-------x-------' },
      C: { ch: 'Gm | Gm/F# | Gm/F | Gm/E | Eb | D | Eb | D7', m: "g4 d4 | ^f4 d4 | =f4 d4 | =e4 d4 | e2 g2 b2 g2 | d2 ^f2 a2 ^f2 | e2 g2 b2 d'2 | c'2 a2 ^f2 d2", b: '1-------1-------', a: '0...1...2...1...' },
    },
    o: ['A d:a -cp', 'A2 d:b', 'B d:b l:reed', 'A d:c u:box f', 'C d:a l:box', 'C d:c l:reed u:box', 'B d:c l:tack u:tack', 'A2 d:c u:reed X f'],
  },
  frost: {
    bpm: 148, pump: .22, gt: .88, sh: 3, root: 9, md: 0, i: { m: 'box', c: 'flute', a: 'pluck', b: 'bass', p: 'glass' }, rev: .32, dly: [3, .36, .28], ar: 64, v: { m: 1, c: 0.69, a: 1.02, b: 1.61, p: 0.48, d: 1.21 }, g: 0.44,
    D: { a: 'j x.o.x.o.x.o.x.o. k x.......x.......', b: 'j X.o.x.o.X.o.x.o. k x.....x.x....... v ....x.......x..o', c: 'j X.x.X.x.X.x.X.x. k x...x...x...x... s ....x.......x... h ..x...x...x...x.', d: 'j x...x...x...x... R ..o...o...o...o.' },
    S: {
      A: { ch: 'A | E/G# | F#m | C#m | D | A/C# | Bm7 | E', m: "e a e b c' b a e | e g e a b a g e | c f c a b a f c | g4 e2 z2 | d f d a b a f d | c e c a b a e c | b3 a f2 d2 | e2 .g .b e'2 z2", b: '1-.1..8-1-.5..n-', a: '..#...#...#...#.', c: '@x-------x-------' },
      A2: { of: 'A', m: "e a e b c' b a e | e g e a b a g e | c f c a b a f c | g2 c'2 e'2 c'2 | d' a d' b a f d f | c' a e a c' b a e | b c' d' b a2 f2 | g2 .b .e' b2 z2" },
      B: { ch: 'F#m | D | A | E | F#m | D | Bm | E', m: "c'4 b2 a2 | f4 z a b a | e4 c2 e2 | b4 g2 e2 | c'4 b2 a2 | d'4 c' b a2 | b2 d'2 c'2 b2 | b2 g2 e2 z2", b: '1.1.8.1.5.1.8.n.', a: '0.2.1.2.3.2.1.2.', c: '@x---------------' },
      C: { ch: 'C | G | D | A | F | C | G | E', m: "=g4 e2 =c2 | d4 z B d =g | f4 d2 f2 | a4 e4 | a2 =f2 a2 =c'2 | =c'2 b =g e4 | b2 =g2 b2 d'2 | e'4 b2 z2", b: '1-------8---5-n-', a: '0.1.2.3.4.3.2.1.', c: '@x-------x-------' },
    },
    o: ['A d:a -c', 'A2 d:b f', 'B d:b l:lead X', 'A d:c u:lead X', 'C d:d l:flute u:box', 'C d:b l:lead u:box f', 'A2 d:c u:chip X', 'B d:c l:flute u:lead f'],
  },
  void: {
    bpm: 118, pump: .55, sh: -3, root: 0, md: 1, i: { m: 'saw', c: 'choir', a: 'chip', b: 'synb', p: 'pad' }, rev: .28, dly: [3, .4, .26], ar: 60, v: { m: 1, c: 0.6, a: 1.19, b: 1.13, p: 0.47, d: 0.68 }, g: 0.48,
    D: { a: 'k x...x...x...x... h ..x...x...x...x.', b: 'k x...x...x...x... g ....x.......x... h ..x.o.x.o.x.o.x.', c: 'k x...x...x...x..x g ....x.......x... H ..x...x...x...x. h x.xxx.xxx.xxx.xx', d: 'k x.........x..... T ......x......... b x...............' },
    S: {
      I: { ch: 'Cm | Cm | Ab | G', m: 'z8 | z8 | z8 | z8', b: '1111111111118111', a: '0.1.2.0.1.2.0.1.' },
      A: { ch: 'Cm | Cm | Ab | Ab | Fm | Fm | G | G7', m: "c3 d e2 c2 | ~g6 f e | ~a3 g e2 c2 | e6 z2 | f3 g a2 f2 | ~c'6 b a | g3 a g2 f2 | d2 g2 =b2 z2", b: '1181118111811181', a: '0.1.2.0.1.2.3.2.', c: '@x---------------' },
      B: { ch: 'Ab | Bb | Cm | Eb | Ab | Bb | G/B | Cm', m: "~c'3 b a2 e2 | b3 a f2 d2 | g3 f e2 c2 | B2 e2 ~g4 | ~c'3 b a2 c'2 | ~d'3 c' b2 f2 | =b2 g2 d2 g2 | c'6 z2", b: '1.181.181.181.18', a: '0123210301232103', c: '@x-------x-------' },
      C: { ch: 'Cm | Db | Cm | Db | Fm | Db | Ab | G', m: 'C4 z G F E | _D4 z A G F | C4 z c B G | A2 F2 _D2 F2 | F2 A2 c2 f2 | _d4 c B A2 | c4 B A E2 | D2 G2 =B2 d2', b: '1-------------n-', a: '0.2.4.2.0.2.4.2.', c: '@x-------x-------' },
    },
    o: ['I d:a -p', 'A d:a -c', 'A d:b u:lead X', 'B d:c X f', 'C d:d l:choir u:bell', 'C d:a l:lead u:choir f', 'A d:c l:lead u:saw X', 'B d:c u:lead X f'], lo: 1,
  },
  boss: {
    bpm: 168, pump: .3, gt: .84, sh: 1, root: 4, md: 1, i: { m: 'saw', c: 'brass', a: 'chip', b: 'synb', p: 'strg' }, rev: .16, dly: [3, .24, .12], ar: 64, v: { m: 1, c: 0.56, a: 0.82, b: 1.08, p: 0.37, d: 0.85 }, g: 0.54,
    D: { a: 'k x..x..x.x..x..x. s ....x.......x..o h x.x.x.x.x.x.x.x.', b: 'k x.xx..x.x.xx..x. s ....x.......x..x H ..x...x...x...x. h x...x...x...x...', c: 'T x..x..x...x..x.. t ......x......xxx k x.......x....... m x...............', d: 'k x...x...x...x... s ....x..x....x.xx h xxxxxxxxxxxxxxxx' },
    S: {
      I: { ch: 'Em | Em F', m: '!e2 z !e z !e z2 | !e2 z !e z =f2 z', b: '1..1..1.1..1..1.', a: '................', p: 0 },
      A: { ch: 'Em | Em | C | D | Em | Em | F | B7', m: 'e2 .B .B e f g e | a2 g f e2 B2 | c2 .G .G c d e c | f2 e d A2 d2 | e2 .B .B e f g e | b2 a g f2 e2 | a2 =f2 c2 =f2 | f2 ^d2 B2 z2', b: '1.111.111.118.5.', a: '#..#..#..#..#.#.', c: '@x-----x-----x---' },
      B: { ch: 'Am | Em | Am | Em | C | D | Eb | B7', m: "a3 g/a/ c'2 a2 | g3 f/g/ b2 g2 | e a c' b a g a c' | b4 g2 e2 | g3 f/g/ e2 c2 | a3 g/a/ f2 d2 | _b2 g2 _e2 g2 | f a b ^d' b a f ^d", b: '1.8.1.8.1.8.5.8.', a: '0.1.2.3.2.1.2.1.', c: '@x-------x-------' },
      C: { ch: 'Em | F | Em | F | G | Ab | A | B7', m: "B4 e4 | c4 =f4 | B4 g4 | a4 =f4 | b4 g4 | _a4 =c'4 | ^c'4 a4 | b2 a2 f2 ^d2", b: '1..1..1...1..1..', a: '0.1.0.2.0.1.0.2.', c: '@x---------------' },
    },
    o: ['I d:c', 'A d:a -c', 'A d:b u:lead X', 'B d:a u:brass X f', 'C d:c l:brass', 'A d:d l:lead u:saw X', 'B d:b l:lead u:saw f', 'C d:d u:lead X f'], lo: 1,
  },
  final: {
    bpm: 152, pump: .25, sh: -1, root: 2, md: 1, i: { m: 'brass', c: 'strg', a: 'pluck', b: 'synb', p: 'choir' }, rev: .3, dly: [3, .28, .16], ar: 62, v: { m: 1, c: 0.52, a: 0.85, b: 1.12, p: 0.46, d: 1.13 }, g: 0.54,
    D: { a: 'm x.......x.....x. s x.oox.oox.ooxxoo b x...............', b: 'k x..x..x.x..x..x. s ....x.......x..o h x.x.x.x.x.x.x.x. m x...............', c: 'k x...x...x...x... s ....x..o....x.xo H ..x...x...x...x. m x.......x.......', d: 'q ..o...x...o...x. m x...............' },
    S: {
      I: { ch: 'Dm | Dm | Bb | A', m: 'z8 | z4 z2 D E | F6 E D | ^C4 E4', b: '1...1...1...1.n.', a: '0.0.1.0.2.0.1.0.' },
      A: { ch: 'Dm | C | Bb | A7 | Dm | Gm | Bb A | Dm', m: "d2 e2 ~a4 | g f d2 e4 | d2 f2 ~b4 | a2 g f e4 | d2 e2 ~a4 | b a g2 ~d'4 | d' c' b2 a2 ^c'2 | d'6 z2", b: '1.111.111.118.5.', a: '0.1.2.1.3.1.2.1.', c: '@x-------x-------' },
      B: { ch: 'F | C | Gm | Dm | Bb | F | Eb | A7', m: "a3 g f2 c2 | g3 f e2 c2 | b3 a g2 d2 | a4 f2 d2 | f2 b2 d'2 b2 | c'3 b a2 f2 | g2 _e2 b2 g2 | a2 ^c2 e2 a2", b: '1.8.1.8.1.8.5.n.', a: '0123210301232103', c: '@x-------x-------' },
      Q: { ch: 'Bb | F/A | Gm7 | Dm | Bb | C | Dm | A', m: "d4 c2 A2 | c3 d/e/ f4 | g4 b2 g2 | a3 g/f/ d4 | f2 e2 f2 a2 | g2 f2 g2 b2 | a4 d'4 | ^c'4 a2 z2", b: '1---------------', a: '0.2.4.2.3.2.4.2.', c: '@x---------------' },
      M: { ch: 'D | A/C# | Bm | G | D/F# | G | Em A | D', m: "d2 e2 a4 | g ^f d2 e4 | d2 ^f2 =b4 | a2 g ^f g4 | ^f2 a2 d'4 | =b a g2 d'4 | =b2 g2 a2 ^c'2 | d'6 z2", b: '1.1.5.1.8.1.5.n.', a: '0123432101234321', c: '@x-------x-------' },
    },
    o: ['I d:a -p', 'A d:b -c', 'A d:c u:saw X', 'B d:b l:saw u:flute f', 'Q d:d l:box u:flute', 'M d:c u:lead X f', 'B d:c l:lead u:brass X', 'I d:a', 'A d:c l:saw u:brass X f', 'M d:c l:lead u:brass X'], lo: 1,
  },
  win: {
    bpm: 116, sh: 2, root: 2, md: 0, i: { m: 'flute', c: 'glass', a: 'pluck', b: 'bass', p: 'pad' }, rev: .3, dly: [3, .3, .22], ar: 62, v: { m: 1, c: 0.65, a: 1.37, b: 1.36, p: 0.51, d: 1.18 }, g: 0.48,
    D: { f: 'k x...x...x....... s ....x..xx....... C x.......x.......', a: 'k x.......x.x..... v ....x.......x... q ..x...x...x...x.', b: 'k x.......x....... r ....o..o....o... q ..x...x...x...x.' },
    S: {
      F: { ch: 'D | Bb C | D | D', m: "d e a3 .a .a .a | _b3 a =c'3 _b | d'8 | z8", b: '1-..1-..1-1-1-n-', a: '0123432101234321' },
      A: { ch: 'Gmaj7 | A/G | F#m7 | Bm7 | Em7 | A | D | D', m: "b3 a f2 d2 | c'3 b a2 e2 | a3 e f2 c2 | d4 z2 d e | g3 f e2 B2 | e3 f g2 e2 | f3 e d2 A2 | d6 z2", b: '1-----5-8---5-n-', a: '..#...#...#...#.', c: '@x---------------' },
      A2: { of: 'A', m: "b3 a f2 d2 | c'3 b a2 e2 | a3 b c'4 | d'4 b4 | b2 a2 g2 e2 | a2 g2 e2 c2 | d2 e2 a4 | f6 z2" },
      B: { ch: 'Bm7 | A | G | D/F# | Em7 | F#m7 | G | A', m: 'd2 f2 b2 a2 | e4 c2 e2 | d2 g2 b2 a2 | f4 d4 | g2 f2 e2 g2 | a2 e2 c2 e2 | d2 e2 g2 b2 | a6 z2', b: '1-------5---8-n-', a: '0.1.2.3.4.3.2.1.', c: '@x-------x-------' },
    },
    o: ['F d:f l:brass u:lead -p', 'A d:b l:box', 'A2 d:a u:box', 'B d:b l:harp u:flute', 'A2 d:a l:oca u:box'], lo: 1,
  },
};

// every guardian fights to its own arrangement of the battle theme (Slagmaw keeps the original, the King has 'final'):
// world → [key shift, tempo, lead, counter, arpeggio, bass, pads, second lead, doubling voice, level, order of the parts + their drums, swing]
for (const [w, tr, bpm, m, c, a, b, p, l, u, g, o, sw] of [
  [1, -2, 150, 'reed', 'pizz', 'pluck', 'bass', 'strg', 'oca', 'flute', .57, 'Aa Bb Ca Bd Ab Cd'], [2, 3, 144, 'lead', 'glass', 'box', 'bass', 'glass', 'bell', 'box', .57, 'Cc Ab Ba Cd Ab Bb'],
  [3, 1, 174, 'flute', 'strg', 'harp', 'bass', 'strg', 'lead', 'oca', .54, 'Ba Ab Bd Cb Aa Bb'], [5, -4, 140, 'oca', 'choir', 'harp', 'sub', 'choir', 'flute', 'bell', .57, 'Cc Ba Ab Cc Bb Aa'],
  [6, 2, 156, 'tack', 'reed', 'pluck', 'bass', 'glass', 'reed', 'box', .54, 'Aa Cb Bb Ad Cc Bb', .6], [7, -1, 180, 'lead', 'flute', 'box', 'synb', 'glass', 'saw', 'flute', .54, 'Bd Aa Cb Bd Ab Ca'],
]) AUD['boss' + w] = { ...AUD.boss, tr, bpm, sw, g, root: (AUD.boss.root + tr + 12) % 12, i: { m, c, a, b, p }, o: ['I d:c', ...o.split(' ').map((q, k) => `${q[0]} d:${q[1]}${k % 3 === 2 ? ' l:' + l : ''}${k ? ' u:' + u : ' -c'}${k % 2 ? ' f' : ' X'}`)] };

// ---------------------------------------------------------------- notation → events
const auPC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const auSig = S => { const s = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 }, sh = S.sh; for (let i = 0; i < Math.abs(sh); i++) s[(sh > 0 ? 'FCGDAEB' : 'BEADGCF')[i]] = Math.sign(sh); return Object.assign(s, S.sig); };
const auScale = S => { const s = auSig(S); return Object.keys(auPC).map(k => (auPC[k] + s[k] + (S.tr || 0) + 24) % 12).sort((a, b) => a - b); };
// → [[step, midi, len, flags(1 staccato 2 accent 4 slide)], …]; bad: list of bars that don't add up (tests read it)
function auParse(str, S, bad) {
  const sig = auSig(S), u = S.u || 2, bar = S.bar || 16, out = []; let p = 0, b = 0;
  for (const m of str.matchAll(/\||([.!~]*)([_=^]?)([A-Ga-gz])([',]*)(\d*)(\/?)/g)) {
    if (m[0] === '|') { b++; if (p !== b * bar && bad) bad.push(`bar ${b} ends at ${p}/${b * bar}`); p = b * bar; continue; }
    const len = (+m[5] || 1) * (m[6] ? .5 : 1) * u, L = m[3].toUpperCase();
    if (L !== 'Z') out.push([p, 60 + (S.tr || 0) + auPC[L] + (m[3] === L ? 0 : 12) + (m[2] ? { _: -1, '=': 0, '^': 1 }[m[2]] : sig[L]) + [...m[4]].reduce((a, c) => a + (c === ',' ? -12 : 12), 0), len, (m[1].includes('.') ? 1 : 0) | (m[1].includes('!') ? 2 : 0) | (m[1].includes('~') ? 4 : 0)]);
    p += len;
  }
  if (bad && p !== (b + 1) * bar) bad.push(`bar ${b + 1} ends at ${p}/${(b + 1) * bar}`);
  return out;
}
const AUQ = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m6: [0, 3, 7, 9], m9: [0, 3, 7, 14], dim: [0, 3, 6, 9], sus4: [0, 5, 7], sus2: [0, 2, 7], 6: [0, 4, 7, 9], 5: [0, 7], add9: [0, 4, 7, 14], 9: [0, 4, 10, 14], maj9: [0, 4, 11, 14], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], mM7: [0, 3, 7, 11], '7sus4': [0, 5, 7, 10], '7b9': [0, 4, 10, 13] };
function auChord(s, tr = 0) {
  const m = s.match(/^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/), acc = c => c === '#' ? 1 : c === 'b' ? 11 : 0, r = (auPC[m[1]] + acc(m[2]) + tr + 12) % 12, iv = AUQ[m[3]] || AUQ[''];
  return { r, iv, bs: m[4] ? (auPC[m[4]] + acc(m[5]) + tr + 12) % 12 : r, pcs: iv.map(i => (r + i) % 12), s };
}
const auRange = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;                       // lowest note ≥ lo with this pitch class
const auTone = (C, n, lo) => { const t = C.tn[lo] || (C.tn[lo] = C.pcs.map(p => auRange(p, lo)).sort((a, b) => a - b)); return t[n % t.length] + 12 * Math.floor(n / t.length); };
function auPat(str) { const o = {}, q = str.trim().split(/\s+/); for (let i = 0; i < q.length; i += 2) o[q[i]] = q[i + 1]; return o; }
// One order entry → { n: steps, ev[step] = [channel, midi, len, velocity, flags, …], ch[step] = chord }. ch 'd' events: midi = letter
function* auCompG(S, k) {
  const tk = S.o[k].split(' '), get = p => { const q = tk.slice(1).find(x => x.startsWith(p)); return q ? q.slice(p.length) : null; }, drop = tk.slice(1).filter(x => x[0] === '-').join('');
  let X = S.S[tk[0]]; if (X.of) X = { ...S.S[X.of], ...X }; if (get('k:')) S = { ...S, tr: (S.tr || 0) + +get('k:') };
  const bar = S.bar || 16, bars = X.ch.split('|'), n = bars.length * bar, ev = Array.from({ length: n }, () => []), ch = [], sc = auScale(S), on = c => !drop.includes(c), put = (s, ...e) => { if (s < n) ev[s].push(...e); };
  bars.forEach((b, i) => { const q = b.trim().split(/\s+/).map(s => { const c = auChord(s, S.tr); c.tn = {}; return c; }); for (let j = 0; j < bar; j++) ch[i * bar + j] = q[Math.floor(j * q.length / bar)]; });
  const E = { n, ev, ch, l: get('l:') || S.i.m, u: get('u:'), i: { c: get('C:') || S.i.c, a: get('A:') || S.i.a, b: get('B:') || S.i.b, p: get('P:') || S.i.p }, bars: bars.length }; yield;
  const mel = [];                                                                       // sounding melody pitch per step
  // melody (+ unison double, + the chord-aware harmony used by the combo layer)
  if (on('m')) { const o = +(get('o:') || 0); for (const [s, m, len, fl] of auParse(X.m, S)) {
    for (let i = 0; i < len; i++) mel[s + i] = m + o; const v = (s % bar === 0 ? 1 : s % 4 ? .84 : .93) * (fl & 2 ? 1.15 : 1), L = fl & 1 ? len * .5 : len * (len > 2 ? .95 : S.gt || .94), mm = m + o; put(s, 'm', mm, L, v, fl); if (E.u) put(s, 'u', mm + (mm > 84 ? 0 : 12), L, v, fl);
    let h = mm - 3; while (!ch[s].pcs.includes((h + 120) % 12)) h--; if (len >= 2) put(s, 'x', h, L, v, fl);
  } } yield;
  // counter-line: explicit ABC, or '@' rhythm that walks through guide tones with the smallest motion
  if (on('c') && X.c) {
    if (X.c[0] === '@') { const pt = X.c.slice(1); let prev = S.cr || 65, alt = 0; for (let s = 0; s < n; s++) if (pt[s % pt.length] === 'x') { let len = 1; while (s + len < n && pt[(s + len) % pt.length] === '-') len++;
      let best = 0, bd = 99; for (let m = 57; m <= 74; m++) if (ch[s].pcs.includes(m % 12)) {
        let d = Math.abs(m - prev) + (m === prev ? 2.6 : 0) + (m % 12 === ch[s].r ? 1.2 : 0) + (alt ? m < prev : m > prev) * 1.1; for (let i = 0; i < len; i += 2) { const q = Math.abs((mel[s + i] || 0) - m); if (q === 1 || q === 13 || q === 0) d += 3 * Math.min(1, 4 / len) + .8; }
        if (d < bd) { bd = d; best = m; } }
      put(s, 'c', best, len * .96, .85, 0); if (best !== prev) alt = best > prev ? 1 : 0; if (best > 71) alt = 0; if (best < 60) alt = 1; prev = best; if (s % 32 > 27) yield; } }
    else for (const [s, m, len, fl] of auParse(X.c, S)) put(s, 'c', m, len * .94, .85, fl);
  }
  yield;
  // bass: chord degrees 1 3 5 8, scale steps 2 4 6 7, n = approach the next root
  const bp = get('b:') ? S.B[get('b:')] : X.b; if (on('b') && bp) for (let s = 0; s < n; s++) {
    const c = bp[s % bp.length]; if (c === '-' || c === '.') continue; let len = 1; while (s + len < n && bp[(s + len) % bp.length] === '-' && (s + len) % bar) len++;
    const C = ch[s], lo = S.bl || 36, r = auRange(C.bs, lo); let m = r;
    const step = d => { let i = 0, q = r; while (i < d) if (sc.includes(++q % 12)) i++; return q; };
    if (c === 'n') { const t = auRange((ch[s + len] || ch[0]).bs, lo); m = sc.includes((t + 11) % 12) || S.sw ? t - 1 : t - 2; if (t === r) m = r + 7 > 47 ? r - 5 : r + 7; }
    else if (c === '8') m = r + 12; else if (c === '3' || c === '5') { const up = (c === '5' ? [C.pcs[0], C.pcs[C.iv[1] === 5 ? 2 : Math.max(1, C.iv.findIndex(i => i > 5 && i < 9))]] : C.pcs).map(p => auRange(p, r + 1)).sort((a, b) => a - b); m = c === '5' ? up.reduce((a, p) => Math.abs(p - r - 7) < Math.abs(a - r - 7) ? p : a) : up[0]; } else if (c !== '1') m = step(+c - 1);
    put(s, 'b', m, len * .92, s % 4 ? .82 : 1, 0);
  } yield;
  const ap = get('a:') ? S.R[get('a:')] : X.a, ar = S.ar || 60; if (on('a') && ap) for (let s = 0; s < n; s++) { const c = ap[s % ap.length]; if (c === '#') for (let j = 0; j < 3; j++) put(s, 'a', auTone(ch[s], j, ar), 1.6, .62, 0); else if (c >= '0' && c <= '9') put(s, 'a', auTone(ch[s], +c, ar), 1.8, s % 4 ? .75 : .95, 0); }
  if (on('p') && X.p !== 0) for (let s = 0; s < n;) { let len = 1; while (s + len < n && ch[s + len] === ch[s]) len++; put(s, 'p', ch[s], len, 1, 0); s += len; } yield;
  const dn = get('d:'); if (dn && on('d')) { const D = auPat(S.D[dn]), fill = tk.includes('f') ? n - bar / 2 : 1e9;
    for (const l in D) for (let s = 0; s < n; s++) { const c = D[l][s % D[l].length]; if (c === '.' || c === undefined || s >= fill && ('sgvcTtG' + (S.fl || '')).includes(l)) continue; put(s, 'd', l, 1, c === 'X' ? 1.2 : c === 'o' ? .5 : 1, 0); }
    // every fourth bar breathes: a pick-up kick and an open hat (or shaker) before the next phrase
    if (bar === 16) for (let s = 4 * bar - 2; s < Math.min(n, fill); s += 4 * bar) { if (D.k && D.k[(s - 1) % D.k.length] === '.') put(s - 1, 'd', 'k', 1, .7, 0); if (D.h) put(s, 'd', 'H', 1, .8, 0); else if (D.q) put(s + 1, 'd', 'q', 1, .8, 0); }
    if (fill < n) { const f = S.fl ? S.fl[0] : 'G' in D ? 'G' : 'g' in D ? 'g' : 's' in D ? 's' : 'c' in D ? 'c' : 'v', hi = S.fl ? S.fl[1] : 't', lo = S.fl ? S.fl[2] : 'T', h = bar / 2; for (let j = 0; j < h; j++) { const l = j === 0 || j === 3 ? f : j > h - 3 ? lo : j >= h - 5 ? hi : ''; if (l) put(fill + j, 'd', l, 1, .65 + .35 * j / h, 0); } } }
  if (tk.includes('X')) put(0, 'd', 'C', 1, .9, 0);
  return E;
}
const auCompile = (S, k) => { const g = auCompG(S, k); let r; do r = g.next(); while (!r.done); return r.value; };
// compiled parts of the last few songs stay around, so walking between two rooms costs nothing: Map(song → its parts)
const auMemo = new Map(), auGen = new Map(), auPartOf = (S, k, slice) => {               // slice: do one step of the work and come back; otherwise finish it now
  const a = auParts(S); if (a[k]) return a[k]; let q = auGen.get(S); if (!q || q.k !== k) auGen.set(S, q = { k, g: auCompG(S, k) }); let r; do r = q.g.next(); while (!r.done && !slice); if (r.done) { a[k] = r.value; auGen.delete(S); } return a[k];
};
const auParts = S => { let a = auMemo.get(S) || []; auMemo.delete(S); auMemo.set(S, a); if (auMemo.size > 4) auMemo.delete(auMemo.keys().next().value); return a; };
// what a song needs before it can sound: its instruments' waves and its drums' buffers (a list of [kind, name])
function auNeeds(S) {
  const w = new Set(), b = new Set(), ins = n => { const I = AUI[n]; if (!I) return; w.add(I.w); if (I.w2) w.add(I.w2); if (I.puff) b.add('noise'); };
  for (const k in S.i) ins(S.i[k]); for (const o of S.o) for (const t of o.split(' ')) { const m = t.match(/^[luCABP]:(\w+)$/); if (m) ins(m[1]); if (t === 'X') b.add('crash'); if (t.startsWith('d:') && S.D[t.slice(2)]) for (const l in auPat(S.D[t.slice(2)])) if (AUK[l]) b.add(AUK[l][0]); }
  return [...[...w].map(k => ['w', k]), ...[...b].map(k => ['b', k])];
}
// the composer's proof-reader: bars that do not add up, unknown names, notes that rub (node tools/song.mjs id --check)
function auLint(id) {
  const S = AUD[id], err = [], warn = [], F = (o, k, w) => { if (!(k in o)) err.push(`${w} '${k}' does not exist`); }; let bars = 0, steps = 0, loop = 0, lo = 999, hi = 0, on = 0, tot = 0; const bar = S.bar || 16, secs = {};
  for (const k of ['bpm', 'root', 'i', 'rev', 'dly', 'D', 'S', 'o']) if (S[k] === undefined) err.push(`${k}: is missing`); if (err.length) return { err, warn, bars: 0, secs: 0, loop: 0, lo: 0, hi: 0, info: '' };
  for (const k of ['m', 'c', 'a', 'b', 'p']) if (!S.i[k]) err.push(`i.${k} is missing`); else F(AUI, S.i[k], 'instrument'); for (const l of S.fl || '') F(AUK, l, 'drum letter in fl');
  for (const n in S.D) { const D = auPat(S.D[n]); for (const l in D) { F(AUK, l, `D.${n}: drum letter`); if (!D[l] || /[^xXo.]/.test(D[l])) err.push(`D.${n}: ${l} may only hold x X o .`); else if (D[l].length % bar && bar % D[l].length) err.push(`D.${n}: ${l} is ${D[l].length} steps long, a bar has ${bar}`); } }
  const used = new Set(S.o.map(o => o.split(' ')[0])); for (const n in S.S) {
    let X = S.S[n]; if (X.of) { if (!S.S[X.of]) { err.push(`${n}: of '${X.of}' does not exist`); continue; } X = { ...S.S[X.of], ...X }; } if (!used.has(n) && ![...used].some(u => S.S[u] && S.S[u].of === n)) warn.push(`section ${n} is never played`);
    if (!X.ch) { err.push(`${n}: no chords`); continue; } const cs = X.ch.split('|'), N = cs.length; for (const c of X.ch.split(/[|\s]+/).filter(Boolean)) { const m = c.match(/^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/); if (!m || !(m[3] in AUQ)) err.push(`${n}: chord '${c}' is unknown`); }
    if (err.length) continue; const ch = []; cs.forEach((b, i) => { const q = b.trim().split(/\s+/).map(c => auChord(c)); for (let j = 0; j < bar; j++) ch[i * bar + j] = q[Math.floor(j * q.length / bar)]; });
    for (const v of ['m', 'c']) { if (!X[v] || X[v][0] === '@') continue; const bad = [], N0 = { ...S, tr: 0 }, ev = auParse(X[v], N0, bad); for (const m of bad) err.push(`${n}.${v}: ${m}`); const k = X[v].split('|').length; if (k !== N) err.push(`${n}.${v}: ${k} bars, but ${N} bars of chords`); if (/[^A-Ga-gz0-9/|.!~_^=',\s]/.test(X[v])) err.push(`${n}.${v}: strange character '${X[v].match(/[^A-Ga-gz0-9/|.!~_^=',\s]/)[0]}'`);
      if (v === 'm') for (const [st, m, len] of ev) { lo = Math.min(lo, m); hi = Math.max(hi, m); if (len >= 4 && st % 4 === 0 && ch[st]) { tot++; if (ch[st].pcs.includes(m % 12)) on++; else if (ch[st].pcs.some(p => (p - m % 12 + 12) % 12 === 11 && !ch[st].pcs.includes(m % 12)) && len >= 6) warn.push(`${n} bar ${Math.floor(st / bar) + 1}: long note rubs a semitone above a tone of ${ch[st].s}`); } } }
    for (const v of ['b', 'a']) { const q = X[v]; if (q && (bar * N) % q.length) err.push(`${n}.${v}: ${q.length} steps do not fit ${bar}-step bars`); if (q && (v === 'b' ? /[^1-8n.\-]/ : /[^0-9#.\-]/).test(q)) err.push(`${n}.${v}: strange character`); } if (X.c && X.c[0] === '@' && (bar * N) % (X.c.length - 1)) err.push(`${n}.c: ${X.c.length - 1} steps do not fit ${bar}-step bars`);
    secs[n] = N;
  }
  if (!err.length) S.o.forEach((o, k) => { const t = o.split(' '); if (!S.S[t[0]]) { err.push(`o[${k}]: section '${t[0]}' does not exist`); return; } for (const x of t.slice(1)) { const m = x.match(/^([a-zA-Z]):(.+)$/); if (m && 'luCABP'.includes(m[1])) F(AUI, m[2], `o[${k}]: instrument`); else if (m && m[1] === 'd') F(S.D, m[2], `o[${k}]: drums`); else if (m && m[1] === 'a') F(S.R || {}, m[2], `o[${k}]: R`); else if (m && m[1] === 'b') F(S.B || {}, m[2], `o[${k}]: B`); else if (!(m && 'ok'.includes(m[1])) && !/^(f|X|-[mucabpd]+)$/.test(x)) err.push(`o[${k}]: '${x}' means nothing`); } bars += secs[t[0]]; steps += secs[t[0]] * bar; if (k >= (S.lo || 0)) loop += secs[t[0]] * bar; });
  const sd = 15 / S.bpm, nn = m => 'C C# D D# E F F# G G# A A# B'.split(' ')[m % 12] + (Math.floor(m / 12) - 1); if (lo < 55) warn.push(`melody goes down to ${nn(lo)}: phones hardly play that`); if (hi > 88) warn.push(`melody goes up to ${nn(hi)}: shrill`);
  if (!err.length && loop * sd < 45) warn.push(`the loop is only ${(loop * sd).toFixed(0)} s: aim for 60-120`); return { err, warn, bars, secs: steps * sd, loop: loop * sd, lo: nn(lo), hi: nn(hi), info: `${tot ? Math.round(100 * on / tot) : 0}% of the long notes on strong beats are chord tones` };
}

// ---------------------------------------------------------------- the engine
const AUPRE = Object.keys(AUB).slice(0, Object.keys(AUB).indexOf('na')).join(' ') + ' rail plop drip jing page glint type cow';      // noises the effects use: made in the first quiet seconds
const AULV = { m: 1, u: .42, c: .9, a: .62, b: 1, p: 1, d: 1, x: .75, f: .75, v: .8 };       // default channel levels
const AUPAN = { m: 0, u: .12, c: -.28, a: .3, b: 0, p: 0, d: 0, x: .22, f: -.35, v: .3 };
const AUREV = { m: .5, u: .8, c: .7, a: .55, b: .04, p: .8, d: .22, x: .6, f: .4, v: .5 }, AUDLY = { m: 1, u: .9, c: .3, a: .8, b: 0, p: 0, d: 0, x: .4, f: .5, v: .6 };
function auEngine(c, out) {
  const E = { c, wv: {}, bf: {}, nv: 0, cs: 0, ct: -9, hn: 0, uw: 850, trash: [], pos: {}, mute: 0, D: null, hb: 0, mo: { fever: 0, combo: 0, under: 0, paused: 0, low: 0, over: 0 }, cmb: 0, last: {}, sn: [], sw: 0 };
  const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const F = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  const pan = (x, to, from) => { const p = c.createStereoPanner(); p.pan.value = x; p.connect(to); if (from) from.connect(p); return p; };
  const at = (p, v, tau, t = c.currentTime) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
  // ---- master: buses → compressor → soft clip (never reaches 0 dBFS) → mute
  E.out = G(1, out); const clip = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .68 ? a : .68 + .27 * Math.tanh((a - .68) / .27)); } clip.curve = cv; clip.connect(E.out);
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -15; comp.knee.value = 14; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .17; const pre = E.pre = G(.8, comp); comp.connect(clip); E.pre = comp;
  E.mVol = G(1, pre); E.duck = G(1, E.mVol); E.tone = F('lowpass', 12500, .4, E.duck); E.air = F('highshelf', 3800, 0, E.tone); const low = F('lowshelf', 130, 0, E.air); low.gain.value = -3.5; E.mus = low;
  E.sVol = G(1, pre); E.sTone = F('lowpass', 13000, .3, E.sVol); E.dry = G(1, E.sTone); E.ui = G(1, pre);
  // ---- shared reverb (generated impulse) and tempo-synced ping-pong delay
  const sr = c.sampleRate, len = Math.floor(sr * 1.9), ir = c.createBuffer(2, len, sr);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < len; i++) { const t = i / sr, a = .1 + .5 * Math.exp(-t * 2.2); y += a * (auRnd() - y); d[i] = y * Math.exp(-t * 3.1) * Math.min(1, t / .012) * (i % 7 === k * 3 ? 1.5 : 1); } }
  const rv = c.createConvolver(); rv.normalize = true; rv.buffer = ir; const rr = G(1.15, pre); rv.connect(rr); const rh = F('highpass', 190, .5, rv);
  E.mRev = F('lowpass', 7000, .3, null); E.mRevG = G(1, rh); E.mRev.connect(E.mRevG); E.sRev = G(.42, rh);
  const mg = c.createChannelMerger(2), dl = c.createDelay(1.5), dr = c.createDelay(1.5), dlp = F('lowpass', 3000, .4, dl); E.dfb = G(.3, dlp); dl.connect(mg, 0, 0); dl.connect(dr); dr.connect(mg, 0, 1); dr.connect(E.dfb); E.dIn = G(1, dlp); E.dOut = G(1, E.tone); mg.connect(E.dOut); E.dl = dl; E.dr = dr;
  const lfo = f => { const o = c.createOscillator(); o.frequency.value = f; o.start(); return o; }; E.lfo = lfo(5.3); E.wow = null;
  // ---- lazy wave tables and drum buffers
  const wave = k => { let w = E.wv[k]; if (!w) { const n = 40, im = new Float32Array(n), re = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = AUW[k](i); w = E.wv[k] = c.createPeriodicWave(re, im); } return w; };
  const mk = function* (k) { const [s, dv, mk] = AUB[k], r = sr / dv, n = Math.floor(s * r), d = new Float32Array(n), f = mk(1 / r); let pk = 0; for (let i = 0; i < n; i++) { d[i] = f(i / r); pk = Math.max(pk, Math.abs(d[i])); if ((i & 511) === 511) yield; } const e = n * .06, g = .95 / pk; for (let i = 0; i < n; i++) d[i] *= g * Math.min(1, (n - i) / e); const b = c.createBuffer(1, n, r); b.copyToChannel(d, 0); E.bf[k] = b; };
  const part = k => E.gen[k] || (E.gen[k] = mk(k)), buf = E.buf = k => { if (!E.bf[k]) { const g = part(k); while (!g.next().done); delete E.gen[k]; } return E.bf[k]; };
  // ---- the to-do list: waves, noises and song parts that will be needed soon, made in slices of a millisecond between frames
  E.gen = {}; E.q = [...'p25 p50 p12 tri flute sine oca harp box soft saw reed bass'.split(' ').map(k => ['w', k]), ...AUPRE.split(' ').map(k => ['b', k])];
  E.need = (id, k = E.pos[id] || 0) => { const S = AUD[id]; if (!S) return; const q = auNeeds(S).filter(([a, n]) => a === 'w' ? !E.wv[n] : !E.bf[n]); q.push(['c', S, k]); E.q = [...q, ...E.q.filter(([a, n, k]) => !q.some(x => x[0] === a && x[1] === n && x[2] === k))]; };
  const task = ([a, n, k]) => { if (a === 'w') { wave(n); return 1; } if (a === 'b') { if (E.bf[n]) return 1; if (part(n).next().done) { delete E.gen[n]; return 1; } return 0; } return auPartOf(n, k, 1) ? 1 : 0; };
  E.warm = ms => { const t0 = performance.now(); for (let i = 0; E.q.length && (i < 3 || performance.now() - t0 < ms); i++) { if (task(E.q[0])) { if (E.q.shift()[0] === 'w') i += 2; } } return E.q.length; };
  const kr = p => { try { p.automationRate = 'k-rate'; } catch (e) {} };                                        // per-block automation: a third of the CPU, same sound
  const osc = (w, f, t, end) => { const o = c.createOscillator(); if (AUW[w]) o.setPeriodicWave(wave(w)); else o.type = w; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(end); return o; };
  // every voice is counted until it ends. Chrome swallows the 'ended' of some buffers that stop while it collects garbage: those are counted off by the clock (E.run), or after an hour the game would think that hundreds are sounding and fall silent
  const live = new Set(), hold = (o, end, f) => { const q = { end, f: () => { if (live.delete(q)) { E.nv--; f(); } } }; E.nv++; live.add(q); o.onended = q.f; return q; }, bin = (o, end) => g => hold(o, end, () => g.disconnect());

  // ---- shared colour of an instrument on its way to a channel: vowel formants or distortion, built once per channel
  const strips = new WeakMap(), strip = (I, to) => {
    if (!I.fmt && !I.drv) return to; let M = strips.get(to); if (!M) strips.set(to, M = new Map()); let n = M.get(I); if (n) return n; n = G(1);
    if (I.fmt) { n.connect(G(.12, to)); for (const [f, q, l] of I.fmt) { const b = F('bandpass', f, q, G(l * 1.5, to)); n.connect(b); } }
    else { const ws = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * I.drv; cv[i] = Math.tanh(x + .18) - Math.tanh(.18); } ws.curve = cv; n.connect(ws); ws.connect(F('lowpass', 3400, .5, F('highpass', 35, .5, G(I.v, to)))); }
    M.set(I, n); return n;
  };
  // ---- one melodic voice (I = instrument)
  const voice = (I, t, m, dur, vel, to, from) => {
    while (m > 107) m -= 12;
    to = strip(I, to); const f = auHz(m), g = c.createGain(), v = (I.drv ? .5 : I.v) * (I.k || 1) * vel * (m > 84 ? 1 - (m - 84) * .022 : 1), ring = !I.s, end = ring ? t + I.a + I.d * 5.5 : t + Math.max(dur, .05) + I.r * 6; let dst = g;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + I.a); if (ring) g.gain.setTargetAtTime(0, t + I.a, I.d); else { g.gain.setTargetAtTime(v * I.s, t + I.a, I.d); g.gain.setTargetAtTime(0, Math.max(t + dur, t + I.a + .02), I.r); }
    if (I.f) { const b = c.createBiquadFilter(), top = Math.min(15000, sr * .4), hi = Math.min(top, Math.max(I.f[3], f * I.f[0])), lo = Math.min(top, Math.max(I.f[3], f * I.f[1])); b.type = 'lowpass'; b.Q.value = I.q || .5; kr(b.frequency); b.frequency.setValueAtTime(hi, t); b.frequency.setTargetAtTime(lo, t, I.f[2]); b.connect(g); dst = b; }
    const o = osc(I.w, f, t, end), os = [o]; o.connect(dst); if (I.w2) { const p = osc(I.w2, f, t, end); p.detune.value = I.dt; o.detune.value = -I.dt * .5; p.connect(dst); os.push(p); }
    if (from) for (const p of os) { p.frequency.setValueAtTime(auHz(from), t); p.frequency.exponentialRampToValueAtTime(f, t + .07); }
    if (I.fm) { const mo = osc('sine', f * I.fm[0], t, end), mi = c.createGain(); mi.gain.setValueAtTime(f * I.fm[1], t); mi.gain.setTargetAtTime(f * I.fm[1] * .08, t, I.fm[2]); mo.connect(mi); mi.connect(o.frequency); }
    if (I.bend) for (const p of os) { const d = p.detune.value; p.detune.setValueAtTime(d + I.bend[0], t); p.detune.setTargetAtTime(d, t, I.bend[1]); }
    const fin = []; let out = to;                                                        // slow oscillators shared by all voices: tremolo, tape wobble, vibrato
    if (I.trm) { const tg = c.createGain(), d = c.createGain(); tg.gain.value = 1 - I.trm * .5; d.gain.value = I.trm * .5; E.lfo.connect(d); d.connect(tg.gain); tg.connect(to); out = tg; fin.push(() => { E.lfo.disconnect(d); d.disconnect(); tg.disconnect(); }); }
    if (I.wow) { if (!E.wow) E.wow = [lfo(.83), lfo(6.1)]; E.wow.forEach((l, i) => { const w = c.createGain(); w.gain.value = I.wow * (i ? .16 : 1); l.connect(w); for (const p of os) { kr(p.detune); w.connect(p.detune); } fin.push(() => { l.disconnect(w); w.disconnect(); }); }); }
    if (I.vib && dur > .26) { const vg = c.createGain(); vg.gain.setValueAtTime(0, t + .14); vg.gain.linearRampToValueAtTime(I.vib, t + .14 + Math.min(.4, dur * .5)); E.lfo.connect(vg); for (const p of os) { kr(p.detune); vg.connect(p.detune); } fin.push(() => { E.lfo.disconnect(vg); vg.disconnect(); }); }
    if (I.puff) hit('noise', t, I.puff * vel, 1, to, { f: Math.min(6000, f * 3), q: 1.5, d: .05, off: (m * 7 % 10) * .1 });
    g.connect(out); hold(o, end, () => { g.disconnect(); for (const f of fin) f(); });
  };
  // ---- sustained chord, two detuned halves panned apart
  const pad = (I, t, C, dur, vel, L, R) => {
    L = strip(I, L); R = strip(I, R); const end = t + dur + I.r * 6, T = [0, 1, 2, 3].slice(0, C.pcs.length).map(i => auTone(C, i, 55)); let first = null;
    [L, R].forEach((to, k) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(I.v * vel, t, I.a * .5); g.gain.setTargetAtTime(0, t + dur - .02, I.r); g.connect(to); for (const m of T) { const o = osc(I.w, auHz(m), t, end); o.detune.value = k ? I.dt : -I.dt; o.connect(g); first = o; } bin(first, end)(g); });
  };
  // ---- buffer hit (drums, noises); optional band-pass sweep
  const hit = E.hit = (k, t, v, rate, to, o) => {
    const b = c.createBufferSource(), g = c.createGain(); b.buffer = buf(k); b.playbackRate.value = rate; g.gain.setValueAtTime(v, t); let d = b;
    if (o) { if (o.f) { const f = F(o.ty || 'bandpass', o.f, o.q || 1); kr(f.frequency); f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.fd || o.d)); b.connect(f); d = f; } if (o.a) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + o.a); } if (o.d) g.gain.setTargetAtTime(0, t + (o.a || 0), o.d * .33); if (o.loop) b.loop = true; }
    d.connect(g); g.connect(to); b.start(t, o && o.off || 0); if (o && o.d) b.stop(t + (o.a || 0) + o.d * 2.2); bin(b, o && o.d ? t + (o.a || 0) + o.d * 2.2 : o && o.loop ? 1 / 0 : t + b.buffer.duration / rate)(g);
  };

  // ---- decks: one per playing song, so tracks cross-fade cleanly
  const deck = (id, fade) => {
    const S = AUD[id], D = { id, S, k: 0, st: 0, nt: 0, sp: 1, ch: {}, prev: 0, amp: G(0, E.mus), rs: G(S.rev, E.mRev), ds: G(S.dly[2], E.dIn) }; D.pmp = G(1, D.amp);
    for (const k in AULV) {                                                             // channel strip: level → pan → deck, plus reverb/delay sends (pads & drums are already stereo)
      const g = D.ch[k] = G(AULV[k] * ((S.v || {})[k] || 1) * (S.g || 1)); g.connect(G(AUREV[k], D.rs)); if (AUDLY[k]) g.connect(G(AUDLY[k], D.ds));
      const to = 'pcaf'.includes(k) ? D.pmp : D.amp; if (k === 'p' || k === 'd') g.connect(to); else pan(AUPAN[k], to, g);
      if (k === 'x' || k === 'f' || k === 'v') { D.ch[k + 'g'] = g.gain.value; g.gain.value = 0; }
    }
    D.pl = pan(-.7, D.ch.p); D.pr = pan(.7, D.ch.p); D.dk = {}; D.tone = l => D.dk[l] || (D.dk[l] = pan(AUK[l][2], D.ch.d));
    D.amp.gain.setValueAtTime(0, c.currentTime); D.amp.gain.setTargetAtTime(1, c.currentTime, fade); return D;
  };
  const drop = (D, tau) => { at(D.amp.gain, 0, tau); at(D.rs.gain, 0, tau * 2); at(D.ds.gain, 0, tau); E.trash.push([c.currentTime + tau * 8 + 2.5, D.amp, D.rs, D.ds]); };
  // walking from one room's song into another: the old one keeps playing while it fades (and simply comes back if you turn round at the door)
  const own = /^(boss|final|win|title|ending|none)/, end = (F, tau) => { if (F) drop(F.D, tau); }, beat = S => { const sd = 60 / S.bpm / 4, t = c.currentTime; E.dOut.gain.cancelScheduledValues(t); E.dfb.gain.cancelScheduledValues(t); E.dOut.gain.setTargetAtTime(0, t, .03); E.dfb.gain.setTargetAtTime(0, t, .02); for (const d of [dl, dr]) { d.delayTime.cancelScheduledValues(t); d.delayTime.setValueAtTime(Math.min(1.4, sd * S.dly[0]), t + .17); } E.dfb.gain.setTargetAtTime(S.dly[1], t + .2, .03); E.dOut.gain.setTargetAtTime(1, t + .2, .03); };   // the echo line changes its length while nobody hears it
  E.play = id => {
    const now = c.currentTime, S = AUD[id]; if (E.D && E.D.id === id) return; const old = E.D, F = E.F, soft = old && S && !own.test(id) && !own.test(old.id);
    if (old && !own.test(old.id)) E.pos[old.id] = old.k; E.F = null;
    if (soft && F && F.D.id === id) { E.D = F.D; at(E.D.amp.gain, 1, .16); at(E.D.rs.gain, S.rev, .16); at(E.D.ds.gain, S.dly[2], .16); if (E.D.nt < now) E.D.nt = now + .05; } else { end(F, .1); E.D = null; }
    if (soft) { E.F = { D: old, t: now + 1.4 }; at(old.amp.gain, 0, .42); at(old.rs.gain, 0, .55); at(old.ds.gain, 0, .2); } else if (old) drop(old, S && S.bpm > 150 ? .06 : .14);
    if (!S) { E.D = null; return; }
    if (!E.D) { const D = E.D = deck(id, soft ? .13 : .02); D.k = E.pos[id] || 0; D.nt = now + (soft ? .08 : old ? .16 : .06); D.t0 = D.nt; } if (old) beat(S); else { const sd = 60 / S.bpm / 4; for (const d of [dl, dr]) at(d.delayTime, Math.min(1.4, sd * S.dly[0]), .02); at(E.dfb.gain, S.dly[1], .05); } E.uw = S.uw || 850; tone(.05); layers(); E.need(id, (E.D.k + 1) % S.o.length);
  };
  const layers = () => { const D = E.D; if (!D) return; const m = E.mo; at(D.ch.x.gain, E.cmb || m.fever ? D.ch.xg : 0, E.cmb ? .25 : .5); at(D.ch.f.gain, m.fever ? D.ch.fg : 0, .12); at(D.ch.v.gain, m.over ? D.ch.vg : 0, .1); };
  const tone = tau => { const m = E.mo, f = m.paused ? 520 : m.under ? E.uw : m.fever ? 18000 : 12500; at(E.tone.frequency, f, tau); at(E.mRev.frequency, Math.min(7000, f), tau); at(E.air.gain, m.fever && !m.paused ? 4 : 1, .2); at(E.duck.gain, m.paused ? .4 : 1, tau); at(E.mRevG.gain, E.mv * (m.paused ? .5 : 1), tau); at(E.sTone.frequency, m.under ? 2600 : 13000, .1); };
  E.mv = E.sv = 1; E.vol = (m, s) => { E.mv = m; E.sv = s; at(E.mVol.gain, m, .03); at(E.mRevG.gain, m * (E.mo.paused ? .5 : 1), .03); at(E.sVol.gain, s, .03); at(E.ui.gain, s, .03); at(E.sRev.gain, .42 * s, .03); };
  E.setMute = b => { E.mute = b; at(E.out.gain, b ? 0 : 1, .012); };
  E.mood = o => { const m = E.mo; let ch = 0; for (const k in o) if (k in m) { const v = k === 'combo' ? o[k] | 0 : o[k] ? 1 : 0; if (v !== m[k]) { m[k] = v; if (k === 'low') E.hn = 0; if (k !== 'combo') ch = 1; } } const cb = m.combo >= 4; if (cb) E.cmbT = c.currentTime + 1.6; const on = cb || E.cmb && c.currentTime < E.cmbT ? 1 : 0; if (on !== E.cmb) { E.cmb = on; ch = 1; } if (ch) { tone(m.paused ? .09 : .16); layers(); } };
  // brief dip so a fanfare can sing
  E.dt = 0; E.dv = 1; E.dip = (v, d) => { const t = c.currentTime, g = E.mVol.gain, q = Math.max(E.dt, t + d); if (t < E.dt) v = Math.min(v, E.dv); E.dt = q; E.dv = v; g.cancelScheduledValues(t); g.setTargetAtTime(E.mv * v, t, .03); g.setTargetAtTime(E.mv, q, .3); };   // a small fanfare inside a big one does not lift the music early

  // ---- sequencer: schedules everything that starts before `until`
  E.on = (D, k) => D.solo ? D.solo.includes(k) : 1;
  const step = (D, t, sd) => {
    const S = D.S, e = auPartOf(S, D.k), n = D.st, ev = e.ev[n], C = e.ch[n], m = E.mo, V = D.ch;
    if (S.sw) { const u = n % 4 / 4; t += ((u < .5 ? u * 2 * S.sw : S.sw + (u - .5) * 2 * (1 - S.sw)) - u) * 4 * sd; }
    if (!E.mute && E.mv > 0) {                                                           // a slider at zero: the song walks on in silence and costs nothing
      for (let i = 0; i < ev.length; i += 5) {
        const k = ev[i], p = ev[i + 1], d = ev[i + 2] * sd, v = ev[i + 3], tt = k === 'd' || k === 'b' ? t : t + .003 * Math.abs(auRnd()); if (!E.on(D, k) || E.nv > 120 && k !== 'd' && k !== 'm') continue;
        if (k === 'd') { const q = AUK[p]; hit(q[0], tt, q[1] * v * (1 + .08 * auRnd()), q[3] * (1 + .012 * auRnd()), D.tone(p)); if (p === 'k' && S.pump) { const P = D.pmp.gain; P.setTargetAtTime(1 - S.pump * Math.min(1, v), tt, .01); P.setTargetAtTime(1, tt + .06, .075); } }   // kick pumps the pads
        else if (k === 'p') pad(AUI[e.i.p], tt, p, d, 1, D.pl, D.pr);
        else if (k === 'm') { voice(AUI[e.l], tt, p, d, v, V.m, ev[i + 4] & 4 ? D.prev : 0); D.prev = p; }
        else if (k === 'u') voice(AUI[e.u], tt, p, d, v, V.u);
        else if (k === 'x') { if (E.cmb || m.fever) voice(AUI[/^(flute|whis|ether|glh|bow|horn|clar|vibes|kal|bell|box)$/.test(e.l) ? 'oca' : 'lead'], tt, p, d, v * .8, V.x); }
        else voice(AUI[e.i[k]], tt, p, d, v * (1 + .05 * auRnd()), V[k]);
      }
      // adaptive layers: combo shaker, fever arp + double-time hats, overdrive arpeggio
      if ((E.cmb || m.fever) && n % 4 === 2 && E.on(D, 'x')) hit('shake', t, .3, 1.1, V.x);
      if (m.fever && E.on(D, 'f')) { voice(AUI.chip, t, auTone(C, [0, 2, 1, 3, 2, 4, 3, 5][n % 8], 67), sd, n % 4 ? .75 : 1, V.f); hit('hat', t, n % 2 ? .2 : .32, 1.15, V.f); }
      if (m.over && E.on(D, 'v')) { voice(AUI.sq, t, auTone(C, n % 6, 72), sd * .7, n % 3 ? .6 : 1, V.v); if (n % 4 === 0) hit('sleigh', t, .16, 1.2, V.v); }
    }
    if (++D.st >= e.n) { D.st = 0; if (++D.k >= S.o.length) D.k = S.lo || 0; } else if (D.st === 8) { const k = D.k + 1 < S.o.length ? D.k + 1 : S.lo || 0; if (!auParts(S)[k]) E.q.unshift(['c', S, k]); }   // the next part is prepared while this one plays
  };
  E.run = until => {
    const now = c.currentTime, D = E.D, m = E.mo;
    const go = (D, until) => { if (D.nt < now) D.nt = now + .03; const f = m.fever ? 1.12 : 1; while (D.nt < until) { D.sp += (f - D.sp) * .2; if (Math.abs(D.sp - f) < .002) D.sp = f; const sd = 60 / D.S.bpm / 4 / D.sp; step(D, D.nt, sd); D.nt += sd; } };
    if (E.F) { if (now > E.F.t) { drop(E.F.D, .1); E.F = null; } else go(E.F.D, Math.min(until, E.F.t)); }
    if (D) { go(D, until);
      const w = D.sp > 1.06 ? 1 : 0; if (w !== (D.w || 0)) { D.w = w; for (const d of [dl, dr]) at(d.delayTime, Math.min(1.4, 60 / D.S.bpm / 4 / D.sp * D.S.dly[0]), .08); } }
    if (E.cmb && m.combo < 4 && now > E.cmbT) { E.cmb = 0; layers(); }
    if (m.low && !m.paused && !E.mute && E.sv > 0 && until > E.hb) { const t = Math.max(now + .02, E.hb); const k = E.hn++ < 6 ? 1 : .5; hit('thud', t, .32 * k, .9, E.dry); hit('thud', t + .2, .21 * k, .8, E.dry); E.hb = t + .92; }   // steps back once it has made its point
    while (E.trash.length && E.trash[0][0] < now) E.trash.shift().slice(1).forEach(n => n.disconnect()); if (now > E.sw) { E.sw = now + 2; for (const q of live) if (q.end < now - 1) q.f(); }
  };

  // ---------------------------------------------------------------- sound effects: name: [min gap s, reverb 0|1, (t, o, to) => …]
  // Pitched effects follow the key of whatever song is playing (pentatonic runs; fanfares in the major or relative major).
  const key = () => E.D ? E.D.S : AUD.title, PM = [0, 2, 4, 7, 9], Pm = [0, 3, 5, 7, 10];
  const deg = (n, lo = 62) => { const S = key(), P = S.pn || (S.md ? Pm : PM); n = Math.max(-5, n); return auRange(S.root, lo) + P[(n + 5) % 5] + 12 * Math.floor(n / 5); };
  const maj = (lo = 60) => { const S = key(); return auRange((S.root + (S.md ? 3 : 0)) % 12, lo); };
  // simple gliding tone
  const tn = (to, t, w, f0, f1, d, v, a = .004, gl = d) => { const o = osc(w, f0, t, t + a + d * 1.9), g = c.createGain(); o.frequency.exponentialRampToValueAtTime(f1, t + gl); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a + d * .25, d * .3); o.connect(g); g.connect(to); bin(o, t + a + d * 1.9)(g); return o; };
  const whoosh = (to, t, f, f2, d, v, a = .025, q = .9) => hit('noise', t, v, 1, to, { f, f2, q, a, d, off: Math.abs(auRnd()) * .7 });
  const run = (to, t, I, base, notes, gap, v, dur = .12) => notes.forEach((n, i) => { if (n !== null) voice(AUI[I], t + i * gap, base + n, dur, v, to); });
  const pn = (to, t, I, a, b, gap, v, lo) => { const st = b >= a ? 1 : -1; for (let i = a, k = 0; st > 0 ? i <= b : i >= b; i += st, k++) voice(AUI[I], t + k * gap, deg(i, lo), .12, v, to); };   // pentatonic run
  const chord = (to, t, I, base, ns, d, v) => ns.forEach((n, i) => voice(AUI[I], t + i * .004, base + n, d, v, to));
  const AULET = [0, 2, 7, 4, 12];                                                                         // the letters' tune: 1 2 5 3 8, a cousin of the Ember motif
  const rr2 = () => 1 + .035 * auRnd(), clmb = n => n < 15 ? n - 1 : 10 + n % 5;                          // combo length → scale step: climbs 14 notes, then circles the top five
  E.fx = {
    // ---- hero
    jump: [.05, 0, (t, o, to) => { const r = rr2(); whoosh(to, t, 500, o.hi ? 2800 : 2000, .13, .3); tn(to, t, 'tri', (o.hi ? 300 : 250) * r, (o.hi ? 640 : 520) * r, .1, .2); }],
    wallJump: [.05, 0, (t, o, to) => { hit('thud', t, .3, 1.5, to); whoosh(to, t, 800, 3200, .14, .32); tn(to, t + .01, 'tri', 340, 760 * rr2(), .11, .2); if (o.c > 1) voice(AUI.pluck, t + .04, deg(clmb(o.c), 60), .1, .5, to); }],
    land: [.07, 0, (t, o, to) => { const k = clamp((o.v || 120) / 430, .12, 1); if (o.pound) return; hit('thud', t, .08 + .3 * k, (1.35 - .35 * k) * (1 + .08 * auRnd()), to); if (k > .45) whoosh(to, t, 1100, 500, .09, .12 * k, .004); }],
    skid: [.16, 0, (t, o, to) => { whoosh(to, t, 2400, 1300, .19, .33, .02, 1.4); whoosh(to, t + .03, 900, 500, .14, .2, .02, 1.2); }],
    dash: [.06, 0, (t, o, to) => { if (o.rail) { hit('anvil', t, .2, 1.5, to, { d: .2 }); hit('crackle', t, .6, 1.7, to); voice(AUI.chip, t + .03, deg(7, 60), .06, .7, to); } const r = 1 + .13 * auRnd(); whoosh(to, t, 700 * r, 4600 * r, .2, .62, .015, .8); whoosh(to, t + .05, 3800, 900, .22, .25, .03, .8); tn(to, t, 'p25', 220 * r, 700 * r, .13, .1); hit('crackle', t + .03, .3, 1.3, to); }],
    pound: [.05, 0, (t, o, to) => { whoosh(to, t, 500, 1700, .13, .26); tn(to, t, 'tri', 380, 760, .13, .2); }],
    poundLand: [.06, 1, (t, o, to) => { hit('boom', t, .55, 1.7, to, { d: .4 }); hit('thud', t, .6, .85, to); hit('crunch', t, o.through ? .4 : .2, .75, to); whoosh(to, t, 1800, 300, .26, .24, .004); }],
    thud: [.06, 0, (t, o, to) => { hit('thud', t, o.big ? .5 : .24, o.big ? .8 : 1.15, to); if (o.big) hit('boom', t, .26, 1.9, to, { d: .3 }); }],
    bonk: [.06, 0, (t, o, to) => { hit('wood', t, .34, .62, to); hit('thud', t, .26, 1.6, to); }],
    stroke: [.09, 0, (t, o, to) => { whoosh(to, t, 420, 1000, .18, .26, .04, 1.2); tn(to, t + .03, 'sine', 300 * rr2(), 640, .08, .16); }],
    splash: [.07, 1, (t, o, to) => { const k = clamp(Math.abs(o.v || 120) / 330, .3, 1); hit('splash', t, (o.lava ? .3 : .5) * k, o.lava ? .62 : 1, to); if (o.lava) { whoosh(to, t, 4200, 1800, .3, .12, .02, .6); tn(to, t, 'sine', 130, 60, .2, .25 * k); } else tn(to, t + .05, 'sine', 380, 900, .09, .14 * k); }],
    jet: [.06, 1, (t, o, to) => { whoosh(to, t, 600, 3600, .3, .5, .02, .8); tn(to, t, 'flute', auHz(deg(0, 64)), auHz(deg(5, 64)), .2, .2); tn(to, t + .07, 'flute', auHz(deg(2, 64)), auHz(deg(7, 64)), .2, .14); }],
    launch: [.1, 1, (t, o, to) => { hit('boom', t, .4, 2, to, { d: .35 }); whoosh(to, t, 500, 5000, .4, .6, .02, .7); tn(to, t, 'soft', 180, 900, .3, .22); }],
    load: [.1, 0, (t, o, to) => { for (let i = 0; i < 4; i++) hit('wood', t + i * .065, .22 + i * .05, .8 + i * .16, to); tn(to, t, 'soft', 110, 260, .3, .2); }],
    shoot: [.05, 0, (t, o, to) => { if (o.k === 'frost') { tn(to, t, 'sine', 1900, 980, .12, .13); voice(AUI.box, t, deg(7), .1, .36, to); whoosh(to, t, 5200, 3000, .14, .18); } else { tn(to, t, 'p25', 760 * rr2(), 230, .13, .2); whoosh(to, t, 2400, 600, .16, .34, .006); } }],
    hurt: [.1, 0, (t, o, to) => { hit('thud', t, .55, 1.1, to); tn(to, t, 'p25', 520, 170, .2, .24); tn(to, t + .015, 'p50', 392, 122, .24, .2); if (o.lost) pn(to, t + .12, 'chip', 4, 0, .05, .7); else if (o.loose) pn(to, t + .12, 'chip', 4, 3, .07, .5); }],
    die: [.5, 1, (t, o, to) => { E.dip(.22, 1.1); hit('boom', t, .28, 1.5, to, { d: .5 }); [4, 2, 1].forEach((n, i) => voice(AUI.oca, t + .05 + i * .15, deg(n, 65), .14, .95, to)); const m = auHz(deg(0, 65)); tn(to, t + .5, 'oca', m, m * .42, .5, .22, .02); tn(to, t + .5, 'soft', m / 2, m * .21, .5, .16, .02); }],
    bubble: [.2, 1, (t, o, to) => { tn(to, t, 'sine', 260, 820, .3, .18, .02); for (let i = 0; i < 5; i++) tn(to, t + .1 + i * .085, 'sine', 420 + i * 90, 900 + i * 140, .05, .13); }],
    respawn: [.2, 1, (t, o, to) => { whoosh(to, t, 300, 1700, .4, .3, .12); run(to, t, 'box', maj(66), [0, 4, 7, 12], .07, .6); }],
    // ---- things you touch
    coin: [.028, 0, (t, o, to) => { const g = clamp((t - E.ct) / .15, .45, 1); E.cs = t - E.ct < .75 ? E.cs + 1 : 1; E.ct = t; const s = Math.max(E.cs, o.s || 1), n = s <= 13 ? s - 1 : 10 + (s - 14) % 3, lo = 66; if (o.n >= 10) { pn(to, t, 'ting', n % 5, n % 5 + 5, .042, .8, lo); voice(AUI.bell, t + .22, deg(n % 5 + 5, lo), .3, .5, to); return; } voice(AUI.ting, t, deg(n, lo), .1, .8 * g, to); voice(AUI.ting, t + .055, deg(n + 2, lo), .1, .5 * g, to); if (s > 13) voice(AUI.ting, t + .1, deg(n + 5, lo), .1, .3 * g, to); }],   // a row climbs the scale; a magnet shower gets softer, never a wall
    box: [.04, 0, (t, o, to) => { hit('wood', t, .28, 1.15, to); tn(to, t, 'sine', 190, 640, .08, .27); if (o.item && o.item !== 'coin' && o.item !== 'multi') pn(to, t + .05, 'oca', 0, 6, .045, .62, 64); else voice(AUI.pluck, t + .03, deg(o.item === 'multi' ? clmb(E.cs + 1) : 2), .1, .6, to); }],
    brick: [.03, 0, (t, o, to) => { hit('crunch', t, .62, (o.crack ? .72 : 1) * rr2(), to); hit('thud', t, .34, o.crack ? .8 : 1.1, to); }],
    kick: [.05, 0, (t, o, to) => { hit('thud', t, .42, 1.5, to); hit('wood', t, .34, .85, to); tn(to, t, 'tri', 420, 150, .1, .24); }],
    stomp: [.03, 0, (t, o, to) => { const n = Math.max(1, o.n || 1) - 1, m = deg(clmb(n + 1), 60); hit('thud', t, .46, 1.35, to); tn(to, t, 'tri', auHz(m) * .5, auHz(m), .1, .3, .003, .05); voice(AUI.sq, t + .035, m, .07, .95, to); whoosh(to, t, 2000, 700, .08, .2, .003); if (n > 3) voice(AUI.ting, t + .06, m + 12, .1, .6, to); if (n > 7) voice(AUI.ting, t + .11, m + 19, .1, .5, to); }],
    kill: [.03, 0, (t, o, to) => { if (o.how === 'stomp') return; const m = deg(clmb(o.c || 1), 60); whoosh(to, t, 2200, 350, .16, .4, .004); tn(to, t, 'p25', 620, 150, .13, .16); voice(AUI.pluck, t + .03, m, .1, .8, to); voice(AUI.ting, t + .07, m + 12, .1, .45, to); }],
    clank: [.07, 0, (t, o, to) => { hit('anvil', t, .3, 1.3 * rr2(), to, { d: .22 }); hit('wood', t, .3, .9, to); }],
    shatter: [.05, 1, (t, o, to) => { if (o.stone || o.rock) { hit('crunch', t, .5, .68 * rr2(), to); hit('thud', t, .4, .75, to); } else { hit('shatter', t, .5, clamp(1.35 - (o.w || 14) * .012, .7, 1.3) * rr2(), to); whoosh(to, t, 5000, 2500, .12, .16, .003); } }],
    freeze: [.06, 1, (t, o, to) => { whoosh(to, t, 6500, 2600, .3, .22, .01, .8); [12, 9, 11, 8, 10].forEach((n, i) => voice(AUI.box, t + i * .035, deg(n), .1, .42 - i * .04, to)); }],
    thaw: [.1, 0, (t, o, to) => { tn(to, t, 'sine', 700, 1500, .05, .14); tn(to, t + .09, 'sine', 560, 1200, .05, .1); }],
    spring: [.05, 0, (t, o, to) => { const f = auHz(deg(Math.min(o.n || 0, 9), 62)), k = o.hi ? 1.18 : 1; tn(to, t, 'p50', f * .5, f * 1.5 * k, .2, .2, .004, .13); tn(to, t + .1, 'tri', f * 1.35, f * 2 * k, .16, .2, .02, .08); hit('thud', t, .3, 1.7, to); voice(AUI.pluck, t + .02, deg(Math.min(o.n || 0, 9) + 2, 62), .1, .5, to); }],
    orb: [.05, 1, (t, o, to) => { const m = deg(5 + Math.min((o.c || 0) % 6, 5), 64); voice(AUI.bell, t, m, .3, .7, to); voice(AUI.box, t + .05, m + 12, .2, .4, to); whoosh(to, t, 900, 3600, .16, .24); }],
    orbBack: [.1, 0, (t, o, to) => voice(AUI.box, t, deg(7), .1, .22, to)],
    bloom: [.1, 1, (t, o, to) => { pn(to, t, 'harp', 0, 9, .034, .8, 57); chord(to, t + .32, 'box', maj(69), [0, 4, 7], .3, .4); whoosh(to, t, 400, 2600, .5, .2, .2); }],
    bloomEnd: [.2, 1, (t, o, to) => pn(to, t, 'harp', 6, 0, .055, .4, 57)],
    phase: [.05, 0, (t, o, to) => { hit('wood', t, .4, o.p ? 1.25 : .9, to); voice(AUI.pluck, t, deg(o.p ? 2 : 0, 64), .1, .42, to); }],
    tick: [.05, 0, (t, o, to) => hit('wood', t, .24, 1.65, to)],
    toc: [.05, 0, (t, o, to) => { hit('wood', t, .7, 1.3, to); voice(AUI.pluck, t, deg(4, 64), .1, .7, to); }],                                                            // a countdown in a fight: must be heard over the band
    crumble: [.06, 0, (t, o, to) => { hit('crunch', t, .28, .62, to); hit('rumble', t, .22, 1.6, to, { d: .35 }); }],
    regrow: [.1, 0, (t, o, to) => tn(to, t, 'tri', 200, 420, .1, .1)],
    // ---- big happy moments
    check: [.3, 1, (t, o, to) => { E.dip(.6, .5); whoosh(to, t, 350, 2200, .35, .4, .05); const b = maj(62); run(to, t + .04, 'bell', b, [0, 7, 12], .11, .62, .4); chord(to, t + .38, 'box', b + 12, [0, 4, 7, 14], .4, .42); }],
    relic: [.3, 1, (t, o, to) => { const b = maj(62), q = o.again ? .5 : 1; E.dip(o.again ? .6 : .3, 1.25); run(to, t, 'lead', b, [0, 2, 7, 12], .1, q, .11); voice(AUI.lead, t + .42, b + 16, .5, q * .9, to); voice(AUI.flute, t + .42, b + 12, .55, q * .8, to); chord(to, t + .42, 'bell', b, [0, 7, 14, 16], .5, .42 * q); [12, 16, 19, 24, 28, 31, 36].forEach((n, i) => voice(AUI.box, t + .5 + i * .06, b + n, .2, (.5 - i * .045) * q, to)); hit('crash', t + .42, .16 * q, 1.25, to); voice(AUI.bass, t + .42, b - 24, .5, .8 * q, to); }],
    // Ember motif 1-2-5 over bVI-bVII-I
    goal: [1, 1, (t, o, to) => { E.dip(.12, 2.1); const b = maj(62); [[0, [-4, 3], .2], [2, [-2, 5], .2], [7, [0, 4], .85]].forEach(([n, h, d], i) => { const s = t + i * .22; voice(AUI.lead, s, b + n + 12, d, 1.05, to); voice(AUI.brass, s, b + n, d, .9, to); h.forEach(x => voice(AUI.brass, s, b + x, d, .62, to)); voice(AUI.bass, s, b - 24 + h[0], d, 1, to); hit('snare', s, .22, 1, to); }); hit('timp', t + .44, .5, auHz(b) / auHz(62), to); hit('crash', t + .44, .3, 1, to);
      run(to, t + .72, 'box', b + 12, [0, 4, 7, 12, 16, 19, 24].slice(0, 4 + Math.round((o.h || 0) * 3)), .075, .6, .3); if (o.secret) run(to, t + 1.15, 'bell', b + 12, [0, 4, 6, 7, 11, 12], .08, .55, .3); }],
    secret: [.5, 1, (t, o, to) => { E.dip(.45, .8); run(to, t, 'bell', maj(66), [0, 4, 6, 7, 11, 12, 18], .085, .55, .3); }],
    fever: [.3, 1, (t, o, to) => { if (o.on) { E.dip(.6, .4); whoosh(to, t, 300, 6000, .55, .55, .2, .7); run(to, t, 'lead', maj(62), [0, 4, 7, 12, 16, 19, 24], .05, .8, .06); hit('crash', t + .34, .28, 1.1, to); chord(to, t + .35, 'lead', maj(62), [12, 16, 19], .35, .6); } else { pn(to, t, 'oca', 5, 0, .06, .4); whoosh(to, t, 2500, 300, .5, .2); } }],
    combo: [0, 1, (t, o, to) => { const n = o.n || 0, k = n >= 16 ? n % 8 ? 0 : 4 : n % 4 ? 0 : n / 4; if (!k) return; run(to, t + .06, 'box', maj(62) + (k > 2 ? 12 : 0), [0, 4, 7, 12, 16, 19, 24].slice(0, k * 2), .045, .4 + k * .06); if (k > 1) chord(to, t + .06 + k * .09, 'lead', maj(62), [0, 4, 7, 12].slice(0, k), .16, .2 + k * .07); if (k > 2) hit('crash', t + .06 + k * .09, .05 * k, 1.2, to); }],   // sings with the words NICE, BLAZING, WILDFIRE, SUPERNOVA
    comboEnd: [.1, 1, (t, o, to) => { const k = clamp(Math.round((o.coins || 2) / 2) + 2, 3, 8); for (let i = 0; i < k; i++) voice(AUI.ting, t + i * .045, deg(5 + (i & 1) * 2 + (i >> 1), 64), .1, .45, to); }],
    power: [.2, 1, (t, o, to) => {
      const b = maj(60), k = o.k; E.dip(.4, k === 'over' ? 1 : .6); to = G({ volt: .7, terra: .75, tide: .72, echo: .85 }[k] || 1, to);
      if (k === 'berry') { run(to, t, 'oca', b + 12, [0, 4, 7], .085, .9, .1); voice(AUI.oca, t + .255, b + 24, .22, .9, to); chord(to, t + .255, 'box', b + 12, [4, 7], .3, .5); }
      else if (k === 'frost') { whoosh(to, t, 6000, 2500, .5, .2, .1); run(to, t, 'bell', b + 12, [7, 12, 14, 19, 24], .075, .6, .2); chord(to, t + .4, 'box', b + 24, [0, 2, 7], .4, .45); }
      else if (k === 'cloak') { whoosh(to, t, 400, 3800, .55, .42, .15); run(to, t, 'flute', b + 12, [0, 2, 4, 7, 9, 12], .062, 1, .09); voice(AUI.flute, t + .372, b + 28, .35, .95, to); voice(AUI.flute, t + .372, b + 19, .35, .7, to); }
      else if (k === 'over') { [[0, 0], [3, .12], [5, .24], [12, .38]].forEach(([n, d], i) => { chord(to, t + d, 'brass', b + n, [0, 4, 7], i > 2 ? .5 : .1, .75); voice(AUI.lead, t + d, b + n + 12, i > 2 ? .5 : .1, .9, to); hit('snare', t + d, .22, 1.1, to); }); hit('crash', t + .38, .34, 1.05, to); hit('boom', t + .38, .3, 1.6, to, { d: .5 }); run(to, t + .45, 'box', b + 24, [0, 4, 7, 12], .06, .5); }
      else if (k === 'volt') { hit('crackle', t, .8, 1.6, to); tn(to, t, 'saw', 60, 480, .3, .16, .02); run(to, t, 'chip', b + 12, [0, 7, 4, 12, 7, 16, 12, 19], .04, 1, .05); chord(to, t + .34, 'stab', b, [12, 16, 19, 24], .2, 1.1); hit('crackle', t + .34, .7, 1.8, to); }
      else if (k === 'terra') { hit('rumble', t, .6, 1.1, to, { d: .6 }); hit('boom', t + .3, .4, 1.3, to, { d: .4 }); run(to, t, 'horn', b - 12, [0, 7, 12], .1, 1.2, .1); chord(to, t + .3, 'horn', b, [0, 4, 7, 12], .4, .7); hit('crunch', t + .3, .4, .7, to); }
      else if (k === 'tide') { [0, 4, 7, 11, 14, 19].forEach((n, i) => { voice(AUI.kal, t + i * .06, b + 12 + n, .2, 1, to); hit('drip', t + i * .06, .18, .8 + i * .12, to); }); whoosh(to, t, 400, 1500, .6, .4, .2, 1.2); voice(AUI.glh, t + .36, b + 19, .4, .8, to); }
      else if (k === 'echo') { [0, 7, 14].forEach((n, i) => { voice(AUI.vibes, t + i * .08, b + 12 + n, .3, 1, to); voice(AUI.vibes, t + .3 + i * .08, b + 12 + n, .3, .5, to); voice(AUI.vibes, t + .6 + i * .08, b + 12 + n, .3, .25, to); }); whoosh(to, t, 3600, 1500, .4, .2, .15, 1.2); voice(AUI.glh, t + .24, b + 24, .5, .7, to); }
      else { whoosh(to, t, 300, 2600, .5, .5, .06); hit('crackle', t + .1, .5, .9, to); run(to, t, 'lead', b, [0, 4, 7, 12, 16], .06, .95, .07); chord(to, t + .3, 'lead', b, [12, 16, 19], .28, .62); }
    }],
    powerEnd: [.2, 0, (t, o, to) => { run(to, t, 'oca', maj(60), [12, 7, 4, 0], .07, .55, .08); whoosh(to, t, 1800, 300, .35, .2); }],
    // ---- getting around
    pipe: [.2, 1, (t, o, to) => { if (o.door) { hit('wood', t, .4, .5, to); tn(to, t + .05, 'reed', 170, 240, .22, .08, .05); hit('thud', t + .3, .4, .9, to); } else { whoosh(to, t, 1500, 240, .42, .4, .04, 1.4); tn(to, t, 'tri', 330, 95, .36, .2, .02); } }],
    warped: [.2, 1, (t, o, to) => { whoosh(to, t, 260, 1500, .34, .36, .1, 1.4); tn(to, t, 'tri', 110, 330, .28, .24, .03); }],
    warp: [.3, 1, (t, o, to) => { E.dip(.2, 1.2); whoosh(to, t, 200, 6000, .9, .5, .5, .7); pn(to, t, 'box', 0, 14, .05, .5, 60); }],
    // ---- creatures & machines (kept quiet; distance does the rest)
    hop: [.12, 0, (t, o, to) => tn(to, t, 'sine', 230 * rr2(), 400, .07, .12)],
    screech: [.2, 0, (t, o, to) => { tn(to, t, 'p12', 1500, 860, .2, .13, .02); tn(to, t + .02, 'p25', 1210, 700, .2, .08, .02); }],
    spit: [.08, 0, (t, o, to) => { tn(to, t, 'tri', 520, 190, .1, .11); whoosh(to, t, 1700, 600, .09, .12, .004); }],
    snort: [.15, 0, (t, o, to) => { whoosh(to, t, 420, 260, .14, .5, .02, 1.6); whoosh(to, t + .17, 460, 240, .2, .55, .02, 1.6); tn(to, t, 'reed', 96, 70, .3, .16, .03); }],
    stone: [.15, 0, (t, o, to) => { hit('crunch', t, .16, .55, to); tn(to, t, 'tri', 260, 90, .18, .13); }],
    unstone: [.15, 0, (t, o, to) => { hit('crunch', t, .16, .8, to); tn(to, t, 'tri', 110, 260, .16, .16); }],
    puff: [.05, 0, (t, o, to) => { if (o.k === 'frost') voice(AUI.box, t, deg(8), .1, .2, to); whoosh(to, t, 1500, 420, .13, o.spit ? .28 : .42, .003); tn(to, t, 'tri', 300, 120, .08, o.spit ? .05 : .1); }],
    rumble: [.2, 0, (t, o, to) => hit('rumble', t, .34, 1, to, { d: .5 })],
    crush: [.1, 1, (t, o, to) => { hit('boom', t, .55, 1.35, to, { d: .5 }); hit('thud', t, .55, .7, to); hit('anvil', t, .08, .5, to); hit('crunch', t, .22, .6, to); }],
    cannon: [.1, 0, (t, o, to) => { hit('boom', t, .2, 2.1, to, { d: .28 }); whoosh(to, t, 1500, 400, .18, .34, .003); }],
    laser: [.12, 0, (t, o, to) => { tn(to, t, 'p12', 2300, 420, .12, .14); [108, 162.6].forEach((f, i) => tn(to, t, 'saw', f, f * .98, .8, i ? .05 : .08, .02)); whoosh(to, t, 2800, 2400, .7, .1, .03, 3); }],
    laserOff: [.12, 0, (t, o, to) => { if (o.st === 1) tn(to, t, 'sine', 260, 1150, .5, .07, .2); else tn(to, t, 'p12', 420, 110, .12, .05); }],
    crackle: [.1, 0, (t, o, to) => { hit('crackle', t, .5, 1.25, to); hit('shatter', t, .1, 1.8, to, { d: .12 }); }],
    riseStart: [1, 1, (t, o, to) => { E.dip(.55, 1); hit('rumble', t, .6, .62, to); hit('boom', t, .4, 1, to); [0, .26, .52].forEach(d => chord(to, t + d, 'brass', deg(0, 50), [0, 1, 12], .18, .62)); }],
    wallStart: [1, 1, (t, o, to) => { E.dip(.45, 1.1); hit('roar', t, .55, .62, to); hit('rumble', t, .5, .6, to); tn(to, t, 'saw', 55, 38, 1.2, .2, .1); }],
    // ---- bosses
    roar: [.18, 1, (t, o, to) => { hit('roar', t, .62, .92 * rr2(), to); hit('rumble', t, .26, .9, to); }],
    bossStart: [1, 1, (t, o, to) => { hit('boom', t, .6, .9, to); hit('timp', t, .5, .75, to); chord(to, t, 'brass', deg(0, 45), [0, 6, 12, 15], .7, .7); hit('crash', t, .25, .8, to); }],
    bossHit: [.08, 1, (t, o, to) => { hit('boom', t, .42, 1.8, to, { d: .35 }); hit('thud', t, .6, 1, to); hit('crunch', t, .3, 1.1, to); tn(to, t, 'p25', 900, 160, .22, .26); voice(AUI.lead, t + .03, deg(5, 60), .1, .8, to); voice(AUI.lead, t + .1, deg(7, 60), .14, .8, to); }],
    bossPhase: [.5, 1, (t, o, to) => { E.dip(.5, .9); hit('roar', t + .05, .75, .78, to); hit('boom', t, .5, 1, to); chord(to, t, 'brass', deg(0, 50), [0, 6, 11], .5, .55); tn(to, t, 'saw', 80, 320, .8, .14, .3); }],
    bossDying: [1, 1, (t, o, to) => { E.dip(.12, 2.2); hit('roar', t, .6, .66, to); [0, .32, .6, .85, 1.08, 1.28, 1.46, 1.62, 1.76, 1.88].forEach((d, i) => { hit('boom', t + d, .3 + i * .02, 1.4 + (i % 3) * .3, to, { d: .3 }); hit('crunch', t + d, .22, .8 + (i % 4) * .15, to); }); tn(to, t, 'saw', 220, 44, 2, .16, .05); whoosh(to, t + 1, 300, 5000, 1.1, .35, .9, .7); }],
    bossDead: [1, 1, (t, o, to) => { hit('boom', t, .85, .8, to); hit('crash', t, .42, .85, to); const b = maj(60); chord(to, t + .12, 'bell', b, [0, 7, 12, 16, 19], .8, .42); [0, 4, 7, 12, 16, 19, 24, 28, 31, 36].forEach((n, i) => voice(AUI.box, t + .25 + i * .07, b + n, .2, .5 - i * .03, to)); voice(AUI.flute, t + .3, b + 12, 1.2, .7, to); voice(AUI.flute, t + .3, b + 19, 1.2, .5, to); }],
    toll: [.3, 1, (t, o, to) => { [0, .62, 1.24].forEach((d, i) => { hit('anvil', t + d, .34, .3, to); voice({ ...AUI.bell, d: .7, fm: [2.41, 2.6, .4] }, t + d, 43, 1, 2.2 - i * .4, to); voice(AUI.bell, t + d, 55, 1, 1 - i * .2, to); }); }],
    // ---- hooks, rails, portals and other machines
    hook: [.06, 0, (t, o, to) => { hit('anvil', t, .16, 2.1, to, { d: .14 }); hit('wood', t, .34, 1.5, to); tn(to, t + .01, 'tri', 260, 540, .13, .2, .004, .05); voice(AUI.pluck, t + .02, deg(4, 60), .1, .7, to); whoosh(to, t, 900, 2600, .16, .24); }],
    swing: [.16, 0, (t, o, to) => { const k = o.v || .5; whoosh(to, t, 340 + 260 * k, 900 + 900 * k, .24, .1 + .2 * k, .09, 1.1); }],
    letgo: [.06, 0, (t, o, to) => { whoosh(to, t, 600, 4200, .26, .52, .03, .8); tn(to, t, 'tri', 300 * rr2(), 720, .14, .2); voice(AUI.pluck, t + .02, deg(Math.min(clmb(o.c || 1), 12) + 2, 60), .1, .6, to); }],
    grind: [.09, 0, (t, o, to) => { hit('anvil', t, .2, 1.75 * rr2(), to, { d: .2 }); hit('crackle', t, .45, 1.6, to); whoosh(to, t, 5200, 2600, .16, .24, .004); voice(AUI.ting, t + .02, deg(clmb(o.c || 1) + 2, 60), .1, .5, to); }],
    grindOff: [.09, 0, (t, o, to) => { hit('anvil', t, .09, 2.4, to, { d: .12 }); whoosh(to, t, 3400, 1200, .14, .18, .01); }],
    railhop: [.05, 0, (t, o, to) => { hit('anvil', t, .11, 2 * rr2(), to, { d: .12 }); whoosh(to, t, 900, 3400, .16, .36); tn(to, t, 'tri', 330 * rr2(), 700, .11, .22); }],
    portal: [.1, 1, (t, o, to) => { const m = deg(5, 60); tn(to, t, 'sine', 1500, 210, .13, .2, .004, .12); tn(to, t + .1, 'flute', 200, auHz(m + 12), .22, .22, .01, .14); whoosh(to, t, 5200, 700, .14, .34, .01, .8); whoosh(to, t + .1, 700, 5600, .24, .4, .03, .8); [0, 7, 12, 19].forEach((n, i) => voice(AUI.box, t + .13 + i * .04, m + n, .2, .4 - i * .06, to)); }],
    pop: [.02, 0, (t, o, to) => { const n = clmb(Math.max(1, o.c || 1)), m = deg(n, 60); if (o.b) { hit('drip', t, .4, .8 + n * .03, to); hit('plop', t, .3, 1.1, to); voice(AUI.oca, t + .02, m, .07, .6, to); if (o.hi) whoosh(to, t, 500, 1900, .16, .2); return; } hit('clap', t, .16, 1.7, to, { d: .06 }); hit('plop', t, .62, .9 + n * .045, to); tn(to, t, 'p50', auHz(m) * .7, auHz(m), .09, .16, .003, .03); voice(AUI.mar, t + .015, m, .1, .9, to); voice(AUI.ting, t + .05, m + 12, .1, .3 + Math.min(n, 10) * .03, to); if (o.hi) whoosh(to, t, 700, 3000, .16, .26); }],   // a row of balloons climbs the scale
    barrelIn: [.1, 0, (t, o, to) => { hit('wood', t, .5, .55, to); hit('conga', t, .3, .7, to); hit('wood', t + .07, .3, .7, to); tn(to, t + .04, 'reed', 130, 210, .16, .07, .03); }],
    fuse: [.04, 0, (t, o, to) => { hit('crackle', t, .3, 1.8, to, { d: .08 }); hit('wood', t, .16 + .1 * (o.k || 0), 1.2 + .5 * (o.k || 0), to); }],
    barrelOut: [.08, 1, (t, o, to) => { hit('boom', t, .42, 1.9, to, { d: .32 }); hit('conga', t, .4, .8, to); whoosh(to, t, 700, 5200, .32, .55, .006, .7); tn(to, t, 'p25', 190, 620, .16, .15, .003, .07); voice(AUI.brass, t + .02, deg(Math.min(clmb(o.c || 1), 9), 55), .09, .7, to); }],
    boost: [.08, 0, (t, o, to) => { whoosh(to, t, 600, 6200, .26, .5, .012, .8); tn(to, t, 'p25', 210, 860, .17, .13, .004, .11); [0, 2, 4].forEach((n, i) => voice(AUI.chip, t + i * .032, deg(n + 5, 60), .05, .55, to)); }],
    key: [.1, 1, (t, o, to) => { E.dip(.6, .45); hit('jing', t, .42, 1.25, to); hit('jing', t + .08, .3, 1.5, to); run(to, t, 'ting', maj(66), [7, 12, 16, 19, 24], .055, .85, .1); voice(AUI.bell, t + .23, maj(66) + 24, .4, .5, to); }],
    lock: [.1, 1, (t, o, to) => { hit('wood', t, .5, .5, to); hit('anvil', t, .2, .85, to, { d: .25 }); hit('wood', t + .09, .5, .72, to); hit('thud', t + .09, .5, .8, to); hit('rumble', t + .12, .2, 1.8, to, { d: .3 }); run(to, t + .14, 'harp', maj(62), [0, 4, 7, 12], .05, .8, .2); }],
    light: [.03, 1, (t, o, to) => { const a = Math.max(1, o.all || 1), k = clamp((o.n || 1) / a, 0, 1), m = deg(Math.round(k * 10), 57); whoosh(to, t, 240, 1500, .34, .6, .03, .7); hit('crackle', t + .04, .5, .8, to); tn(to, t, 'soft', 90, 190, .16, .3, .01); voice(AUI.bell, t + .05, m, .5, .8, to); voice(AUI.harp, t + .05, m - 12, .3, .6, to); if (k >= 1) { chord(to, t + .24, 'bell', maj(62), [0, 7, 12, 16], .6, .4); run(to, t + .24, 'box', maj(74), [0, 4, 7, 12], .06, .5); } }],   // each flame a step higher, the last one brings the chord
    snuff: [.1, 0, (t, o, to) => { whoosh(to, t, 3800, 500, .32, .34, .01, .7); tn(to, t, 'oca', auHz(deg(4, 57)), auHz(deg(0, 57)), .22, .14, .01, .2); }],
    barsOpen: [.2, 1, (t, o, to) => { hit('rumble', t, .5, 1.1, to, { d: .8 }); [0, .13, .25, .36].forEach((d, i) => hit('anvil', t + d, .16, .8 - i * .09, to, { d: .25 })); whoosh(to, t, 900, 260, .6, .3, .05, 1.6); hit('boom', t + .52, .34, 1.5, to, { d: .35 }); hit('thud', t + .52, .5, .8, to); run(to, t + .56, 'lead', maj(62), [7, 12], .1, .6, .09); }],
    letter: [.1, 1, (t, o, to) => { const b = maj(62), M = AULET, i = clamp(o.i | 0, 0, 4); E.dip(o.all ? .3 : .6, o.all ? 1.7 : .4); hit('jing', t, .2, 1.6, to); voice(AUI.lead, t, b + M[i], .2, .95, to); voice(AUI.bell, t, b + M[i] + 12, .5, .7, to); voice(AUI.box, t + .06, b + M[i] + 24, .2, .3, to);
      if (o.all) { const q = t + .42; M.forEach((n, k) => { const s = q + k * .15, d = k > 3 ? .8 : .13; voice(AUI.lead, s, b + n, d, 1, to); voice(AUI.brass, s, b + n - 12, d, .8, to); voice(AUI.box, s, b + n + 12, .2, .5, to); voice(AUI.bass, s, b - 24 + [0, 0, 7, 5, 0][k], d, .9, to); }); chord(to, q + .6, 'brass', b, [0, 4, 7], .8, .5); hit('crash', q + .6, .24, 1.1, to); run(to, q + .75, 'box', b + 12, [0, 4, 7, 12, 16, 19, 24], .055, .5); } }],   // E-M-B-E-R: five notes of one tune, whole once all five are found
    grav: [.1, 1, (t, o, to) => { const up = o.g < 0; tn(to, t, 'soft', up ? 150 : 520, up ? 560 : 130, .3, .34, .02, .26); tn(to, t + .03, 'flute', up ? 300 : 900, up ? 1120 : 260, .3, .12, .03, .26); whoosh(to, t, up ? 300 : 2600, up ? 2800 : 280, .4, .36, .08, .9); run(to, t + .16, 'glh', deg(0, 62), up ? [0, 7, 12] : [12, 7, 0], .06, .5, .16); }],
    seal: [.06, 1, (t, o, to) => { hit('thud', t, .5, 1.2, to); hit('wood', t, .5, .62, to); hit('glint', t, .2, o.p ? 1 : .75, to); const m = deg(o.p ? 7 : 5, 60); voice(AUI.bell, t + .01, m, .4, .8, to); voice(AUI.vibes, t + .06, m + (o.p ? 7 : -5), .3, .6, to); }],
    quicksand: [.14, 0, (t, o, to) => { hit('splash', t, .3, .42, to); whoosh(to, t, 900, 260, .4, .4, .03, .7); tn(to, t, 'sine', 170, 70, .24, .26, .01); }],
    mud: [.07, 0, (t, o, to) => { hit('plop', t, .4, .62 * rr2(), to); whoosh(to, t, 380, 1100, .16, .3, .02, .9); }],
    // ---- powers
    zap: [.06, 1, (t, o, to) => { const n = o.n || 0; hit('crackle', t, .7, 1.7, to); whoosh(to, t, 6200, 2400, .14, .3, .003, .7); tn(to, t, 'p12', 2600, 240, .1, .24, .002); tn(to, t, 'saw', 110, 96, .16, .16, .002); for (let i = 0; i < n; i++) { const s = t + .03 + i * .055; tn(to, s, 'p25', 3000 - i * 300, 380, .08, .16, .002); voice(AUI.chip, s, deg(5 + i * 2, 62), .06, .8, to); hit('crackle', s, .4, 2, to, { d: .08 }); } }],
    roll: [.1, 0, (t, o, to) => { hit('crunch', t, .4, .7, to); hit('rumble', t, .7, 1.7, to, { d: .85, a: .03 }); for (let i = 0; i < 6; i++) hit('thud', t + .06 + i * .125, .3 - i * .03, .95 + (i & 1) * .15, to); tn(to, t, 'soft', 140, 70, .7, .2, .02); }],
    blow: [.08, 0, (t, o, to) => { tn(to, t, 'sine', 240, 610, .2, .26, .02, .18); tn(to, t + .05, 'flute', 480, 900, .14, .08, .02); whoosh(to, t, 700, 1500, .2, .2, .04, 1.3); hit('drip', t + .17, .22, 1.3, to); }],
    echoSet: [.1, 1, (t, o, to) => { whoosh(to, t, 1800, 3600, .24, .16, .1, 1.2); [12, 7, 14].forEach((n, i) => voice(AUI.glh, t + i * .06, deg(0, 62) + n, .16, .8 - i * .15, to)); }],
    echo: [.1, 1, (t, o, to) => { whoosh(to, t, 500, 5200, .1, .4, .1, .8); tn(to, t, 'sine', 1300, 330, .16, .2, .05, .16); [14, 7, 12].forEach((n, i) => voice(AUI.glh, t + .07 + i * .045, deg(0, 62) + n, .14, .9, to)); voice(AUI.bell, t + .2, deg(5, 62), .5, .7, to); hit('glint', t + .2, .16, 1.2, to); }],
    echoTick: [.1, 0, (t, o, to) => voice(AUI.glh, t, deg(5 + (o.n || 0), 62), .06, .55, to)],
    wind2: [.4, 1, (t, o, to) => { E.dip(.25, 1.1); hit('thud', t, .6, .85, to); hit('thud', t + .16, .4, .8, to); whoosh(to, t + .1, 260, 3800, .6, .5, .3, .7); run(to, t + .24, 'horn', maj(55), [0, 7, 12], .1, 1.1, .14); chord(to, t + .54, 'lead', maj(62), [0, 7, 12, 16], .5, .5); run(to, t + .54, 'box', maj(74), [0, 4, 7, 12], .06, .45); }],
    // ---- voices of the new guardians: AU.event picks one by land
    roarBot: [.18, 1, (t, o, to) => { [92, 93.4, 184.6].forEach((f, i) => tn(to, t, 'saw', f * 1.25, f * .8, .7, i ? .16 : .24, .02)); hit('roar', t, .3, 1.35, to); [0, .13, .26].forEach((d, i) => tn(to, t + d, 'p12', 1320 - i * 220, 1300 - i * 220, .07, .12)); whoosh(to, t, 3200, 2600, .5, .14, .02, 3); }],
    roarLaugh: [.3, 1, (t, o, to) => { [12, 9, 7, 9, 5, 2].forEach((n, i) => { const s = t + i * .105; voice(AUI.fair, s, deg(0, 50) + n, .06, 1.5 - i * .1, to); voice(AUI.reed, s, deg(0, 50) + n - 12, .06, 1, to); hit('clap', s, .1, .8, to); }); tn(to, t + .7, 'reed', 300, 140, .2, .2, .01); hit('roar', t, .22, 1.3, to); }],
    roarPaper: [.2, 1, (t, o, to) => { for (let i = 0; i < 6; i++) hit('page', t + i * .075, .5 - i * .05, .7 + (i % 3) * .2, to); whoosh(to, t, 1200, 380, .8, .4, .12, 1.8); tn(to, t, 'reed', 82, 64, .7, .26, .06); hit('roar', t, .24, .62, to); }],
    roarGlass: [.2, 1, (t, o, to) => { hit('shatter', t, .4, .8, to); [0, 1, 6, 13].forEach((n, i) => voice(AUI.glh, t + i * .015, deg(5, 62) + n, .6, .9, to)); tn(to, t, 'sine', 2300, 1500, .6, .1, .05); hit('roar', t, .28, 1.15, to); }],
    roarDeep: [.2, 1, (t, o, to) => { tn(to, t, 'soft', 62, 38, 1, .5, .08); tn(to, t, 'aah', 196, 131, .9, .16, .12); tn(to, t + .03, 'aah', 208, 123, .9, .14, .12); tn(to, t + .02, 'aah', 415, 262, .7, .13, .1); whoosh(to, t, 300, 1500, .9, .34, .3, 1.4); hit('roar', t, .3, .5, to); }],
    roarFire: [.18, 1, (t, o, to) => { hit('roar', t, .6, .84 * rr2(), to); whoosh(to, t, 260, 1700, .7, .7, .12, .7); hit('crackle', t + .1, .7, .7, to); hit('crackle', t + .3, .6, .8, to); hit('rumble', t, .3, .8, to); }],
    roarCroak: [.18, 1, (t, o, to) => { for (let i = 0; i < 7; i++) { hit('ge', t + i * .055, .42 - i * .03, 1.1 + i * .05, to, { d: .12 }); hit('plop', t + i * .055, .2, .5, to); } hit('roar', t, .4, .7, to); tn(to, t, 'reed', 110, 58, .5, .22, .02); }],
    roarSand: [.18, 1, (t, o, to) => { hit('roar', t, .5, .74 * rr2(), to); whoosh(to, t, 5200, 2300, .9, .4, .08, .8); for (let i = 0; i < 8; i++) hit('jing', t + i * .06, .12, 1.3, to, { d: .05 }); hit('rumble', t, .3, .9, to); }],
    roarNull: [.18, 1, (t, o, to) => { for (let i = 0; i < 7; i++) { const s = t + i * .07 + (i % 3) * .012; hit('noise', s, .26, .5 + (i * 7 % 5) * .3, to, { f: 700 + (i * 5 % 7) * 600, q: 1.2, d: .035, off: i * .1 }); tn(to, s, 'p12', 220 * (1 + i * 5 % 4), 60, .05, .14, .002); } tn(to, t, 'saw', 49, 46, .7, .3, .02); hit('roar', t, .4, .55, to); }],
    // ---- their tells: what a snort or a screech becomes while such a guardian fights
    tellBot: [.15, 0, (t, o, to) => { [0, .09, .2].forEach((d, i) => { tn(to, t + d, 'p25', 180 + i * 70, 300 + i * 90, .07, .16, .004); hit('type', t + d, .2, .8, to); }); tn(to, t, 'saw', 70, 130, .3, .14, .03); }],
    tellJest: [.15, 0, (t, o, to) => { [0, .07, .14, .21].forEach((d, i) => voice(AUI.fair, t + d, deg(4 - (i & 1) * 2 + (i >> 1), 60), .05, 1, to)); hit('snare', t, .12, 1.3, to); hit('snare', t + .1, .16, 1.3, to); hit('cow', t + .2, .2, 1.2, to); }],
    tellPaper: [.15, 0, (t, o, to) => { [0, .09, .19].forEach((d, i) => hit('page', t + d, .34 + i * .05, .8 + i * .2, to)); tn(to, t, 'reed', 120, 88, .26, .12, .03); }],
    tellGlass: [.15, 1, (t, o, to) => { [0, .06, .12].forEach((d, i) => voice(AUI.glh, t + d, deg(3 + i * 2, 64), .12, .8, to)); hit('glint', t + .12, .2, .9, to); }],
    tellDeep: [.15, 1, (t, o, to) => { tn(to, t, 'soft', 70, 118, .36, .34, .05); tn(to, t + .02, 'aah', 140, 233, .34, .09, .08); tn(to, t + .03, 'aah', 311, 466, .3, .2, .06); }],
    tellFire: [.15, 0, (t, o, to) => { whoosh(to, t, 380, 1500, .34, .5, .14, .8); hit('crackle', t + .05, .5, .9, to); tn(to, t, 'reed', 84, 120, .3, .14, .05); }],
    tellCroak: [.15, 0, (t, o, to) => { for (let i = 0; i < 4; i++) hit('ge', t + i * .06, .34, 1.2 + i * .16, to, { d: .09 }); tn(to, t, 'reed', 96, 150, .26, .18, .03); hit('plop', t + .24, .34, .8, to); }],
    tellSand: [.15, 0, (t, o, to) => { whoosh(to, t, 1500, 5200, .36, .36, .18, .8); for (let i = 0; i < 6; i++) hit('jing', t + i * .05, .06 + i * .02, 1.3, to, { d: .05 }); tn(to, t, 'reed', 88, 70, .3, .12, .04); }],
    tellNull: [.15, 0, (t, o, to) => { for (let i = 0; i < 5; i++) hit('noise', t + i * .055, .24, .7 + (i * 3 % 4) * .3, to, { f: 900 + (i * 5 % 4) * 900, q: 1.3, d: .025, off: i * .13 }); tn(to, t, 'p12', 98, 196, .28, .13, .02); }],
    bossBare: [.2, 1, (t, o, to) => { hit('crunch', t, .22, 1.3, to); hit('glint', t, .2, .8, to); [0, .08].forEach((d, i) => { voice(AUI.vibes, t + d, deg(5 + i * 3, 62), .3, .9, to); voice(AUI.ting, t + d, deg(10 + i * 3, 62), .1, .5, to); }); }],   // its weak spot lies open: now!
    scribble: [.12, 0, (t, o, to) => { for (let i = 0; i < 6; i++) whoosh(to, t + i * .05, 2300 + (i & 1) * 1500, 3400 - (i & 1) * 1200, .04, .3, .008, 2.4); hit('type', t, .24, .8, to); }],
    gulp: [.2, 0, (t, o, to) => { whoosh(to, t, 300, 900, .2, .4, .1, 1); tn(to, t + .1, 'sine', 330, 90, .16, .34, .01, .14); hit('plop', t + .2, .6, .55, to); hit('ge', t + .22, .5, 1.1, to, { d: .2 }); }],
    mireSing: [.5, 1, (t, o, to) => { [[7, 0, .46], [8, .42, .4], [5, .8, .8]].forEach(([n, d, l], i, a) => { voice(AUI.ether, t + d, deg(n, 57), l, 1.5, to, i ? deg(a[i - 1][0], 57) : 0); voice(AUI.glh, t + d, deg(n - 2, 57), l, .7, to); }); whoosh(to, t, 260, 900, 1.2, .3, .5, 1.4); }],   // Mother Mire sings her vines up: three notes, then she opens
    strike: [.1, 1, (t, o, to) => { whoosh(to, t, 3000, 900, .12, .34, .02, 1.4); hit('type', t + .08, .5, .6, to); hit('thud', t + .08, .5, 1.05, to); hit('page', t + .1, .4, .8, to); }],
    fanfare: [.4, 1, (t, o, to) => { [[0, 0], [0, .12], [7, .24]].forEach(([n, d], i) => { voice(AUI.brass, t + d, deg(0, 50) + n, i > 1 ? .4 : .07, 1, to); voice(AUI.brass, t + d, deg(0, 50) + n + 7, i > 1 ? .4 : .07, .7, to); }); hit('snare', t, .2, 1, to); hit('snare', t + .12, .2, 1, to); hit('timp', t + .24, .36, 1, to); }],
    // ---- a small shelf of extras for land files: emit(W, 'gong', x, y) is enough
    gong: [.3, 1, (t, o, to) => { hit('boom', t, .3, 1.3, to); voice({ ...AUI.bell, d: .8, fm: [1.41, 2.2, .7] }, t, 45, 1, 2, to); voice({ ...AUI.bell, d: .6, fm: [2.76, 1.6, .5] }, t, 57, 1, .9, to); hit('crash', t, .1, .5, to); }],
    whip: [.08, 0, (t, o, to) => { whoosh(to, t, 700, 5200, .12, .34, .06, 1.2); hit('clap', t + .1, .4, 1.5, to, { d: .07 }); hit('wood', t + .1, .3, 1.8, to); }],
    honk: [.1, 0, (t, o, to) => { [0, .1].forEach((d, i) => { voice(AUI.reed, t + d, 58 - i * 5, .06, 1.1, to); voice(AUI.acc, t + d, 54 - i * 5, .06, .8, to); }); }],
    buzz: [.12, 0, (t, o, to) => { [118, 119.6, 237].forEach(f => tn(to, t, 'saw', f, f * .97, .28, .1, .01)); hit('crackle', t, .5, 1.5, to); }],
    charge: [.2, 0, (t, o, to) => { tn(to, t, 'p25', 120, 900, .55, .13, .1, .55); tn(to, t, 'sine', 240, 1800, .55, .12, .1, .55); whoosh(to, t, 500, 4200, .55, .22, .3, 1.4); }],
    squeak: [.1, 0, (t, o, to) => { tn(to, t, 'sine', 900 * rr2(), 1500, .06, .14); tn(to, t + .07, 'sine', 1200, 1900, .05, .1); }],
    flutter: [.14, 0, (t, o, to) => { for (let i = 0; i < 5; i++) whoosh(to, t + i * .045, 900, 1700, .035, .22 - i * .03, .008, 1.3); }],
    pageflip: [.08, 0, (t, o, to) => { hit('page', t, .55, 1 * rr2(), to); hit('wood', t + .11, .08, 1.7, to); }],
    stamp: [.1, 1, (t, o, to) => { hit('thud', t, .7, .9, to); hit('wood', t, .5, .5, to); hit('type', t + .015, .4, .7, to); }],
    typing: [.05, 0, (t, o, to) => { hit('type', t, .5, .95 * rr2(), to); if (o.bell) voice(AUI.ting, t + .06, 96, .1, .5, to); }],
    gears: [.14, 0, (t, o, to) => { for (let i = 0; i < 4; i++) hit('wood', t + i * .05, .22, 1.3 + (i & 1) * .3, to); hit('anvil', t, .07, 1.6, to, { d: .1 }); }],
    sizzle: [.14, 0, (t, o, to) => { whoosh(to, t, 6200, 3600, .4, .22, .02, .7); hit('crackle', t, .5, 1.6, to); }],
    chime: [.08, 1, (t, o, to) => { [0, 2, 5].forEach((n, i) => voice(AUI.vibes, t + i * .05, deg(5 + n + (o.n || 0), 60), .3, .6 - i * .1, to)); }],
    drums: [.2, 0, (t, o, to) => { [0, .12, .18, .3].forEach((d, i) => { hit('ge', t + d, .5, 1 + (i & 1) * .3, to); hit('na', t + d, .2, 1, to); }); }],
    alarm: [.3, 0, (t, o, to) => { for (let i = 0; i < 4; i++) tn(to, t + i * .11, 'p25', i & 1 ? 660 : 880, i & 1 ? 650 : 870, .08, .12, .004); }],
    gust: [.45, 0, (t, o, to) => { whoosh(to, t, 360, 1500, .6, .5, .2, 1.1); whoosh(to, t + .15, 1200, 420, .6, .26, .15, 1.4); }],
    slash: [.06, 0, (t, o, to) => { whoosh(to, t, 1200, 6500, .12, .44, .012, 1); hit('glint', t + .03, .14, 1.3, to, { d: .16 }); }],
    snare: [.1, 0, (t, o, to) => { hit('snare', t, .4, 1, to); }],
    flare: [.1, 1, (t, o, to) => { whoosh(to, t, 300, 2600, .36, .55, .02, .7); hit('crackle', t + .03, .6, .9, to); hit('thud', t, .3, 1.1, to); }],
    burst: [.06, 1, (t, o, to) => { hit('boom', t, .36, 2, to, { d: .3 }); hit('crackle', t, .5, 1, to); whoosh(to, t, 2600, 500, .22, .4, .003); }],
    // ---- menus
    charmOn: [.05, 1, (t, o, to) => { hit('wood', t, .2, 1.3, to); hit('jing', t, .14, 1.5, to); run(to, t + .02, 'kal', maj(66), [0, 7, 12, 14], .05, .8, .15); voice(AUI.glh, t + .2, maj(66) + 19, .2, .5, to); }],
    charmOff: [.05, 0, (t, o, to) => { hit('wood', t, .2, 1, to); run(to, t + .02, 'kal', maj(66), [7, 0], .07, .7, .12); }],
    feat: [.3, 1, (t, o, to) => { E.dip(.45, 1); const b = maj(62); hit('timp', t, .3, auHz(b) / auHz(62), to); [[0, 0], [7, .1], [5, .2], [12, .32]].forEach(([n, d], i) => { voice(AUI.horn, t + d, b + n, i > 2 ? .6 : .09, 1, to); voice(AUI.vibes, t + d, b + n + 12, .3, .6, to); }); chord(to, t + .32, 'horn', b, [0, 4, 7], .6, .45); run(to, t + .42, 'box', b + 24, [0, 4, 7, 12], .06, .4); hit('crash', t + .32, .12, 1.3, to); }],
    tab: [.03, 0, (t, o, to) => { hit('page', t, .2, 1.4, to); voice(AUI.ting, t, deg(o.n === undefined ? 6 : o.n, 64), .08, .42, to); }],
    page: [.05, 0, (t, o, to) => { hit('page', t, .34, 1.05, to); voice(AUI.kal, t + .06, deg((o.d || 1) > 0 ? 7 : 3, 60), .1, .5, to); }],
    ui: [.03, 0, (t, o, to) => { hit('wood', t, .16, 1.5, to); voice(AUI.ting, t, deg(o.n || 5, 64), .08, .5, to); }],
    uiBack: [.03, 0, (t, o, to) => { hit('wood', t, .16, 1.1, to); voice(AUI.ting, t, deg(4, 64), .08, .45, to); voice(AUI.ting, t + .05, deg(2, 64), .08, .4, to); }],
    count: [.028, 0, (t, o, to) => { hit('wood', t, .1, 1.9, to); voice(AUI.ting, t, deg(5 + Math.round((o.p || 0) * 8), 64), .06, .34, to); }],
    star: [.05, 1, (t, o, to) => { const m = maj(66) + [0, 4, 7, 12][clamp((o.n || 1) - 1, 0, 3)]; voice(AUI.bell, t, m, .4, .75, to); voice(AUI.box, t + .06, m + 12, .3, .5, to); whoosh(to, t, 1500, 5200, .2, .2); hit('thud', t, .3, 1.4, to); }],
    medal: [.1, 1, (t, o, to) => { const n = clamp(o.n || 1, 1, 3), b = maj(62); hit('anvil', t, .16, 1.4 + n * .12, to); hit('thud', t, .4, 1.1, to); chord(to, t, 'bell', b, [0, 4, 7, 12].slice(0, n + 1), .5, .5); run(to, t + .1, 'box', b + 12, [0, 4, 7, 12, 16, 19, 24].slice(0, 1 + n * 2), .06, .5); if (n > 2) { chord(to, t + .1, 'lead', b, [7, 12, 16], .5, .5); hit('crash', t + .08, .25, 1.15, to); } }],
    buy: [.1, 1, (t, o, to) => { pn(to, t, 'ting', 3, 9, .032, .6, 69); chord(to, t + .24, 'pluck', maj(66), [0, 4, 7, 12], .2, .55); voice(AUI.bell, t + .24, maj(78), .4, .4, to); }],
    deny: [.12, 0, (t, o, to) => { [0, .11].forEach((d, i) => { voice(AUI.reed, t + d, 51 - i * 2, .08, .9, to); voice(AUI.reed, t + d, 57 - i * 2, .08, .6, to); }); }],
    unlock: [.3, 1, (t, o, to) => { E.dip(.5, .9); run(to, t, 'lead', maj(62), [0, 7, 4, 7, 12], .08, .8, .07); chord(to, t + .4, 'bell', maj(62), [0, 7, 12, 16], .6, .5); hit('crash', t + .4, .16, 1.3, to); }],
    start: [.3, 1, (t, o, to) => { whoosh(to, t, 300, 3400, .5, .45, .2); run(to, t, 'harp', maj(57), [0, 7, 12, 14, 19, 24], .045, .8, .2); }],
  };
  // level trims, measured offline (node tools/song.mjs --sfx): what you hear every second stays under what you hear once a stage
  const MIX = { laserOff: 1.3, toc: 1.4, key: .8, lock: .8, light: .8, barsOpen: .85, grav: .55, seal: .75, portal: .68, pop: .8, zap: .72, roll: .68, blow: .7, echoSet: .7, echo: .62, quicksand: .75, barrelOut: .8, drums: .45, gong: .75, pageflip: .5, tellPaper: .64, tellGlass: .7, tellDeep: .66, tellJest: 1.05, tellCroak: .9, tellSand: .88, tellFire: 1.35, tellNull: 2.4, bossBare: .6, scribble: 1.2, strike: .8, fanfare: .8, gulp: .5, roarBot: .75, roarLaugh: .72, roarPaper: .64, roarGlass: .68, roarDeep: .56, roarFire: .76, roarCroak: .82, roarSand: .76, roarNull: .84, charmOn: .6, charmOff: .7, page: .75, flutter: 3, alarm: 2.2, grindOff: 1.6, fuse: 3.6, gears: 1.3, honk: .8, spit: 1.7, snort: 1.4, screech: 1.35, rumble: 1.6, crackle: 1.25, laser: 1.25, gust: 1.3, slash: 1.4, tellBot: 1.3, phase: 1.3, mireSing: .55, tick: 1.4, clank: 1.4, bonk: 1.2, charge: 1.15, die: .8, goal: .85, bossDead: .8, bossStart: .85, bossPhase: .85, bossDying: .85, toll: .75, riseStart: .85, wallStart: .88, bloom: .8, relic: .9, letter: .9 };
  // the rail sings while you ride it: hiss and joints from a loop, a fifth in the song's key on top. v = speed, 0 = silence at once
  let rl = null; E.rail = (v, x = 0) => {
    const t = c.currentTime; if (!v || E.mute || !E.sv) { if (rl) { const r = rl; rl = null; at(r.g.gain, 0, .006); for (const o of r.o) o.stop(t + .07); r.q.end = t + .07; } return; }
    const k = clamp(v / 335, .2, 1); if (!rl) { const g = G(0, null), p = pan(x, E.dry, g), sg = G(.085, g), f = F('bandpass', 2600, .5, g), b = c.createBufferSource(); b.buffer = buf('rail'); b.loop = true; b.loopEnd = b.buffer.duration * .94; b.connect(f); b.start(t); const m = auHz(deg(0, 45)), o = [1, 1.5, 3.01].map(r => { const o = osc('soft', m * r, t, t + 600); o.connect(sg); return o; }); const q = hold(b, 1 / 0, () => { p.disconnect(); g.disconnect(); }); rl = { q, g, p, f, b, sg, o: [b, ...o], k: -1, x: 9 }; g.gain.setValueAtTime(0, t); }
    if (Math.abs(k - rl.k) > .02) { rl.k = k; at(rl.g.gain, .1 + .15 * k, .03); at(rl.f.frequency, 1100 + 1900 * k, .04); at(rl.b.playbackRate, .62 + .62 * k, .04); rl.o.forEach((o, i) => { if (i) at(o.detune, (k - .6) * 260, .06); }); } if (Math.abs(x - rl.x) > .04) { rl.x = x; at(rl.p.pan, x, .05); }
  };
  // what comes again and again (steam, a typewriter, dash after dash) steps back until it has been quiet for a while: name → [softest share, how many in five seconds or so are still fine]
  const TIRED = { coin: [.65, 10], dash: [.62, 4], land: [.6, 4], jump: [.7, 5], wallJump: [.7, 4], pound: [.7, 4], skid: [.6, 3], stroke: [.6, 4], splash: [.55, 3], hop: [.7, 4], gust: [.5, 3], typing: [.45, 4], thud: [.6, 3], laserOff: [.5, 3], stone: [.6, 3], unstone: [.6, 3], crumble: [.6, 3], puff: [.65, 3], hook: [.7, 4], letgo: [.7, 4], railhop: [.7, 4], grind: [.7, 4], brick: [.7, 4] }, tired = {};
  const CUE = /^(tell|snort$|screech$|charge$|alarm$|mireSing$|scribble$)/;                                            // a guardian draws breath: the band makes room for it
  E.sfx = (name, o, x = 0, vol = 1, ui = 0) => {
    const q = E.fx[name]; if (!q || E.mute || !E.sv || vol < .03) return; const t = c.currentTime + .004; if (t - (E.last[name] === undefined ? -9 : E.last[name]) < q[0] || E.nv > 180) return; E.last[name] = t; const Z = TIRED[name]; if (Z) { const q = tired[name] || (tired[name] = [0, t]); q[0] = q[0] * Math.exp((q[1] - t) / 5) + 1; q[1] = t; vol *= Math.max(Z[0], 1 / (1 + .1 * Math.max(0, q[0] - Z[1]))); } if (o && o.cue && CUE.test(name)) { E.dip(.66, .3); vol *= 1.2; }
    const g = G(vol * (MIX[name] || 1), null), d = ui ? E.ui : E.dry; if (Math.abs(x) > .05) pan(x, d, g); else g.connect(d); if (q[1]) g.connect(E.sRev);
    q[2](t, o || {}, g); E.trash.push([t + 4.5, g]);
  };
  // test doors: one note, one chord, one drum (tools/song.mjs)
  E.note = (n, m, d = .5) => { const I = AUI[n]; if (I.k) { const C = auChord('A'); C.tn = {}; pad(I, .05, C, 1.2, 1, E.dry, E.dry); } else voice(I, .05, m, d, 1, E.dry); }; E.drum = l => hit(AUK[l][0], .05, AUK[l][1], AUK[l][3], E.dry);
  return E;
}

// ---------------------------------------------------------------- public API: safe before any gesture, without Web Audio, and to call every frame
// is a swapping block on screen? (its clicks mean nothing otherwise)
const auSwap = W => { const c0 = Math.floor(V.x / T), c1 = Math.floor((V.x + V.vw / V.zoom) / T), r0 = Math.floor(V.y / T), r1 = Math.floor((V.y + V.vh / V.zoom) / T); for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const t = tAt(W, c, r); if (t === PHA || t === PHB) return 1; } return 0; };
// the click of the stage's own clock (it is always sent from the hero's place); a guardian's countdown or a foe's ticking comes from somewhere else and is always heard
const auClock = (n, e, W) => W.L.def.phase && (n === 'tick' ? e.x === W.P.px && e.y === W.P.py : n === 'phase' && Math.abs(e.x - W.P.px) < 12 && Math.abs(e.y - W.P.py) < 20);
const AUUI = /^(ui|uiBack|count|star|medal|buy|deny|unlock|start|charmOn|charmOff|feat|tab|page)$/;
// the same event can sound different by what it did
const AUALT = { unlock: () => 'lock', mireOpen: () => 'bossBare', gravEnd: () => 'grav', tick: (e, W) => W.arena === 1 && !auClock('tick', e, W) ? 'toc' : 'tick', combo: e => e.n % (e.n >= 16 ? 8 : 4) ? '' : 'combo', jump: e => e.swing ? 'letgo' : e.rail ? 'railhop' : e.sand ? 'mud' : 'jump', stroke: e => e.sand ? 'mud' : 'stroke', splash: e => e.sand ? 'quicksand' : 'splash', load: e => e.barrel ? 'barrelIn' : 'load', launch: e => e.barrel ? 'barrelOut' : 'launch', shoot: e => e.k === 'tide' ? 'blow' : 'shoot', phase: e => e.seal ? 'seal' : 'phase', page: () => 'pageflip', roar: (e, W) => AUROAR[themeKey(W)] || 'roar', snort: (e, W) => W.arena === 1 && AUTELL[themeKey(W)] || 'snort', screech: (e, W) => W.arena === 1 && AUTELL[themeKey(W)] || 'screech' };
const AUTELL = { volt: 'tellBot', fair: 'tellJest', ink: 'tellPaper', mirror: 'tellGlass', geode: 'tellGlass', astral: 'tellDeep', trench: 'tellDeep', sun: 'tellFire', magma: 'tellFire', bog: 'tellCroak', dune: 'tellSand', nul: 'tellNull' };
const AUROAR = { volt: 'roarBot', fair: 'roarLaugh', ink: 'roarPaper', mirror: 'roarGlass', geode: 'roarGlass', astral: 'roarDeep', trench: 'roarDeep', sun: 'roarFire', magma: 'roarFire', bog: 'roarCroak', dune: 'roarSand', nul: 'roarNull' };
const AUFUSE = [.5, 1, 1.45, 1.8, 2.1, 2.3, 2.45, 2.6, 2.72];                                                    // a barrel's fuse, ticking faster and faster
const AU = {
  E: null, want: 'none', o: { mute: 0, m: .7, s: .9 }, tap: -1e9, hid: 0, dead: 0, armed: 0, n: 0, pt: 0, zt: 0, la: .2, W: null, sw: 0, fu: 0, et: 0,
  init() {
    if (this.dead > 5 || typeof window === 'undefined' || this.dead && performance.now() - this.tap < 900) return; this.tap = performance.now(); if (this.E && this.E.c.state === 'closed') { clearInterval(this.tm); this.E = null; }
    try {
      if (!this.E) { const C = window.AudioContext || window.webkitAudioContext; if (!C) { this.dead = 9; return; } const c = new C({ latencyHint: 'interactive' }), E = this.E = auEngine(c, c.destination); c.onstatechange = () => { if (this.hid && c.state === 'running') this.suspend(); }; this.apply(); E.out.gain.value = this.o.mute ? 0 : 1; E.play(this.want); this.tm = setInterval(() => this.pump(), 25); }
      this.wake();
    } catch (e) { this.dead++; this.E = null; }                                                 // no device just now: later taps try again, a few times
  },
  // browsers only unlock audio on certain gesture events, and may re-suspend it (calls, bluetooth): listen for all of them, forever
  arm() { if (this.armed || typeof document === 'undefined') return; this.armed = 1; const f = () => { if (!this.E || this.E.c.state !== 'running') this.init(); }; for (const k of ['pointerup', 'touchend', 'mousedown', 'keydown', 'click']) addEventListener(k, f, { capture: true, passive: true }); },
  off() { const o = this.o; return o.mute || !(o.m > 0 || o.s > 0); },                                              // muted, or both sliders at zero: let the whole context sleep
  wake() { const E = this.E; if (E && !this.hid && !this.off() && E.c.state !== 'running' && E.c.state !== 'closed') try { const p = E.c.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} },
  resume() { this.hid = 0; this.wake(); },
  suspend() { this.hid = 1; const E = this.E; if (E && E.c.state !== 'closed') { const p = E.c.suspend(); if (p && p.catch) p.catch(() => {}); } },
  pump(ahead) {
    const E = this.E, n = performance.now(), gap = n - this.pt; this.pt = n; if (!E || this.hid) return;
    if (E.c.state !== 'running') { if (!this.off() && n - this.zt > 500) { this.zt = n; this.wake(); } return; }   // a call or another app took the sound: keep asking for it back
    this.la = clamp(Math.max(gap / 500, this.la * .98), .2, .7);                                                  // slow frames starve this timer: look further ahead while they last
    try { this.loops(); E.run(E.c.currentTime + (ahead || this.la)); if (E.q.length && !ahead) E.warm(1); } catch (e) { if (!this.err) { this.err = 1; console.error('audio', e); } }
  },
  lv(m, s) { const f = v => 1.55 * Math.max(0, Math.min(1, v)) ** 1.6; return [f(m) * 1.16, f(s) * .62]; },         // slider positions → bus gains (tools/song.mjs measures with the same ones)
  apply() { if (this.E) { this.E.vol(...this.lv(this.o.m, this.o.s)); this.setMute(this.o.mute); } },
  // silent players shouldn't pay for a synth: once faded out, the whole context sleeps
  setMute(b) { this.o.mute = b ? 1 : 0; const E = this.E; if (!E) return; E.setMute(this.o.mute); if (!this.off()) this.wake(); else setTimeout(() => { if (this.off() && E.c.state === 'running') E.c.suspend().catch(() => {}); }, 300); },
  setVol(m, s) { if (m !== undefined) this.o.m = +m || 0; if (s !== undefined) this.o.s = +s || 0; this.apply(); },
  music(id) { this.arm(); this.want = id; const E = this.E; if (!E) return; if (/^(title|map|win|none)$/.test(id)) E.mood({ fever: 0, combo: 0, under: 0, over: 0, low: 0, paused: 0 }); E.play(id); this.pump(.8); this.soon(id); },   // a stage start, respawn or new room is followed by the longest frames of the game: bank the notes first
  // what the stage's other rooms, its boss, or the land you stand on in the map will play: prepared between frames
  soon(id) { const E = this.E, k = n => { if (AUD[n] && n !== id) E.need(n); }; try { if (Game.mode === 'play' && Game.W) { const D = Game.W.L.def; for (const r in D.rooms || {}) k(THEMES[D.rooms[r].theme || D.theme].music); if (D.boss) k(AUD['boss' + D.id] ? 'boss' + D.id : AUD['boss' + D.world] ? 'boss' + D.world : 'boss'); } else if (/^(map|title)$/.test(id) && Save.d.last) k(THEMES[landOf(Save.d.last)].music); } catch (e) {} },
  mood(o) { if (this.E) { this.E.mood(o); this.loops(); } },
  // sounds that follow the hero instead of an event: the singing rail, the swing, a barrel's fuse, a fading afterimage
  loops() {
    const E = this.E, W = this.W; if (!E || !W) return; const on = this.live() && !E.mo.paused && Game.W === W && Game.mode === 'play' && W.state === 'play', P = W.P; if (Game.W !== W) this.W = null;
    if (!on) { E.rail(0); return; } const x = clamp(((P.x - V.x) / (V.vw / V.zoom || 480) - .5) * 1.2, -.6, .6) || 0; E.rail(P.st === 'play' && P.rail ? Math.max(40, Math.abs(P.rv)) : 0, x);
    if (P.hook) { const s = P.ha > 0 ? 1 : -1; if (this.sw && s !== this.sw && Math.abs(P.hw * P.hl) > 60) E.sfx('swing', { v: Math.min(1, Math.abs(P.hw * P.hl) / 335) }, x); this.sw = s; } else this.sw = 0;
    if (P.st === 'barrel') { if (P.sT > AUFUSE[this.fu]) { E.sfx('fuse', { k: this.fu / 9 }, x); this.fu++; } } else this.fu = 0;
    const et = P.et > 0 && P.et < 1.6 ? Math.ceil(P.et * 2) : 0; if (et && et < this.et) E.sfx('echoTick', { n: et }, x, .8); this.et = P.et > 0 ? et || 9 : 0;
  },
  live() { const E = this.E; return E && !this.off() && !this.hid && (E.c.state === 'running' || performance.now() - this.tap < 400); },
  sfx(name, o) { if (this.live()) try { this.E.sfx(name, o, 0, 1, AUUI.test(name) ? 1 : 0); } catch (e) {} },
  // game events: panned by screen position, fading out beyond the edges of the view
  event(e, W) {
    this.W = W; if (!this.live()) return; const n = AUALT[e.t] ? AUALT[e.t](e, W) : e.t; if (!this.E.fx[n] || auClock(n, e, W) && !auSwap(W)) return; const hw = V.vw / V.zoom / 2 || 240, hh = V.vh / V.zoom / 2 || 108, dx = (e.x - V.x - hw) / hw, dy = (e.y - V.y - hh) / hh; let near = 1 - clamp((Math.max(Math.abs(dx), Math.abs(dy)) - 1.05) / .8, 0, 1); if (e.t.startsWith('boss') || e.t === 'roar' || e.t === 'goal' || e.t === 'die' || dx !== dx) near = 1; else if (e.t === 'barsOpen') near = Math.max(near, .6);
    try { this.E.sfx(n, { ...e, c: W.combo, cue: W.arena === 1 && near > .7 }, clamp(dx || 0, -1, 1) * .6, near * near); } catch (x) {}
  },
  _: { engine: auEngine, songs: AUD, compile: auCompile, parse: auParse, scale: auScale, lint: auLint, inst: AUI, drums: AUK, needs: auNeeds,
    sfxTest: { laserOff: [{ st: 1 }, { st: 0 }], jump: [{}, { hi: 1 }], land: [{ v: 430 }], coin: [{ n: 1 }, { n: 10 }], shoot: [{ k: 'plasma' }, { k: 'frost' }], stomp: [{ n: 1 }, { n: 9 }], kill: [{ c: 3 }], pop: [{ c: 1 }, { c: 6, hi: 1 }, { b: 1, c: 2 }], light: [{ n: 1, all: 3 }, { n: 3, all: 3 }], letter: [{ i: 2 }, { i: 4, all: 1 }], zap: [{ n: 0 }, { n: 3 }], grav: [{ g: -1 }, { g: 1 }], seal: [{ p: 1 }], swing: [{ v: 1 }], power: ['berry', 'plasma', 'frost', 'cloak', 'over', 'volt', 'terra', 'tide', 'echo'].map(k => ({ k })), goal: [{ h: 1 }], combo: [{ n: 4 }, { n: 12 }], fever: [{ on: 1 }], thud: [{ big: 1 }], medal: [{ n: 3 }], box: [{ item: 'coin' }, { item: 'plasma' }], pipe: [{}, { door: 1 }], splash: [{ v: 330 }, { v: 330, lava: 1 }] } },
};
