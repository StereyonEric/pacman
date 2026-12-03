/* Hive Meadow — the simulation clock: day/night, weather, flower nectar, honey and history. */
(function () {
  'use strict';
  const BH = window.BH;
  const Sim = (BH.Sim = {});

  const STORE_KEY = 'hive-meadow-v1';
  const DAY_SECONDS = 240; // one full simulated day takes four real minutes at 1×
  const WEATHER = {
    clear: { cover: 0.12, label: 'Clear skies', icon: '☀️' },
    cloudy: { cover: 0.6, label: 'Cloudy', icon: '⛅' },
    rain: { cover: 0.92, label: 'Light rain', icon: '🌧️' },
  };

  let L = null;
  const S = (Sim.state = {
    hour: 8.6,
    paused: false,
    speed: 1,
    weatherMode: 'auto',
    weather: 'clear',
    weatherTimer: 60,
    cover: 0.12,
    rain: 0,
    wind: 0.3,
    daylight: 0,
    temp: 18,
    time: 0,
    honey: 0,
    nectar: 0,
    deposits: 0,
    honeyFlash: 0,
    capped: false,
    canForage: true,
    wasDay: null,
    history: [],
    recent: [], // {t, amt} honey deposits in the last minute, for the rate readout
    events: [],
    historyTimer: 0,
    saveTimer: 0,
  });
  Sim.WEATHER = WEATHER;
  Sim.DAY_SECONDS = DAY_SECONDS;

  function logEvent(icon, text) {
    S.events.unshift({ t: S.time, icon, text });
    if (S.events.length > 12) S.events.length = 12;
  }
  Sim.logEvent = logEvent;

  Sim.attach = function (layout) {
    L = layout;
  };

  Sim.loadSaved = function () {
    const saved = BH.store.get(STORE_KEY, null);
    if (saved && typeof saved === 'object') {
      S.honey = Math.max(0, Number(saved.honey) || 0);
      S.nectar = Math.max(0, Number(saved.nectar) || 0);
      S.deposits = Math.max(0, Math.floor(Number(saved.deposits) || 0));
    }
    logEvent('🐝', S.honey > 0 ? 'Welcome back — your colony kept working.' : 'A new colony moves in.');
  };

  Sim.resetColony = function () {
    S.honey = 0;
    S.nectar = 0;
    S.deposits = 0;
    S.capped = false;
    S.history.length = 0;
    S.recent.length = 0;
    BH.store.del(STORE_KEY);
    logEvent('🔁', 'Colony reset. Fresh comb, fresh start.');
  };

  Sim.setWeather = function (mode) {
    S.weatherMode = mode;
    if (mode !== 'auto') {
      S.weather = mode;
      logEvent(WEATHER[mode].icon, `Weather set to ${WEATHER[mode].label.toLowerCase()}.`);
    } else {
      S.weatherTimer = 30;
    }
  };

  function nextWeather(current) {
    const r = Math.random();
    if (current === 'clear') return r < 0.55 ? 'clear' : 'cloudy';
    if (current === 'cloudy') return r < 0.38 ? 'clear' : r < 0.7 ? 'rain' : 'cloudy';
    return r < 0.65 ? 'cloudy' : 'rain';
  }

  function weatherDuration(w) {
    if (w === 'clear') return BH.rand(45, 90);
    if (w === 'cloudy') return BH.rand(30, 55);
    return BH.rand(25, 45);
  }

  function stepWeather(dt) {
    if (S.weatherMode !== 'auto') return;
    S.weatherTimer -= dt;
    if (S.weatherTimer <= 0) {
      const prev = S.weather;
      S.weather = nextWeather(prev);
      S.weatherTimer = weatherDuration(S.weather);
      if (S.weather !== prev) {
        const msgs = {
          clear: 'The sun breaks through. Foragers are back out.',
          cloudy: 'Clouds drift in over the meadow.',
          rain: 'Rain rolls in — the bees shelter at home.',
        };
        logEvent(WEATHER[S.weather].icon, msgs[S.weather]);
      }
    }
  }

  function stepFlowers(dt) {
    const d = S.daylight;
    const regrow = (0.012 + 0.03 * d) * (1 - S.rain * 0.6) * dt;
    const bloomTarget = BH.clamp(d * 1.35 - 0.12, 0, 1) * (1 - S.rain * 0.35);
    for (const f of L.flowers) {
      f.nectar = Math.min(1, f.nectar + regrow * (0.8 + 0.4 * ((f.id * 37) % 10) / 10));
      f.bloom += (bloomTarget - f.bloom) * Math.min(1, dt * 0.7);
    }
  }

  function stepDayEvents() {
    const isDay = S.daylight > 0.12;
    if (S.wasDay === null) {
      S.wasDay = isDay;
      return;
    }
    if (isDay !== S.wasDay) {
      S.wasDay = isDay;
      if (isDay) logEvent('🌅', 'Dawn. The first foragers leave the hive.');
      else logEvent('🌙', 'Dusk settles in. The colony rests for the night.');
    }
  }

  /** Advance the world by dt simulated seconds (already scaled for speed). */
  Sim.step = function (dt) {
    if (!L) return;
    S.time += dt;
    S.hour += (dt * 24) / DAY_SECONDS;
    if (S.hour >= 24) S.hour -= 24;

    S.daylight = BH.daylight(S.hour);
    stepWeather(dt);

    const target = WEATHER[S.weather];
    S.cover += (target.cover - S.cover) * Math.min(1, dt * 0.5);
    const rainTarget = S.weather === 'rain' ? 1 : 0;
    S.rain += (rainTarget - S.rain) * Math.min(1, dt * 0.8);
    S.wind = 0.35 + 0.3 * Math.sin(S.time * 0.21) + 0.15 * Math.sin(S.time * 0.67);
    S.temp = 6 + 18 * S.daylight - 3 * S.cover - 4 * S.rain + Math.sin(S.time * 0.05) * 0.8;

    S.canForage = S.daylight > 0.22 && S.rain < 0.25;
    stepDayEvents();
    stepFlowers(dt);

    const env = { canForage: S.canForage, daylight: S.daylight };
    BH.Bees.update(dt, env, { onDeposit: onDeposit });

    S.honeyFlash = Math.max(0, S.honeyFlash - dt * 1.6);
    S.recent = S.recent.filter((r) => S.time - r.t < 60);

    S.historyTimer += dt;
    if (S.historyTimer >= 2) {
      S.historyTimer = 0;
      S.history.push(S.honey);
      if (S.history.length > 150) S.history.shift();
    }

    S.saveTimer += dt;
    if (S.saveTimer >= 5) {
      S.saveTimer = 0;
      BH.store.set(STORE_KEY, { honey: S.honey, nectar: S.nectar, deposits: S.deposits });
    }
  };

  function onDeposit(load) {
    const gained = load * BH.Bees.HONEY_PER_LOAD;
    const cap = BH.Hive.capacity();
    S.honey += gained;
    S.nectar += load;
    S.deposits += 1;
    S.honeyFlash = 1;
    S.recent.push({ t: S.time, amt: gained });
    if (!S.capped && S.honey >= cap) {
      S.capped = true;
      logEvent('🍯', 'Every comb cell is capped! Surplus honey goes into jars.');
    }
    if (S.deposits === 1) logEvent('✨', 'First nectar delivered to the hive!');
  }

  /** Honey gathered in the last simulated minute, per minute. */
  Sim.honeyPerMinute = () => S.recent.reduce((a, r) => a + r.amt, 0);

  Sim.combCapacity = () => BH.Hive.capacity();
})();
