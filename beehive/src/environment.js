/* Bloomhollow Apiary — environment.js
 * ---------------------------------------------------------------------------
 * BH.Env — sky, light, weather and atmosphere.
 *
 *   astronomy   sun & moon position from the clock (sunrise 05:45, sunset 20:15),
 *               cast-shadow vector for the ¾ view, a moon with phases.
 *   climate     a Markov weather chain (clear/partly/overcast/rain/storm/fog)
 *               with smooth transitions, morning ground mist, diurnal
 *               temperature, noise-driven wind with gusts, wetness, rainbow,
 *               lightning + thunder, and the bees' "forage" suitability.
 *   visuals     rain streaks, splashes, pond/stream/puddle ripples, puddles,
 *               drifting cloud shadows, fog banks, fireflies, water glints,
 *               a rainbow, a low-res light map (ambient colour grading +
 *               registered lights, composited with 'multiply'), an additive
 *               emissive glow pass, vignette and lightning flashes.
 *
 * Time bases (why there are two):
 *   - Climate advances with *simulation* time so the weather, temperature and
 *     wetness are a function of the in-game clock at any speed.
 *   - Short-lived turbulence (gusts, cloud drift, particles, flicker) and the
 *     *rate* at which climate values may change advance with *animation* time
 *     (≤ 2× real time, like view.time). At 16× an in-game hour lasts 0.6 real
 *     seconds; without this limit a shower would pop in and out in a blink.
 *   - Clock jumps (timeJump) replay the skipped hours in coarse steps, so the
 *     world you land in is consistent (wet after rain, fog burnt off, …).
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math, TAU = BH.TAU, P = BH.palette;
  const clamp = M.clamp, lerp = M.lerp, smooth = M.smoothstep;
  const sim = BH.sim;
  const noise = BH.noise;

  // ======================================================================
  // Tuning
  // ======================================================================

  // ---- sun & moon --------------------------------------------------------
  const SUNRISE = 5.75, SUNSET = 20.25;
  const SOLAR_NOON = (SUNRISE + SUNSET) / 2;            // 13:00 (summer time)
  const SUN_MAX_ALT = 0.87;                             // sin(60°): midsummer noon elevation
  const SUN_MIDNIGHT_ALT = -0.6;                        // how far below the horizon at midnight
  const HORIZON_COS = Math.cos((TAU * (SUNRISE - SOLAR_NOON)) / 24);
  const AZIMUTH_RAD_PER_HOUR = (15 * Math.PI) / 180;    // bearing sweeps 15° per hour
  const SHADOW_LEN_MIN = 0.3, SHADOW_LEN_MAX = 2.6;     // shadow length per unit of height
  const SHADOW_Y_FORESHORTEN = 0.6;                     // ¾ view squashes north-south distances
  const LUNAR_CYCLE_DAYS = 12;                          // stylised (real 29.5) so phases change within a session
  const MOON_START_PHASE = 0.36;                        // waxing gibbous on day 1 → full moon on day 2-3

  // ---- light & colour grading -------------------------------------------
  const NIGHT_RGB = [50, 62, 114];                      // ≈ #1d2a55 multiply, softened so the garden stays legible
  const MOONLIT_RGB = [80, 94, 148];                    // full moon high in a clear sky
  const NO_HAZE = [255, 255, 255];
  /** Colour grading by hour: [hour, multiply rgb, screen-haze rgb, haze alpha].
   *  Multiply sets the exposure and the cool/warm cast; the screen haze adds the
   *  luminous glow of low sunlight without muddying the greens. Keys are
   *  relative to sunrise/sunset so the palette follows them. */
  const AMBIENT_KEYS = [
    [0, NIGHT_RGB, NO_HAZE, 0],
    [SUNRISE - 1.6, NIGHT_RGB, NO_HAZE, 0],
    [SUNRISE - 0.8, [84, 94, 150], [130, 112, 180], 0.05],   // nautical twilight: deep blue
    [SUNRISE - 0.25, [150, 162, 206], [255, 150, 160], 0.25], // first light: cool sky light, rose glow
    [SUNRISE + 0.3, [226, 206, 198], [255, 166, 118], 0.25], // sunrise: peach glow
    [SUNRISE + 1.0, [248, 228, 212], [255, 188, 128], 0.13],
    [SUNRISE + 2.0, [255, 244, 232], [255, 216, 168], 0.05],
    [SUNRISE + 3.3, [255, 252, 247], NO_HAZE, 0],
    [SOLAR_NOON, [255, 255, 255], NO_HAZE, 0],
    [SUNSET - 3.4, [255, 251, 243], NO_HAZE, 0],
    [SUNSET - 1.9, [255, 236, 204], [255, 196, 110], 0.09],  // golden hour begins
    [SUNSET - 0.9, [250, 212, 164], [255, 168, 76], 0.2],    // deep gold
    [SUNSET - 0.2, [234, 182, 160], [255, 136, 96], 0.2],    // sunset: orange-rose
    [SUNSET + 0.35, [172, 140, 172], [224, 120, 150], 0.08], // dusk: rose-violet
    [SUNSET + 0.95, [106, 100, 166], [120, 100, 190], 0.04], // blue hour
    [SUNSET + 1.7, NIGHT_RGB, NO_HAZE, 0],
    [24, NIGHT_RGB, NO_HAZE, 0],
  ];
  const FOG_HAZE_RGB = [222, 228, 236];                 // fog scatters light: bright, low contrast
  const LIGHTMAP_SCALE = 0.25;          // light map resolution relative to CSS px (lights are soft)
  const MAX_LIGHTS = 600;
  const LIGHT_TINT = 0.7, LIGHT_ADD = 0.5; // light-map passes: warm tint (source-over) + brightness (lighter)
  const EMISSIVE_RADIUS = 0.2;          // bloom radius as a fraction of the light radius
  const EMISSIVE_ALPHA = 0.42;
  const GLOW_SPRITE_PX = 128;
  const ANTISUN_TINT = [206, 198, 232]; // cool violet on the side away from a low sun

  // ---- weather -----------------------------------------------------------
  const WEATHER_TYPES = ['clear', 'partly', 'overcast', 'rain', 'storm', 'fog'];
  /** Target conditions and episode length (in-game hours) for each weather type. */
  const WEATHER = {
    clear:    { cloud: 0.06, rain: 0, fog: 0,    wind: 0.16, hours: [3, 7],     label: 'Sunny' },
    partly:   { cloud: 0.44, rain: 0, fog: 0,    wind: 0.28, hours: [2, 5],     label: 'Partly cloudy' },
    overcast: { cloud: 0.86, rain: 0, fog: 0,    wind: 0.34, hours: [1.5, 4],   label: 'Overcast' },
    rain:     { cloud: 0.93, rain: 1, fog: 0.04, wind: 0.42, hours: [0.8, 2.4], label: 'Rain' },
    storm:    { cloud: 1.0,  rain: 1, fog: 0,    wind: 0.8,  hours: [0.6, 1.4], label: 'Thunderstorm' },
    fog:      { cloud: 0.55, rain: 0, fog: 0.88, wind: 0.05, hours: [1.5, 3.5], label: 'Foggy' },
  };
  /** Base transition weights of the Markov chain (modified by time of day in pickNext). */
  const TRANSITIONS = {
    clear:    { clear: 0.18, partly: 0.6, overcast: 0.1, fog: 0.12 },
    partly:   { clear: 0.42, partly: 0.08, overcast: 0.24, rain: 0.17, storm: 0.09 },
    overcast: { partly: 0.42, overcast: 0.06, rain: 0.3, storm: 0.12, fog: 0.1 },
    rain:     { clear: 0.15, partly: 0.5, overcast: 0.2, rain: 0.03, storm: 0.12 },
    storm:    { rain: 0.55, overcast: 0.22, partly: 0.23 },
    fog:      { clear: 0.5, partly: 0.4, overcast: 0.1 },
  };
  const FOG_BURN_OFF_HOUR = 10;          // a foggy spell that starts at night clears by mid-morning
  // Smoothing rates (1 / in-game hour) and the animation-time cap (1 / anim s).
  const RATE_CLOUD = 1.7, RATE_RAIN_UP = 2.6, RATE_RAIN_DOWN = 1.9, RATE_FOG = 1.4;
  const RATE_WIND = 1.3, RATE_STORM = 2.2, RATE_MIST = 1.6, RATE_RAINBOW = 1.8;
  const ANIM_RATE_CAP = 0.9;
  const ANIM_SPEED_CAP = 2;              // matches view.time: animation runs at most 2× real time
  const CATCHUP_STEP_H = 0.05;           // replay granularity after a clock jump
  const CATCHUP_MAX_H = 48;

  // ---- dawn mist (separate from the 'fog' weather: a daily phenomenon) ----
  const MIST_CHANCE = 0.45;              // fraction of mornings with ground mist
  const MIST_FORM_START = 1.5, MIST_FORM_END = 4.0;
  const MIST_BURN_START = 7.0;           // …and it is gone by ~09:00 (later when thick)

  // ---- temperature (°C) ---------------------------------------------------
  const TEMP_MIN = 12, TEMP_MAX = 24, TEMP_MIN_HOUR = 5.5, TEMP_MAX_HOUR = 15;
  const TEMP_DAY_VARIATION = 2.6;        // ± per-day offset
  const RATE_TEMP = 1.3;                 // thermal inertia (1 / hour)

  // ---- wind ----------------------------------------------------------------
  const WIND_DRIFT_MAX = 26;             // drift (world units / s) at strength 1
  const PREVAILING_WIND = 0.25;          // radians: from the west-north-west, drifting east-south-east

  // ---- wetness -------------------------------------------------------------
  const WET_RATE = 2.2;                  // per hour at full rain
  const DRY_BASE = 0.05, DRY_SUN = 0.4, DRY_WIND = 0.12; // per hour: nights stay damp, sun dries
  const WET_TINT = 'rgb(188,198,184)', WET_TINT_ALPHA = 0.85; // multiply: darker, slightly richer ground
  const DEW_MAX = 0.22;                  // clear, calm nights leave the grass dewy until mid-morning

  // ---- lightning -------------------------------------------------------------
  const STRIKE_GAP_SIM = [2.5, 9];       // sim seconds between strikes (stretched at high speed)
  const SOUND_SEC_PER_KM = 2.9;
  const FLASH_DECAY = 11;                // 1/s: how fast a flash fades

  // ---- forage (bees) ------------------------------------------------------------
  const FLIGHT_MIN_TEMP = 10.5, FLIGHT_GOOD_TEMP = 16.5, FLIGHT_HOT = 31, FLIGHT_TOO_HOT = 38;

  // ---- particles & fx ----------------------------------------------------------
  const RAIN_MAX = 900;
  const RAIN_LAYERS = [ // far → near
    { speed: 720, len: 9, width: 0.8, alpha: 0.2 },
    { speed: 960, len: 14, width: 1.0, alpha: 0.28 },
    { speed: 1260, len: 21, width: 1.35, alpha: 0.36 },
  ];
  const RAIN_COLOR = 'rgb(216,228,244)';
  const SPLASH_MAX = 160, SPLASH_DENSITY = 0.0006, SPLASH_RATE_CAP = 130;
  const RIPPLE_MAX = 200, RIPPLE_DENSITY = 0.0011, STREAM_RIPPLE_RATE = 26, PUDDLE_RIPPLE_RATE = 2.2; // last: per puddle per s
  const RIPPLE_COLOR = 'rgb(230,242,250)';
  const CLOUD_COUNT = 16, CLOUD_SHADOW_ALPHA = 0.26, CLOUD_RGB = [26, 44, 42];
  const CLOUD_MARGIN_X = 800, CLOUD_MARGIN_Y = 560;
  const FOG_RGB = [236, 240, 246], FOG_CSS = 'rgb(236,240,246)';
  const FOG_BANK_ALPHA = 0.5, FOG_DRIFT_RANGE = 170;
  const FIREFLY_MAX = 84;
  const FIREFLY_RGB = '#dcff7a', FIREFLY_LIGHT = '#b8f060';
  const GLINT_DASHES = 26;
  const MOTE_COUNT = 70, MOTE_RGB = '#ffe2a6'; // pollen & dust glittering in low sunlight
  const VIGNETTE_SCALE = 0.25;

  // ======================================================================
  // State
  // ======================================================================
  const rngWeather = BH.rng.fork(0xe17);   // weather chain & episodes (deterministic)
  const rngStrike = BH.rng.fork(0x7a1);    // lightning (separate stream: never perturbs the chain)

  /** Climate state (sim-time driven). */
  const chain = { type: 'clear', remaining: 4, next: 'partly', rainAmount: 0 };
  const climate = {
    lastTotalHours: 0,
    cloud: 0.06, rain: 0, weatherFog: 0, mist: 0, windBase: 0.16, storm: 0,
    rainMemory: 0, rainbow: 0, temperature: 18, wetness: 0,
    quiet: false, // suppresses 'weather' events while replaying a clock jump
  };
  const gust = { timer: 6, t: 99, dur: 1, amp: 0 };
  const strike = { timer: 4, pending: 0 };
  const THUNDER_SLOTS = 6;
  const thunderAt = new Float64Array(THUNDER_SLOTS).fill(-1);
  const thunderPower = new Float32Array(THUNDER_SLOTS);

  /** Visual state (animation-time driven). */
  const ambient = [255, 255, 255];   // multiply colour from time of day, weather and moon
  const ambientNow = [255, 255, 255]; // …plus this frame's lightning
  const haze = [255, 255, 255, 0];  // screen-blended glow: rgb + alpha
  let antisunAmt = 0;             // strength of the directional low-sun grading
  let sceneDesat = 0;             // 0..1 desaturation applied before the light map
  let lightVis = 0;               // how visible registered lights are (0 by day)
  let fireflyActivity = 0;
  let glintSun = 0, glintMoon = 0, moteAmt = 0;
  const flash = { level: 0, t: 99, p1: 0, p2: 0, p3: 0, d2: 0.1, d3: 0.22 };
  let lastAnimFrame = -1;

  // registered lights: a pool of reusable objects, cleared every frame
  const lights = [];
  for (let i = 0; i < MAX_LIGHTS; i++) lights.push({ x: 0, y: 0, r: 0, color: '#ffffff', intensity: 0 });
  let lightCount = 0;

  // canvases & sprites (built lazily / at init)
  let lightCanvas = null, lightCtx = null, antisunGrad = null;
  let vignetteCanvas = null;
  let rainbowSprite = null;
  const cloudSprites = [], fogSprites = [];
  const glowCache = new Map();

  // particle pools (struct-of-arrays: no allocation while animating)
  const rainX = new Float32Array(RAIN_MAX), rainY = new Float32Array(RAIN_MAX), rainV = new Float32Array(RAIN_MAX);
  let rainW = 0, rainH = 0;
  const spX = new Float32Array(SPLASH_MAX), spY = new Float32Array(SPLASH_MAX), spAge = new Float32Array(SPLASH_MAX).fill(9),
    spLife = new Float32Array(SPLASH_MAX).fill(1), spR = new Float32Array(SPLASH_MAX);
  let spNext = 0, spAcc = 0;
  const rpX = new Float32Array(RIPPLE_MAX), rpY = new Float32Array(RIPPLE_MAX), rpAge = new Float32Array(RIPPLE_MAX).fill(9),
    rpLife = new Float32Array(RIPPLE_MAX).fill(1), rpR = new Float32Array(RIPPLE_MAX);
  let rpNext = 0, rpAccPond = 0, rpAccStream = 0;
  let ringsLive = 0; // anim seconds until the last ripple/splash has faded

  const clouds = [];   // {x, y, w, h, sprite, thr, k}
  const fogBanks = []; // {hx, hy, w, h, sprite, u, speed, lift, low, phase}
  const fireflies = []; // {hx, hy, seed, period, offset, flashLen, double, thr, x, y, bright}
  const puddles = [];  // {x, y, rx, ry, rot, thr, lobe}
  const moteX = new Float32Array(MOTE_COUNT), moteY = new Float32Array(MOTE_COUNT), moteSeed = new Float32Array(MOTE_COUNT);
  let motesPlaced = false;

  let layout = null;
  let initialised = false;

  // ======================================================================
  // Astronomy
  // ======================================================================

  /** Sine of solar elevation for an hour of the day (a smooth day/night curve
   *  that crosses zero exactly at SUNRISE and SUNSET). */
  function solarAltitude(hour) {
    const c = Math.cos((TAU * (hour - SOLAR_NOON)) / 24);
    return c >= HORIZON_COS
      ? (SUN_MAX_ALT * (c - HORIZON_COS)) / (1 - HORIZON_COS)
      : (SUN_MIDNIGHT_ALT * (HORIZON_COS - c)) / (1 + HORIZON_COS);
  }
  /** Compass bearing (radians from north, clockwise): east at dawn, south at noon, west at dusk. */
  function solarBearing(hour) { return Math.PI + (hour - SOLAR_NOON) * AZIMUTH_RAD_PER_HOUR; }

  const SUN_COLOR_KEYS = ['#ffb36b', '#ffd49a', '#ffe9c4', '#fff6e0'];
  let sunColorIdx = -1;

  function updateSun(hour) {
    const sun = Env.sun;
    const alt = solarAltitude(hour);
    const b = solarBearing(hour);
    sun.altitude = alt;
    sun.dirX = Math.sin(b);
    sun.dirY = -Math.cos(b);
    sun.azimuth = b;
    sun.elevation = Math.asin(clamp(alt, -1, 1));
    // Shadow length per unit height = 1 / tan(elevation), clamped so dawn
    // shadows stay on screen; the y component is foreshortened for the ¾ view.
    const e = Math.max(sun.elevation, 0.02);
    const len = clamp(Math.cos(e) / Math.sin(e), SHADOW_LEN_MIN, SHADOW_LEN_MAX);
    sun.shadowX = -sun.dirX * len;
    sun.shadowY = -sun.dirY * len * SHADOW_Y_FORESHORTEN;
    sun.shadowLength = len;
    const overcast = smooth(0.3, 0.97, climate.cloud);
    sun.shadowAlpha = smooth(0.0, 0.14, alt) * (1 - 0.82 * overcast) * (1 - 0.6 * Env.fog) * (1 - 0.3 * climate.rain);
    // warm near the horizon, near-white high up (string rebuilt only when the bucket changes)
    const idx = alt < 0.08 ? 0 : alt < 0.2 ? 1 : alt < 0.38 ? 2 : 3;
    if (idx !== sunColorIdx) { sunColorIdx = idx; sun.color = SUN_COLOR_KEYS[idx]; }
  }

  function updateMoon(totalHours, hour) {
    const moon = Env.moon;
    const phase = (MOON_START_PHASE + totalHours / 24 / LUNAR_CYCLE_DAYS) % 1;
    // The moon lags the sun by phase × 24 h: a new moon rises with the sun, a full moon at sunset.
    let mh = hour - phase * 24;
    if (mh < 0) mh += 24;
    const b = solarBearing(mh);
    moon.phase = phase;
    moon.altitude = solarAltitude(mh) * 0.95;
    moon.dirX = Math.sin(b);
    moon.dirY = -Math.cos(b);
    moon.illumination = (1 - Math.cos(TAU * phase)) / 2;
    moon.name = moonPhaseName(phase);
  }

  const MOON_NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  function moonPhaseName(phase) { return MOON_NAMES[Math.floor(((phase + 1 / 16) % 1) * 8)]; }

  /** Brightness of moonlight reaching the garden (0..1). */
  function moonlight() {
    const m = Env.moon;
    return m.illumination * smooth(-0.02, 0.25, m.altitude) * (1 - 0.88 * smooth(0.35, 0.95, climate.cloud)) * (1 - 0.6 * Env.fog);
  }

  // ======================================================================
  // Climate: weather chain, smoothing, temperature, wetness, rainbow
  // ======================================================================

  const hourOf = (totalHours) => totalHours - Math.floor(totalHours / 24) * 24;
  const dayIndexOf = (totalHours) => Math.floor(totalHours / 24);

  /** Per-day deterministic rolls (independent of how time was advanced). */
  function dayRoll(dayIndex, salt) { return M.hash2(dayIndex * 7919 + salt, BH.seed ^ 0x51ed); }
  function mistAmount(dayIndex) {
    if (dayIndex === 0) return 0.8; // the first morning is always misty: a gentle opening shot
    return dayRoll(dayIndex, 1) < MIST_CHANCE ? 0.35 + 0.55 * dayRoll(dayIndex, 2) : 0;
  }
  function dayTempOffset(dayIndex) {
    if (dayIndex === 0) return 1.6;  // a warm first day so the colony is out early
    return (dayRoll(dayIndex, 3) * 2 - 1) * TEMP_DAY_VARIATION;
  }

  /** Clear-sky temperature curve: coldest at 05:30, warmest at 15:00. */
  function diurnalTemp(hour) {
    let u;
    if (hour >= TEMP_MIN_HOUR && hour < TEMP_MAX_HOUR) {
      u = 0.5 - 0.5 * Math.cos((Math.PI * (hour - TEMP_MIN_HOUR)) / (TEMP_MAX_HOUR - TEMP_MIN_HOUR));
    } else {
      const d = (hour - TEMP_MAX_HOUR + 24) % 24;
      u = 0.5 + 0.5 * Math.cos((Math.PI * d) / (24 - (TEMP_MAX_HOUR - TEMP_MIN_HOUR)));
    }
    return TEMP_MIN + (TEMP_MAX - TEMP_MIN) * u;
  }

  /** Per-day offset interpolated noon-to-noon so it never jumps at midnight. */
  function tempOffsetAt(totalHours) {
    const f = totalHours / 24 - 0.5;
    const i = Math.floor(f);
    return lerp(dayTempOffset(i), dayTempOffset(i + 1), smooth(0, 1, f - i));
  }

  /** Ground mist profile for a moment: forms before dawn, burns off by ~09:00. */
  function mistTarget(totalHours) {
    const h = hourOf(totalHours);
    const amt = mistAmount(dayIndexOf(totalHours));
    if (amt <= 0) return 0;
    const burnEnd = 8.3 + amt * 1.1; // thicker mist lingers a little longer
    const profile = smooth(MIST_FORM_START, MIST_FORM_END, h) * (1 - smooth(MIST_BURN_START, burnEnd, h));
    // wind stirs it away, rain washes it out
    return amt * profile * (1 - smooth(0.3, 0.6, climate.windBase)) * (1 - climate.rain);
  }

  function pickNext(from, atTotalHours) {
    const h = hourOf(atTotalHours);
    const w = TRANSITIONS[from];
    const early = h >= 0 && h < 7.5;
    const afternoon = h >= 13 && h < 19.5;
    const weights = pickWeights;
    for (const k in weights) delete weights[k];
    for (const k in w) {
      let v = w[k];
      if (k === 'fog') v *= early ? 2.2 : 0.04;           // fog forms in the cool small hours
      else if (k === 'storm') v *= afternoon ? 2.0 : h < 6 ? 0.4 : 0.8; // convective afternoons
      else if (k === 'rain') v *= afternoon ? 1.25 : 1;    // summer showers
      else if (k === 'clear') v *= h >= 6 && h < 12 ? 1.25 : 1;
      weights[k] = v;
    }
    return rngWeather.weighted(weights);
  }
  const pickWeights = {};

  function episodeLength(type, startTotalHours) {
    const d = WEATHER[type].hours;
    let len = rngWeather.range(d[0], d[1]);
    if (type === 'fog') {
      // fog that starts in the small hours always clears by mid-morning
      const h = hourOf(startTotalHours);
      if (h < FOG_BURN_OFF_HOUR) len = Math.min(len, Math.max(1, FOG_BURN_OFF_HOUR - h));
    }
    return len;
  }

  function setWeatherType(type) {
    const prev = Env.weather;
    if (prev === type) return;
    Env.weather = type;
    describeKey = '';
    if (!climate.quiet) BH.events.emit('weather', { weather: type, prev, mode: Env.weatherMode });
  }

  /** Begin a weather episode (auto mode) and plan the one after it (the forecast). */
  function enterState(type, startTotalHours) {
    chain.type = type;
    chain.remaining = episodeLength(type, startTotalHours);
    chain.rainAmount = type === 'rain' ? rngWeather.range(0.32, 0.82) : type === 'storm' ? rngWeather.range(0.88, 1) : 0;
    chain.next = pickNext(type, startTotalHours + chain.remaining);
    setWeatherType(type);
    syncForecast();
  }

  function syncForecast() {
    const n = Env.next;
    if (Env.weatherMode === 'auto') {
      n.weather = chain.next; n.inHours = Math.max(0, chain.remaining); n.held = false;
    } else {
      n.weather = Env.weatherMode; n.inHours = Infinity; n.held = true;
    }
    n.label = WEATHER[n.weather].label;
  }

  /** Exponential approach whose rate is limited both in game hours and in animation seconds. */
  function blend(v, target, ratePerHour, dtH, dtAnim) {
    const k = Math.min(ratePerHour * dtH, ANIM_RATE_CAP * dtAnim);
    return target + (v - target) * Math.exp(-k);
  }

  /** Advance the climate by dtH in-game hours (dtAnim caps how fast values may change). */
  function stepClimate(totalHours, dtH, dtAnim) {
    const c = climate;
    if (Env.weatherMode === 'auto') {
      chain.remaining -= dtH;
      // a while-loop so a long replay can pass through several episodes
      while (chain.remaining <= 0) {
        const overshoot = -chain.remaining;
        enterState(chain.next, totalHours - overshoot);
        chain.remaining -= overshoot;
      }
      Env.next.inHours = Math.max(0, chain.remaining);
    }
    const def = WEATHER[chain.type];
    const h = hourOf(totalHours);

    // rain intensity wanders within an episode (heavier bursts, lulls)
    const rainTarget = def.rain * chain.rainAmount * (0.82 + 0.18 * noise(totalHours * 1.3, 7.7));
    c.cloud = blend(c.cloud, def.cloud, RATE_CLOUD, dtH, dtAnim);
    c.rain = blend(c.rain, rainTarget, rainTarget > c.rain ? RATE_RAIN_UP : RATE_RAIN_DOWN, dtH, dtAnim);
    if (c.rain < 1e-3 && rainTarget === 0) c.rain = 0;
    c.weatherFog = blend(c.weatherFog, def.fog, RATE_FOG, dtH, dtAnim);
    c.windBase = blend(c.windBase, def.wind, RATE_WIND, dtH, dtAnim);
    c.storm = blend(c.storm, chain.type === 'storm' ? 1 : 0, RATE_STORM, dtH, dtAnim);
    c.mist = blend(c.mist, mistTarget(totalHours), RATE_MIST, dtH, dtAnim);

    // temperature: diurnal curve + day offset; clouds cool days and insulate nights
    const dayF = smooth(-0.05, 0.3, solarAltitude(h));
    const tTarget = diurnalTemp(h) + tempOffsetAt(totalHours)
      - c.cloud * (3.8 * dayF - 2.2 * (1 - dayF)) - 2.6 * c.rain - 1.2 * c.storm - 1.2 * c.weatherFog;
    c.temperature = M.approach(c.temperature, tTarget, RATE_TEMP, dtH);

    // wetness: soaks up in rain, dries over a few hours (faster in sun, warmth and wind);
    // clear calm nights settle a light dew that the morning sun burns off
    const sunDry = smooth(0.05, 0.6, solarAltitude(h)) * (1 - c.cloud * 0.7);
    if (c.rain > 0.02) c.wetness = Math.min(1, c.wetness + c.rain * WET_RATE * dtH);
    else {
      const dry = DRY_BASE + DRY_SUN * sunDry + DRY_WIND * c.windBase + 0.012 * Math.max(0, c.temperature - 12);
      c.wetness = Math.max(0, c.wetness - dry * dtH * (1 - 0.6 * c.mist));
      const dew = DEW_MAX * (1 - dayF) * (1 - c.cloud) * (1 - smooth(0.25, 0.5, c.windBase));
      if (c.wetness < dew) c.wetness = Math.min(dew, c.wetness + 0.08 * dtH);
    }

    // rainbow: needs recent rain and the sun coming out (and a lowish sun)
    if (c.rain > 0.28) c.rainMemory = Math.min(1, c.rainMemory + 3 * dtH);
    else c.rainMemory = Math.max(0, c.rainMemory - 0.75 * dtH);
    const alt = solarAltitude(h);
    const sunOut = smooth(0.02, 0.1, alt) * (1 - 0.6 * smooth(0.55, 0.85, alt));
    const clearing = (1 - smooth(0.1, 0.3, c.rain)) * (1 - smooth(0.62, 0.84, c.cloud)) * (1 - smooth(0.15, 0.45, Math.max(c.weatherFog, c.mist)));
    c.rainbow = blend(c.rainbow, smooth(0.15, 0.6, c.rainMemory) * sunOut * clearing, RATE_RAINBOW, dtH, dtAnim);
  }

  /** Replay skipped hours after a clock jump so the new moment is consistent
   *  (only the last CATCHUP_MAX_H hours matter: older weather has long blended away). */
  function catchUp(toTotalHours) {
    const from = Math.max(climate.lastTotalHours, toTotalHours - CATCHUP_MAX_H);
    const hours = toTotalHours - from;
    if (!(hours > 0)) return;
    const prevType = Env.weather;
    climate.quiet = true;
    const n = Math.ceil(hours / CATCHUP_STEP_H);
    const dtH = hours / n;
    let th = from;
    for (let i = 0; i < n; i++) { th += dtH; stepClimate(th, dtH, Infinity); }
    climate.quiet = false;
    climate.lastTotalHours = toTotalHours;
    updateWind(toTotalHours, 0);
    refreshSky(toTotalHours); // readers see the new moment immediately, not after the next step
    gust.t = 99; flash.level = 0; strike.pending = 0;
    thunderAt.fill(-1);
    if (Env.weather !== prevType) BH.events.emit('weather', { weather: Env.weather, prev: prevType, mode: Env.weatherMode });
  }

  // ======================================================================
  // Wind, lightning, derived fields
  // ======================================================================

  function updateWind(totalHours, dtAnim) {
    const w = Env.wind;
    // gusts live in animation time so they stay gentle at 16×
    gust.timer -= dtAnim;
    if (gust.timer <= 0) {
      const stormy = climate.storm;
      gust.t = 0;
      gust.dur = 2.5 + Math.random() * 3;
      gust.amp = clamp(0.25 + Math.random() * 0.4 + stormy * 0.35, 0, 1);
      // mean gap shrinks from ~22 s in calm weather to ~6 s in a storm
      gust.timer = gust.dur + -Math.log(1 - Math.random() * 0.98) * lerp(20, 5, Math.max(stormy, climate.windBase * 0.6));
    }
    gust.t += dtAnim;
    const u = gust.t / gust.dur;
    const env = u < 1 ? smooth(0, 0.28, u) * (1 - smooth(0.42, 1, u)) : 0;
    w.gust = gust.amp * env;
    const turb = 0.09 * noise(totalHours * 0.55, 3.3);
    w.strength = clamp(climate.windBase + turb + w.gust * (0.22 + 0.2 * climate.storm), 0, 1);
    const angle = PREVAILING_WIND + 1.05 * noise(totalHours * 0.07, 11.9) + 0.25 * w.gust * noise(totalHours * 2, 4.1);
    w.angle = angle;
    const speed = WIND_DRIFT_MAX * w.strength;
    w.x = Math.cos(angle) * speed;
    w.y = Math.sin(angle) * speed;
  }

  function updateLightning(dt) {
    // thunder arrives after the flash (sound travels ~1 km per 2.9 s)
    for (let i = 0; i < THUNDER_SLOTS; i++) {
      if (thunderAt[i] >= 0 && sim.time >= thunderAt[i]) {
        thunderAt[i] = -1;
        BH.events.emit('thunder', { intensity: thunderPower[i] });
      }
    }
    if (climate.storm < 0.55) { strike.timer = Math.max(strike.timer, 2); return; }
    strike.timer -= dt;
    if (strike.timer > 0) return;
    // At high speeds strikes are spaced out in sim time so the real-time rate stays calm.
    const pace = Math.max(1, sim.speed / ANIM_SPEED_CAP);
    strike.timer = rngStrike.range(STRIKE_GAP_SIM[0], STRIKE_GAP_SIM[1]) * pace / (0.6 + 0.4 * climate.storm);
    const distKm = rngStrike.range(0.4, 5.5);
    const intensity = clamp(1.15 - distKm / 5.5, 0.15, 1) * rngStrike.range(0.7, 1);
    strike.pending = Math.max(strike.pending, intensity);
    for (let i = 0; i < THUNDER_SLOTS; i++) {
      if (thunderAt[i] < 0) { thunderAt[i] = sim.time + 0.3 + distKm * SOUND_SEC_PER_KM; thunderPower[i] = intensity; break; }
    }
  }

  /** Recompute everything that is a pure function of the clock + climate state. */
  function refreshSky(totalHours) {
    const hour = hourOf(totalHours);
    updateSun(hour);
    updateMoon(totalHours, hour);
    updateDerived(hour);
  }

  function updateDerived(hour) {
    const E = Env, c = climate, sun = E.sun;
    const alt = sun.altitude;
    E.cloud = c.cloud;
    E.rain = c.rain;
    E.fog = clamp(Math.max(c.weatherFog, c.mist), 0, 1);
    E.mist = c.mist;
    E.wetness = c.wetness;
    E.temperature = c.temperature;
    E.rainbow = c.rainbow;
    E.storm = c.storm;
    E.lightning = flash.level;

    const daylight = smooth(-0.12, 0.3, alt);
    E.light = daylight * (1 - 0.42 * c.cloud * c.cloud - 0.12 * c.rain - 0.1 * c.storm - 0.12 * c.weatherFog);
    const night = 1 - smooth(-0.2, 0.06, alt);
    const gloom = 0.32 * smooth(0.6, 1, c.cloud) * (0.4 + 0.6 * Math.max(c.rain, c.storm));
    E.darkness = clamp(Math.max(night, gloom), 0, 1);
    E.isNight = alt < -0.03;
    E.phase = BH.Clock.phase(hour);

    const tempF = smooth(FLIGHT_MIN_TEMP, FLIGHT_GOOD_TEMP, c.temperature) * (1 - 0.6 * smooth(FLIGHT_HOT, FLIGHT_TOO_HOT, c.temperature));
    const lightF = smooth(0.1, 0.42, E.light);
    const rainF = 1 - smooth(0.1, 0.5, c.rain);
    const windF = 1 - 0.75 * smooth(0.5, 0.92, E.wind.strength);
    E.forage = clamp(lightF * tempF * rainF * windF * (1 - 0.35 * E.fog), 0, 1);

    // visual drivers that are cheap to keep current here
    lightVis = smooth(0.04, 0.55, E.darkness);
    let ff = smooth(0.55, 0.92, night);
    ff *= hour >= 20 || hour < 1 ? 1 : hour < 5 ? lerp(1, 0.4, (hour - 1) / 4) : 0.4;
    ff *= (1 - smooth(0.05, 0.3, c.rain)) * smooth(10.5, 14.5, c.temperature) * (1 - smooth(0.45, 0.75, E.wind.strength));
    fireflyActivity = ff;
    const mlight = moonlight();
    glintMoon = night * mlight;
    glintSun = smooth(0.0, 0.05, alt) * (1 - smooth(0.12, 0.3, alt)) * (1 - smooth(0.4, 0.9, c.cloud)) * (1 - E.fog);
    moteAmt = smooth(0.01, 0.07, alt) * (1 - smooth(0.2, 0.38, alt)) * (1 - smooth(0.4, 0.85, c.cloud)) * (1 - smooth(0.02, 0.15, c.rain));
    computeAmbient(hour, night, mlight);
  }

  /** Ambient grading: time-of-day key colours, adjusted for weather, moon and lightning. */
  function computeAmbient(hour, night, mlight) {
    let i = 0;
    while (i < AMBIENT_KEYS.length - 2 && hour >= AMBIENT_KEYS[i + 1][0]) i++;
    const a = AMBIENT_KEYS[i], b = AMBIENT_KEYS[i + 1];
    const t = smooth(0, 1, (hour - a[0]) / (b[0] - a[0]));
    let r = lerp(a[1][0], b[1][0], t), g = lerp(a[1][1], b[1][1], t), bl = lerp(a[1][2], b[1][2], t);
    let hr = lerp(a[2][0], b[2][0], t), hg = lerp(a[2][1], b[2][1], t), hb = lerp(a[2][2], b[2][2], t);
    let ha = lerp(a[3], b[3], t);

    // moonlight lifts the night toward a cool silver-blue
    const m = mlight * night;
    r = lerp(r, Math.max(r, MOONLIT_RGB[0]), m); g = lerp(g, Math.max(g, MOONLIT_RGB[1]), m); bl = lerp(bl, Math.max(bl, MOONLIT_RGB[2]), m);

    // clouds desaturate (a grey, cool light) and dim; rain and storms more so. At night
    // the effect is gentler so a cloudy night keeps its blue and stays legible.
    const c = climate;
    const overcast = smooth(0.35, 1, c.cloud);
    const desat = (0.62 * overcast + 0.25 * c.weatherFog) * (1 - 0.45 * night);
    const lum = 0.3 * r + 0.59 * g + 0.11 * bl;
    r = lerp(r, lum * 0.95, desat); g = lerp(g, lum * 0.99, desat); bl = lerp(bl, Math.min(255, lum * 1.07), desat);
    const dim = 1 - (0.12 * overcast + 0.12 * c.rain + 0.22 * c.storm) * (1 - 0.7 * night);
    r *= dim * (1 - 0.07 * overcast); g *= dim * (1 - 0.035 * overcast); bl *= dim; // grey days read cool
    // Multiply can only tint, never desaturate: a separate 'saturation' pass mutes colour
    // under grey skies and fog, and a little at night (colour vision fades in the dark).
    sceneDesat = clamp((0.42 * overcast + 0.3 * c.weatherFog) * (1 - night) + 0.22 * night, 0, 0.6);

    // low-sun glow needs a clear sky; ground mist catches it and glows in the same hue,
    // while real fog replaces it with a pale, flat brightness
    ha *= (1 - 0.85 * overcast) * (1 - 0.6 * c.weatherFog);
    ha += c.mist * 0.06 * (1 - night) * (ha > 0.01 ? 1 : 0);
    const fogGlow = c.weatherFog * 0.2 * (1 - night);
    if (fogGlow > 0.001) {
      const k = fogGlow / (ha + fogGlow);
      hr = lerp(hr, FOG_HAZE_RGB[0], k); hg = lerp(hg, FOG_HAZE_RGB[1], k); hb = lerp(hb, FOG_HAZE_RGB[2], k);
      ha += fogGlow;
    }

    ambient[0] = r; ambient[1] = g; ambient[2] = bl;
    haze[0] = hr; haze[1] = hg; haze[2] = hb; haze[3] = ha;
    // directional grading when the sun is low and the sky clear
    antisunAmt = smooth(-0.08, 0.03, Env.sun.altitude) * (1 - smooth(0.1, 0.3, Env.sun.altitude)) * (1 - 0.85 * overcast) * (1 - 0.7 * Env.fog);
  }

  // ======================================================================
  // Sprites (built once, cached)
  // ======================================================================

  /** Soft radial glow in a colour, cached per (colour, variant).
   *  variant 'boost' saturates it (light map: warm lamps make warm pools, not
   *  merely "less dark" ones); 'warm' shifts it toward amber (additive bloom:
   *  pale yellow added to green grass would read lime). */
  function glowSprite(color, variant) {
    const key = variant ? variant + color : color;
    let s = glowCache.get(key);
    if (s) return s;
    const p = BH.color.parse(color);
    let r = p[0], g = p[1], b = p[2];
    if (variant === 'boost') {
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      r = clamp(lum + (r - lum) * 1.6, 0, 255); g = clamp(lum + (g - lum) * 1.6, 0, 255) * 0.86; b = clamp(lum + (b - lum) * 1.6, 0, 255) * 0.7;
    } else if (variant === 'warm') {
      g *= 0.66; b *= 0.32;
    }
    s = BH.makeCanvas(GLOW_SPRITE_PX, GLOW_SPRITE_PX);
    const c = s.getContext('2d');
    const h = GLOW_SPRITE_PX / 2;
    const grad = c.createRadialGradient(h, h, 0, h, h, h);
    const stops = [[0, 1], [0.12, 0.86], [0.3, 0.52], [0.52, 0.22], [0.75, 0.06], [1, 0]];
    for (const [o, a] of stops) grad.addColorStop(o, `rgba(${r | 0},${g | 0},${b | 0},${a})`);
    c.fillStyle = grad;
    c.fillRect(0, 0, GLOW_SPRITE_PX, GLOW_SPRITE_PX);
    if (glowCache.size > 64) glowCache.clear();
    glowCache.set(key, s);
    return s;
  }

  /** A soft organic blob (overlapping radial puffs) used for cloud shadows and
   *  fog banks. Lobes are kept inside the canvas so no edge is ever clipped hard. */
  function blobSprite(w, h, lobes, rgb, lobeAlpha, rng) {
    const s = BH.makeCanvas(w, h);
    const c = s.getContext('2d');
    const col = `${rgb[0]},${rgb[1]},${rgb[2]}`;
    const aspect = w / h;
    for (let i = 0; i < lobes; i++) {
      const a = rng() * TAU, d = Math.sqrt(rng()) * 0.6;
      const dx = Math.cos(a) * d * w * 0.3, dy = Math.sin(a) * d * h * 0.28;
      const fit = Math.min((w / 2 - Math.abs(dx)) / aspect, h / 2 - Math.abs(dy)) * 0.98;
      const r = Math.min(fit, (0.22 + rng() * 0.2) * h * (1.2 - d * 0.6));
      if (r < 4) continue;
      c.save();
      c.translate(w / 2 + dx, h / 2 + dy);
      c.scale(aspect, 1); // lobes stretch with the sprite's aspect
      const grad = c.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, `rgba(${col},${lobeAlpha})`);
      grad.addColorStop(0.4, `rgba(${col},${lobeAlpha * 0.72})`);
      grad.addColorStop(0.75, `rgba(${col},${lobeAlpha * 0.24})`);
      grad.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = grad;
      c.fillRect(-r, -r, r * 2, r * 2);
      c.restore();
    }
    return s;
  }

  /** Rainbow: concentric bands + a brighter sky inside the bow + a faint
   *  reversed secondary bow, baked once into a radial-gradient sprite. */
  const RAINBOW_R = 1250, RAINBOW_EXTENT = 1.42, RAINBOW_PX = 1300;
  function buildRainbow() {
    const R = RAINBOW_R, ext = R * RAINBOW_EXTENT;
    const k = RAINBOW_PX / (ext * 2);
    const w = RAINBOW_PX, h = Math.ceil(ext * k);
    const s = BH.makeCanvas(w, h);
    const c = s.getContext('2d');
    const cx = w / 2, cy = h, rad = ext * k;
    const grad = c.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const f = (r) => clamp(r / ext, 0, 1);
    const band = 0.07 * R; // width of the primary bow
    const r0 = R - band;
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(f(R * 0.7), 'rgba(255,255,255,0)');
    grad.addColorStop(f(r0 - 4), 'rgba(255,255,255,0.12)');       // brighter sky inside the bow
    const bands = [[148, 98, 220], [92, 132, 240], [96, 200, 150], [250, 236, 110], [252, 168, 84], [236, 82, 80]];
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      grad.addColorStop(f(r0 + (band * (i + 0.5)) / bands.length), `rgba(${b[0]},${b[1]},${b[2]},0.62)`);
    }
    grad.addColorStop(f(R + 10), 'rgba(236,82,80,0)');
    grad.addColorStop(f(R * 1.08), 'rgba(0,0,0,0)');                // Alexander's dark band
    const r2 = R * 1.24, band2 = band * 1.5;
    for (let i = 0; i < bands.length; i++) {
      const b = bands[bands.length - 1 - i];
      grad.addColorStop(f(r2 + (band2 * (i + 0.5)) / bands.length), `rgba(${b[0]},${b[1]},${b[2]},0.2)`);
    }
    grad.addColorStop(f(r2 + band2 + 8), 'rgba(148,98,220,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    // fade the feet of the arc so it seems to dissolve into the garden haze
    c.globalCompositeOperation = 'destination-in';
    const fade = c.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(0.5, 'rgba(0,0,0,0.95)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h);
    rainbowSprite = { canvas: s, worldW: ext * 2, worldH: ext };
  }

  function ensureVignette(view) {
    const w = Math.max(8, Math.ceil(view.w * VIGNETTE_SCALE)), h = Math.max(8, Math.ceil(view.h * VIGNETTE_SCALE));
    if (vignetteCanvas && vignetteCanvas.width === w && vignetteCanvas.height === h) return;
    vignetteCanvas = BH.makeCanvas(w, h);
    const c = vignetteCanvas.getContext('2d');
    const r = Math.hypot(w, h) / 2;
    const grad = c.createRadialGradient(w / 2, h * 0.47, r * 0.42, w / 2, h / 2, r);
    grad.addColorStop(0, 'rgba(26,22,40,0)');
    grad.addColorStop(0.6, 'rgba(26,22,40,0.35)');
    grad.addColorStop(1, 'rgba(26,22,40,0.85)');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
  }

  // ======================================================================
  // Scene setup from the layout (cloud field, fog banks, fireflies, puddles)
  // ======================================================================

  function setupVisuals() {
    const rng = BH.makeRng((BH.seed ^ 0x3e7f00d) >>> 0); // cosmetic, private stream
    const W = BH.WORLD_W, H = BH.WORLD_H;

    // ---- sprites
    cloudSprites.length = 0; fogSprites.length = 0;
    for (let i = 0; i < 4; i++) cloudSprites.push(blobSprite(256, 170, 16 + i * 3, CLOUD_RGB, 0.26, rng));
    for (let i = 0; i < 3; i++) fogSprites.push(blobSprite(256, 96, 14, FOG_RGB, 0.3, rng));
    buildRainbow();

    // ---- cloud field: thresholds spread so cover grows gradually with Env.cloud
    clouds.length = 0;
    for (let i = 0; i < CLOUD_COUNT; i++) {
      const w = rng.range(560, 1100);
      clouds.push({
        x: rng.range(-CLOUD_MARGIN_X, W + CLOUD_MARGIN_X), y: rng.range(-CLOUD_MARGIN_Y, H + CLOUD_MARGIN_Y),
        w, h: w * rng.range(0.5, 0.66), sprite: i % cloudSprites.length,
        thr: (i / CLOUD_COUNT) * 0.85 + rng.range(0, 0.06), k: rng.range(0.85, 1.15),
      });
    }

    // ---- fog banks: low-lying ones hug water and meadows; 'general' ones fill the garden in real fog
    fogBanks.length = 0;
    const water = layout.water || {};
    const bank = (x, y, w, low) => fogBanks.push({
      hx: x, hy: y, w, h: w * rng.range(0.28, 0.38), sprite: fogBanks.length % fogSprites.length,
      u: rng.range(-1, 1), speed: rng.range(0.7, 1.3), lift: rng.range(4, 26), low, phase: rng.angle(),
    });
    if (water.pond) {
      const pd = water.pond;
      for (let i = 0; i < 6; i++) bank(pd.x + rng.range(-0.9, 0.9) * pd.rx, pd.y + rng.range(-0.8, 0.9) * pd.ry, rng.range(260, 420), true);
    }
    for (const s of water.streams || []) {
      for (let i = 0; i < 3; i++) { const q = s.poly[Math.floor(rng() * s.poly.length)]; bank(q[0], q[1], rng.range(220, 360), true); }
    }
    for (const b of layout.beds || []) {
      if (b.soil || b.house) continue; // meadows & lawns: cool, damp, low ground
      const n = BH.geom.shapeArea(b.shape) > 60000 ? 2 : 1;
      for (let i = 0; i < n; i++) { const p = BH.geom.randomPointInShape(b.shape, rng); bank(p.x, p.y, rng.range(260, 420), true); }
    }
    for (let i = 0; i < 12; i++) bank(rng.range(80, W - 80), rng.range(80, H - 60), rng.range(380, 620), false);

    // ---- fireflies: pond margins, stream banks, meadows
    fireflies.length = 0;
    const homes = [];
    if (water.pond) {
      const pd = water.pond;
      for (let i = 0; i < 22; i++) {
        const a = rng.angle(), k = rng.range(1.04, 1.5);
        homes.push([pd.x + Math.cos(a) * pd.rx * k, pd.y + Math.sin(a) * pd.ry * k]);
      }
    }
    for (const s of water.streams || []) {
      for (let i = 0; i < 8; i++) {
        const q = s.poly[Math.floor(rng() * s.poly.length)];
        homes.push([q[0] + rng.range(-40, 40), q[1] + rng.range(-30, 30)]);
      }
    }
    const meadows = (layout.beds || []).filter((b) => !b.soil && !b.house);
    while (homes.length < FIREFLY_MAX && meadows.length) {
      const p = BH.geom.randomPointInShape(rng.pick(meadows).shape, rng);
      homes.push([p.x, p.y]);
    }
    for (let i = 0; i < homes.length && i < FIREFLY_MAX; i++) {
      fireflies.push({
        hx: homes[i][0], hy: homes[i][1], seed: rng.range(0, 1000),
        period: rng.range(2.2, 5.2), offset: rng.range(0, 6), flashLen: rng.range(0.28, 0.55), double: rng() < 0.3,
        thr: rng() * 0.85, x: homes[i][0], y: homes[i][1], z: 10, bright: 0,
      });
    }

    // ---- puddles in the ruts of dirt paths
    puddles.length = 0;
    for (const p of layout.paths || []) {
      if (p.kind !== 'dirt' || !p.poly || p.poly.length < 2) continue;
      const L = BH.geom.polyLength(p.poly);
      for (let d = rng.range(30, 120); d < L - 20; d += rng.range(90, 240)) {
        const a = BH.geom.pointAlong(p.poly, d);
        const off = rng.range(-0.28, 0.28) * p.width;
        const rx = rng.range(6, 15);
        puddles.push({ lobe: rng() < 0.35,
          x: a.x + Math.cos(a.angle + Math.PI / 2) * off, y: a.y + Math.sin(a.angle + Math.PI / 2) * off,
          rx, ry: rx * rng.range(0.4, 0.6), rot: a.angle + rng.range(-0.3, 0.3), thr: rng.range(0.25, 0.6),
        });
      }
    }
  }

  // ======================================================================
  // Per-frame visual animation (animation time; runs once per rendered frame)
  // ======================================================================

  function animate(view) {
    if (view.frame === lastAnimFrame) return;
    lastAnimFrame = view.frame;
    const dt = Math.min(view.dtAnim, 0.1);
    const dtReal = Math.min(view.dtReal, 0.1);
    animateFlash(dtReal);
    if (dt <= 0) return;
    ringsLive = Math.max(0, ringsLive - dt);
    animateRain(view, dt);
    animateSplashes(view, dt);
    animateRipples(view, dt);
    animateClouds(dt);
    animateFog(dt);
    animateFireflies(view);
    animateMotes(view, dt);
  }

  /** Motes drift on the breeze in world space; any that leave the view respawn inside it,
   *  so panning never reveals an empty patch of air. */
  function animateMotes(view, dt) {
    if (moteAmt < 0.01) { motesPlaced = false; return; }
    const w = Env.wind, t = view.time;
    const vw = view.right - view.left, vh = view.bottom - view.top, m = 30;
    for (let i = 0; i < MOTE_COUNT; i++) {
      if (!motesPlaced || moteX[i] < view.left - m || moteX[i] > view.right + m || moteY[i] < view.top - m || moteY[i] > view.bottom + m) {
        moteX[i] = view.left + Math.random() * vw; moteY[i] = view.top + Math.random() * vh; moteSeed[i] = Math.random() * 100;
      }
      const sd = moteSeed[i];
      moteX[i] += (w.x * 0.35 + 6 * noise(sd, t * 0.3)) * dt;
      moteY[i] += (w.y * 0.35 + 4 * noise(t * 0.3, sd) - 1.5) * dt;
    }
    motesPlaced = true;
  }

  /** Lightning flicker: a main flash plus up to two re-strikes along the same channel. */
  function animateFlash(dtReal) {
    if (strike.pending > 0) {
      flash.t = 0;
      flash.p1 = strike.pending;
      flash.p2 = Math.random() < 0.7 ? strike.pending * (0.35 + Math.random() * 0.4) : 0;
      flash.p3 = Math.random() < 0.45 ? strike.pending * (0.5 + Math.random() * 0.5) : 0;
      flash.d2 = 0.07 + Math.random() * 0.06; flash.d3 = 0.18 + Math.random() * 0.12;
      strike.pending = 0;
    }
    if (flash.t > 2) { flash.level = 0; return; }
    flash.t += dtReal;
    const t = flash.t;
    flash.level = clamp(flashPulse(flash.p1, t, 0) + flashPulse(flash.p2, t, flash.d2) + flashPulse(flash.p3, t, flash.d3), 0, 1);
    Env.lightning = flash.level;
  }

  /** One lightning pulse: instant onset, fast exponential decay. */
  function flashPulse(power, t, t0) { return t >= t0 ? power * Math.exp(-(t - t0) * FLASH_DECAY) : 0; }

  function animateRain(view, dt) {
    const n = Math.round(climate.rain * RAIN_MAX);
    if (!n) return;
    const w = view.w, h = view.h;
    if (w !== rainW || h !== rainH) { // (re)scatter on first use / resize
      rainW = w; rainH = h;
      for (let i = 0; i < RAIN_MAX; i++) {
        rainX[i] = Math.random() * (w + 120) - 60; rainY[i] = Math.random() * h;
        rainV[i] = RAIN_LAYERS[i % 3].speed * (0.85 + Math.random() * 0.3);
      }
    }
    const slant = rainSlant();
    for (let i = 0; i < n; i++) {
      const v = rainV[i] * dt;
      rainY[i] += v; rainX[i] += slant * v;
      if (rainY[i] > h + 24) {
        rainY[i] -= h + 48 + Math.random() * 30;
        rainX[i] = Math.random() * (w + 120) - 60 - slant * h * 0.5;
      }
      if (rainX[i] < -60) rainX[i] += w + 120; else if (rainX[i] > w + 60) rainX[i] -= w + 120;
    }
  }
  const rainSlant = () => clamp(Env.wind.x / 70, -0.45, 0.45);

  function animateSplashes(view, dt) {
    for (let i = 0; i < SPLASH_MAX; i++) spAge[i] += dt;
    const rain = climate.rain;
    if (rain < 0.05 || view.zoom < 0.9) { spAcc = 0; return; }
    const area = (view.right - view.left) * (view.bottom - view.top);
    spAcc += Math.min(SPLASH_RATE_CAP, SPLASH_DENSITY * rain * area) * dt;
    const pond = layout.water && layout.water.pond;
    let guard = 12;
    while (spAcc >= 1 && guard-- > 0) {
      spAcc -= 1;
      const x = view.left + Math.random() * (view.right - view.left);
      const y = view.top + Math.random() * (view.bottom - view.top);
      if (pond && ((x - pond.x) / pond.rx) ** 2 + ((y - pond.y) / pond.ry) ** 2 < 1) continue;
      const i = spNext; spNext = (spNext + 1) % SPLASH_MAX;
      spX[i] = x; spY[i] = y; spAge[i] = 0; spLife[i] = 0.22 + Math.random() * 0.16;
      ringsLive = Math.max(ringsLive, spLife[i]);
      spR[i] = Math.max(1.4, 2.4 / view.zoom) * (0.7 + Math.random() * 0.6);
    }
    if (spAcc > 1) spAcc = 0;
  }

  function addRipple(x, y, r, life) {
    const i = rpNext; rpNext = (rpNext + 1) % RIPPLE_MAX;
    rpX[i] = x; rpY[i] = y; rpAge[i] = 0; rpLife[i] = life; rpR[i] = r;
    ringsLive = Math.max(ringsLive, life);
  }

  function animateRipples(view, dt) {
    for (let i = 0; i < RIPPLE_MAX; i++) rpAge[i] += dt;
    const rain = climate.rain;
    if (rain < 0.03) { rpAccPond = rpAccStream = 0; return; }
    const water = layout.water || {};
    const minR = 1.6 / view.zoom;
    // pond: constant density per world area, sampled in the visible part only
    const pd = water.pond;
    if (pd) {
      const x0 = Math.max(pd.x - pd.rx, view.left), x1 = Math.min(pd.x + pd.rx, view.right);
      const y0 = Math.max(pd.y - pd.ry, view.top), y1 = Math.min(pd.y + pd.ry, view.bottom);
      if (x1 > x0 && y1 > y0) {
        rpAccPond += RIPPLE_DENSITY * rain * (x1 - x0) * (y1 - y0) * dt;
        let guard = 14;
        while (rpAccPond >= 1 && guard-- > 0) {
          rpAccPond -= 1;
          const x = x0 + Math.random() * (x1 - x0), y = y0 + Math.random() * (y1 - y0);
          const ex = (x - pd.x) / pd.rx, ey = (y - pd.y) / pd.ry;
          if (ex * ex + ey * ey > 0.9) continue;
          addRipple(x, y, Math.max(minR * 3, 4 + Math.random() * 6), 0.7 + Math.random() * 0.5);
        }
        if (rpAccPond > 1) rpAccPond = 0;
      }
    }
    // streams: points along the channel
    const streams = water.streams || [];
    if (streams.length) {
      rpAccStream += STREAM_RIPPLE_RATE * rain * dt;
      while (rpAccStream >= 1) {
        rpAccStream -= 1;
        const s = streams[(Math.random() * streams.length) | 0];
        const k = (Math.random() * (s.poly.length - 1)) | 0;
        const a = s.poly[k], b = s.poly[k + 1], t = Math.random();
        const nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1;
        const off = (Math.random() - 0.5) * s.width * 0.6;
        const x = a[0] + (b[0] - a[0]) * t + (nx / nl) * off, y = a[1] + (b[1] - a[1]) * t + (ny / nl) * off;
        if (view.inView(x, y, 10)) addRipple(x, y, Math.max(minR * 2.5, 3 + Math.random() * 3), 0.5 + Math.random() * 0.3);
      }
    }
    // puddles once the paths are wet: a per-puddle rate, so zooming in keeps them lively
    if (puddles.length && climate.wetness > 0.35) {
      const p0 = PUDDLE_RIPPLE_RATE * rain * dt;
      for (let i = 0; i < puddles.length; i++) {
        const p = puddles[i];
        if (climate.wetness < p.thr + 0.1 || Math.random() > p0 || !view.inView(p.x, p.y, 10)) continue;
        addRipple(p.x + (Math.random() - 0.5) * p.rx, p.y + (Math.random() - 0.5) * p.ry, Math.max(minR * 2, p.ry * 0.9), 0.45 + Math.random() * 0.25);
      }
    }
  }

  function animateClouds(dt) {
    const W = BH.WORLD_W, H = BH.WORLD_H;
    const w = Env.wind;
    const ca = Math.cos(w.angle), sa = Math.sin(w.angle);
    // clouds ride the upper winds: faster than the breeze in the garden
    const speed = 12 + 46 * w.strength;
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.x += ca * speed * c.k * dt;
      c.y += sa * speed * c.k * dt * SHADOW_Y_FORESHORTEN;
      if (c.x > W + CLOUD_MARGIN_X) c.x -= W + 2 * CLOUD_MARGIN_X; else if (c.x < -CLOUD_MARGIN_X) c.x += W + 2 * CLOUD_MARGIN_X;
      if (c.y > H + CLOUD_MARGIN_Y) c.y -= H + 2 * CLOUD_MARGIN_Y; else if (c.y < -CLOUD_MARGIN_Y) c.y += H + 2 * CLOUD_MARGIN_Y;
    }
  }

  function animateFog(dt) {
    if (Env.fog < 0.01) return;
    const drift = 3 + Env.wind.strength * 14;
    for (let i = 0; i < fogBanks.length; i++) {
      const b = fogBanks[i];
      // u runs -1 → 1 across the bank's drift range; its alpha window is 0 at both ends, so wrapping is invisible
      b.u += (drift * b.speed * dt) / FOG_DRIFT_RANGE;
      if (b.u > 1) b.u -= 2;
    }
  }

  function animateFireflies(view) {
    const act = fireflyActivity;
    if (act <= 0.001) return;
    const t = view.time;
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      if (f.thr >= act) { f.bright = 0; continue; }
      const s = f.seed;
      f.x = f.hx + noise(t * 0.07 + s, s * 3.1) * 46;
      f.y = f.hy + noise(s * 1.7, t * 0.07 + s) * 30;
      f.z = 9 + 8 * noise(t * 0.13, s * 0.37);
      const p = (t + f.offset) % f.period;
      let e = p < f.flashLen ? Math.sin((Math.PI * p) / f.flashLen) : 0;
      if (f.double) {
        const q = p - f.flashLen * 1.7;
        if (q > 0 && q < f.flashLen) e = Math.max(e, 0.8 * Math.sin((Math.PI * q) / f.flashLen));
      }
      f.bright = (0.1 + 0.9 * e * e) * smooth(f.thr, f.thr + 0.15, act);
    }
  }

  // ======================================================================
  // Drawing
  // ======================================================================

  /** Ground layer: wet darkening, puddles, splashes and water rings. */
  function drawGroundFX(ctx, view) {
    animate(view);
    const wet = climate.wetness;
    if (wet > 0.01) {
      // multiply with a slightly deeper, more saturated tone: wet soil and grass read darker and richer
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = WET_TINT;
      ctx.globalAlpha = wet * WET_TINT_ALPHA;
      ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      if (wet > 0.25) drawPuddles(ctx, view, wet);
    }
    drawRings(ctx, view);
  }

  /** Puddles in path ruts: a darker wet-mud rim, a translucent grey-blue body (the
   *  path still shows through) and a couple of streaks of reflected sky. One batched
   *  path per layer. */
  function drawPuddles(ctx, view, wet) {
    const a = smooth(0.25, 0.7, wet);
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < puddles.length; i++) {
        const p = puddles[i];
        if (wet < p.thr || !view.inView(p.x, p.y, 24)) continue;
        const k = smooth(p.thr, p.thr + 0.3, wet);
        const cr = Math.cos(p.rot), sr = Math.sin(p.rot);
        if (pass < 2) {
          const grow = pass === 0 ? 1.18 : 1; // the rim extends a little past the water
          const rx = p.rx * k * grow, ry = p.ry * k * grow;
          ctx.moveTo(p.x + rx * cr, p.y + rx * sr);
          ctx.ellipse(p.x, p.y, rx, ry, p.rot, 0, TAU);
          if (p.lobe) { // a second, smaller pool merging into the first
            const lx = p.x + cr * rx * 0.72, ly = p.y + sr * rx * 0.72, lr = rx * 0.55;
            ctx.moveTo(lx + lr * cr, ly + lr * sr);
            ctx.ellipse(lx, ly, lr, ry * 0.82, p.rot, 0, TAU);
          }
        } else if (k > 0.5) {
          // sky reflections: short parallel strokes across the water
          const rx = p.rx * k, ry = p.ry * k;
          const ux = Math.cos(p.rot + 0.35), uy = Math.sin(p.rot + 0.35);
          ctx.moveTo(p.x - ux * rx * 0.45 - sr * ry * 0.25, p.y - uy * rx * 0.45 + cr * ry * 0.25 - ry * 0.2);
          ctx.lineTo(p.x + ux * rx * 0.25 - sr * ry * 0.25, p.y + uy * rx * 0.25 + cr * ry * 0.25 - ry * 0.2);
          ctx.moveTo(p.x - ux * rx * 0.1 + sr * ry * 0.2, p.y - uy * rx * 0.1 - cr * ry * 0.2 + ry * 0.15);
          ctx.lineTo(p.x + ux * rx * 0.4 + sr * ry * 0.2, p.y + uy * rx * 0.4 - cr * ry * 0.2 + ry * 0.15);
        }
        any = true;
      }
      if (!any) break;
      if (pass === 0) {
        ctx.globalAlpha = 0.24 * a;
        ctx.fillStyle = 'rgb(88,66,44)';
        ctx.fill();
      } else if (pass === 1) {
        ctx.globalAlpha = 0.5 * a;
        ctx.fillStyle = 'rgb(112,134,154)';
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.5 * a;
        ctx.strokeStyle = 'rgb(226,238,246)';
        ctx.lineWidth = Math.max(0.6, 0.9 / view.zoom);
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Expanding rings (water) and tiny crowns (ground splashes), batched by alpha class. */
  const RING_BUCKETS = 4;
  function drawRings(ctx, view) {
    if (ringsLive <= 0) return; // nothing alive: skip scanning the pools
    const lw = Math.max(0.5, 0.9 / view.zoom);
    ctx.lineWidth = lw;
    ctx.strokeStyle = RIPPLE_COLOR;
    for (let bucket = 0; bucket < RING_BUCKETS; bucket++) {
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < RIPPLE_MAX; i++) {
        const u = rpAge[i] / rpLife[i];
        if (u >= 1 || Math.min(RING_BUCKETS - 1, (u * RING_BUCKETS) | 0) !== bucket) continue;
        if (!view.inView(rpX[i], rpY[i], 12)) continue;
        const r = rpR[i] * M.easeOut(u);
        ctx.moveTo(rpX[i] + r, rpY[i]); ctx.ellipse(rpX[i], rpY[i], r, r * 0.5, 0, 0, TAU);
        if (view.lod >= 1 && u > 0.25) { const r2 = r * 0.55; ctx.moveTo(rpX[i] + r2, rpY[i]); ctx.ellipse(rpX[i], rpY[i], r2, r2 * 0.5, 0, 0, TAU); }
        any = true;
      }
      for (let i = 0; i < SPLASH_MAX; i++) {
        const u = spAge[i] / spLife[i];
        if (u >= 1 || Math.min(RING_BUCKETS - 1, (u * RING_BUCKETS) | 0) !== bucket) continue;
        const r = spR[i] * (0.35 + 0.65 * M.easeOut(u));
        ctx.moveTo(spX[i] - r, spY[i]); ctx.ellipse(spX[i], spY[i], r, r * 0.45, 0, Math.PI, TAU);
        any = true;
      }
      if (!any) continue;
      const fade = 1 - (bucket + 0.5) / RING_BUCKETS;
      ctx.globalAlpha = 0.7 * fade * fade + 0.06;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Air layer: cloud shadows, fog, rain, rainbow. */
  function drawWorldFX(ctx, view) {
    animate(view);
    drawCloudShadows(ctx, view);
    drawFog(ctx, view);
    drawRainbow(ctx, view);
    drawRain(ctx, view);
  }

  function drawCloudShadows(ctx, view) {
    const sunUp = smooth(0.02, 0.2, Env.sun.altitude);
    // distinct shadows need sun between clouds; under full overcast the light is diffuse
    const strength = CLOUD_SHADOW_ALPHA * sunUp * (1 - 0.85 * smooth(0.6, 0.95, climate.cloud)) * (1 - 0.7 * Env.fog);
    if (strength < 0.01) return;
    const cover = climate.cloud * 1.2;
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const a = strength * smooth(c.thr, c.thr + 0.14, cover);
      if (a < 0.005) continue;
      const hw = c.w / 2, hh = c.h / 2;
      if (c.x + hw < view.left || c.x - hw > view.right || c.y + hh < view.top || c.y - hh > view.bottom) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(cloudSprites[c.sprite], c.x - hw, c.y - hh, c.w, c.h);
    }
    ctx.globalAlpha = 1;
  }

  function drawFog(ctx, view) {
    const fog = Env.fog;
    if (fog < 0.01) return;
    const t = view.time;
    const low = Math.max(climate.mist, climate.weatherFog * 0.85);
    const general = climate.weatherFog;
    const ca = Math.cos(Env.wind.angle), sa = Math.sin(Env.wind.angle);
    // a thin uniform veil first, then soft banks layered on top
    ctx.fillStyle = FOG_CSS;
    ctx.globalAlpha = clamp(general * 0.36 + climate.mist * 0.1, 0, 0.6);
    if (ctx.globalAlpha > 0.005) ctx.fillRect(view.left, view.top, view.right - view.left, view.bottom - view.top);
    for (let i = 0; i < fogBanks.length; i++) {
      const b = fogBanks[i];
      const weight = b.low ? low : general;
      if (weight < 0.01) continue;
      const x = b.hx + b.u * FOG_DRIFT_RANGE * ca;
      const y = b.hy + b.u * FOG_DRIFT_RANGE * sa * SHADOW_Y_FORESHORTEN - b.lift;
      const breathe = 1 + 0.06 * Math.sin(t * 0.21 + b.phase);
      const w = b.w * breathe, h = b.h * breathe;
      if (x + w / 2 < view.left || x - w / 2 > view.right || y + h / 2 < view.top || y - h / 2 > view.bottom) continue;
      const a = weight * FOG_BANK_ALPHA * (1 - b.u * b.u) * (0.85 + 0.15 * Math.sin(t * 0.33 + b.phase * 2));
      if (a < 0.005) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(fogSprites[b.sprite], x - w / 2, y - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
  }

  function drawRainbow(ctx, view) {
    const rb = climate.rainbow;
    if (rb < 0.01 || !rainbowSprite) return;
    // the bow stands opposite the sun: centre it below the garden, shifted away from the sun
    const cx = BH.WORLD_W / 2 - Env.sun.dirX * 520;
    const cy = BH.WORLD_H + 330;
    const s = rainbowSprite;
    const x0 = cx - s.worldW / 2, y0 = cy - s.worldH;
    if (x0 > view.right || x0 + s.worldW < view.left || y0 > view.bottom || cy < view.top) return;
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = rb * 0.75;
    ctx.drawImage(s.canvas, x0, y0, s.worldW, s.worldH);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function drawRain(ctx, view) {
    const rain = climate.rain;
    const n = Math.round(rain * RAIN_MAX);
    if (n < 1 || rainW === 0) return;
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    // a cool grey veil: distant rain softens the whole scene
    ctx.fillStyle = 'rgb(128,140,158)';
    ctx.globalAlpha = rain * 0.14;
    ctx.fillRect(0, 0, view.w, view.h);
    const slant = rainSlant();
    ctx.strokeStyle = RAIN_COLOR;
    ctx.lineCap = 'round';
    const zoomK = clamp(Math.pow(view.zoom, 0.25), 0.85, 1.4); // closer camera → slightly bigger streaks
    for (let layer = 0; layer < 3; layer++) {
      const L = RAIN_LAYERS[layer];
      const len = L.len * zoomK;
      ctx.beginPath();
      for (let i = layer; i < n; i += 3) {
        const x = rainX[i], y = rainY[i];
        ctx.moveTo(x, y);
        ctx.lineTo(x - slant * len, y - len);
      }
      ctx.lineWidth = L.width;
      ctx.globalAlpha = L.alpha * (0.55 + 0.45 * rain);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Screen-space lighting: light map (ambient + lights) multiplied over the
   *  scene, then an additive pass for emissive things (bloom, fireflies, glints). */
  function drawLighting(ctx, view) {
    const hasLights = lightCount > 0 && lightVis > 0.01;
    const ffOn = fireflyActivity > 0.001;
    // lightning washes the scene with cold white light (applied per frame: flashes run on real time)
    const f = flash.level;
    ambientNow[0] = lerp(ambient[0], 250, f); ambientNow[1] = lerp(ambient[1], 252, f); ambientNow[2] = lerp(ambient[2], 255, f);
    const tinted = ambientNow[0] < 254 || ambientNow[1] < 254 || ambientNow[2] < 254 || antisunAmt > 0.01;
    if (sceneDesat > 0.01) {
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = 'rgb(128,128,128)';
      ctx.globalAlpha = sceneDesat;
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (tinted || hasLights || ffOn) {
      if (!hasLights && !ffOn && antisunAmt < 0.01) {
        // uniform tint (daytime grading): no light map needed
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = rgbString(ambientNow);
        ctx.fillRect(0, 0, view.w, view.h);
      } else {
        renderLightMap(view, hasLights, ffOn);
        ctx.globalCompositeOperation = 'multiply';
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(lightCanvas, 0, 0, lightCanvas.width, lightCanvas.height, 0, 0, view.w, view.h);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    if (haze[3] > 0.004) drawHaze(ctx, view);
    drawEmissive(ctx, view, hasLights, ffOn);
    lightCount = 0;
  }

  /** Screen-blended glow of low sunlight (or fog), strongest on the side facing the sun. */
  let hazeGrad = null, hazeGradKey = -1;
  function drawHaze(ctx, view) {
    // fog glows evenly; sunlight glows from one side
    const evenness = clamp(climate.weatherFog * 1.5, 0, 1);
    const r = haze[0] | 0, g = haze[1] | 0, b = haze[2] | 0;
    const key = (((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2)) * 32 + Math.round(evenness * 20);
    if (key !== hazeGradKey) { // rebuilt only when the colour visibly changes
      hazeGradKey = key;
      hazeGrad = unitSunGradient(ctx, `rgba(${r},${g},${b},1)`, null, `rgba(${r},${g},${b},${lerp(0.3, 1, evenness).toFixed(2)})`);
    }
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = clamp(haze[3], 0, 1);
    fillSunGradient(ctx, hazeGrad, view.w, view.h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** A gradient in "sun space": x = +1 on the side facing the sun, -1 opposite. */
  function unitSunGradient(c, near, mid, far) {
    const grad = c.createLinearGradient(1, 0, -1, 0);
    grad.addColorStop(0, near);
    if (mid) grad.addColorStop(0.45, mid);
    grad.addColorStop(1, far);
    return grad;
  }

  /** Fill a w×h surface with a unit sun-space gradient oriented toward the sun on screen
   *  (cached gradients, no per-frame allocation). */
  function fillSunGradient(c, grad, w, h) {
    const sun = Env.sun;
    const half = Math.hypot(w, h) / 2;
    const angle = Math.atan2(sun.dirY * SHADOW_Y_FORESHORTEN, sun.dirX);
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(angle);
    c.scale(half, half);
    c.fillStyle = grad;
    c.fillRect(-1, -1, 2, 2); // the unit circle holds the whole surface
    c.restore();
  }

  let rgbStr = '', rgbKey = -1;
  function rgbString(c) {
    const r = c[0] | 0, g = c[1] | 0, b = c[2] | 0;
    const key = (r << 16) | (g << 8) | b;
    if (key !== rgbKey) { rgbKey = key; rgbStr = `rgb(${r},${g},${b})`; }
    return rgbStr;
  }

  function renderLightMap(view, hasLights, ffOn) {
    const w = Math.max(4, Math.ceil(view.w * LIGHTMAP_SCALE)), h = Math.max(4, Math.ceil(view.h * LIGHTMAP_SCALE));
    if (!lightCanvas || lightCanvas.width !== w || lightCanvas.height !== h) {
      lightCanvas = BH.makeCanvas(w, h);
      lightCtx = lightCanvas.getContext('2d');
      antisunGrad = unitSunGradient(lightCtx, 'rgb(255,255,255)', 'rgb(246,242,250)', `rgb(${ANTISUN_TINT[0]},${ANTISUN_TINT[1]},${ANTISUN_TINT[2]})`);
    }
    const lc = lightCtx;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalCompositeOperation = 'source-over';
    lc.globalAlpha = 1;
    lc.fillStyle = rgbString(ambientNow);
    lc.fillRect(0, 0, w, h);

    if (antisunAmt > 0.01) {
      // low sun: the side facing it stays warm and bright, the far side falls into cool violet shade
      lc.globalCompositeOperation = 'multiply';
      lc.globalAlpha = antisunAmt;
      fillSunGradient(lc, antisunGrad, w, h);
      lc.globalAlpha = 1;
    }

    if (!hasLights && !ffOn) return;
    lc.globalCompositeOperation = 'lighter';
    const k = LIGHTMAP_SCALE, z = view.zoom;
    lc.setTransform(z * k, 0, 0, z * k, (view.w / 2 - view.cx * z) * k, (view.h / 2 - view.cy * z) * k);
    if (hasLights) {
      for (let i = 0; i < lightCount; i++) {
        const L = lights[i];
        const r = L.r;
        if (L.x + r < view.left || L.x - r > view.right || L.y + r < view.top || L.y - r > view.bottom) continue;
        // Pass 1 (source-over) replaces the cold ambient with the lamp's warm tint;
        // pass 2 ('lighter') adds its brightness. Additive alone over a blue night
        // would only give grey pools.
        const a = clamp(L.intensity * lightVis, 0, 1);
        const spr = glowSprite(L.color, 'boost');
        lc.globalCompositeOperation = 'source-over';
        lc.globalAlpha = a * LIGHT_TINT;
        lc.drawImage(spr, L.x - r, L.y - r, r * 2, r * 2);
        lc.globalCompositeOperation = 'lighter';
        lc.globalAlpha = a * LIGHT_ADD;
        lc.drawImage(spr, L.x - r, L.y - r, r * 2, r * 2);
      }
    }
    if (ffOn) {
      const spr = glowSprite(FIREFLY_LIGHT, 'boost');
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        if (f.bright < 0.05 || !view.inView(f.x, f.y, 30)) continue;
        lc.globalAlpha = f.bright * 0.42;
        lc.drawImage(spr, f.x - 24, f.y - 24 - f.z * 0.4, 48, 48);
      }
    }
    lc.globalAlpha = 1;
    lc.globalCompositeOperation = 'source-over';
    lc.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawEmissive(ctx, view, hasLights, ffOn) {
    const glints = glintSun > 0.01 || glintMoon > 0.01;
    const motes = moteAmt > 0.01 && motesPlaced;
    if (!hasLights && !ffOn && !glints && !motes) return;
    const z = view.zoom, s = view.scale;
    ctx.setTransform(s, 0, 0, s, view.dpr * (view.w / 2 - view.cx * z), view.dpr * (view.h / 2 - view.cy * z));
    ctx.globalCompositeOperation = 'lighter';
    if (hasLights) {
      for (let i = 0; i < lightCount; i++) {
        const L = lights[i];
        const r = L.r * EMISSIVE_RADIUS;
        if (L.x + r < view.left || L.x - r > view.right || L.y + r < view.top || L.y - r > view.bottom) continue;
        ctx.globalAlpha = clamp(L.intensity * lightVis * EMISSIVE_ALPHA, 0, 1);
        ctx.drawImage(glowSprite(L.color, 'warm'), L.x - r, L.y - r, r * 2, r * 2);
      }
    }
    if (glintMoon > 0.01) drawWaterGlint(ctx, view, Env.moon.dirX, glintMoon * 0.75, 'rgb(214,228,255)');
    if (glintSun > 0.01) drawWaterGlint(ctx, view, Env.sun.dirX, glintSun * 0.55, 'rgb(255,214,150)');
    if (ffOn) drawFireflies(ctx, view);
    if (motes) drawMotes(ctx, view);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** Shimmering reflection path of the moon (or a low sun) across the pond: a
   *  soft column of light broken into glittering, irregular ripple highlights. */
  function drawWaterGlint(ctx, view, dirX, strength, color) {
    const pd = layout.water && layout.water.pond;
    if (!pd || !view.inView(pd.x, pd.y, Math.max(pd.rx, pd.ry) + 20)) return;
    const t = view.time;
    const cx = pd.x + clamp(dirX, -1, 1) * pd.rx * 0.32;
    const top = pd.y - pd.ry * 0.62, span = pd.ry * 1.42;
    const spr = glowSprite(color, false);
    // soft column + the reflected disc
    ctx.globalAlpha = clamp(strength * 0.22, 0, 1);
    ctx.drawImage(spr, cx - 22, top - 4, 44, span + 8);
    ctx.globalAlpha = clamp(strength * 0.6, 0, 1);
    ctx.drawImage(spr, cx - 24, top - 10, 48, 24);
    ctx.fillStyle = color;
    // close up, the reflection breaks into more and finer ripple highlights
    const n = view.lod >= 2 ? GLINT_DASHES * 2 : GLINT_DASHES;
    const thin = view.lod >= 2 ? 0.6 : 1;
    for (let i = 0; i < n; i++) {
      const seed = i * 1.37;
      // ripples drift slowly toward the shore; spacing is irregular
      const f = (i + 0.5 + 0.45 * noise(seed, t * 0.11)) / n; // 0 far … 1 near
      const y = top + f * span;
      const ey = (y - pd.y) / pd.ry;
      const halfW = pd.rx * Math.sqrt(Math.max(0, 1 - ey * ey)) * 0.92;
      const flick = 0.5 + 0.5 * Math.sin(t * (1.3 + (i % 7) * 0.29) + i * 2.3);
      const spread = 3 + 16 * f;                         // the path widens toward the viewer
      const x = cx + noise(seed + 9.1, t * 0.2) * spread;
      let len = (2 + 11 * f) * (0.35 + 0.85 * flick) * (0.6 + 0.4 * M.hash(i)) * thin;
      len = Math.min(len, halfW - Math.abs(x - pd.x));
      if (len < 0.6) continue;
      ctx.globalAlpha = clamp(strength * (0.2 + 0.8 * flick * flick) * (1 - Math.abs(f - 0.3) * 0.85), 0, 1);
      ctx.beginPath();
      ctx.ellipse(x, y, len, (0.55 + 0.8 * f) * thin, 0, 0, TAU);
      ctx.fill();
    }
  }

  function drawMotes(ctx, view) {
    const spr = glowSprite(MOTE_RGB, 'warm');
    const r = Math.max(2.2, 4.6 / view.zoom);
    const t = view.time;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const tw = Math.sin(t * (0.8 + (i % 5) * 0.23) + moteSeed[i]);
      ctx.globalAlpha = moteAmt * (0.2 + 0.7 * tw * tw);
      ctx.drawImage(spr, moteX[i] - r, moteY[i] - r, r * 2, r * 2);
    }
  }

  function drawFireflies(ctx, view) {
    const halo = glowSprite('#c8f06a', false), core = glowSprite(FIREFLY_RGB, false);
    const hr = Math.max(10, 9 / view.zoom), cr = Math.max(1.6, 2.4 / view.zoom);
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      if (f.bright < 0.03 || !view.inView(f.x, f.y, 30)) continue;
      const y = f.y - f.z;
      ctx.globalAlpha = f.bright * 0.7;
      ctx.drawImage(halo, f.x - hr, y - hr, hr * 2, hr * 2);
      ctx.globalAlpha = Math.min(1, f.bright * 1.2);
      ctx.drawImage(core, f.x - cr, y - cr, cr * 2, cr * 2);
    }
  }

  /** Screen layer: vignette and the lightning flash. */
  function drawScreenFX(ctx, view) {
    ensureVignette(view);
    const a = 0.2 + 0.24 * Env.darkness + 0.12 * climate.storm;
    ctx.globalAlpha = clamp(a, 0, 0.6);
    ctx.drawImage(vignetteCanvas, 0, 0, view.w, view.h);
    const f = flash.level;
    if (f > 0.01) {
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = 'rgb(214,224,255)';
      ctx.globalAlpha = clamp(f * 0.55, 0, 0.8);
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  // ======================================================================
  // describe()
  // ======================================================================

  let describeKey = '', describeStr = '';
  function windWord(s) {
    return s < 0.1 ? 'calm' : s < 0.26 ? 'light breeze' : s < 0.44 ? 'breezy' : s < 0.64 ? 'windy' : 'gusty';
  }
  function weatherWord() {
    const E = Env;
    switch (E.weather) {
      case 'clear':
        if (climate.rainbow > 0.35) return 'Rainbow';
        if (climate.mist > 0.3) return 'Misty';
        return E.sun.altitude < 0.02 ? 'Clear' : 'Sunny';
      case 'partly':
        if (climate.rainbow > 0.35) return 'Rainbow';
        return climate.mist > 0.3 ? 'Misty' : 'Partly cloudy';
      case 'rain': return chain.rainAmount < 0.5 && E.weatherMode === 'auto' ? 'Light rain' : 'Rain';
      default: return WEATHER[E.weather].label;
    }
  }

  // ======================================================================
  // Public API
  // ======================================================================

  const Env = (BH.Env = {
    // ---- contract fields (read-only for other modules)
    light: 1, darkness: 0,
    sun: { altitude: 0, dirX: 1, dirY: 0, shadowX: 0, shadowY: 0, shadowAlpha: 0, color: '#fff6e0', azimuth: 0, elevation: 0, shadowLength: 1 },
    moon: { altitude: -1, dirX: 0, dirY: -1, phase: MOON_START_PHASE, illumination: 0.8, name: 'Waxing gibbous' },
    wind: { x: 4, y: 1, strength: 0.16, gust: 0, angle: PREVAILING_WIND },
    rain: 0, cloud: 0.06, fog: 0, wetness: 0, temperature: 15,
    weather: 'clear', weatherMode: 'auto',
    forage: 0, isNight: true, phase: 'dawn',
    // ---- additions
    mist: 0,               // morning ground mist 0..1 (part of `fog`)
    storm: 0,              // smoothed storminess 0..1
    rainbow: 0,            // rainbow visibility 0..1
    lightning: 0,          // current lightning flash level 0..1
    next: { weather: 'partly', inHours: 4, label: 'Partly cloudy', held: false }, // forecast
    sunrise: SUNRISE, sunset: SUNSET,
    WEATHER_TYPES: WEATHER_TYPES.slice(),

    init() {
      layout = BH.layout || {};
      lightCount = 0;
      setupVisuals();
      const th = BH.Clock.totalHours();
      climate.lastTotalHours = th;
      // Opening: a clear, misty summer dawn; the chain takes over from there.
      Env.weather = 'clear';
      chain.type = 'clear';
      chain.remaining = rngWeather.range(4.5, 6.5);
      chain.rainAmount = 0;
      chain.next = pickNext('clear', th + chain.remaining);
      syncForecast();
      climate.mist = mistTarget(th);
      climate.temperature = diurnalTemp(hourOf(th)) + tempOffsetAt(th);
      if (!initialised) {
        initialised = true;
        BH.events.on('timeJump', () => catchUp(BH.Clock.totalHours()));
      }
      this.update(0, sim);
    },

    update(dt, s) {
      const st = s || sim;
      const th = BH.Clock.totalHours();
      const dtH = th - climate.lastTotalHours;
      if (dtH > 0.5) catchUp(th); // the clock moved without a timeJump event
      else if (dtH > 0) {
        const speed = Math.max(st.speed, 1e-3);
        const dtAnim = (dt * Math.min(speed, ANIM_SPEED_CAP)) / speed;
        stepClimate(th, dtH, dtAnim);
        climate.lastTotalHours = th;
        updateWind(th, dtAnim);
        updateLightning(dt);
      } else if (dt === 0) {
        updateWind(th, 0);
      }
      refreshSky(th);
    },

    /** Force a weather type ('clear'|'partly'|'overcast'|'rain'|'storm'|'fog') or resume 'auto'.
     *  Values always blend smoothly toward the new conditions. */
    setWeather(mode) {
      if (mode !== 'auto' && !WEATHER[mode]) return;
      const prevMode = Env.weatherMode;
      if (mode === prevMode) return;
      Env.weatherMode = mode;
      const th = BH.Clock.totalHours();
      const prevType = Env.weather;
      if (mode === 'auto') {
        enterState(chain.type, th);         // resume from what is in the sky now
      } else {
        chain.type = mode;
        chain.rainAmount = mode === 'rain' ? 0.65 : mode === 'storm' ? 0.95 : 0;
        setWeatherType(mode);
      }
      syncForecast();
      describeKey = '';
      // The type did not change but the mode did: still notify (prev === weather) so controls can update.
      if (Env.weather === prevType) BH.events.emit('weather', { weather: Env.weather, prev: prevType, mode });
    },

    /** Register a world-space light for this frame (cheap no-op in daylight). */
    addLight(x, y, radius, color, intensity = 1) {
      if (lightCount >= MAX_LIGHTS || Env.darkness <= 0.02 || !(radius > 0)) return;
      const L = lights[lightCount++];
      L.x = x; L.y = y; L.r = radius; L.color = color || P.lampGlow; L.intensity = intensity;
    },

    describe() {
      const word = weatherWord();
      const temp = Math.round(Env.temperature);
      const ww = windWord(Env.wind.strength);
      const key = word + temp + ww;
      if (key !== describeKey) { describeKey = key; describeStr = word + ' · ' + temp + '°C · ' + ww; }
      return describeStr;
    },

    /** Trigger a lightning strike now (testing / UI); thunder follows after a distance delay. */
    triggerLightning(intensity = 1) {
      const i0 = clamp(intensity, 0, 1);
      strike.pending = Math.max(strike.pending, i0);
      for (let i = 0; i < THUNDER_SLOTS; i++) {
        if (thunderAt[i] < 0) { thunderAt[i] = sim.time + 0.3 + (1 - i0) * 5 * SOUND_SEC_PER_KM; thunderPower[i] = i0; break; }
      }
    },

    /** Human label for a weather type key (UI helper). */
    weatherLabel(type) { return (WEATHER[type] && WEATHER[type].label) || type; },

    drawGroundFX, drawWorldFX, drawLighting, drawScreenFX,
  });
})();
