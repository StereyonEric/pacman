/* Bloomhollow Apiary — audio.js
 * ---------------------------------------------------------------------------
 * BH.Audio — an optional, entirely procedural WebAudio soundscape (no samples).
 *
 *   continuous layers (levels follow the scene, always ramped — never clicked)
 *     bee hum      detuned saws + a triangle through a wandering band-pass with a
 *                  wingbeat tremolo; loudness from the bees on screen (weighted
 *                  toward the centre) and how close the camera is
 *     hive drone   a warmer, lower chord with a slow "breathing" swell, when the
 *                  camera is down at the hive
 *     wind         pink noise through a low-pass that opens with strength and gusts
 *     rain         filtered white noise (hiss) + a low rumble for downpours
 *     crickets     three chirping voices at night; the chirp rate follows the
 *                  temperature (Dolbear's law: warmer nights, faster crickets)
 *   scheduled one-shots (look-ahead scheduler on the audio clock)
 *     birdsong     FM-synthesised phrases from five "species" (robin warble,
 *                  blackbird flute, chiffchaff, great tit, wren trill); a rich dawn
 *                  chorus, quieter by day, a dusk song, silence at night and in rain
 *     frogs        croak series from the pond on warm evenings, louder near it
 *     drips        little plinks in light rain
 *     thunder      a crack and a long rolling rumble on the 'thunder' event
 *
 * Rules: no AudioContext exists until setEnabled(true) (called from a user
 * gesture: autoplay policy); every WebAudio call is guarded so a missing or
 * blocked audio stack never throws; the context is suspended while the tab
 * is hidden and while sound is off. Emits 'audio' {enabled}.
 *
 * Additions beyond the contract are listed above the export at the end.
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math;
  const clamp = M.clamp, lerp = M.lerp, smooth = M.smoothstep;

  // =====================================================================
  // Tuning
  // =====================================================================
  const UPDATE_INTERVAL = 0.1;     // s between scene measurements (levels ramp in between)
  const LOOKAHEAD = 0.35;          // s of one-shot events scheduled ahead of the audio clock
  const MASTER_FADE = 0.25;        // time constant of the master fade in / out (s)
  const LEVEL_TC = 0.45;           // time constant of layer level changes (s)
  const DEFAULT_VOLUME = 0.6;
  const VOLUME_KEY = 'bloomhollow.audio.volume';
  const SUSPEND_AFTER_OFF = 900;   // ms after switching off before the context is suspended

  // peak levels of each layer (before the master volume)
  const HUM_MAX = 0.11, HIVE_MAX = 0.16, WIND_MAX = 0.34, RAIN_MAX = 0.3, RUMBLE_MAX = 0.26;
  const CRICKET_MAX = 0.022, FROG_MAX = 0.09, BIRD_MAX = 0.07, DRIP_MAX = 0.03, THUNDER_MAX = 0.95;
  const MAX_BIRD_PHRASES = 6;      // concurrent phrases (keeps the node count modest at dawn)

  // =====================================================================
  // State
  // =====================================================================
  let ctx = null;                  // AudioContext, created on first enable
  let g = null;                    // the node graph (see buildGraph)
  let noise = null;                // {white, pink, brown} AudioBuffers
  let acc = 0;                     // time since the last scene measurement
  let suspendTimer = 0;
  let nextBird = 0, nextFrog = 0, nextDrip = 0;
  const phraseEnds = new Float64Array(MAX_BIRD_PHRASES);   // audio-clock end time of each phrase slot
  const rnd = Math.random;
  const rr = (a, b) => a + (b - a) * rnd();

  /** Read-only snapshot of what the scene asked for at the last measurement (debug / UI). */
  const levels = { hum: 0, hive: 0, wind: 0, rain: 0, rumble: 0, crickets: 0, birds: 0, dawn: 0, frogs: 0, drips: 0, temp: 18, beesHeard: 0 };

  // =====================================================================
  // Context & graph
  // =====================================================================
  function audioCtor() { return (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) || null; }

  function ensureContext() {
    if (ctx) return true;
    const AC = audioCtor();
    if (!AC) return false;
    try {
      ctx = new AC({ latencyHint: 'playback' });
      makeNoise();
      buildGraph();
      return true;
    } catch (err) {
      console.warn('[BH] audio unavailable:', err && err.message);
      ctx = null; g = null;
      return false;
    }
  }

  /** Looping noise beds: white (rain hiss), pink (wind), brown (rumble, thunder). */
  function makeNoise() {
    const sr = ctx.sampleRate, n = Math.floor(sr * 4), fade = Math.floor(sr * 0.05);
    // generate a little extra past the end, then cross-fade that overrun into the start: the
    // sample after the last one is then the natural continuation, so the loops never tick
    const w = new Float32Array(n + fade), p = new Float32Array(n + fade), b = new Float32Array(n + fade);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < n + fade; i++) {
      const x = rnd() * 2 - 1;
      w[i] = x * 0.5;
      // Paul Kellet's pink filter
      b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759; b2 = 0.969 * b2 + x * 0.153852;
      b3 = 0.8665 * b3 + x * 0.3104856; b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898;
      p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
      last = (last + 0.02 * x) / 1.02;
      b[i] = last * 3.5;
    }
    const bufs = [];
    for (const d of [w, p, b]) {
      for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[n + i] * (1 - k); }
      const buf = ctx.createBuffer(1, n, sr);
      buf.getChannelData(0).set(d.subarray(0, n));
      bufs.push(buf);
    }
    noise = { white: bufs[0], pink: bufs[1], brown: bufs[2] };
  }

  /** Every frequency we set stays a little under Nyquist (0.45 × the sample rate): above it the
   *  browser clamps the value and logs a warning per note (FM modulators reach ~23 kHz). */
  function hz(f) { const ny = (ctx && ctx.sampleRate ? ctx.sampleRate : 44100) * 0.45; return f > ny ? ny : f; }
  function gain(v, to) { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; }
  function osc(type, f, to) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = hz(f); if (to) o.connect(to); return o; }
  function filter(type, f, q, to) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = hz(f); n.Q.value = q; if (to) n.connect(to); return n; }
  function loop(buf, to) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; if (to) s.connect(to); return s; }
  function panner(p, to) {
    if (!ctx.createStereoPanner) return to;            // no stereo panning on very old engines
    const n = ctx.createStereoPanner(); n.pan.value = p; n.connect(to); return n;
  }
  /** An LFO: osc(rate) → gain(depth) → param (adds to the param's own value). */
  function lfo(rate, depth, param, type) { const o = osc(type || 'sine', rate); const d = gain(depth); o.connect(d); d.connect(param); o.start(); return { o, d }; }

  function buildGraph() {
    const now = ctx.currentTime;
    g = {};
    // master: volume → gentle limiter → speakers
    g.comp = ctx.createDynamicsCompressor();
    g.comp.threshold.value = -16; g.comp.knee.value = 14; g.comp.ratio.value = 3.5; g.comp.attack.value = 0.01; g.comp.release.value = 0.3;
    g.comp.connect(ctx.destination);
    g.master = gain(0, g.comp);

    // --- bee hum: detuned saws + triangle → wandering band-pass → wingbeat tremolo → level
    g.hum = gain(0, g.master);
    g.humTrem = gain(0.82, g.hum);
    g.humBand = filter('bandpass', 430, 1.4, g.humTrem);
    const humMix = gain(0.33, g.humBand);
    g.humOsc = [osc('sawtooth', 218, humMix), osc('sawtooth', 223.5, humMix), osc('triangle', 437, humMix)];
    for (const o of g.humOsc) o.start(now);
    lfo(0.23, 70, g.humBand.frequency);                        // the swarm's timbre drifts
    lfo(5.6, 0.16, g.humTrem.gain);                             // wingbeat flutter
    for (const o of g.humOsc) lfo(rr(0.25, 0.45), rr(10, 18), o.detune);   // pitch wobble (cents)

    // --- hive drone: a warm low chord breathing slowly
    g.hive = gain(0, g.master);
    g.hiveBreath = gain(0.8, g.hive);
    const hiveLP = filter('lowpass', 560, 0.7, g.hiveBreath);
    const hivePeak = filter('peaking', 290, 1.2, hiveLP); hivePeak.gain.value = 5;
    const hiveMix = gain(0.3, hivePeak);
    g.hiveOsc = [osc('sawtooth', 137, hiveMix), osc('sawtooth', 138.6, hiveMix), osc('sawtooth', 205.5, gain(0.5, hiveMix)), osc('sine', 68.5, gain(1.4, hiveMix))];
    for (const o of g.hiveOsc) o.start(now);
    lfo(0.17, 0.2, g.hiveBreath.gain);
    lfo(0.11, 120, hiveLP.frequency);

    // --- wind: pink noise → opening low-pass → level
    g.wind = gain(0, g.master);
    g.windLP = filter('lowpass', 380, 0.6, g.wind);
    g.windSrc = loop(noise.pink, filter('highpass', 60, 0.5, g.windLP));
    g.windSrc.start(now, rr(0, 3));
    lfo(0.09, 90, g.windLP.frequency);

    // --- rain: hiss + downpour rumble
    g.rain = gain(0, g.master);
    const rainLP = filter('lowpass', 7200, 0.5, g.rain);
    g.rainSrc = loop(noise.white, filter('highpass', 950, 0.6, rainLP));
    g.rainSrc.start(now, rr(0, 3));
    g.rumble = gain(0, g.master);
    g.rumbleSrc = loop(noise.brown, filter('lowpass', 320, 0.5, g.rumble));
    g.rumbleSrc.start(now, rr(0, 3));

    // --- crickets: sine carrier × fast pulse × chirp gate (gate rate follows temperature)
    g.crickets = gain(0, g.master);
    g.cricketVoices = [];
    const voices = [[4300, 29, -0.6], [4720, 33, 0.45], [3980, 26, 0.1]];
    for (const [f, pulse, pan] of voices) {
      const out = panner(pan, g.crickets);
      const gate = gain(0.5, out);
      const pulseG = gain(0.5, gate);
      osc('sine', f + rr(-60, 60), pulseG).start(now);
      lfo(pulse, 0.5, pulseG.gain, 'square');
      const chirp = lfo(1.6, 0.5, gate.gain, 'square');
      g.cricketVoices.push({ chirp: chirp.o, jitter: rr(0.85, 1.15) });
    }

    // --- one-shot buses: birds get a little garden air (a soft feedback echo)
    g.birds = gain(1, g.master);
    const air = ctx.createDelay(1); air.delayTime.value = 0.13;
    const fb = gain(0.28); const airLP = filter('lowpass', 3500, 0.5);
    g.birds.connect(air); air.connect(airLP); airLP.connect(fb); fb.connect(air); airLP.connect(gain(0.35, g.master));
    g.frogs = gain(1, g.master);
    g.drips = gain(1, g.master);
    g.thunder = gain(1, g.master);
  }

  function ramp(param, v, tc) {
    try { param.setTargetAtTime(v, ctx.currentTime, tc || LEVEL_TC); } catch (e) { param.value = v; }
  }

  // =====================================================================
  // Listening to the scene
  // =====================================================================
  const ENV0 = { wind: { strength: 0.2, gust: 0 }, rain: 0, storm: 0, darkness: 0, temperature: 18, isNight: false, fog: 0, wetness: 0, light: 1 };

  /** Bees heard from the camera: on-screen bees, weighted toward the middle of the screen. */
  function beesHeard(view) {
    const B = BH.Bees;
    if (!B || !B.list) return 0;
    const list = B.list, cx = view.cx, cy = view.cy;
    const hw = (view.right - view.left) / 2, hh = (view.bottom - view.top) / 2;
    let sum = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.visible || b.dead) continue;
      const dx = (b.x - cx) / hw, dy = (b.y - (b.z || 0) - cy) / hh;
      const d2 = dx * dx + dy * dy;
      if (d2 < 1.3) sum += 1 - d2 / 1.3;
    }
    return sum;
  }

  function measure(view) {
    const e = BH.Env || ENV0, sim = BH.sim;
    const z = view.zoom || 1;
    const paused = sim.paused;
    const near = smooth(0.6, 3.4, z);                   // 0 at the whole-map view, 1 close in
    const wind = e.wind || ENV0.wind, rain = e.rain || 0, storm = e.storm || 0, dark = e.darkness || 0;
    const temp = e.temperature === undefined ? 18 : e.temperature;

    // bees: √n so a crowd swells without roaring; much louder close up
    const n = beesHeard(view);
    levels.beesHeard = n;
    levels.hum = clamp(Math.sqrt(n) / 5.5, 0, 1) * lerp(0.28, 1, near) * (paused ? 0.35 : 1);

    // the hive: centre of the screen near it and the camera low
    const hv = BH.Hive && BH.Hive.x ? BH.Hive : BH.layout && BH.layout.hive;
    if (hv) {
      const dpx = Math.hypot(hv.x - view.cx, hv.y - 30 - view.cy) * z;
      const close = 1 - smooth(0.12, 0.55, dpx / Math.max(1, Math.min(view.w, view.h)));
      const hs = BH.Hive && BH.Hive.stats ? BH.Hive.stats() : null;
      const pop = hs && hs.population ? clamp(hs.population / 220, 0.4, 1.2) : 0.8;
      levels.hive = close * smooth(1.1, 3.6, z) * pop * (paused ? 0.5 : 1);
    } else levels.hive = 0;

    levels.wind = clamp(Math.pow(0.1 + (wind.strength || 0), 1.5) * 0.9 + (wind.gust || 0) * 0.35, 0, 1);
    levels.rain = clamp(Math.pow(rain, 0.75), 0, 1);
    levels.rumble = clamp(rain * rain * (0.4 + storm), 0, 1);

    // crickets sing on warm dry nights
    levels.crickets = smooth(0.35, 0.8, dark) * (1 - smooth(0.05, 0.4, rain)) * smooth(9, 15, temp) * lerp(0.6, 1, near);

    // birdsong rate (phrases per second across the garden)
    const h = sim.hour, sunrise = e.sunrise || 5.75, sunset = e.sunset || 20.25;
    const dawn = smooth(sunrise - 1.0, sunrise - 0.2, h) * (1 - smooth(sunrise + 1.2, sunrise + 2.6, h));
    const day = smooth(sunrise, sunrise + 1, h) * (1 - smooth(sunset - 0.6, sunset + 0.2, h));
    const dusk = smooth(sunset - 1.6, sunset - 0.8, h) * (1 - smooth(sunset + 0.1, sunset + 0.8, h));
    const weather = (1 - 0.85 * smooth(0.08, 0.4, rain)) * (1 - 0.5 * smooth(0.55, 0.9, wind.strength || 0)) * (1 - storm);
    levels.birds = paused ? 0 : (2.4 * dawn + 0.32 * day + 0.45 * dusk) * weather * lerp(1, 0.6, smooth(2.5, 4.5, z));
    levels.dawn = dawn;

    // frogs: evening and night, warm, keener after rain; louder with the pond on screen
    const pond = BH.layout && BH.layout.water && BH.layout.water.pond;
    let pondNear = 0;
    if (pond) {
      const dpx = Math.hypot(pond.x - view.cx, pond.y - view.cy) * z;
      pondNear = 1 - smooth(0.2, 0.9, dpx / Math.max(1, Math.min(view.w, view.h)));
    }
    const evening = Math.max(smooth(sunset - 1.2, sunset, h), 1 - smooth(sunrise - 1.5, sunrise, h));
    levels.frogs = paused ? 0 : evening * smooth(12, 17, temp) * (0.6 + 0.6 * (e.wetness || 0)) * (1 - smooth(0.4, 0.8, rain)) * lerp(0.25, 1, pondNear);
    levels.drips = rain > 0.06 && rain < 0.7 ? rain * 3 : 0;
    levels.temp = temp;
  }

  function applyLevels() {
    ramp(g.hum.gain, levels.hum * HUM_MAX, 0.3);
    ramp(g.hive.gain, levels.hive * HIVE_MAX, 0.5);
    ramp(g.wind.gain, levels.wind * WIND_MAX, 0.6);
    ramp(g.windLP.frequency, hz(260 + 900 * levels.wind), 0.5);
    ramp(g.rain.gain, levels.rain * RAIN_MAX, 0.8);
    ramp(g.rumble.gain, levels.rumble * RUMBLE_MAX, 0.8);
    ramp(g.crickets.gain, levels.crickets * CRICKET_MAX, 1.2);
    // Dolbear's law: chirps per minute ≈ 7·T(°C) − 30
    const rate = clamp((7 * levels.temp - 30) / 60, 0.6, 3.2);
    for (const v of g.cricketVoices) ramp(v.chirp.frequency, hz(rate * v.jitter), 2);
  }

  // =====================================================================
  // One-shots
  // =====================================================================
  /** One FM-synthesised note: carrier glides f0→f1, modulator at ratio·f adds the reedy "voice". */
  function note(t, dur, f0, f1, amp, ratio, index, pan, out) {
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), modG = ctx.createGain(), env = ctx.createGain();
    car.frequency.setValueAtTime(hz(f0), t);
    car.frequency.exponentialRampToValueAtTime(hz(Math.max(40, f1)), t + dur);
    mod.frequency.setValueAtTime(hz(f0 * ratio), t);
    mod.frequency.exponentialRampToValueAtTime(hz(Math.max(40, f1 * ratio)), t + dur);
    modG.gain.setValueAtTime(f0 * index, t);
    modG.gain.linearRampToValueAtTime(f1 * index * 0.4, t + dur);
    mod.connect(modG); modG.connect(car.frequency);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(amp, t + Math.min(0.012, dur * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    car.connect(env); env.connect(panner(pan, out));
    car.start(t); mod.start(t); car.stop(t + dur + 0.02); mod.stop(t + dur + 0.02);
    return car;
  }

  /** The garden's songbirds: each returns the phrase length in seconds. */
  const SONGS = {
    robin(t, a, p) {        // a liquid, tumbling warble
      let x = t;
      const n = 5 + ((rnd() * 5) | 0);
      for (let i = 0; i < n; i++) {
        const d = rr(0.05, 0.13), f = rr(2600, 5600);
        note(x, d, f, f * rr(0.7, 1.35), a * rr(0.6, 1), 2, rr(0.1, 0.5), p, g.birds);
        x += d + rr(0.01, 0.06);
      }
      return x - t;
    },
    blackbird(t, a, p) {    // slow, fluting, with slides
      let x = t;
      const n = 3 + ((rnd() * 4) | 0), base = rr(1300, 1900);
      for (let i = 0; i < n; i++) {
        const d = rr(0.12, 0.28), f = base * rr(0.85, 1.5);
        note(x, d, f, f * rr(0.8, 1.25), a * 0.85, 1.0, rr(0.05, 0.25), p, g.birds);
        x += d + rr(0.03, 0.12);
      }
      return x - t;
    },
    chiffchaff(t, a, p) {   // chiff-chaff-chiff-chaff
      let x = t;
      const n = 6 + ((rnd() * 5) | 0), hi = rr(4800, 5400), lo = hi * 0.84;
      for (let i = 0; i < n; i++) {
        const f = i % 2 ? lo : hi;
        note(x, 0.07, f * 1.08, f * 0.9, a * 0.7, 2.5, 0.15, p, g.birds);
        x += rr(0.28, 0.36);
      }
      return x - t;
    },
    tit(t, a, p) {          // tea-cher, tea-cher
      let x = t;
      const n = 3 + ((rnd() * 3) | 0);
      for (let i = 0; i < n; i++) {
        note(x, 0.09, 6300, 5200, a * 0.75, 2, 0.12, p, g.birds);
        note(x + 0.12, 0.1, 4100, 3700, a * 0.7, 2, 0.12, p, g.birds);
        x += 0.32;
      }
      return x - t;
    },
    wren(t, a, p) {         // a loud, rattling trill
      let x = t;
      const n = 10 + ((rnd() * 10) | 0), f = rr(5200, 7200);
      for (let i = 0; i < n; i++) { note(x, 0.035, f * rr(0.95, 1.08), f * rr(0.8, 0.95), a * 0.55, 3, 0.3, p, g.birds); x += 0.045; }
      return x - t;
    },
  };
  const DAY_SONGS = ['robin', 'robin', 'blackbird', 'chiffchaff', 'tit', 'tit', 'wren'];
  const DUSK_SONGS = ['robin', 'blackbird', 'blackbird'];

  function scheduleBirds(now) {
    const rate = levels.birds;
    if (rate < 0.01) { nextBird = now + 1; return; }
    if (nextBird < now) nextBird = now + rr(0, 1 / rate);
    while (nextBird < now + LOOKAHEAD) {
      let slot = -1;
      for (let i = 0; i < MAX_BIRD_PHRASES; i++) if (phraseEnds[i] <= nextBird) { slot = i; break; }
      if (slot >= 0) {          // a free voice: sing (otherwise this phrase is skipped)
        const pool = levels.dawn < 0.2 && BH.sim.hour > 17 ? DUSK_SONGS : DAY_SONGS;
        const song = pool[(rnd() * pool.length) | 0];
        phraseEnds[slot] = nextBird + SONGS[song](nextBird, BIRD_MAX * rr(0.35, 1), rr(-0.85, 0.85));
      }
      nextBird += -Math.log(1 - rnd() * 0.98) / rate;   // Poisson arrivals
    }
  }

  function croak(t, amp, pan) {
    const o = osc('sawtooth', rr(105, 150)), bp = filter('bandpass', rr(480, 620), 3.5), am = gain(0.5), env = gain(0);
    o.connect(bp); bp.connect(am); am.connect(env); env.connect(panner(pan, g.frogs));
    const flutter = osc('square', rr(22, 30)), fd = gain(0.5); flutter.connect(fd); fd.connect(am.gain);
    o.frequency.setValueAtTime(hz(o.frequency.value * 1.15), t); o.frequency.exponentialRampToValueAtTime(hz(o.frequency.value * 0.9), t + 0.22);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(amp, t + 0.03); env.gain.exponentialRampToValueAtTime(0.0008, t + 0.26);
    o.start(t); flutter.start(t); o.stop(t + 0.3); flutter.stop(t + 0.3);
  }
  function scheduleFrogs(now) {
    const rate = levels.frogs * 0.35;
    if (rate < 0.005) { nextFrog = now + 2; return; }
    if (nextFrog < now) nextFrog = now + rr(0, 1 / rate);
    while (nextFrog < now + LOOKAHEAD) {
      const n = 2 + ((rnd() * 3) | 0), pan = rr(-0.7, 0.7), amp = FROG_MAX * rr(0.4, 1) * Math.min(1, levels.frogs * 1.4);
      for (let i = 0; i < n; i++) croak(nextFrog + i * rr(0.3, 0.42), amp, pan);
      nextFrog += -Math.log(1 - rnd() * 0.98) / rate + n * 0.35;
    }
  }

  function scheduleDrips(now) {
    const rate = levels.drips;
    if (rate < 0.05) { nextDrip = now + 0.5; return; }
    if (nextDrip < now) nextDrip = now;
    while (nextDrip < now + LOOKAHEAD) {
      const o = osc('sine', rr(1700, 3400)), env = gain(0);
      env.connect(panner(rr(-0.9, 0.9), g.drips)); o.connect(env);
      const t = nextDrip;
      o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.exponentialRampToValueAtTime(hz(o.frequency.value * 1.4), t + 0.03);
      env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(DRIP_MAX * rr(0.3, 1), t + 0.004); env.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
      o.start(t); o.stop(t + 0.08);
      nextDrip += -Math.log(1 - rnd() * 0.98) / rate;
    }
  }

  /** Thunder: a crack for near strikes, then a long low roll with irregular swells. */
  function thunder(intensity) {
    if (!Audio.enabled || !ctx || !g || ctx.state !== 'running') return;
    const I = clamp(intensity || 0.6, 0.1, 1);
    const t = ctx.currentTime + 0.02, len = lerp(3.5, 7, I);
    const src = ctx.createBufferSource(); src.buffer = noise.brown; src.loop = true;
    const lp = filter('lowpass', lerp(500, 1100, I), 0.7), env = gain(0);
    src.connect(lp); lp.connect(env); env.connect(panner(rr(-0.5, 0.5), g.thunder));
    lp.frequency.setValueAtTime(hz(lerp(500, 1100, I)), t);
    lp.frequency.exponentialRampToValueAtTime(110, t + len * 0.6);
    const peak = THUNDER_MAX * lerp(0.35, 1, I);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + lerp(0.35, 0.08, I));
    let x = t + 0.4;
    while (x < t + len * 0.7) { env.gain.setTargetAtTime(peak * rr(0.25, 0.9) * (1 - (x - t) / len), x, 0.18); x += rr(0.3, 0.75); }
    env.gain.setTargetAtTime(0, t + len * 0.7, len * 0.12);
    src.start(t, rr(0, 2)); src.stop(t + len + 0.5);
    if (I > 0.6) {     // a near strike splits the air first
      const c = ctx.createBufferSource(); c.buffer = noise.white;
      const hp = filter('highpass', 1200, 0.7), ce = gain(0);
      c.connect(hp); hp.connect(ce); ce.connect(g.thunder);
      ce.gain.setValueAtTime(0, t); ce.gain.linearRampToValueAtTime(peak * 0.5 * I, t + 0.005); ce.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      c.start(t, rr(0, 3)); c.stop(t + 0.3);
    }
    const sub = osc('sine', rr(38, 48)), se = gain(0);
    sub.connect(se); se.connect(g.thunder);
    se.gain.setValueAtTime(0, t); se.gain.linearRampToValueAtTime(peak * 0.5, t + 0.25); se.gain.setTargetAtTime(0, t + len * 0.4, len * 0.15);
    sub.start(t); sub.stop(t + len + 0.5);
  }

  // =====================================================================
  // Enable / disable / visibility
  // =====================================================================
  function resumeCtx() {
    if (!ctx || ctx.state === 'closed') return;
    try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* autoplay policy: stays suspended */ }
  }
  function suspendCtx() {
    if (!ctx || ctx.state !== 'running') return;
    try { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
  }
  function onVisibility() {
    if (!ctx) return;
    if (document.hidden) suspendCtx();
    else if (Audio.enabled) { resumeCtx(); nextBird = nextFrog = nextDrip = 0; }
  }
  function loadVolume() {
    try { const v = parseFloat(window.localStorage.getItem(VOLUME_KEY)); if (Number.isFinite(v)) return clamp(v, 0, 1); } catch (e) { /* storage blocked */ }
    return DEFAULT_VOLUME;
  }
  function saveVolume(v) { try { window.localStorage.setItem(VOLUME_KEY, String(v)); } catch (e) { /* storage blocked */ } }

  // =====================================================================
  // Public API
  // Contract: init, update(dtReal, view), setEnabled(bool), enabled, setVolume(0..1), volume.
  // Additions:
  //   supported (bool) — WebAudio exists in this browser
  //   toggle() — flip sound on/off (returns the new state)
  //   levels — the last scene measurement {hum, hive, wind, rain, crickets, birds, frogs, beesHeard, …} (read-only)
  //   state() → {supported, enabled, context: 'none'|'suspended'|'running'|…, volume}
  //   'audio' event payload also carries {volume} and, when sound could not start, {error}
  // =====================================================================
  const Audio = (BH.Audio = {
    enabled: false,
    volume: DEFAULT_VOLUME,
    supported: !!audioCtor(),
    levels,

    init() {
      this.volume = loadVolume();
      BH.events.on('thunder', (d) => { try { thunder(d && d.intensity); } catch (e) { /* never let sound break the page */ } });
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
    },

    update(dtReal, view) {
      if (!this.enabled || !ctx || !g || ctx.state !== 'running' || !view) return;
      acc += dtReal || 0;
      if (acc < UPDATE_INTERVAL) return;
      acc = 0;
      measure(view);
      applyLevels();
      const now = ctx.currentTime;
      scheduleBirds(now);
      scheduleFrogs(now);
      scheduleDrips(now);
    },

    /** Switch sound on (call from a user gesture) or off. Returns the resulting state; never throws. */
    setEnabled(on) {
      on = !!on;
      let error;
      clearTimeout(suspendTimer);
      if (on) {
        if (!ensureContext()) { on = false; error = 'unavailable'; }
        else {
          resumeCtx();
          ramp(g.master.gain, this.volume, MASTER_FADE);
          acc = UPDATE_INTERVAL;                 // measure on the next frame
          nextBird = nextFrog = nextDrip = 0;
          phraseEnds.fill(0);
        }
      } else if (ctx && g) {
        ramp(g.master.gain, 0, MASTER_FADE * 0.5);
        suspendTimer = setTimeout(() => { if (!Audio.enabled) suspendCtx(); }, SUSPEND_AFTER_OFF);
      }
      const changed = this.enabled !== on;
      this.enabled = on;
      if (changed || error) BH.events.emit('audio', error ? { enabled: on, volume: this.volume, error } : { enabled: on, volume: this.volume });
      return on;
    },

    toggle() { return this.setEnabled(!this.enabled); },

    setVolume(v) {
      v = clamp(Number(v) || 0, 0, 1);
      this.volume = v;
      saveVolume(v);
      if (this.enabled && ctx && g) ramp(g.master.gain, v, 0.08);
    },

    state() {
      return { supported: this.supported, enabled: this.enabled, context: ctx ? ctx.state : 'none', volume: this.volume };
    },
  });
})();
