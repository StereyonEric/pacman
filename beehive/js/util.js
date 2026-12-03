/* Hive Meadow — shared helpers. Everything hangs off the global BH namespace. */
(function () {
  'use strict';
  const BH = (window.BH = window.BH || {});

  BH.TAU = Math.PI * 2;
  BH.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  BH.lerp = (a, b, t) => a + (b - a) * t;
  BH.rand = (a, b) => a + Math.random() * (b - a);
  BH.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  BH.smooth = (t) => t * t * (3 - 2 * t);
  BH.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  /** Seeded xorshift RNG so the garden layout is stable across reloads and resizes. */
  BH.makeRng = function (seed) {
    let s = (seed | 0) || 0x9e3779b9;
    return function () {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) / 4294967296;
    };
  };

  /** Cheap smooth 1D noise built from summed sines — good enough for organic wobble. */
  BH.wobble = (t, seed) =>
    Math.sin(t * 1.3 + seed) * 0.5 + Math.sin(t * 2.7 + seed * 1.7) * 0.3 + Math.sin(t * 4.9 + seed * 0.3) * 0.2;

  /** Safe localStorage access — private windows and blocked storage must never break the page. */
  BH.store = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (e) {
        /* ignore */
      }
    },
    del(key) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {
        /* ignore */
      }
    },
  };

  /** Clock helpers. hour is 0..24 in the simulated day. */
  BH.fmtHour = (hour) => {
    const h = Math.floor(hour) % 24;
    const m = Math.floor((hour - Math.floor(hour)) * 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  };

  /** 0 at night, rising through dawn, 1 at midday, falling through dusk. */
  BH.daylight = (hour) => {
    const x = BH.clamp((hour - 5.2) / 14.2, 0, 1);
    return Math.pow(Math.sin(Math.PI * x), 0.7) * (x > 0 && x < 1 ? 1 : 0);
  };
})();
