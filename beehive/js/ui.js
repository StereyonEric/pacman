/* Hive Meadow — HUD readouts, controls, keyboard shortcuts and the bee inspector. */
(function () {
  'use strict';
  const BH = window.BH;
  const UI = (BH.UI = {});
  const $ = (id) => document.getElementById(id);
  const GRAMS_PER_UNIT = 40; // one comb cell ≈ 40 g of honey, for readability

  let els = {};
  let selected = null;
  let labels = false;
  let acc = 0;
  let eventsKey = '';
  let onReset = null;
  let onLabelsChange = null;

  UI.labels = () => labels;
  UI.selected = () => selected;

  UI.init = function (opts) {
    onReset = opts.onReset;
    onLabelsChange = opts.onLabelsChange;
    els = {
      play: $('btnPlay'), labels: $('btnLabels'), reset: $('btnReset'), hide: $('btnHide'),
      speeds: document.querySelectorAll('[data-speed]'),
      weathers: document.querySelectorAll('[data-weather]'),
      slider: $('timeSlider'), timeLabel: $('timeLabel'),
      clock: $('clockTime'), phase: $('clockPhase'), temp: $('tempVal'),
      wIcon: $('weatherIcon'), wLabel: $('weatherLabel'), subtitle: $('subtitle'),
      honey: $('honeyVal'), honeyBar: $('honeyBar'), comb: $('combPct'), rate: $('rateVal'),
      out: $('beesOut'), inside: $('beesIn'), loaded: $('beesLoaded'),
      nectar: $('nectarVal'), trips: $('tripsVal'), bloom: $('bloomVal'),
      spark: $('spark'), events: $('eventsList'),
      inspect: $('inspect'), iName: $('inspectName'), iState: $('inspectState'), iLoad: $('inspectLoad'),
      iLoadBar: $('inspectLoadBar'), iTrips: $('inspectTrips'), iNectar: $('inspectNectar'),
      iFav: $('inspectFav'), iClose: $('inspectClose'),
    };
    const { state: S } = BH.Sim;

    els.play.addEventListener('click', () => { S.paused = !S.paused; UI.sync(); });
    els.speeds.forEach((b) => b.addEventListener('click', () => { S.speed = Number(b.dataset.speed); UI.sync(); }));
    els.weathers.forEach((b) => b.addEventListener('click', () => { BH.Sim.setWeather(b.dataset.weather); UI.sync(); }));
    els.slider.addEventListener('input', () => { S.hour = Number(els.slider.value); acc = 1; });
    els.labels.addEventListener('click', () => UI.toggleLabels());
    els.hide.addEventListener('click', () => document.body.classList.toggle('ui-hidden'));
    // Two-step reset built into the page: the first click arms it, the second confirms.
    let resetArmedUntil = 0;
    els.reset.addEventListener('click', () => {
      const now = Date.now();
      if (now < resetArmedUntil) {
        resetArmedUntil = 0;
        els.reset.textContent = 'Reset';
        onReset && onReset();
        return;
      }
      resetArmedUntil = now + 3000;
      els.reset.textContent = 'Click again to reset';
      setTimeout(() => {
        if (Date.now() >= resetArmedUntil) {
          resetArmedUntil = 0;
          els.reset.textContent = 'Reset';
        }
      }, 3100);
    });
    els.iClose.addEventListener('click', () => UI.select(null));

    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'BUTTON' && e.key === ' ') return; // a focused button handles Space itself
      if (tag && /INPUT|TEXTAREA/.test(tag) && e.target.type !== 'range') return;
      if (e.key === ' ') { e.preventDefault(); S.paused = !S.paused; UI.sync(); }
      else if (e.key === '1' || e.key === '2' || e.key === '3') { S.speed = [1, 2, 4][Number(e.key) - 1]; UI.sync(); }
      else if (e.key === 'l' || e.key === 'L') UI.toggleLabels();
      else if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('ui-hidden');
      else if (e.key === 'Escape') UI.select(null);
    });

    UI.sync();
  };

  UI.toggleLabels = function () {
    labels = !labels;
    els.labels.setAttribute('aria-pressed', String(labels));
    els.labels.classList.toggle('active', labels);
    onLabelsChange && onLabelsChange(labels);
  };

  UI.select = function (bee) {
    selected = bee || null;
    els.inspect.classList.toggle('hidden', !selected);
    if (selected) UI.refreshInspector();
  };

  /** Sync the play/speed/weather buttons with state. */
  UI.sync = function () {
    const S = BH.Sim.state;
    els.play.textContent = S.paused ? '▶ Play' : '❚❚ Pause';
    els.play.setAttribute('aria-label', S.paused ? 'Play' : 'Pause');
    els.play.classList.toggle('active', S.paused);
    els.speeds.forEach((b) => {
      const on = Number(b.dataset.speed) === S.speed;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    els.weathers.forEach((b) => {
      const on = b.dataset.weather === S.weatherMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  };

  function statusLine(S) {
    const counts = BH.Bees.counts();
    if (S.rain > 0.5) return 'Rain is falling. The foragers wait out the weather inside the hive.';
    if (S.daylight < 0.12) return 'Night in the meadow. Fireflies glow while the colony rests.';
    if (!S.canForage) return 'Dusk is gathering and the last bees are heading home.';
    if (S.capped) return 'Every comb cell is capped. Surplus honey is going into jars.';
    return `${counts.out} bees are out working the flowers right now.`;
  }

  function drawSpark(S) {
    const c = els.spark;
    if (!c) return;
    const g = c.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const data = S.history.length ? S.history.slice() : [0];
    const cap = BH.Sim.combCapacity();
    const top = Math.max(cap * 0.6, ...data, 1);
    // baseline + comb capacity guide
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, h - 0.5); g.lineTo(w, h - 0.5); g.stroke();
    const xy = (v, i) => [
      (i / Math.max(1, data.length - 1)) * (w - 2) + 1,
      h - 4 - (v / top) * (h - 10),
    ];
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255,200,80,0.45)');
    grad.addColorStop(1, 'rgba(255,200,80,0)');
    g.beginPath();
    data.forEach((v, i) => { const [x, y] = xy(v, i); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
    const last = xy(data[data.length - 1], data.length - 1);
    g.lineTo(last[0], h);
    g.lineTo(xy(data[0], 0)[0], h);
    g.closePath();
    g.fillStyle = grad;
    g.fill();
    g.beginPath();
    data.forEach((v, i) => { const [x, y] = xy(v, i); if (i === 0) g.moveTo(x, y); else g.lineTo(x, y); });
    g.strokeStyle = '#ffc94d';
    g.lineWidth = 2;
    g.lineJoin = 'round';
    g.stroke();
    g.fillStyle = '#fff3c4';
    g.beginPath();
    g.arc(last[0], last[1], 2.6, 0, BH.TAU);
    g.fill();
  }

  function renderEvents(S) {
    const key = S.events.length + ':' + (S.events[0] ? S.events[0].t : '');
    if (key === eventsKey || !els.events) return;
    eventsKey = key;
    els.events.innerHTML = '';
    for (const ev of S.events.slice(0, 6)) {
      const li = document.createElement('li');
      const ic = document.createElement('span');
      ic.className = 'ev-icon';
      ic.textContent = ev.icon;
      const tx = document.createElement('span');
      tx.textContent = ev.text;
      li.append(ic, tx);
      els.events.appendChild(li);
    }
  }

  UI.refreshInspector = function () {
    const b = selected;
    if (!b) return;
    const S = BH.Sim.state;
    const L = BH.Garden.current();
    const f = b.target >= 0 && L ? L.flowers[b.target] : null;
    els.iName.textContent = b.name;
    els.iState.textContent = BH.Bees.stateLabel(b);
    els.iLoad.textContent = `${Math.round(b.load * 100)}%`;
    els.iLoadBar.style.width = `${Math.round(b.load * 100)}%`;
    els.iTrips.textContent = String(b.trips);
    els.iNectar.textContent = b.nectar.toFixed(1);
    const fav = b.fav >= 0 && L ? BH.SPECIES[b.fav].name : 'none yet';
    els.iFav.textContent = f ? `${BH.SPECIES[f.sp].name} (current)` : fav;
  };

  /** Called every frame with real (unscaled) dt; DOM work is throttled. */
  UI.update = function (dt) {
    acc += dt;
    if (acc < 0.2) return;
    acc = 0;
    const S = BH.Sim.state;
    const cap = BH.Sim.combCapacity();
    const counts = BH.Bees.counts();

    const phase = S.daylight > 0.12 ? (S.daylight > 0.85 ? 'High sun' : 'Daytime') : 'Night';
    els.clock.textContent = BH.fmtHour(S.hour);
    els.phase.textContent = phase;
    els.temp.textContent = `${S.temp.toFixed(0)}°C`;
    const w = BH.Sim.WEATHER[S.weather];
    els.wIcon.textContent = w.icon;
    els.wLabel.textContent = w.label;
    if (document.activeElement !== els.slider) els.slider.value = S.hour.toFixed(2);
    els.timeLabel.textContent = BH.fmtHour(S.hour);

    const honeyG = Math.round(S.honey * GRAMS_PER_UNIT);
    els.honey.textContent = honeyG.toLocaleString();
    const pct = Math.min(1, S.honey / cap);
    els.comb.textContent = `${Math.round(pct * 100)}%`;
    els.honeyBar.style.width = `${(pct * 100).toFixed(1)}%`;
    els.rate.textContent = `${Math.round(BH.Sim.honeyPerMinute() * GRAMS_PER_UNIT)} g/min`;
    els.out.textContent = String(counts.out);
    els.inside.textContent = String(counts.inside);
    els.loaded.textContent = String(counts.loaded);
    els.nectar.textContent = S.nectar.toFixed(1);
    els.trips.textContent = S.deposits.toLocaleString();
    const L = BH.Garden.current();
    if (L) els.bloom.textContent = String(L.flowers.filter((f) => f.bloom > 0.5).length);

    els.subtitle.textContent = statusLine(S);
    els.play.textContent = S.paused ? '▶ Play' : '❚❚ Pause';
    drawSpark(S);
    renderEvents(S);
    if (selected) UI.refreshInspector();
  };
})();
