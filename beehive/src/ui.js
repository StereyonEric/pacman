/* Bloomhollow Apiary — ui.js
 * ---------------------------------------------------------------------------
 * BH.UI — everything the visitor touches and reads:
 *
 *   clock card     title, sun/moon arc dial, day · time · phase, weather and
 *                  forecast, speed controls, skip-to-dawn ("the night passes…")
 *   sidebar        hero stats, colony status, secondary tiles, garden nectar,
 *                  live charts (history samples, day/night bands, hover
 *                  readout) and the live "Inside the hive" comb panel
 *   toolbar        weather, overlays (nectar map, trails, labels), plant mode
 *                  with a species tray and ghost preview, follow, sound, new
 *                  garden, help
 *   inspector      bee / flower / hive / creature cards for the selection,
 *                  with selection ring and target line drawn in the overlay
 *   journal        an event log fed by BH.events; chatty events (dances,
 *                  births, cappings…) are summed per in-game window
 *   toasts         short notices for the moments that matter
 *   modals         help, and the large comb view (frame tabs, legend filters,
 *                  cell tooltips via Hive.combHit)
 *   keyboard       every shortcut except camera keys (main owns those)
 *
 * Rendering rules: DOM text/bars are refreshed at most 5 Hz through change-
 * checking setters (no layout thrash); charts redraw at most 2 Hz (or on
 * hover); the comb canvases are re-rendered every frame only while visible.
 * The world/screen overlays allocate nothing per frame. Every call into a
 * neighbour module is guarded, so a failing module never breaks the HUD.
 */
(function () {
  'use strict';
  const BH = window.BH;
  const M = BH.math, TAU = BH.TAU, fmt = BH.fmt, sim = BH.sim;
  const clamp = M.clamp;

  // ======================================================================
  // Tuning
  // ======================================================================
  const DOM_INTERVAL = 0.2;          // real s between DOM refreshes (5 Hz)
  const CHART_INTERVAL = 0.5;        // real s between chart redraws (≤ 2 Hz) unless hovered
  const HOVER_INTERVAL = 0.066;      // real s between hover picks (~15 Hz)
  const SPEEDS = [0.5, 1, 2, 4, 8, 16];
  const DAWN_HOUR = 5.5;             // skip-to-dawn lands at first light, just before the colony wakes
  const NIGHTISH_FROM = 17;          // after this hour the skip is "the night passes", earlier "the hours pass"
  const SKIP_BUDGET_MS = 30;         // simulation work per animation frame while skipping
  const SKIP_SLICE_S = 0.5;          // sim seconds per fastForward call while skipping
  const SKIP_FADE_MS = 560;          // fade in/out of the night-pass veil
  const SKIP_MIN_MS = 1700;          // the night is spread over at least this long, so the moment reads
  const TOAST_LIFE_MS = 5200, TOAST_MAX = 3, TOAST_GAP_MS = 650, TOAST_QUEUE = 6;
  const TOAST_STALE_S = 30;          // sim s (3 in-game h): a queued notice older than this is dropped (it is in the journal)
  const JOURNAL_MAX = 40;
  const AGG_WINDOW_S = 15;           // sim s (1.5 in-game h) over which chatty events become one journal line
  const DISCOVERY_REPEAT_H = 3;      // a place's discovery is logged again only after this many in-game hours
  const PICK_BEE_PX = 16, PICK_FLOWER_PX = 12, PICK_LIFE_PX = 14; // screen-px pick radii
  const FOLLOW_ZOOM = 2.6;           // zoom used when starting to follow from far out
  const INTRO_MS = 10000;
  const CHART_MIN_SPAN_S = 120;      // 12 in-game hours: a young history still reads as a timeline
  const LAYOUT_NARROW = '(max-width: 860px)';
  const LAYOUT_MEDIUM = '(max-width: 1279px)';
  const PREFS_KEY = 'bloomhollow.ui.v1';
  const DEFAULT_SUNRISE = 5.75, DEFAULT_SUNSET = 20.25;

  /** Milestone kinds that deserve a toast (the rest only go to the journal). */
  const TOAST_MILESTONES = { super: 1, honey: 1, population: 1, firstCapped: 1, firstBorn: 1, harvest: 1, starving: 1, comb: 1, trips: 1, firstFlight: 1, 'planted-bloom': 1 };
  /** Weather types whose arrival is announced with a toast. */
  const TOAST_WEATHER = { rain: 1, storm: 1, fog: 1 };
  const WEATHER_OPTIONS = [
    { mode: 'auto', label: 'Auto', icon: 'auto' },
    { mode: 'clear', label: 'Clear', icon: 'sun' },
    { mode: 'partly', label: 'Partly cloudy', icon: 'partly' },
    { mode: 'overcast', label: 'Cloudy', icon: 'cloud' },
    { mode: 'rain', label: 'Rain', icon: 'rain' },
    { mode: 'storm', label: 'Storm', icon: 'storm' },
    { mode: 'fog', label: 'Fog', icon: 'fog' },
  ];
  const WEATHER_WORDS = { clear: 'Clear', partly: 'Partly cloudy', overcast: 'Cloudy', rain: 'Rain', storm: 'Thunderstorm', fog: 'Fog' };
  /** Forager states grouped for the "foragers out" breakdown bar. */
  const OUT_GROUPS = [
    { name: 'Flying out', keys: ['leaving', 'outbound'], color: '#7fb4e6' },
    { name: 'Scouting', keys: ['scouting'], color: '#b48ce0' },
    { name: 'Foraging', keys: ['foraging'], color: '#f2b01e' },
    { name: 'Heading home', keys: ['returning', 'entering'], color: '#8cc06a' },
  ];
  /** Comb legend: renderComb highlight keys with swatches matching the hive's paint. */
  const COMB_LEGEND = [
    { key: 'capped', label: 'Capped honey', fill: '#f3d58c', mark: 'cap' },
    { key: 'honey', label: 'Ripe honey', fill: '#e1901e', mark: 'shine' },
    { key: 'nectar', label: 'Nectar', fill: '#f3dc8e', mark: 'shine' },
    { key: 'pollen', label: 'Pollen', fill: '#e8b84a', mark: 'dots' },
    { key: 'eggs', label: 'Eggs', fill: '#c29455', mark: 'egg' },
    { key: 'larvae', label: 'Larvae', fill: '#d6ad72', mark: 'larva' },
    { key: 'pupae', label: 'Capped brood', fill: '#c78f4d', mark: 'cap' },
    { key: 'empty', label: 'Empty', fill: '#e2c288', mark: '' },
    { key: 'building', label: 'Being built', fill: '#f6ebc9', mark: '' },
    { key: 'unbuilt', label: 'Foundation', fill: '#e6d39f', mark: 'lines' },
  ];
  /** Chart definitions. One axis per chart; series of one unit only. */
  const CHARTS = {
    honey: {
      tab: 'Honey', title: 'Honey stores',
      series: [
        { key: 'honey', name: 'Honey', short: 'honey', color: '#e08a12', fill: 'rgba(244,167,43,0.26)' },
        { key: 'nectar', name: 'Nectar ripening', short: 'ripening', color: '#8a64c4' },
      ],
      format: (v) => fmt.grams(v),
    },
    bees: {
      tab: 'Bees', title: 'The colony',
      series: [
        { key: 'population', name: 'Population', short: 'bees', color: '#7a4e2d' },
        { key: 'out', name: 'Foragers out', short: 'out', color: '#d99a0b', fill: 'rgba(249,194,46,0.30)' },
      ],
      format: (v) => fmt.int(v),
    },
    nectar: {
      tab: 'Flowers', title: 'Garden nectar', max: 100,
      series: [{ key: 'flowerNectar', name: 'Garden nectar', short: 'available', color: '#4f8a3a', fill: 'rgba(95,148,69,0.22)', scale: 100 }],
      format: (v) => Math.round(v) + '%',
    },
  };

  // ======================================================================
  // Icons — small strokes on a 24-unit grid, slightly irregular on purpose
  // ======================================================================
  const CLOUD_HI = 'M7 15.5h10.2a3.6 3.6 0 0 0 .4-7.2 5 5 0 0 0-9.6-.4A3.8 3.8 0 0 0 7 15.5z';
  const ICONS = {
    play: '<path d="M8.2 5.6c0-.9 1-1.4 1.7-.9l8.8 6c.6.5.6 1.4 0 1.8l-8.8 6.1c-.7.5-1.7 0-1.7-.9z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6.6" y="5.2" width="3.9" height="13.6" rx="1.6" fill="currentColor" stroke="none"/><rect x="13.5" y="5.2" width="3.9" height="13.6" rx="1.6" fill="currentColor" stroke="none"/>',
    dawn: '<path d="M3 18.5h18"/><path d="M6.8 18.5a5.2 5.2 0 0 1 10.4 0"/><path d="M12 3.6v5.2"/><path d="M9.6 6 12 3.6 14.4 6"/><path d="M4.3 12.4l1.6 1.1M19.7 12.4l-1.6 1.1"/>',
    sun: '<circle cx="12" cy="12" r="4.1"/><path d="M12 2.9v2.2M12 18.9v2.2M2.9 12h2.2M18.9 12h2.2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M5.6 18.4l1.5-1.5M16.9 7.1l1.5-1.5"/>',
    moon: '<path d="M19.4 14.7A7.6 7.6 0 0 1 9.3 4.6a7.7 7.7 0 1 0 10.1 10.1z"/>',
    partly: '<path d="M8.6 6.3a3.6 3.6 0 0 1 5.8 1.7"/><path d="M8.2 2.9v1.3M3.6 7.6h1.3M4.8 4.2l.9.9"/><path d="M7.4 19.2h9.4a3.4 3.4 0 0 0 .3-6.8 4.6 4.6 0 0 0-8.8 1A3 3 0 0 0 7.4 19.2z"/>',
    partlyMoon: '<path d="M11.4 8.9A4 4 0 0 1 6 3.5a4.1 4.1 0 1 0 5.4 5.4z"/><path d="M7.4 19.2h9.4a3.4 3.4 0 0 0 .3-6.8 4.6 4.6 0 0 0-8.8 1A3 3 0 0 0 7.4 19.2z"/>',
    cloud: '<path d="M6.9 18.6h10.3a3.8 3.8 0 0 0 .4-7.6 5.2 5.2 0 0 0-10-.3A3.9 3.9 0 0 0 6.9 18.6z"/>',
    rain: '<path d="' + CLOUD_HI + '"/><path d="M8.6 18.3l-1 2.4M12.4 18.3l-1 2.4M16.2 18.3l-1 2.4"/>',
    storm: '<path d="' + CLOUD_HI + '"/><path d="M12.6 15.6l-2.2 3.4h3l-2 3.2" />',
    fog: '<path d="M4 9.2h12.5M6.5 12.6H20M4 16h11M8 19.4h9.5"/><path d="M18.4 9.2h1.6"/>',
    rainbow: '<path d="M3 18a9 9 0 0 1 18 0"/><path d="M6.2 18a5.8 5.8 0 0 1 11.6 0"/><path d="M9.4 18a2.6 2.6 0 0 1 5.2 0"/>',
    auto: '<path d="M19.6 10.4A7.8 7.8 0 0 0 5.4 7.6"/><path d="M5 3.8v4h4"/><path d="M4.4 13.6a7.8 7.8 0 0 0 14.2 2.8"/><path d="M19 20.2v-4h-4"/><circle cx="12" cy="12" r="2.3"/>',
    drop: '<path d="M12 3.4c3.1 4.1 5.6 7.1 5.6 10.4a5.6 5.6 0 0 1-11.2 0c0-3.3 2.5-6.3 5.6-10.4z"/><path d="M9.3 14.2a2.8 2.8 0 0 0 2.4 2.7"/>',
    trails: '<path d="M3.6 17.6c2.6.2 3.4-4.2 6-4.1 2.4.1 2.3 3.2 4.8 3.1 2.6-.1 2.9-6.1 5.6-7.2" stroke-dasharray="2.2 2.6"/><circle cx="20" cy="9.2" r="1.6" fill="currentColor" stroke="none"/>',
    tag: '<path d="M3.8 11.3V5a1.2 1.2 0 0 1 1.2-1.2h6.3l9 9-7.5 7.5z"/><circle cx="8.3" cy="8.3" r="1.5"/>',
    sprout: '<path d="M12 20.6v-7.4"/><path d="M12 13.2c0-4-3-6.6-7.1-6.6 0 4.1 3 6.6 7.1 6.6z"/><path d="M12 11.2c0-3.3 2.5-5.6 6.4-5.6 0 3.4-2.6 5.6-6.4 5.6z"/><path d="M7.4 20.6h9.2"/>',
    target: '<circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2.3" fill="currentColor" stroke="none"/><path d="M12 2.4v3M12 18.6v3M2.4 12h3M18.6 12h3"/>',
    sound: '<path d="M4.4 9.4h3.1l4.6-4v13.2l-4.6-4H4.4z"/><path d="M15.4 9a4.1 4.1 0 0 1 0 6M18 6.4a7.7 7.7 0 0 1 0 11.2"/>',
    mute: '<path d="M4.4 9.4h3.1l4.6-4v13.2l-4.6-4H4.4z"/><path d="M15.6 9.6l4.8 4.8M20.4 9.6l-4.8 4.8"/>',
    seed: '<path d="M19.8 12.3a7.9 7.9 0 1 1-2.5-6"/><path d="M19.9 3.9v4.3h-4.3"/><path d="M12 16.2v-3.6"/><path d="M12 12.6c0-2-1.5-3.3-3.5-3.3 0 2 1.5 3.3 3.5 3.3zM12 13.3c0-1.7 1.3-2.8 3.1-2.8 0 1.7-1.3 2.8-3.1 2.8z"/>',
    help: '<circle cx="12" cy="12" r="8.9"/><path d="M9.5 9.6a2.6 2.6 0 1 1 3.4 2.5c-.6.3-.9.8-.9 1.5v.4"/><circle cx="12" cy="16.9" r=".7" fill="currentColor"/>',
    chevron: '<path d="M9.2 5.8l6.2 6.2-6.2 6.2"/>',
    caret: '<path d="M7 10l5 5 5-5"/>',
    close: '<path d="M6.6 6.6l10.8 10.8M17.4 6.6L6.6 17.4"/>',
    expand: '<path d="M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5l-6 6M4.5 19.5l6-6"/>',
    hive: '<path d="M4.8 19.6h14.4"/><path d="M6.2 19.6C5.4 12 8 5 12 5s6.6 7 5.8 14.6"/><path d="M6.4 15.6h11.2M7.1 11.6h9.8M8.8 7.9h6.4"/><path d="M10.4 19.6v-2.3a1.6 1.6 0 0 1 3.2 0v2.3"/>',
    jar: '<path d="M8 4.4h8v3H8z"/><path d="M6.6 9.6c0-1.2.9-2.1 2.1-2.1h6.6c1.2 0 2.1.9 2.1 2.1v8.2a2.2 2.2 0 0 1-2.2 2.2H8.8a2.2 2.2 0 0 1-2.2-2.2z"/><path d="M9.4 12.6c1.7 1.1 3.5 1.1 5.2 0"/>',
    bees: '<ellipse cx="9" cy="13.5" rx="4.2" ry="3.2"/><path d="M8 10.4v6.2M10.3 10.6v5.8"/><path d="M7.2 10.6c-1.3-2.2-.2-4 1.4-3.7M10.6 10.4c.6-2 2.3-2.7 3.4-1.6"/><ellipse cx="17" cy="8.5" rx="2.9" ry="2.2"/><path d="M16.3 6.5v4M17.9 6.6v3.8"/><path d="M5 19.4c2 .9 4.6 1 6.8.2"/>',
    wing: '<ellipse cx="11" cy="15" rx="5" ry="3.6"/><path d="M9.6 11.6v6.8M12.4 11.6v6.8"/><path d="M9 11.8c-2.5-3.6-.9-6.6 1.9-6M12.6 11.6c1.4-3.2 4.2-4 5.8-2.2"/><path d="M17.5 15.5h3.5M17 18.5h2.6"/>',
    hex: '<path d="M12 3.4l7.5 4.3v8.6L12 20.6l-7.5-4.3V7.7z"/>',
    capped: '<path d="M12 3.4l7.5 4.3v8.6L12 20.6l-7.5-4.3V7.7z"/><path d="M8 11.4c2.6-1.2 5.4-1.2 8 0M8.2 14.6c2.5-1 5.1-1 7.6 0"/>',
    egg: '<path d="M12 4c3.1 0 5.6 4.7 5.6 8.7a5.6 5.6 0 0 1-11.2 0C6.4 8.7 8.9 4 12 4z"/>',
    pollen: '<circle cx="8.6" cy="9.4" r="2.6"/><circle cx="15.6" cy="8.4" r="2.2"/><circle cx="13.4" cy="15.2" r="3"/><circle cx="7" cy="16" r="1.5"/>',
    flask: '<path d="M9.6 3.6h4.8M10.6 3.6v5.2L6 17.4a2 2 0 0 0 1.8 2.9h8.4a2 2 0 0 0 1.8-2.9l-4.6-8.6V3.6"/><path d="M7.6 14.2h8.8"/>',
    basket: '<path d="M4.8 10.2h14.4l-1.6 8.4a2 2 0 0 1-2 1.6H8.4a2 2 0 0 1-2-1.6z"/><path d="M8.4 10.2a3.6 3.6 0 0 1 7.2 0"/><path d="M9.8 13.4v3.6M14.2 13.4v3.6"/>',
    book: '<path d="M4.4 5.6c2.6-1 5.3-1 7.6.8 2.3-1.8 5-1.8 7.6-.8v13c-2.6-1-5.3-1-7.6.8-2.3-1.8-5-1.8-7.6-.8z"/><path d="M12 6.4v13"/>',
    flower: '<circle cx="12" cy="6.6" r="2.5"/><circle cx="15.5" cy="9.2" r="2.5"/><circle cx="14.2" cy="13.2" r="2.5"/><circle cx="9.8" cy="13.2" r="2.5"/><circle cx="8.5" cy="9.2" r="2.5"/><circle cx="12" cy="10.3" r="1.5" fill="currentColor"/><path d="M12 15.8v5"/>',
    thermo: '<path d="M10 14.2V5.1a2 2 0 0 1 4 0v9.1a3.6 3.6 0 1 1-4 0z"/><path d="M12 9.2v6.6"/>',
    crown: '<path d="M4.6 17.4L3.6 8l5 4 3.4-6 3.4 6 5-4-1 9.4z"/><path d="M5 20.4h14"/>',
    dance: '<path d="M12 12c-2.4-3.6-7-3.6-7 0s4.6 3.6 7 0 7-3.6 7 0-4.6 3.6-7 0z"/><path d="M9.2 12h5.6" stroke-dasharray="1.3 1.7"/>',
    star: '<path d="M12 3.8l2.4 5 5.4.7-4 3.7 1.1 5.3L12 15.9l-4.9 2.6 1.1-5.3-4-3.7 5.4-.7z"/>',
    warn: '<path d="M12 4.2l8.8 15.2H3.2z"/><path d="M12 10v4.2"/><circle cx="12" cy="16.9" r=".6" fill="currentColor"/>',
    pin: '<path d="M12 20.8s-6.4-5.6-6.4-10.5a6.4 6.4 0 0 1 12.8 0c0 4.9-6.4 10.5-6.4 10.5z"/><circle cx="12" cy="10.3" r="2.3"/>',
    eye: '<path d="M2.8 12S6.2 5.9 12 5.9 21.2 12 21.2 12 17.8 18.1 12 18.1 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.7"/>',
    check: '<path d="M5.2 12.6l4.4 4.4 9.2-9.6"/>',
    leaf: '<path d="M5 19c0-8 5-13.4 14.4-14 .4 9.4-5 14.2-13 14.2"/><path d="M5 19l7.6-7.6"/>',
    skull: '<path d="M12 4.5c-3.9 0-6.6 2.6-6.6 6.2 0 2.1 1 3.6 2.4 4.5v2.6h8.4v-2.6c1.4-.9 2.4-2.4 2.4-4.5 0-3.6-2.7-6.2-6.6-6.2z"/><circle cx="9.4" cy="11" r="1.3"/><circle cx="14.6" cy="11" r="1.3"/>',
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/>',
    sheet: '<path d="M6 15l6-6 6 6"/>',
  };
  const SVG_OPEN = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
  const icon = (name) => SVG_OPEN + (ICONS[name] || '') + '</svg>';

  const LOGO_SVG =
    '<svg class="logo" viewBox="0 0 44 44" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="bh-logo-g" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#ffdb74"/><stop offset="1" stop-color="#e8921a"/></linearGradient></defs>' +
    '<path d="M22 2.6 38.8 12.3v19.4L22 41.4 5.2 31.7V12.3z" fill="url(#bh-logo-g)" stroke="#c47a12" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M22 7.6 34.4 14.8v14.4L22 36.4 9.6 29.2V14.8z" fill="none" stroke="rgba(255,250,225,.65)" stroke-width="1.1"/>' +
    '<ellipse cx="18.5" cy="16.4" rx="4.6" ry="3" transform="rotate(-30 18.5 16.4)" fill="#f2f8ff" opacity=".95"/>' +
    '<ellipse cx="25" cy="15.6" rx="4.2" ry="2.8" transform="rotate(24 25 15.6)" fill="#f2f8ff" opacity=".9"/>' +
    '<ellipse cx="22.4" cy="24" rx="7.2" ry="5.2" fill="#3b2a18"/>' +
    '<path d="M19.2 19.4c-.9 3-.9 6.2 0 9.2M23.4 19c-.8 3.3-.8 6.6 0 9.9" stroke="#ffc94a" stroke-width="2" fill="none"/>' +
    '<circle cx="15" cy="23.6" r="2.9" fill="#3b2a18"/>' +
    '<path d="M13.6 21.2c-1.2-1.6-2.6-2.1-3.8-1.6M15 20.8c-.4-1.9-1.4-3-2.8-3.1" stroke="#3b2a18" stroke-width="1" fill="none" stroke-linecap="round"/>' +
    '</svg>';

  const BEE_ART =
    '<svg class="bee-art" viewBox="0 0 48 36" aria-hidden="true" focusable="false">' +
    '<ellipse cx="22" cy="10.5" rx="8.6" ry="5.2" transform="rotate(-24 22 10.5)" fill="#eef6ff" stroke="#a9c2da" stroke-width=".9"/>' +
    '<ellipse cx="30" cy="10" rx="7.6" ry="4.8" transform="rotate(22 30 10)" fill="#eef6ff" stroke="#a9c2da" stroke-width=".9" opacity=".92"/>' +
    '<ellipse cx="27" cy="21.5" rx="12.5" ry="8.6" fill="#f9c22e"/>' +
    '<path d="M22.6 13.6c-1.7 5-1.7 10.6 0 15.6M29.2 13.2c-1.5 5.2-1.5 11.4 0 16.6M35 15c-1.1 4.3-1.1 9 0 13" stroke="#2b2118" stroke-width="3.1" fill="none" stroke-linecap="round"/>' +
    '<path d="M39.2 21.6l4.2.6" stroke="#2b2118" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="12.6" cy="21" r="6" fill="#2b2118"/>' +
    '<circle cx="10.6" cy="19.2" r="1.5" fill="#fff"/>' +
    '<path d="M10 16.2c-1.8-3-4.2-4-6-3.2M12.6 15.4c-.4-3.2-2-5.2-4.2-5.4" stroke="#2b2118" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="25" cy="17.5" rx="5" ry="1.6" fill="#fff" opacity=".35"/>' +
    '</svg>';

  // ======================================================================
  // Small helpers
  // ======================================================================
  const EMPTY = Object.freeze({});
  const warned = new Set();
  /** Call BH[m][f](...) if it exists; never throw (a neighbour may be mid-rewrite). */
  function ask(m, f, a, b, c, d, e) {
    const o = BH[m];
    if (!o || typeof o[f] !== 'function') return undefined;
    try { return o[f](a, b, c, d, e); } catch (err) {
      const k = m + '.' + f;
      if (!warned.has(k)) { warned.add(k); console.warn('[BH.UI] ' + k + ' failed', err); }
      return undefined;
    }
  }
  const hiveStats = () => ask('Hive', 'stats') || EMPTY;
  const beeCounts = () => ask('Bees', 'counts') || EMPTY;
  const flowerStats = () => ask('Flowers', 'stats') || EMPTY;
  const envObj = () => BH.Env || EMPTY;
  const sunrise = () => { const e = BH.Env; return e && Number.isFinite(e.sunrise) ? e.sunrise : DEFAULT_SUNRISE; };
  const sunset = () => { const e = BH.Env; return e && Number.isFinite(e.sunset) ? e.sunset : DEFAULT_SUNSET; };
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
  const speedLabel = (s) => (s === 0.5 ? '½' : String(s)) + '×';
  const clockStamp = (day, hour) => 'D' + day + ' · ' + BH.Clock.format(hour);
  const num = (v) => (Number.isFinite(v) ? v : 0);
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const finePointer = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  function speciesOf(id) { const S = BH.Flowers && BH.Flowers.species; return (S && id && S[id]) || null; }
  function speciesName(id) { const s = speciesOf(id); return s ? s.name : id ? cap(id) : ''; }
  function weatherWord(type) {
    const E = BH.Env;
    if (E && typeof E.weatherLabel === 'function') { try { return E.weatherLabel(type); } catch (e) { /* fall through */ } }
    return WEATHER_WORDS[type] || cap(type || '');
  }
  function weatherIcon(type, night) {
    const E = BH.Env;
    if (E && E.rainbow > 0.35 && !night) return 'rainbow';
    switch (type) {
      case 'clear': return night ? 'moon' : 'sun';
      case 'partly': return night ? 'partlyMoon' : 'partly';
      case 'overcast': return 'cloud';
      case 'rain': return 'rain';
      case 'storm': return 'storm';
      case 'fog': return 'fog';
      default: return night ? 'moon' : 'sun';
    }
  }
  function compass(dx, dy) {
    const a = Math.atan2(-dy, dx);
    const names = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'];
    return names[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
  }
  /** A friendly name for a garden spot: its bed, else a compass bearing from the hive. */
  function placeName(x, y) {
    const pt = ask('Flowers', 'patchAt', x, y, 40);
    if (pt && pt.name) return pt.name;
    const H = BH.Hive;
    if (!H || !Number.isFinite(H.x)) return 'the garden';
    const d = Math.hypot(x - H.x, y - H.y);
    return (d < 260 ? 'near the hive' : 'out to the ' + compass(x - H.x, y - H.y));
  }
  const qualityWord = (q) => (q >= 0.7 ? 'rich' : q >= 0.4 ? 'good' : 'modest');

  /** Tiny DOM builder: h('div', {class, text, html, on:{click}}, [children]). */
  function h(tag, props, kids) {
    const e = document.createElement(tag);
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'on') for (const ev in v) e.addEventListener(ev, v[ev]);
        else e.setAttribute(k, v === true ? '' : v);
      }
    }
    if (kids) for (const c of kids) if (c != null && c !== false) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    return e;
  }
  function iconBtn(name, label, tip, onClick, cls) {
    const b = h('button', { type: 'button', class: 'ibtn' + (cls ? ' ' + cls : ''), 'aria-label': label, 'data-tip': tip || label, html: icon(name) });
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  // Change-checked writers: the DOM is only touched when a value really changes.
  function setText(e, s) { if (e && e._t !== s) { e._t = s; e.textContent = s; } }
  function setBar(e, f) {
    if (!e) return;
    f = f > 0 ? (f < 1 ? f : 1) : 0;
    const q = Math.round(f * 400) / 400;
    if (e._f !== q) { e._f = q; e.style.transform = 'scaleX(' + q + ')'; }
  }
  function setPressed(e, on) { const v = on ? 'true' : 'false'; if (e && e._p !== v) { e._p = v; e.setAttribute('aria-pressed', v); } }
  function setHidden(e, hide) { if (e && e._h !== hide) { e._h = hide; e.hidden = hide; } }
  function setIcon(e, name) { if (e && e._i !== name) { e._i = name; e.innerHTML = icon(name); } }
  function setStyle(e, prop, v) { const k = '_s' + prop; if (e && e[k] !== v) { e[k] = v; e.style[prop] = v; } }
  function setAttr(e, k, v) { const kk = '_a' + k; if (e && e[kk] !== v) { e[kk] = v; e.setAttribute(k, v); } }
  function setClass(e, c, on) { if (e && e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); }

  /** Size a canvas for crisp DPR rendering; returns true when it changed. */
  function fitCanvas(cv, w, h, dpr) {
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (cv.width === W && cv.height === H) return false;
    cv.width = W; cv.height = H;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    return true;
  }
  const viewDpr = () => (BH.view && BH.view.dpr) || Math.min(window.devicePixelRatio || 1, 2);

  // ---- persistence (per-viewer conveniences only; everything works without it)
  const PREF_DEFAULTS = { sidebar: false, journal: false, sheet: false, tab: 'honey', species: 'lavender' };
  const prefs = (function () {
    try { return Object.assign({}, PREF_DEFAULTS, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch (e) { return Object.assign({}, PREF_DEFAULTS); }
  })();
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* private mode */ } }

  // ======================================================================
  // State
  // ======================================================================
  let root = null, built = false;
  let FONT = 'system-ui, sans-serif';
  let domAcc = 0, hoverAcc = 0;
  const R = {};                                         // element references
  const hover = { active: false, wx: 0, wy: 0, sx: 0, sy: 0, type: null, ref: null, plantOk: false };
  const plant = { on: false, species: prefs.species, fx: [] };
  const layout = { narrow: false, medium: false };
  let skip = null;                                     // active skip-to-dawn
  let pop = null;                                      // open popover {el, anchor}
  let modal = null;                                    // open modal
  let lastFocus = null;
  const today = { nectar: 0, honey: 0, born: 0, trips: 0 };
  let pendingDawn = null;

  // ======================================================================
  // Clock card
  // ======================================================================
  const DIAL_CX = 44, DIAL_CY = 42, DIAL_R = 31;
  function buildClock() {
    const card = h('section', { class: 'card clock-card', 'aria-label': 'Time and weather' });
    const brand = h('header', { class: 'brand' });
    brand.innerHTML = LOGO_SVG;
    brand.appendChild(h('div', { class: 'brand-text' }, [
      h('h1', { class: 'brand-title', text: 'Bloomhollow Apiary' }),
      h('p', { class: 'brand-sub', text: 'A living beehive garden' }),
    ]));
    card.appendChild(brand);

    const row = h('div', { class: 'clock-row' });
    row.innerHTML =
      '<svg class="dial" viewBox="0 0 88 50" aria-hidden="true" focusable="false">' +
      '<defs><clipPath id="bh-dial-clip"><path d="M8 42 A36 36 0 0 1 80 42 Z"/></clipPath>' +
      '<radialGradient id="bh-sun-g"><stop offset="0" stop-color="#fff8cf"/><stop offset=".5" stop-color="#ffd54f"/><stop offset="1" stop-color="#f4a72b"/></radialGradient>' +
      '<clipPath id="bh-moon-clip"><circle r="5"/></clipPath></defs>' +
      '<path class="dial-sky" d="M8 42 A36 36 0 0 1 80 42 Z"/>' +
      '<g class="dial-stars" clip-path="url(#bh-dial-clip)"><circle cx="24" cy="20" r=".8"/><circle cx="36" cy="12" r=".6"/><circle cx="52" cy="14" r=".9"/><circle cx="63" cy="24" r=".6"/><circle cx="30" cy="31" r=".5"/><circle cx="58" cy="33" r=".7"/><circle cx="45" cy="25" r=".5"/></g>' +
      '<path class="dial-track" d="M13 42 A31 31 0 0 1 75 42"/>' +
      '<g class="dial-sun"><g class="dial-rays"><path d="M0-8.2v-2.4M0 8.2v2.4M-8.2 0h-2.4M8.2 0h2.4M-5.8-5.8l-1.7-1.7M5.8 5.8l1.7 1.7M-5.8 5.8l-1.7 1.7M5.8-5.8l1.7-1.7"/></g><circle r="5.4" fill="url(#bh-sun-g)"/></g>' +
      '<g class="dial-moon"><circle r="5" class="moon-disc"/><circle r="5" class="moon-shade" clip-path="url(#bh-moon-clip)"/></g>' +
      '<path class="dial-ground" d="M2 43.5 Q14 39.5 27 42.4 T52 42 T86 42.6 V50 H2Z"/>' +
      '</svg>';
    R.dial = row.firstChild;
    R.dialSky = R.dial.querySelector('.dial-sky');
    R.dialStars = R.dial.querySelector('.dial-stars');
    R.dialSun = R.dial.querySelector('.dial-sun');
    R.dialMoon = R.dial.querySelector('.dial-moon');
    R.moonShade = R.dial.querySelector('.moon-shade');
    const txt = h('div', { class: 'clock-text' }, [
      h('div', { class: 'clock-label' }, [
        R.day = h('span', { class: 'c-day', text: 'Day 1' }),
        h('span', { class: 'c-sep', text: '·' }),
        R.phase = h('span', { class: 'c-phase', text: 'Dawn' }),
      ]),
      h('div', { class: 'clock-time' }, [
        R.time = h('span', { class: 'c-time', text: '05:36' }),
        R.pausedChip = h('span', { class: 'chip chip-paused', text: 'Paused', hidden: true }),
      ]),
      h('div', { class: 'wx-line' }, [R.wxIcon = h('span', { class: 'wx-icon', html: icon('sun') }), R.wxText = h('span', { class: 'wx-text', text: '' })]),
    ]);
    row.appendChild(txt);
    card.appendChild(row);
    card.appendChild(h('div', { class: 'forecast' }, [h('span', { class: 'fc-ico', html: icon('clock') }), R.forecast = h('span', { class: 'fc-text', text: '' })]));

    // speed controls
    const speedRow = h('div', { class: 'speed-row' });
    R.play = iconBtn('pause', 'Pause', 'Pause (Space)', () => BH.togglePause && BH.togglePause(), 'play-btn');
    speedRow.appendChild(R.play);
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Simulation speed' });
    R.speedBtns = SPEEDS.map((s, i) => {
      const b = h('button', { type: 'button', class: 'seg-btn', 'aria-pressed': 'false', 'aria-label': 'Speed ' + s + ' times', 'data-tip': speedLabel(s) + ' speed (' + (i + 1) + ')', text: speedLabel(s) });
      b.addEventListener('click', () => setSpeed(s));
      seg.appendChild(b);
      return b;
    });
    speedRow.appendChild(seg);
    R.skip = iconBtn('dawn', 'Skip to dawn', 'Skip to dawn', () => skipToDawn(), 'skip-btn');
    speedRow.appendChild(R.skip);
    card.appendChild(speedRow);
    return card;
  }

  /** Sky colour of the dial by hour (night → rose dawn → blue day → gold → dusk). */
  function dialSky(hr, rise, set) {
    const K = [[0, '#2c3568'], [rise - 1.1, '#39427a'], [rise - 0.2, '#d99aa6'], [rise + 0.7, '#f7c9a0'], [rise + 2.2, '#bfe2f2'],
      [(rise + set) / 2, '#a6d6ef'], [set - 2.2, '#bde0ef'], [set - 0.9, '#f6c57e'], [set, '#e98f6f'], [set + 0.9, '#55508a'], [24, '#2c3568']];
    for (let i = 1; i < K.length; i++) {
      if (hr <= K[i][0]) { const a = K[i - 1], b = K[i]; return BH.color.mix(a[1], b[1], clamp((hr - a[0]) / Math.max(1e-3, b[0] - a[0]), 0, 1)); }
    }
    return K[0][1];
  }

  function refreshClock() {
    const E = envObj();
    const hr = sim.hour, rise = sunrise(), set = sunset();
    setText(R.day, 'Day ' + sim.day);
    setText(R.time, BH.Clock.format(hr));
    setText(R.phase, cap(E.phase || BH.Clock.phase(hr)));
    // dial: the sun rides the arc from sunrise to sunset, the moon by night
    const isDay = hr >= rise && hr <= set;
    let t;
    if (isDay) t = (hr - rise) / (set - rise);
    else t = ((hr - set + 24) % 24) / (24 - (set - rise));
    const a = Math.PI * (1 - t);
    const px = (DIAL_CX + DIAL_R * Math.cos(a)).toFixed(1), py = (DIAL_CY - DIAL_R * Math.sin(a)).toFixed(1);
    setAttr(isDay ? R.dialSun : R.dialMoon, 'transform', 'translate(' + px + ' ' + py + ')');
    setClass(R.dial, 'is-night', !isDay);
    setAttr(R.dialSky, 'fill', dialSky(hr, rise, set));
    setStyle(R.dialStars, 'opacity', String(Math.round(num(E.darkness) * 20) / 20));
    if (!isDay) {
      // moon phase: a shadow disc slides across (waxing lit on the right)
      const ph = E.moon && Number.isFinite(E.moon.phase) ? E.moon.phase : 0.5;
      const lit = 1 - Math.abs(ph - 0.5) * 2;
      const dx = (ph < 0.5 ? -1 : 1) * 10 * lit;
      setAttr(R.moonShade, 'cx', dx.toFixed(2));
    }
    // weather
    const wtype = E.weather || 'clear';
    setIcon(R.wxIcon, weatherIcon(wtype, !!E.isNight));
    let desc = typeof E.describe === 'function' ? (ask('Env', 'describe') || '') : '';
    if (desc && desc.indexOf('°') < 0 && Number.isFinite(E.temperature)) desc += ' · ' + fmt.temp(E.temperature);
    setText(R.wxText, desc || weatherWord(wtype));
    const fc = forecastText(E);
    setText(R.forecast, fc);
    setHidden(R.forecast.parentNode, !fc);
    // skip button wording follows the time of day
    const label = hr >= NIGHTISH_FROM || hr < DAWN_HOUR ? 'Skip to dawn' : 'Skip to tomorrow’s dawn';
    setAttr(R.skip, 'data-tip', label);
    setAttr(R.skip, 'aria-label', label);
  }

  function forecastText(E) {
    if (E.weatherMode && E.weatherMode !== 'auto') return 'Weather held: ' + weatherWord(E.weatherMode) + ' · set Auto to release';
    const n = E.next;
    if (!n || !n.weather) return '';
    const word = n.label || weatherWord(n.weather);
    if (n.weather === E.weather) return 'Settled for now';
    const hrs = num(n.inHours);
    return 'Next: ' + word + (hrs < 1 ? ' within the hour' : ' in ~' + Math.round(hrs) + ' h');
  }

  function refreshSpeed() {
    const paused = !!sim.paused;
    setIcon(R.play, paused ? 'play' : 'pause');
    setAttr(R.play, 'aria-label', paused ? 'Play' : 'Pause');
    setAttr(R.play, 'data-tip', (paused ? 'Play' : 'Pause') + ' (Space)');
    for (let i = 0; i < SPEEDS.length; i++) setPressed(R.speedBtns[i], !paused && Math.abs(sim.speed - SPEEDS[i]) < 1e-6);
    setHidden(R.pausedChip, !paused);
    setClass(R.clock, 'is-paused', paused);
  }

  function setSpeed(s) { if (BH.setSpeed) BH.setSpeed(s); refreshSpeed(); }
  function stepSpeed(dir) {
    let idx = 0, best = Infinity;
    for (let i = 0; i < SPEEDS.length; i++) { const d = Math.abs(Math.log(SPEEDS[i] / Math.max(0.01, sim.speed))); if (d < best) { best = d; idx = i; } }
    setSpeed(SPEEDS[clamp(idx + dir, 0, SPEEDS.length - 1)]);
  }

  // ======================================================================
  // Skip to dawn — fast-forward behind a gentle veil
  // ======================================================================
  function skipToDawn() {
    if (skip || !BH.fastForward) return;
    const hours = BH.Clock.hoursUntil(DAWN_HOUR);
    const nightish = sim.hour >= NIGHTISH_FROM || sim.hour < DAWN_HOUR;
    skip = { total: hours * BH.SECONDS_PER_HOUR, remaining: hours * BH.SECONDS_PER_HOUR, wasPaused: !!sim.paused, t0: 0 };
    closePop();
    for (const c of R.toasts.children) dismissToast(c);
    setText(R.npClock, BH.Clock.format(sim.hour));
    setText(R.npTitle, nightish ? 'The night passes…' : 'The hours pass…');
    setText(R.npSub, nightish ? 'The colony clusters, fanning and ripening nectar' : 'The bees work on through the day');
    setBar(R.npBar, 0);
    drawVeil(0);
    R.night.hidden = false;
    void R.night.offsetWidth;                // start the fade from transparent
    R.night.classList.add('show');
    if (BH.setPaused) BH.setPaused(true);    // nothing else advances the clock while we do
    setTimeout(runSkip, reducedMotion ? 30 : SKIP_FADE_MS);
  }
  function runSkip() {
    if (!skip) return;
    const t0 = performance.now();
    if (!skip.t0) skip.t0 = t0;
    // simulate no further than the share of SKIP_MIN_MS that has elapsed, so the clock visibly ticks on
    const allowed = skip.total * Math.min(1, (t0 - skip.t0) / (reducedMotion ? 1 : SKIP_MIN_MS));
    try {
      while (skip.remaining > 1e-6 && skip.total - skip.remaining < allowed - 1e-6 && performance.now() - t0 < SKIP_BUDGET_MS) {
        const s = Math.min(skip.remaining, SKIP_SLICE_S, allowed - (skip.total - skip.remaining));
        BH.fastForward(s);
        skip.remaining -= s;
      }
    } catch (err) { console.warn('[BH.UI] fast-forward failed', err); skip.remaining = 0; }
    const p = 1 - skip.remaining / Math.max(1e-6, skip.total);
    setBar(R.npBar, p);
    setText(R.npClock, BH.Clock.format(sim.hour));
    drawVeil(p);
    if (skip.remaining > 1e-6) { requestAnimationFrame(runSkip); return; }
    finishSkip();
  }
  /** The veil's little sky: the moon sets to the right while the sun rises on the left. */
  function drawVeil(p) {
    const am = (Math.PI / 2) * (1 - p) + 0.05, as = Math.PI - 0.62 * M.smoothstep(0.35, 1, p);
    setAttr(R.npMoon, 'transform', 'translate(' + (60 + 50 * Math.cos(am)).toFixed(1) + ' ' + (57 - 50 * Math.sin(am)).toFixed(1) + ')');
    setAttr(R.npSun, 'transform', 'translate(' + (60 + 50 * Math.cos(as)).toFixed(1) + ' ' + (57 - 50 * Math.sin(as) + 4).toFixed(1) + ')');
    R.night.style.setProperty('--p', String(Math.round(p * 50) / 50));
  }
  function finishSkip() {
    const was = skip.wasPaused;
    skip = null;
    if (BH.setPaused) BH.setPaused(was);
    refreshAll();
    R.night.classList.remove('show');
    flushAgg(true);
    // notices raised during the skip are all in the journal; the dawn summary is the one toast,
    // shown once the veil has lifted
    toastQ.length = 0;
    setTimeout(() => { if (!skip) { R.night.hidden = true; checkDawn(); pumpToasts(); } }, reducedMotion ? 30 : SKIP_FADE_MS);
  }

  // ======================================================================
  // Sidebar — hero stats, tiles, garden nectar, charts, comb panel
  // ======================================================================
  function tile(iconName, label, refKey) {
    return h('div', { class: 'mini' }, [
      h('div', { class: 'mini-top' }, [h('span', { class: 'mini-ico', html: icon(iconName) }), R[refKey] = h('span', { class: 'mini-val', text: '–' })]),
      h('span', { class: 'mini-lbl', text: label }),
    ]);
  }
  function heroTile(iconName, label, cls, kids) {
    return h('div', { class: 'hero-tile' + (cls ? ' ' + cls : '') }, [h('span', { class: 'hero-ico', html: icon(iconName) }), h('span', { class: 'hero-lbl', text: label })].concat(kids));
  }
  function buildSidebar() {
    const side = h('aside', { class: 'card sidebar', 'aria-label': 'Colony statistics' });
    const head = h('header', { class: 'side-head' }, [
      h('span', { class: 'side-ico', html: icon('hive') }),
      h('h2', { class: 'side-title', text: 'The colony' }),
      R.sideSummary = h('span', { class: 'side-summary', text: '' }),
    ]);
    R.sideToggle = iconBtn('chevron', 'Collapse statistics', 'Hide statistics (I)', () => setSidebarCollapsed(!sidebarCollapsed()), 'side-toggle');
    head.appendChild(R.sideToggle);
    head.addEventListener('click', (ev) => { if (layout.narrow && ev.target === head) setSidebarCollapsed(prefs.sheet); });
    side.appendChild(head);

    const body = R.sideBody = h('div', { class: 'side-body' });
    // hero stats
    const hero = h('div', { class: 'hero' });
    hero.appendChild(heroTile('jar', 'Honey stores', 'honey', [
      R.honey = h('span', { class: 'hero-val', text: '–' }),
      h('div', { class: 'hero-bar', title: 'Share of the comb’s honey capacity' }, [R.honeyBar = h('i')]),
      R.honeySub = h('span', { class: 'hero-sub', text: '' }),
    ]));
    hero.appendChild(heroTile('bees', 'Population', '', [
      R.pop = h('span', { class: 'hero-val', text: '–' }),
      R.popSub = h('span', { class: 'hero-sub', text: '' }),
    ]));
    const outBar = h('div', { class: 'out-bar', role: 'img', 'aria-label': 'What the foragers outside are doing' });
    R.outSegs = OUT_GROUPS.map((g) => { const s = h('i', { title: g.name, style: 'background:' + g.color }); outBar.appendChild(s); return s; });
    hero.appendChild(heroTile('wing', 'Foragers out', '', [
      R.out = h('span', { class: 'hero-val', text: '–' }),
      outBar,
      R.outSub = h('span', { class: 'hero-sub', text: '' }),
    ]));
    body.appendChild(hero);

    body.appendChild(h('p', { class: 'status-line' }, [h('span', { class: 'pulse' }), R.status = h('span', { class: 'status-text', text: 'Waking up…' })]));

    const grid = h('div', { class: 'mini-grid' });
    grid.appendChild(tile('flask', 'Nectar ripening', 'mNectar'));
    grid.appendChild(tile('pollen', 'Pollen stored', 'mPollen'));
    grid.appendChild(tile('hex', 'Comb built', 'mComb'));
    grid.appendChild(tile('capped', 'Capped cells', 'mCapped'));
    grid.appendChild(tile('egg', 'Brood', 'mBrood'));
    grid.appendChild(tile('basket', 'Nectar today', 'mToday'));
    body.appendChild(grid);

    body.appendChild(h('div', { class: 'garden' }, [
      h('div', { class: 'garden-top' }, [
        h('span', { class: 'sec-lbl' }, [h('span', { class: 'hero-ico', html: icon('flower') }), 'Garden nectar']),
        R.gardenPct = h('span', { class: 'garden-pct', text: '–' }),
      ]),
      h('div', { class: 'garden-bar' }, [R.gardenBar = h('i')]),
      R.gardenSub = h('span', { class: 'garden-sub', text: '' }),
    ]));

    body.appendChild(buildTrends());
    body.appendChild(buildCombPanel());
    side.appendChild(body);
    return side;
  }

  function setSidebarCollapsed(collapsed) {
    if (layout.narrow) { prefs.sheet = !collapsed; } else prefs.sidebar = collapsed;
    savePrefs();
    applySidebarState();
  }
  function sidebarCollapsed() { return layout.narrow ? !prefs.sheet : prefs.sidebar; }
  function applySidebarState() {
    const c = sidebarCollapsed();
    setClass(R.side, 'collapsed', c);
    const label = layout.narrow ? (c ? 'Show colony statistics' : 'Hide colony statistics') : (c ? 'Show statistics' : 'Hide statistics');
    setAttr(R.sideToggle, 'aria-label', label);
    setAttr(R.sideToggle, 'data-tip', label + ' (I)');
    setAttr(R.sideToggle, 'aria-expanded', c ? 'false' : 'true');
    chart.dirty = true;
  }

  function refreshStats() {
    const hs = hiveStats(), bc = beeCounts(), fs = flowerStats();
    const honey = num(hs.honey);
    setText(R.honey, fmt.grams(honey));
    setBar(R.honeyBar, hs.capacity ? honey / hs.capacity : 0);
    if (Number.isFinite(hs.storesDays)) {
      setText(R.honeySub, hs.storesDays < 1 ? 'less than a day of food' : '≈ ' + (hs.storesDays < 10 ? hs.storesDays.toFixed(1) : Math.round(hs.storesDays)) + ' days of food');
    } else setText(R.honeySub, '+' + fmt.grams(num(hs.honeyToday)) + ' today');
    const pop = num(hs.population) || num(bc.total);
    setText(R.pop, fmt.int(pop));
    setText(R.popSub, fmt.int(num(hs.houseBees)) + ' house · ' + fmt.int(num(hs.foragers) || num(bc.total)) + ' foragers');
    const out = num(bc.outside);
    setText(R.out, fmt.int(out));
    let shown = 0;
    for (let i = 0; i < OUT_GROUPS.length; i++) {
      const g = OUT_GROUPS[i];
      let n = 0;
      for (let k = 0; k < g.keys.length; k++) n += num(bc[g.keys[k]]);
      shown += n;
      setStyle(R.outSegs[i], 'flexGrow', String(n));
      setAttr(R.outSegs[i], 'title', g.name + ': ' + n);
    }
    setClass(R.outSegs[0].parentNode, 'empty', shown === 0);
    setText(R.outSub, out ? 'of ' + fmt.int(num(bc.total)) + ' foragers' : (envObj().isNight ? 'all home for the night' : 'all inside'));
    // status line
    const st = ask('Hive', 'status') || hs.status || '';
    const q = hs.queen;
    const queen = q ? (q.alive === false ? 'No queen!' : q.laying ? 'Queen laying' + (q.rate ? ' · ' + Math.round(q.rate) + ' eggs/day' : '') : 'Queen resting') : '';
    setText(R.status, st && queen ? st + ' — ' + queen : st || queen || 'All is well');
    // tiles
    setText(R.mNectar, fmt.grams(num(hs.nectarStored)));
    setText(R.mPollen, fmt.grams(num(hs.pollen)));
    setText(R.mComb, fmt.pct(num(hs.combProgress)) + (hs.supers ? ' · ' + hs.supers + ' super' + (hs.supers > 1 ? 's' : '') : ''));
    setText(R.mCapped, fmt.int(num(hs.cellsCapped)));
    setText(R.mBrood, fmt.int(num(hs.brood)));
    setAttr(R.mBrood.parentNode.parentNode, 'title', fmt.int(num(hs.eggs)) + ' eggs · ' + fmt.int(num(hs.larvae)) + ' larvae · ' + fmt.int(num(hs.pupae)) + ' capped');
    setText(R.mToday, fmt.grams(num(hs.nectarToday)));
    // garden
    const fr = num(fs.fraction);
    setText(R.gardenPct, fmt.pct(fr));
    setBar(R.gardenBar, fr);
    setClass(R.gardenBar.parentNode, 'low', fr < 0.25);
    const parts = [];
    if (fs.total) parts.push(fmt.int(num(fs.open)) + ' of ' + fmt.int(fs.total) + ' plants open');
    if (Number.isFinite(fs.blooming)) parts.push(fmt.int(fs.blooming) + ' in bloom');
    setText(R.gardenSub, parts.join(' · '));
    setText(R.sideSummary, fmt.grams(honey) + ' · ' + fmt.int(pop) + ' bees · ' + out + ' out');
    const qf = queenFrame(), fname = frameName(qf);
    setText(R.combCaption, fname ? fname + ' · the queen’s frame' : '');
    hiveLabel = fmt.grams(honey) + ' honey';
  }

  // ---------------------------------------------------------------- charts
  const chart = { canvas: null, ctx: null, w: 0, h: 0, tab: CHARTS[prefs.tab] ? prefs.tab : 'honey', dirty: true, acc: 0, hoverX: -1, hoverDirty: false };
  function buildTrends() {
    const sec = h('section', { class: 'trends', 'aria-label': 'Trends over time' });
    const head = h('div', { class: 'sec-head' }, [h('span', { class: 'sec-lbl' }, [h('span', { class: 'hero-ico', html: icon('clock') }), 'Trends'])]);
    const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Chart' });
    R.chartTabs = {};
    for (const k in CHARTS) {
      const b = h('button', { type: 'button', class: 'tab', role: 'tab', 'aria-selected': k === chart.tab ? 'true' : 'false', text: CHARTS[k].tab });
      b.addEventListener('click', () => setChartTab(k));
      R.chartTabs[k] = b;
      tabs.appendChild(b);
    }
    head.appendChild(tabs);
    sec.appendChild(head);
    R.chartTitle = h('div', { class: 'chart-title' }, [R.chartName = h('span', { text: '' }), R.chartNow = h('b', { text: '' })]);
    sec.appendChild(R.chartTitle);
    const wrap = R.chartWrap = h('div', { class: 'chart-wrap' });
    chart.canvas = h('canvas', { class: 'chart', role: 'img', 'aria-label': 'Chart' });
    chart.ctx = chart.canvas.getContext('2d');
    wrap.appendChild(chart.canvas);
    sec.appendChild(wrap);
    R.legend = h('div', { class: 'legend' });
    sec.appendChild(R.legend);
    const cv = chart.canvas;
    cv.addEventListener('pointermove', (ev) => { chart.hoverX = ev.offsetX; chart.hoverDirty = true; });
    cv.addEventListener('pointerdown', (ev) => { chart.hoverX = ev.offsetX; chart.hoverDirty = true; });
    cv.addEventListener('pointerleave', () => { chart.hoverX = -1; chart.hoverDirty = true; });
    setChartTab(chart.tab);
    return sec;
  }
  function setChartTab(k) {
    chart.tab = k; prefs.tab = k; savePrefs();
    for (const key in R.chartTabs) { setAttr(R.chartTabs[key], 'aria-selected', key === k ? 'true' : 'false'); setClass(R.chartTabs[key], 'on', key === k); }
    const spec = CHARTS[k];
    setText(R.chartName, spec.title);
    R.legend.textContent = '';
    if (spec.series.length > 1) {
      for (const s of spec.series) R.legend.appendChild(h('span', { class: 'lg' }, [h('i', { class: s.fill ? 'area' : 'line', style: '--c:' + s.color }), s.name]));
    }
    setAttr(chart.canvas, 'aria-label', spec.title + ' over time');
    chart.dirty = true;
  }
  function niceCeil(v) {
    if (!(v > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }
  function sizeChart() {
    if (!R.chartWrap) return;
    const w = Math.round(R.chartWrap.clientWidth), hh = Math.round(R.chartWrap.clientHeight);
    if (w < 10 || hh < 10) return;
    chart.w = w; chart.h = hh;
    if (fitCanvas(chart.canvas, w, hh, viewDpr())) chart.dirty = true;
  }

  /** Draw the active chart: night bands, day lines, grid, series, hover readout. */
  function drawChart() {
    chart.dirty = false; chart.hoverDirty = false; chart.acc = 0;
    const ctx = chart.ctx, W = chart.w, H = chart.h;
    if (!ctx || W < 10) return;
    const dpr = chart.canvas.width / W;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const spec = CHARTS[chart.tab];
    const S = (BH.history && BH.history.samples) || [];
    const last = S[S.length - 1];
    setText(R.chartNow, last ? spec.series.map((s) => spec.format(num(last[s.key]) * (s.scale || 1)) + ' ' + s.short).join(' · ') : '');
    ctx.font = '600 10px ' + FONT;
    if (S.length < 2) {
      ctx.fillStyle = '#9a8466'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Gathering the first readings…', W / 2, H / 2);
      return;
    }
    const x0 = 2, x1 = W - 2, y0 = 14, y1 = H - 14;
    const t0 = S[0].t, span = Math.max(S[S.length - 1].t - t0, CHART_MIN_SPAN_S);
    const kx = (x1 - x0) / span;
    let vmax = spec.max || 0;
    if (!spec.max) for (const s of spec.series) { const sc = s.scale || 1; for (let i = 0; i < S.length; i++) { const v = num(S[i][s.key]) * sc; if (v > vmax) vmax = v; } }
    vmax = spec.max || niceCeil(vmax * 1.08 || 1);
    const ky = (y1 - y0) / vmax;
    // night bands
    const rise = sunrise(), set = sunset();
    ctx.fillStyle = 'rgba(70,80,140,0.08)';
    let ns = -1;
    for (let i = 0; i < S.length; i++) {
      const s = S[i], night = s.hour < rise || s.hour >= set;
      if (night && ns < 0) ns = s.t;
      if (ns >= 0 && (!night || i === S.length - 1)) { const a = x0 + (ns - t0) * kx, b = x0 + (s.t - t0) * kx; ctx.fillRect(a, y0 - 4, Math.max(1, b - a), y1 - y0 + 4); ns = -1; }
    }
    // grid & labels (recessive)
    ctx.strokeStyle = 'rgba(120,90,40,0.14)'; ctx.lineWidth = 1;
    ctx.fillStyle = '#a18c6d'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    for (let g = 0; g <= 2; g++) {
      const v = (vmax * g) / 2, y = Math.round(y1 - v * ky) + 0.5;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      if (g > 0) ctx.fillText(spec.format(v), x0 + 2, y - 2);
    }
    // day boundaries
    ctx.setLineDash(DASH_CHART);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    for (let i = 1; i < S.length; i++) {
      if (S[i].day === S[i - 1].day) continue;
      const x = Math.round(x0 + (S[i].t - t0) * kx) + 0.5;
      ctx.strokeStyle = 'rgba(120,90,40,0.32)';
      ctx.beginPath(); ctx.moveTo(x, y0 - 12); ctx.lineTo(x, y1); ctx.stroke();
      ctx.fillStyle = '#8a7556';
      // near the right edge the label sits left of its line
      const right = x + 40 > W;
      ctx.textAlign = right ? 'right' : 'left';
      ctx.fillText('Day ' + S[i].day, right ? x - 3 : x + 3, 1);
    }
    ctx.textAlign = 'left';
    ctx.setLineDash(NO_DASH);
    // series: areas first, then lines on top
    for (const s of spec.series) {
      if (!s.fill) continue;
      const sc = s.scale || 1;
      ctx.beginPath(); ctx.moveTo(x0, y1);
      for (let i = 0; i < S.length; i++) ctx.lineTo(x0 + (S[i].t - t0) * kx, y1 - num(S[i][s.key]) * sc * ky);
      ctx.lineTo(x0 + (S[S.length - 1].t - t0) * kx, y1); ctx.closePath();
      ctx.fillStyle = s.fill; ctx.fill();
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 2;
    for (const s of spec.series) {
      const sc = s.scale || 1;
      ctx.beginPath();
      for (let i = 0; i < S.length; i++) { const x = x0 + (S[i].t - t0) * kx, y = y1 - num(S[i][s.key]) * sc * ky; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.strokeStyle = s.color; ctx.stroke();
    }
    // "now" dots
    const lx = x0 + (last.t - t0) * kx;
    for (const s of spec.series) dot(ctx, lx, y1 - num(last[s.key]) * (s.scale || 1) * ky, s.color, 3.2);
    // hover readout: crosshair + dots + a small card
    if (chart.hoverX >= 0) {
      const tq = t0 + (chart.hoverX - x0) / kx;
      let lo = 0, hi = S.length - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (S[mid].t < tq) lo = mid; else hi = mid; }
      const i = Math.abs(S[lo].t - tq) < Math.abs(S[hi].t - tq) ? lo : hi;
      const sm = S[i], x = Math.round(x0 + (sm.t - t0) * kx) + 0.5;
      ctx.strokeStyle = 'rgba(59,47,34,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y0 - 4); ctx.lineTo(x, y1); ctx.stroke();
      for (const s of spec.series) dot(ctx, x, y1 - num(sm[s.key]) * (s.scale || 1) * ky, s.color, 4);
      const lines = 1 + spec.series.length;
      ctx.font = '700 10.5px ' + FONT;
      let bw = ctx.measureText('Day ' + sm.day + ' · ' + BH.Clock.format(sm.hour)).width;
      ctx.font = '600 10.5px ' + FONT;
      for (const s of spec.series) bw = Math.max(bw, ctx.measureText(s.name + '  ' + spec.format(num(sm[s.key]) * (s.scale || 1))).width + 12);
      bw += 14;
      const bh = lines * 14 + 8;
      let bx = x + 10; if (bx + bw > W - 2) bx = x - 10 - bw;
      const by = 4;
      ctx.fillStyle = 'rgba(255,252,244,0.96)'; ctx.strokeStyle = 'rgba(120,90,40,0.25)';
      roundRect(ctx, bx, by, bw, bh, 8); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#3b2f22'; ctx.font = '700 10.5px ' + FONT;
      ctx.fillText('Day ' + sm.day + ' · ' + BH.Clock.format(sm.hour), bx + 7, by + 11);
      ctx.font = '600 10.5px ' + FONT;
      for (let k = 0; k < spec.series.length; k++) {
        const s = spec.series[k], yy = by + 11 + (k + 1) * 14;
        ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(bx + 10, yy, 3.2, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5a4734'; ctx.fillText(s.name, bx + 18, yy);
        ctx.fillStyle = '#3b2f22'; ctx.textAlign = 'right'; ctx.fillText(spec.format(num(sm[s.key]) * (s.scale || 1)), bx + bw - 7, yy); ctx.textAlign = 'left';
      }
    }
  }
  const DASH_CHART = [2, 3], NO_DASH = [];
  function dot(ctx, x, y, color, r) {
    ctx.beginPath(); ctx.arc(x, y, r + 1.6, 0, TAU); ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill();
  }
  function roundRect(ctx, x, y, w, hh, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r);
    ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ------------------------------------------------------- comb panel host
  const comb = { canvas: null, ctx: null, w: 0, h: 0, inView: true, opts: { frame: 1, highlight: null }, hl: { x: 0, y: 0 }, hovering: false };
  function buildCombPanel() {
    const sec = h('section', { class: 'combsec', 'aria-label': 'Inside the hive' });
    const head = h('div', { class: 'sec-head' }, [
      h('span', { class: 'sec-lbl' }, [h('span', { class: 'hero-ico', html: icon('hex') }), 'Inside the hive']),
      iconBtn('expand', 'Open the large hive view', 'Look inside (H)', () => openComb(), 'mini-btn'),
    ]);
    sec.appendChild(head);
    const wrap = R.combWrap = h('div', { class: 'comb-wrap', role: 'button', tabindex: '0', 'aria-label': 'Live view of a comb frame — open the large hive view' });
    comb.canvas = h('canvas', { class: 'comb-canvas' });
    comb.ctx = comb.canvas.getContext('2d');
    wrap.appendChild(comb.canvas);
    wrap.appendChild(R.combCaption = h('span', { class: 'comb-badge', text: '' }));
    wrap.addEventListener('click', () => openComb());
    wrap.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openComb(); } });
    wrap.addEventListener('pointermove', (ev) => { comb.hovering = true; comb.hl.x = ev.offsetX; comb.hl.y = ev.offsetY; combTip(ev, comb.hl.x, comb.hl.y, comb.w, comb.h); });
    wrap.addEventListener('pointerleave', () => { comb.hovering = false; hideTip(); });
    sec.appendChild(wrap);
    if (window.IntersectionObserver) new IntersectionObserver((es) => { comb.inView = es[es.length - 1].isIntersecting; }).observe(wrap);
    return sec;
  }
  function queenFrame() {
    const f = ask('Hive', 'queenFrame');
    if (Number.isFinite(f)) return f;
    const q = BH.Hive && BH.Hive.queen;
    return q && Number.isFinite(q.frame) ? q.frame : 1;
  }
  function frameName(i) { const F = BH.Hive && BH.Hive.frames; return F && F[i] ? F[i].name : ''; }
  function sizeComb() {
    if (!R.combWrap) return;
    const w = Math.round(R.combWrap.clientWidth), hh = Math.round(R.combWrap.clientHeight);
    if (w < 10 || hh < 10) return;
    comb.w = w; comb.h = hh;
    fitCanvas(comb.canvas, w, hh, viewDpr());
  }
  function renderCombPanel(view) {
    if (!comb.inView || sidebarCollapsed() || modal || document.hidden || comb.w < 10 || !BH.Hive) return;
    const ctx = comb.ctx, dpr = comb.canvas.width / comb.w;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    comb.opts.frame = queenFrame();
    comb.opts.highlight = comb.hovering ? comb.hl : null;
    ask('Hive', 'renderComb', ctx, comb.w, comb.h, view.time, comb.opts);
  }
  /** Tooltip for a point on a comb view (Hive.combHit is optional). */
  function combTip(ev, px, py, w, hh) {
    if (!finePointer) return;
    const hit = ask('Hive', 'combHit', px, py, w, hh);
    if (hit && (hit.label || hit.detail)) showTip(ev.clientX, ev.clientY, hit.label || '', hit.detail || '');
    else hideTip();
  }

  // ======================================================================
  // Comb modal — the large hive view
  // ======================================================================
  const combBig = { canvas: null, ctx: null, w: 0, h: 0, frame: -1 /* -1 = follow the queen */, filter: null, hl: { x: 0, y: 0 }, hovering: false, opts: { frame: 1, highlight: null }, tabsKey: '' };
  function buildCombModal() {
    const m = makeModal('comb', 'Inside the hive', 'comb-modal');
    R.combSub = h('p', { class: 'modal-sub', text: '' });
    m.head.querySelector('.modal-titles').appendChild(R.combSub);
    R.frameTabs = h('div', { class: 'frame-tabs', role: 'tablist', 'aria-label': 'Comb frames' });
    m.body.appendChild(R.frameTabs);
    const main = h('div', { class: 'comb-main' });
    const stage = R.combStage = h('div', { class: 'comb-stage' });
    combBig.canvas = h('canvas', { class: 'comb-big', role: 'img', 'aria-label': 'A frame of honeycomb with bees at work' });
    combBig.ctx = combBig.canvas.getContext('2d');
    stage.appendChild(combBig.canvas);
    stage.addEventListener('pointermove', (ev) => {
      const r = combBig.canvas.getBoundingClientRect();
      combBig.hovering = true; combBig.hl.x = ev.clientX - r.left; combBig.hl.y = ev.clientY - r.top;
      combTip(ev, combBig.hl.x, combBig.hl.y, combBig.w, combBig.h);
    });
    stage.addEventListener('pointerleave', () => { combBig.hovering = false; hideTip(); });
    main.appendChild(stage);

    const side = h('div', { class: 'comb-side' });
    side.appendChild(h('h3', { class: 'side-h', text: 'This frame' }));
    R.frameStats = h('dl', { class: 'kv' });
    side.appendChild(R.frameStats);
    side.appendChild(h('h3', { class: 'side-h', text: 'Show only' }));
    const legend = h('div', { class: 'comb-legend', role: 'group', 'aria-label': 'Highlight cells' });
    R.legendBtns = COMB_LEGEND.map((L) => {
      const b = h('button', { type: 'button', class: 'lg-btn', 'aria-pressed': 'false', html: hexSwatch(L) + '<span>' + L.label + '</span>' });
      b.addEventListener('click', () => { combBig.filter = combBig.filter === L.key ? null : L.key; refreshLegend(); });
      legend.appendChild(b);
      return b;
    });
    side.appendChild(legend);
    side.appendChild(h('h3', { class: 'side-h', text: 'The colony' }));
    R.colonyKv = h('dl', { class: 'kv' });
    side.appendChild(R.colonyKv);
    R.harvestBtn = h('button', { type: 'button', class: 'btn', html: icon('jar') + '<span>Harvest capped honey</span>' });
    R.harvestBtn.addEventListener('click', () => confirmPop(R.harvestBtn, 'Take the sealed honey from the supers? The brood box stores stay for the bees.', 'Harvest', () => {
      const g = ask('Hive', 'harvest');
      if (g > 0) toast('You harvested ' + fmt.grams(g) + ' of golden honey', 'milestone'); else toast('There is no capped honey in the supers yet', 'info');
    }));
    side.appendChild(R.harvestBtn);
    side.appendChild(h('p', { class: 'hint', text: finePointer ? 'Hover a cell, a dancer or the queen to learn more.' : 'Tap a cell to learn more.' }));
    main.appendChild(side);
    m.body.appendChild(main);
    if (!finePointer) {
      stage.addEventListener('click', (ev) => {
        const r = combBig.canvas.getBoundingClientRect();
        const hit = ask('Hive', 'combHit', ev.clientX - r.left, ev.clientY - r.top, combBig.w, combBig.h);
        if (hit) toast(hit.label + (hit.detail ? ' — ' + hit.detail : ''), 'info');
      });
    }
    m.onOpen = () => { combBig.tabsKey = ''; refreshCombModal(); requestAnimationFrame(sizeCombBig); };
    return m;
  }
  function hexSwatch(L) {
    let mark = '';
    if (L.mark === 'cap') mark = '<path d="M5.4 9.2c2-1 4.2-1 6.2 0M5.6 11.6c1.9-.8 3.9-.8 5.8 0" stroke="rgba(120,80,30,.45)" stroke-width=".9" fill="none"/>';
    else if (L.mark === 'shine') mark = '<ellipse cx="7" cy="7.4" rx="2.2" ry="1.2" fill="rgba(255,255,255,.55)"/>';
    else if (L.mark === 'dots') mark = '<circle cx="7" cy="8" r="1.4" fill="#d98a2a"/><circle cx="10.2" cy="9.6" r="1.2" fill="#c97424"/><circle cx="7.8" cy="11.2" r="1" fill="#f0c95a"/>';
    else if (L.mark === 'egg') mark = '<ellipse cx="8.5" cy="9.5" rx="1" ry="2.4" fill="#fffdf6"/>';
    else if (L.mark === 'larva') mark = '<path d="M6.4 10.6a2.6 2.6 0 1 0 4.2-2.6" stroke="#fffaf0" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    else if (L.mark === 'lines') mark = '<path d="M5 8.4h7M5 10.6h7" stroke="rgba(150,110,50,.35)" stroke-width=".7"/>';
    return '<svg class="swatch-hex" viewBox="0 0 17 19" aria-hidden="true"><path d="M8.5 1 15.8 5.2v8.6L8.5 18 1.2 13.8V5.2z" fill="' + L.fill + '" stroke="rgba(120,80,30,.45)" stroke-width="1"/>' + mark + '</svg>';
  }
  function refreshLegend() {
    for (let i = 0; i < COMB_LEGEND.length; i++) setPressed(R.legendBtns[i], combBig.filter === COMB_LEGEND[i].key);
  }
  function openComb() { if (!R.combModal) return; openModal(R.combModal); }
  function sizeCombBig() {
    if (!R.combStage || modal !== R.combModal) return;
    // keep sizes on a coarse grid: every new size is a new cached comb layer in the hive
    const w = Math.floor(R.combStage.clientWidth / 8) * 8, hh = Math.floor(R.combStage.clientHeight / 8) * 8;
    if (w < 16 || hh < 16) return;
    combBig.w = w; combBig.h = hh;
    fitCanvas(combBig.canvas, w, hh, viewDpr());
  }
  function renderCombBig(view) {
    if (modal !== R.combModal || combBig.w < 16 || document.hidden || !BH.Hive) return;
    const ctx = combBig.ctx, dpr = combBig.canvas.width / combBig.w;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    combBig.opts.frame = combBig.frame < 0 ? queenFrame() : combBig.frame;
    combBig.opts.highlight = combBig.filter || (combBig.hovering ? combBig.hl : null);
    ask('Hive', 'renderComb', ctx, combBig.w, combBig.h, view.time, combBig.opts);
  }
  function refreshCombModal() {
    if (modal !== R.combModal) return;
    const H = BH.Hive || EMPTY, F = H.frames || [];
    const key = F.length + ':' + combBig.frame;
    if (key !== combBig.tabsKey) {
      combBig.tabsKey = key;
      R.frameTabs.textContent = '';
      R.frameTabEls = [];
      const mk = (label, idx, tip) => {
        const b = h('button', { type: 'button', role: 'tab', class: 'ftab' + (idx < 0 ? ' queen' : ''), 'aria-selected': combBig.frame === idx ? 'true' : 'false', title: tip, html: idx < 0 ? icon('crown') + '<span>' + label + '</span>' : label });
        b.addEventListener('click', () => { combBig.frame = idx; combBig.tabsKey = ''; refreshCombModal(); });
        R.frameTabs.appendChild(b);
        if (idx >= 0) R.frameTabEls[idx] = b;
      };
      mk('Follow the queen', -1, 'Show whichever frame the queen is on');
      let lastBox = -1;
      for (const f of F) {
        if (f.box !== lastBox && lastBox >= 0) R.frameTabs.appendChild(h('span', { class: 'ftab-sep' }));
        lastBox = f.box;
        mk(f.short || f.name, f.index, f.name);
      }
      setHidden(R.frameTabs, F.length === 0);
    }
    const fi = combBig.frame < 0 ? queenFrame() : combBig.frame;
    const f = F[fi];
    if (R.frameTabEls) for (let i = 0; i < R.frameTabEls.length; i++) if (R.frameTabEls[i]) setClass(R.frameTabEls[i], 'shown', i === fi);
    const hs = hiveStats();
    setText(R.combSub, (f ? f.name + (fi === queenFrame() ? ' · the queen is here' : '') + ' — ' : '') + (ask('Hive', 'status') || hs.status || 'The colony at work'));
    if (f) kvFill(R.frameStats, [['Cells drawn', fmt.int(num(f.built)) + ' of ' + fmt.int(num(f.count))], ['Honey', fmt.int(num(f.honey))], ['Nectar', fmt.int(num(f.nectar))], ['Brood', fmt.int(num(f.brood))], ['Pollen', fmt.int(num(f.pollen))], ['Empty', fmt.int(num(f.empty))]]);
    else kvFill(R.frameStats, [['Cells built', fmt.int(num(hs.cellsBuilt)) + ' of ' + fmt.int(num(hs.cellsTotal))]]);
    const q = hs.queen || EMPTY;
    kvFill(R.colonyKv, [['Honey', fmt.grams(num(hs.honey))], ['Ripening nectar', fmt.grams(num(hs.nectarStored))], ['Population', fmt.int(num(hs.population))],
      ['Eggs · larvae · capped', fmt.int(num(hs.eggs)) + ' · ' + fmt.int(num(hs.larvae)) + ' · ' + fmt.int(num(hs.pupae))], ['Queen', q.alive === false ? 'Missing' : q.laying ? 'Laying' + (q.rate ? ' (' + Math.round(q.rate) + '/day)' : '') : 'Resting'],
      ['Dances now', fmt.int(num(hs.dances) || ((BH.Hive && BH.Hive.dances) || []).length)]]);
    setHidden(R.harvestBtn, !(BH.Hive && typeof BH.Hive.harvest === 'function' && num(hs.supers) > 0));
  }
  /** Fill a <dl> with [term, value] rows, reusing nodes. */
  function kvFill(dl, rows) {
    while (dl.children.length < rows.length * 2) { dl.appendChild(h('dt')); dl.appendChild(h('dd')); }
    while (dl.children.length > rows.length * 2) dl.removeChild(dl.lastChild);
    for (let i = 0; i < rows.length; i++) { setText(dl.children[i * 2], rows[i][0]); setText(dl.children[i * 2 + 1], rows[i][1]); }
  }

  // ======================================================================
  // Modals & popovers
  // ======================================================================
  function makeModal(id, title, cls) {
    const back = h('div', { class: 'modal-back', hidden: true });
    const panel = h('div', { class: 'card modal ' + (cls || ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'bh-m-' + id, tabindex: '-1' });
    const head = h('header', { class: 'modal-head' }, [h('div', { class: 'modal-titles' }, [h('h2', { id: 'bh-m-' + id, text: title })])]);
    const close = iconBtn('close', 'Close', 'Close (Esc)', () => closeModal(), 'close-btn');
    head.appendChild(close);
    const body = h('div', { class: 'modal-body' });
    panel.appendChild(head); panel.appendChild(body);
    back.appendChild(panel);
    back.addEventListener('pointerdown', (ev) => { if (ev.target === back) closeModal(); });
    panel.addEventListener('keydown', trapFocus);
    root.appendChild(back);
    return { id, back, panel, head, body, close, onOpen: null };
  }
  function openModal(m) {
    if (modal === m) return;
    if (modal) closeModal();
    closePop();
    lastFocus = document.activeElement;
    modal = m;
    m.back.hidden = false;
    void m.back.offsetWidth;
    m.back.classList.add('show');
    if (m.onOpen) m.onOpen();
    m.panel.focus({ preventScroll: true });   // the dialog itself takes focus; Tab moves into it
    hideTip();
  }
  function closeModal() {
    const m = modal;
    if (!m) return;
    modal = null;
    m.back.classList.remove('show');
    setTimeout(() => { if (modal !== m) m.back.hidden = true; }, reducedMotion ? 0 : 220);
    hideTip();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function trapFocus(ev) {
    if (ev.key !== 'Tab') return;
    const f = ev.currentTarget.querySelectorAll('button:not([hidden]), [tabindex="0"], a[href]');
    if (!f.length) return;
    const first = f[0], lastEl = f[f.length - 1];
    if (ev.shiftKey && document.activeElement === first) { lastEl.focus(); ev.preventDefault(); }
    else if (!ev.shiftKey && document.activeElement === lastEl) { first.focus(); ev.preventDefault(); }
  }

  function openPop(el, anchor) {
    if (pop && pop.el === el) { closePop(); return; }
    closePop();
    pop = { el, anchor };
    el.hidden = false;
    placePop(el, anchor);
    setAttr(anchor, 'aria-expanded', 'true');
    const first = el.querySelector('button');
    if (first && !finePointer) first.focus({ preventScroll: true });
  }
  function placePop(el, anchor) {
    // above the anchor, horizontally centred and clamped to the viewport
    const a = anchor.getBoundingClientRect();
    const w = el.offsetWidth, hh = el.offsetHeight;
    const vw = window.innerWidth;
    let x = a.left + a.width / 2 - w / 2;
    x = clamp(x, 8, vw - w - 8);
    let y = a.top - hh - 10;
    if (y < 8) y = a.bottom + 10;
    el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
  }
  function closePop() {
    if (!pop) return;
    pop.el.hidden = true;
    setAttr(pop.anchor, 'aria-expanded', 'false');
    if (pop.el.classList.contains('confirm')) pop.el.remove();
    pop = null;
  }
  function confirmPop(anchor, text, okLabel, onOk) {
    const el = h('div', { class: 'card pop confirm', role: 'dialog', 'aria-label': okLabel }, [h('p', { text })]);
    const row = h('div', { class: 'pop-actions' });
    const no = h('button', { type: 'button', class: 'btn ghost', text: 'Cancel' });
    const yes = h('button', { type: 'button', class: 'btn primary', text: okLabel });
    no.addEventListener('click', closePop);
    yes.addEventListener('click', () => { closePop(); onOk(); });
    row.appendChild(no); row.appendChild(yes);
    el.appendChild(row);
    el.hidden = true;
    root.appendChild(el);
    openPop(el, anchor);
    yes.focus({ preventScroll: true });
  }

  // ======================================================================
  // Toolbar — weather, overlays, plant mode, follow, sound, new garden, help
  // ======================================================================
  function buildToolbar() {
    const bar = h('nav', { class: 'card toolbar', 'aria-label': 'Garden tools' });
    // weather
    R.wxBtn = h('button', { type: 'button', class: 'wx-btn', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-label': 'Weather', 'data-tip': 'Choose the weather' }, [
      R.wxBtnIcon = h('span', { class: 'wx-btn-ico', html: icon('auto') }), R.wxBtnText = h('span', { class: 'wx-btn-text', text: 'Auto' }), h('span', { class: 'caret', html: icon('caret') }),
    ]);
    R.wxBtn.addEventListener('click', () => openPop(R.wxMenu, R.wxBtn));
    bar.appendChild(h('div', { class: 'tb-group' }, [R.wxBtn]));
    bar.appendChild(h('span', { class: 'tb-sep', 'aria-hidden': 'true' }));
    R.tNectar = iconBtn('drop', 'Nectar map', 'Nectar map (N)', () => setOverlay('nectar', !UI.overlays.nectar), 'toggle');
    R.tTrails = iconBtn('trails', 'Bee trails', 'Bee trails (T)', () => setOverlay('trails', !UI.overlays.trails), 'toggle');
    R.tLabels = iconBtn('tag', 'Labels', 'Bed labels (L)', () => setOverlay('labels', !UI.overlays.labels), 'toggle');
    bar.appendChild(h('div', { class: 'tb-group' }, [R.tNectar, R.tTrails, R.tLabels]));
    bar.appendChild(h('span', { class: 'tb-sep', 'aria-hidden': 'true' }));
    R.tPlant = iconBtn('sprout', 'Plant flowers', 'Plant flowers (P)', () => setPlantMode(!plant.on), 'toggle');
    R.tFollow = iconBtn('target', 'Follow a bee', 'Follow a random bee (F)', () => followRandomBee(), 'toggle');
    bar.appendChild(h('div', { class: 'tb-group' }, [R.tPlant, R.tFollow]));
    bar.appendChild(h('span', { class: 'tb-sep', 'aria-hidden': 'true' }));
    R.tSound = iconBtn('mute', 'Sound', 'Sound (M)', () => toggleSound(), 'toggle');
    R.tNew = iconBtn('seed', 'New garden', 'Grow a new garden', () => confirmPop(R.tNew, 'Plant a brand-new garden? This colony and garden will be left behind.', 'New garden', newGarden));
    R.tHelp = iconBtn('help', 'Help', 'Help & shortcuts (?)', () => toggleHelp());
    bar.appendChild(h('div', { class: 'tb-group' }, [R.tSound, R.tNew, R.tHelp]));
    for (const b of [R.tNectar, R.tTrails, R.tLabels, R.tPlant, R.tFollow, R.tSound]) b.setAttribute('aria-pressed', 'false');
    return bar;
  }
  function buildWeatherMenu() {
    const menu = h('div', { class: 'card pop wx-menu', role: 'menu', 'aria-label': 'Weather', hidden: true });
    menu.appendChild(h('p', { class: 'pop-title', text: 'Weather' }));
    R.wxItems = WEATHER_OPTIONS.map((o) => {
      const b = h('button', { type: 'button', role: 'menuitemradio', class: 'menu-item', 'aria-checked': 'false', html: icon(o.icon) + '<span>' + o.label + '</span>' + '<span class="mi-check">' + icon('check') + '</span>' });
      b.addEventListener('click', () => { ask('Env', 'setWeather', o.mode); closePop(); refreshWeatherBtn(); });
      menu.appendChild(b);
      return b;
    });
    R.wxMenuHint = h('p', { class: 'pop-hint', text: '' });
    menu.appendChild(R.wxMenuHint);
    return menu;
  }
  function refreshWeatherBtn() {
    const E = envObj();
    const mode = E.weatherMode || 'auto';
    const opt = WEATHER_OPTIONS.find((o) => o.mode === mode) || WEATHER_OPTIONS[0];
    setIcon(R.wxBtnIcon, mode === 'auto' ? weatherIcon(E.weather, !!E.isNight) : opt.icon);
    setText(R.wxBtnText, mode === 'auto' ? 'Auto' : opt.label);
    setClass(R.wxBtn, 'held', mode !== 'auto');
    for (let i = 0; i < WEATHER_OPTIONS.length; i++) setAttr(R.wxItems[i], 'aria-checked', WEATHER_OPTIONS[i].mode === mode ? 'true' : 'false');
    setText(R.wxMenuHint, mode === 'auto' ? forecastText(E) || 'The sky follows its own course' : 'Held on ' + opt.label.toLowerCase() + ' until you choose Auto');
  }

  function setOverlay(name, on) {
    on = !!on;
    if (!(name in UI.overlays)) return;
    UI.overlays[name] = on;
    if (name === 'trails') ask('Bees', 'setTrails', on);
    refreshToggles();
  }
  function refreshToggles() {
    setPressed(R.tNectar, UI.overlays.nectar);
    setPressed(R.tTrails, UI.overlays.trails);
    setPressed(R.tLabels, UI.overlays.labels);
    setPressed(R.tPlant, plant.on);
    const following = !!(BH.camera && BH.camera.following);
    setPressed(R.tFollow, following);
    setAttr(R.tFollow, 'data-tip', following ? 'Stop following (F)' : 'Follow a random bee (F)');
    const A = BH.Audio;
    const on = !!(A && A.enabled);
    setPressed(R.tSound, on);
    setIcon(R.tSound, on ? 'sound' : 'mute');
    setAttr(R.tSound, 'data-tip', on ? 'Sound on (M)' : 'Sound off (M)');
    const noAudio = !A || typeof A.setEnabled !== 'function';
    if (R.tSound.disabled !== noAudio) R.tSound.disabled = noAudio;
  }
  function toggleSound() {
    const A = BH.Audio;
    if (!A || typeof A.setEnabled !== 'function') return;
    ask('Audio', 'setEnabled', !A.enabled);
    refreshToggles();
  }
  function newGarden() {
    const q = new URLSearchParams(location.search);
    q.set('seed', String(Math.floor(Math.random() * 4294967295) >>> 0));
    setText(R.npTitle, 'A new garden is growing…');
    setText(R.npSub, 'Fresh beds, a new colony');
    setBar(R.npBar, 1);
    R.night.hidden = false;
    void R.night.offsetWidth;
    R.night.classList.add('show');
    setTimeout(() => { location.search = q.toString(); }, reducedMotion ? 0 : 420);
  }

  // ---- plant mode
  function plantableIds() {
    const F = BH.Flowers;
    if (!F) return [];
    const ids = Array.isArray(F.plantable) ? F.plantable : Object.keys(F.species || {});
    return ids.filter((id) => F.species && F.species[id]);
  }
  /** 1–3 drops: a species' worth to the bees (secretion × sugar), relative to the best. */
  function nectarRating(sp, best) { const v = num(sp.nectarRegen) * (0.4 + num(sp.sugar)); return best > 0 ? clamp(Math.round((v / best) * 3), 1, 3) : 2; }
  function buildPlantTray() {
    const tray = h('div', { class: 'card tray', role: 'dialog', 'aria-label': 'Choose a flower to plant', hidden: true });
    const head = h('div', { class: 'tray-head' }, [
      h('span', { class: 'hero-ico', html: icon('sprout') }),
      h('div', { class: 'tray-titles' }, [h('b', { text: 'Plant flowers' }), R.trayHint = h('span', { text: 'Pick a flower, then click the garden' })]),
      iconBtn('close', 'Stop planting', 'Done planting (P)', () => setPlantMode(false), 'close-btn'),
    ]);
    tray.appendChild(head);
    R.trayList = h('div', { class: 'tray-list', role: 'radiogroup', 'aria-label': 'Flower species' });
    tray.appendChild(R.trayList);
    return tray;
  }
  function fillPlantTray() {
    const ids = plantableIds();
    if (R.trayList._n === ids.length) return;
    R.trayList._n = ids.length;
    R.trayList.textContent = '';
    R.chips = {};
    const S = BH.Flowers.species;
    let best = 0;
    for (const id of ids) best = Math.max(best, num(S[id].nectarRegen) * (0.4 + num(S[id].sugar)));
    if (!S[plant.species] && ids.length) plant.species = ids[0];
    for (const id of ids) {
      const sp = S[id];
      const rating = nectarRating(sp, best);
      const b = h('button', { type: 'button', role: 'radio', class: 'chip-btn', 'aria-checked': id === plant.species ? 'true' : 'false', title: (sp.description || sp.name) + ' — nectar ' + '●●●'.slice(0, rating) + '○○○'.slice(rating) },
        [h('i', { class: 'sp-dot', style: '--c:' + (sp.color || '#ccc') }), h('span', { class: 'sp-name', text: sp.name }), h('span', { class: 'sp-drops', 'aria-label': 'nectar ' + rating + ' of 3', text: '●●●'.slice(0, rating) })]);
      b.addEventListener('click', () => { plant.species = id; prefs.species = id; savePrefs(); refreshPlantTray(); if (!plant.on) setPlantMode(true); });
      R.chips[id] = b;
      R.trayList.appendChild(b);
    }
  }
  function refreshPlantTray() {
    if (!R.chips) return;
    for (const id in R.chips) { setAttr(R.chips[id], 'aria-checked', id === plant.species ? 'true' : 'false'); }
    const sp = speciesOf(plant.species);
    setText(R.trayHint, sp ? 'Click the garden to plant ' + sp.name.toLowerCase() : 'Pick a flower, then click the garden');
  }
  function setPlantMode(on, speciesId) {
    if (!BH.Flowers || typeof BH.Flowers.plant !== 'function') on = false;
    plant.on = !!on;
    if (speciesId && speciesOf(speciesId)) { plant.species = speciesId; prefs.species = speciesId; savePrefs(); }
    if (plant.on) { closePop(); fillPlantTray(); refreshPlantTray(); }
    R.tray.hidden = !plant.on;
    if (BH.canvas) setClass(BH.canvas, 'bh-planting', plant.on);
    hoverAcc = HOVER_INTERVAL;
    refreshToggles();
  }
  function canPlantAt(x, y) {
    if (!(x > 4 && y > 4 && x < BH.WORLD_W - 4 && y < BH.WORLD_H - 4)) return false;
    const F = BH.Flowers;
    if (F && typeof F.canPlantAt === 'function') return !!ask('Flowers', 'canPlantAt', x, y);
    if (BH.World && typeof BH.World.canPlant === 'function') return !!ask('World', 'canPlant', x, y);
    return true;
  }
  function doPlant(wx, wy) {
    const sp = speciesOf(plant.species);
    if (!sp) return;
    const n = canPlantAt(wx, wy) ? ask('Flowers', 'plant', wx, wy, plant.species) : 0;
    if (n > 0) {
      const fx = { x: wx, y: wy, t: BH.view.realTime, color: sp.color || '#9cc565' };
      if (plant.fx.length > 6) plant.fx.shift();
      plant.fx.push(fx);
    } else toast('Nothing will take root there — try open grass or a flower bed', 'warn');
  }

  // ======================================================================
  // Selection, follow & the inspector card
  // ======================================================================
  function select(type, ref) {
    const cur = UI.selected;
    if (cur && cur.ref === ref && cur.type === type) return;
    UI.selected = type && ref ? { type, ref } : null;
    buildInspector();
    BH.events.emit('select', UI.selected ? { type, ref } : { type: null, ref: null });
  }
  function followBee(b) {
    if (!BH.camera) return;
    BH.camera.follow(b, BH.view.zoom < FOLLOW_ZOOM ? FOLLOW_ZOOM : undefined);
  }
  function stopFollow() { if (BH.camera && BH.camera.following) BH.camera.follow(null); }
  /** Follow a random bee that is out working (F); pressing again stops, unless `fresh`. */
  function followRandomBee(fresh) {
    if (!fresh && BH.camera && BH.camera.following) { stopFollow(); refreshToggles(); return; }
    const L = (BH.Bees && BH.Bees.list) || [];
    const cur = UI.selected && UI.selected.ref;
    const busy = [], any = [];
    for (const b of L) {
      if (!b || b.dead || !b.visible || b === cur) continue;
      any.push(b);
      if (b.state === 'harvesting' || b.state === 'outbound' || b.state === 'searching' || b.state === 'scouting' || b.state === 'returning') busy.push(b);
    }
    const pool = busy.length ? busy : any;
    if (!pool.length) { toast(envObj().isNight ? 'The bees are all asleep in the hive' : 'Every forager is inside the hive right now', 'info'); return; }
    const b = pool[Math.floor(Math.random() * pool.length)];
    select('bee', b);
    followBee(b);
  }
  function focusOn(x, y, zMin) {
    if (!BH.camera) return;
    stopFollow();
    BH.camera.focus(x, y, Math.max(BH.view.zoom, zMin), 0.9);
  }

  const insp = { kind: null, refs: {} };
  function buildInspector() {
    const card = R.insp;
    card.textContent = '';
    insp.refs = {};
    const sel = UI.selected;
    insp.kind = sel ? sel.type : null;
    if (!sel) { card.hidden = true; return; }
    card.hidden = false;
    if (sel.type === 'bee') buildBeeCard(card, sel.ref);
    else if (sel.type === 'flower') buildFlowerCard(card, sel.ref);
    else if (sel.type === 'hive') buildHiveCard(card);
    else buildLifeCard(card, sel.ref);
    card.classList.remove('pop-in'); void card.offsetWidth; card.classList.add('pop-in');
    refreshInspector();
  }
  function cardHead(card, avatarHtml, avatarCls, titleRefKey, chipRefKey) {
    const head = h('header', { class: 'insp-head' }, [
      h('span', { class: 'insp-avatar ' + (avatarCls || ''), html: avatarHtml }),
      h('div', { class: 'insp-titles' }, [insp.refs[titleRefKey] = h('h3', { class: 'insp-name', text: '' }), insp.refs[chipRefKey] = h('span', { class: 'chip', text: '' })]),
      iconBtn('close', 'Close', 'Close (Esc)', () => { select(null); }, 'close-btn'),
    ]);
    card.appendChild(head);
  }
  function meter(label, refKey, cls) {
    return h('div', { class: 'meter ' + (cls || '') }, [
      h('span', { class: 'm-lbl', text: label }),
      h('span', { class: 'm-bar' }, [insp.refs[refKey + 'Bar'] = h('i')]),
      insp.refs[refKey + 'Val'] = h('span', { class: 'm-val', text: '' }),
    ]);
  }
  function stat(label, refKey) { return h('div', { class: 'st' }, [insp.refs[refKey] = h('b', { text: '–' }), h('span', { text: label })]); }
  function buildBeeCard(card, b) {
    cardHead(card, BEE_ART, 'bee', 'name', 'role');
    const r = insp.refs;
    card.appendChild(h('p', { class: 'insp-activity' }, [r.stateDot = h('i', { class: 'state-dot' }), r.state = h('b', { text: '' }), r.activity = h('span', { text: '' })]));
    card.appendChild(meter('Energy', 'energy', 'energy'));
    card.appendChild(meter('Nectar', 'crop', 'honey'));
    card.appendChild(h('div', { class: 'meter pollen' }, [h('span', { class: 'm-lbl', text: 'Pollen' }), r.pollenSw = h('i', { class: 'swatch' }), r.pollenVal = h('span', { class: 'm-val wide', text: '' })]));
    card.appendChild(h('div', { class: 'stats4' }, [stat('Trips', 'trips'), stat('Nectar', 'life'), stat('Flowers', 'visited'), stat('Age (d)', 'age')]));
    card.appendChild(r.note = h('p', { class: 'insp-note', text: '' }));
    const act = h('div', { class: 'insp-actions' });
    r.follow = h('button', { type: 'button', class: 'btn primary', html: icon('target') + '<span>Follow</span>' });
    r.follow.addEventListener('click', () => { if (BH.camera && BH.camera.following === b) stopFollow(); else followBee(b); refreshInspector(); refreshToggles(); });
    const other = h('button', { type: 'button', class: 'btn ghost', html: icon('bees') + '<span>Another bee</span>' });
    other.addEventListener('click', () => followRandomBee(true));
    act.appendChild(r.follow); act.appendChild(other);
    card.appendChild(act);
  }
  function buildFlowerCard(card, f) {
    const sp = f.species || EMPTY;
    cardHead(card, icon('flower'), 'flower', 'name', 'stage');
    card.querySelector('.insp-avatar').style.setProperty('--c', sp.color || '#9cc565');
    const r = insp.refs;
    card.appendChild(r.desc = h('p', { class: 'insp-desc', text: sp.description || '' }));
    card.appendChild(meter('Nectar', 'nectar', 'honey'));
    card.appendChild(meter('Pollen', 'pollen', 'pollen-m'));
    insp.refs.pollenBar.style.background = sp.pollenColor || '#e8c45a';
    card.appendChild(h('div', { class: 'stats4' }, [stat('Status', 'open'), stat('Visits', 'visits'), stat('Sugar', 'sugar'), stat('Appeal', 'appeal')]));
    card.appendChild(r.note = h('p', { class: 'insp-note', text: '' }));
    const act = h('div', { class: 'insp-actions' });
    const zoom = h('button', { type: 'button', class: 'btn ghost', html: icon('pin') + '<span>Zoom in</span>' });
    zoom.addEventListener('click', () => focusOn(f.x, f.y - num(f.z) * 0.5, 3.2));
    const more = h('button', { type: 'button', class: 'btn primary', html: icon('sprout') + '<span>Plant more</span>' });
    more.addEventListener('click', () => setPlantMode(true, sp.id));
    if (!BH.Flowers || typeof BH.Flowers.plant !== 'function') more.hidden = true;
    act.appendChild(more); act.appendChild(zoom);
    card.appendChild(act);
  }
  function buildHiveCard(card) {
    cardHead(card, icon('hive'), 'hive', 'name', 'status');
    const r = insp.refs;
    setText(r.name, 'The hive');
    card.appendChild(r.desc = h('p', { class: 'insp-desc', text: 'A painted wooden hive with a glass observation window. Honey supers are stacked on top as the comb fills.' }));
    card.appendChild(h('div', { class: 'stats4 six' }, [stat('Honey', 'honey'), stat('Bees', 'pop'), stat('Brood', 'brood'), stat('Comb built', 'comb'), stat('Supers', 'supers'), stat('Queen', 'queen')]));
    card.appendChild(meter('In use', 'fill', 'honey'));
    const act = h('div', { class: 'insp-actions' });
    const look = h('button', { type: 'button', class: 'btn primary', html: icon('eye') + '<span>Look inside</span>' });
    look.addEventListener('click', () => openComb());
    const fly = h('button', { type: 'button', class: 'btn ghost', html: icon('pin') + '<span>Fly to hive</span>' });
    fly.addEventListener('click', () => { const H = BH.Hive; if (H) focusOn(H.x, H.y - 30, 3); });
    act.appendChild(look); act.appendChild(fly);
    card.appendChild(act);
  }
  function buildLifeCard(card, o) {
    cardHead(card, icon('leaf'), 'life', 'name', 'kind');
    const r = insp.refs;
    card.appendChild(r.desc = h('p', { class: 'insp-desc', text: '' }));
  }

  function refreshInspector() {
    const sel = UI.selected;
    if (!sel) return;
    const r = insp.refs;
    if (sel.type === 'bee') {
      const b = sel.ref;
      const info = ask('Bees', 'info', b) || {};
      const labels = (BH.Bees && BH.Bees.STATE_LABELS) || EMPTY;
      const colors = (BH.Bees && BH.Bees.STATE_COLORS) || EMPTY;
      setText(r.name, b.name || 'Bee #' + b.id);
      setText(r.role, b.dead ? 'Departed' : info.roleLabel || cap(b.role || 'forager'));
      setText(r.state, b.dead ? 'At rest' : info.stateLabel || labels[b.state] || cap(b.state || ''));
      setStyle(r.stateDot, 'background', colors[b.state] || '#e89a1e');
      setText(r.activity, ' · ' + (b.activity || info.activity || stateWords(b)));
      setBar(r.energyBar, num(b.energy));
      setText(r.energyVal, fmt.pct(num(b.energy)));
      setClass(r.energyBar.parentNode, 'low', num(b.energy) < 0.3);
      const capMg = num(b.nectarCap) || 1;
      setBar(r.cropBar, num(b.nectar) / capMg);
      const nec = num(b.nectar);
      setText(r.cropVal, (nec < 10 ? nec.toFixed(1) : Math.round(nec)) + ' / ' + Math.round(capMg) + ' mg');
      const pol = num(b.pollen);
      setStyle(r.pollenSw, 'background', pol > 0.05 && b.pollenColor ? b.pollenColor : 'transparent');
      setClass(r.pollenSw, 'none', !(pol > 0.05));
      setText(r.pollenVal, pol > 0.05 ? fmt.mg(pol) + ' in her baskets' : 'empty baskets');
      setText(r.trips, fmt.int(num(b.trips)));
      setText(r.life, fmt.mg(num(b.lifetimeNectar)));
      setText(r.visited, fmt.int(num(b.flowersVisited)));
      const DAY = 24 * BH.SECONDS_PER_HOUR;
      setText(r.age, (num(b.age) / DAY).toFixed(1) + (b.lifespan ? ' / ' + (b.lifespan / DAY).toFixed(0) : ''));
      const notes = [];
      if (info.favourite && info.favourite.name) notes.push('Favourite: ' + info.favourite.name);
      if (info.memory && info.memory.name) notes.push('Knows ' + info.memory.name + ' (' + qualityWord(num(info.memory.quality)) + ')');
      else if (b.memory && Number.isFinite(b.memory.x)) notes.push('Remembers a ' + qualityWord(num(b.memory.quality)) + ' patch ' + placeName(b.memory.x, b.memory.y));
      setText(r.note, notes.join(' · '));
      setHidden(r.note, !notes.length);
      const following = !!(BH.camera && BH.camera.following === b);
      if (r.follow._on !== following) { r.follow._on = following; r.follow.innerHTML = icon(following ? 'close' : 'target') + '<span>' + (following ? 'Stop following' : 'Follow') + '</span>'; }
      if (r.follow.disabled !== !!b.dead) r.follow.disabled = !!b.dead;
      setClass(R.insp, 'dead', !!b.dead);
    } else if (sel.type === 'flower') {
      const f = sel.ref;
      const info = ask('Flowers', 'info', f) || {};
      const sp = f.species || EMPTY;
      setText(r.name, info.name || sp.name || 'Flower');
      setText(r.stage, info.stage || (num(f.open) > 0.5 ? 'Open' : 'Closed'));
      const nmax = num(f.nectarMax) || num(sp.nectarMax) || 1;
      setBar(r.nectarBar, num(f.nectar) / nmax);
      const fn = num(f.nectar);
      setText(r.nectarVal, (fn < 10 ? fn.toFixed(1) : Math.round(fn)) + ' / ' + Math.round(nmax) + ' mg');
      const pmax = num(info.pollenMax) || num(f.pollenMax) || num(sp.pollenMax) || 1;
      setBar(r.pollenBar, num(f.pollen) / pmax);
      setText(r.pollenVal, fmt.mg(num(f.pollen)));
      const open = info.open != null ? info.open : num(f.open) > 0.5;
      setText(r.open, open ? 'Open' : 'Closed');
      setText(r.visits, fmt.int(num(f.visits)));
      setText(r.sugar, Number.isFinite(f.sugar) ? fmt.pct(f.sugar) : Number.isFinite(sp.sugar) ? fmt.pct(sp.sugar) : '–');
      const appeal = Number.isFinite(info.quality) ? info.quality : null;
      setText(r.appeal, appeal == null ? '–' : fmt.pct(appeal));
      const hours = info.hours || (Number.isFinite(sp.openHour) ? BH.Clock.format(sp.openHour) + '–' + BH.Clock.format(sp.closeHour) : '');
      const bed = info.patch || (f.patch && f.patch.name) || '';
      const notes = [];
      if (bed) notes.push('In the ' + bed.replace(/^the /i, ''));
      if (hours) notes.push('open ' + hours);
      if (info.diluted) notes.push('nectar diluted by rain');
      if (Number.isFinite(info.refillHours)) notes.push('refills in ~' + Math.round(info.refillHours) + '\u00a0h');
      setText(r.note, cap(notes.join(' · ')));
      setHidden(r.note, !notes.length);
    } else if (sel.type === 'hive') {
      const hs = hiveStats();
      setText(r.status, ask('Hive', 'status') || hs.status || 'Busy');
      setText(r.honey, fmt.grams(num(hs.honey)));
      setText(r.pop, fmt.int(num(hs.population)));
      setText(r.brood, fmt.int(num(hs.brood)));
      setText(r.comb, fmt.pct(num(hs.combProgress)));
      setText(r.supers, String(num(hs.supers)));
      const q = hs.queen || EMPTY;
      setText(r.queen, q.alive === false ? 'Missing' : q.laying ? 'Laying' : 'Resting');
      const used = num(hs.cellsBuilt) ? (num(hs.cellsHoney) + num(hs.cellsNectar) + num(hs.cellsPollen) + num(hs.brood)) / num(hs.cellsBuilt) : 0;
      setBar(r.fillBar, used);
      setText(r.fillVal, fmt.pct(clamp(used, 0, 1)));
    } else {
      const o = sel.ref;
      setText(r.name, o.name || cap(o.kind || 'Creature'));
      setText(r.kind, cap(o.kind || o.type || ''));
      setText(r.desc, o.activity || o.description || o.label || '');
    }
  }
  /** Plain words for a bee state when the bees module gives no activity line. */
  function stateWords(b) {
    switch (b.state) {
      case 'inHive': return 'Resting in the hive';
      case 'leaving': return 'Taking off from the landing board';
      case 'scouting': return 'Scouting for new flowers';
      case 'outbound': return 'Flying out to forage';
      case 'searching': return 'Searching for flowers';
      case 'harvesting': return 'Sipping nectar';
      case 'returning': return 'Heading home with her load';
      case 'entering': return 'Landing at the hive';
      case 'unloading': return 'Handing her nectar to a house bee';
      case 'dancing': return 'Dancing to share what she found';
      default: return '';
    }
  }

  // ======================================================================
  // Hover — tooltips & cursor
  // ======================================================================
  function showTip(cx, cy, title, sub) {
    const t = R.tip;
    setText(R.tipTitle, title);
    setText(R.tipSub, sub);
    setHidden(R.tipSub, !sub);
    if (t._h !== false) { t._h = false; t.hidden = false; }
    const x = Math.round(Math.min(cx + 16, window.innerWidth - 240)), y = Math.round(cy + 18);
    const tr = 'translate(' + x + 'px,' + y + 'px)';
    if (t._tr !== tr) { t._tr = tr; t.style.transform = tr; }
  }
  function hideTip() { if (R.tip && R.tip._h !== true) { R.tip._h = true; R.tip.hidden = true; } }

  function pickAt(wx, wy, out) {
    const z = BH.view.zoom;
    out.type = null; out.ref = null;
    const bee = ask('Bees', 'pick', wx, wy, Math.max(3, PICK_BEE_PX / z));
    if (bee) { out.type = 'bee'; out.ref = bee; return out; }
    const fl = ask('Flowers', 'pick', wx, wy, Math.max(3, PICK_FLOWER_PX / z));
    if (fl) { out.type = 'flower'; out.ref = fl; return out; }
    if (ask('Hive', 'hitTest', wx, wy)) { out.type = 'hive'; out.ref = BH.Hive; return out; }
    const life = ask('Life', 'pick', wx, wy, Math.max(3, PICK_LIFE_PX / z));
    if (life) { out.type = 'life'; out.ref = life; return out; }
    return out;
  }
  function updateHover() {
    if (!hover.active || modal || skip) { if (hover.ref || hover.type) { hover.ref = null; hover.type = null; setClass(BH.canvas, 'bh-pointer', false); } return; }
    if (plant.on) {
      const ok = canPlantAt(hover.wx, hover.wy);
      hover.plantOk = ok;
      hover.ref = null; hover.type = null;
      setClass(BH.canvas, 'bh-pointer', false);
      const sp = speciesOf(plant.species);
      if (finePointer) showTip(hover.sx, hover.sy, ok ? 'Plant ' + (sp ? sp.name.toLowerCase() : 'flowers') + ' here' : 'Can’t plant here', ok ? 'Click to sow a small cluster' : 'Paths, water, houses and the hive clearing stay clear');
      return;
    }
    pickAt(hover.wx, hover.wy, hover);
    setClass(BH.canvas, 'bh-pointer', !!hover.ref);
    if (!finePointer || !hover.ref) { hideTip(); return; }
    const o = hover.ref;
    if (hover.type === 'bee') {
      const labels = (BH.Bees && BH.Bees.STATE_LABELS) || EMPTY;
      showTip(hover.sx, hover.sy, (o.name || 'A bee') + ' · ' + (labels[o.state] || cap(o.state || '')), o.activity || stateWords(o));
    } else if (hover.type === 'flower') {
      const sp = o.species || EMPTY;
      const fr = num(o.nectar) / (num(o.nectarMax) || 1);
      showTip(hover.sx, hover.sy, sp.name || 'Flower', (num(o.open) > 0.5 ? 'Open' : 'Closed') + ' · ' + fmt.pct(fr) + ' nectar · ' + fmt.int(num(o.visits)) + ' visits');
    } else if (hover.type === 'hive') {
      const hs = hiveStats();
      showTip(hover.sx, hover.sy, 'The hive · ' + fmt.grams(num(hs.honey)) + ' honey', 'Click to inspect · H to look inside');
    } else {
      showTip(hover.sx, hover.sy, o.name || cap(o.kind || 'Creature'), o.activity || '');
    }
  }

  // ======================================================================
  // Journal (event log) & aggregation of chatty events
  // ======================================================================
  const journal = { entries: [], pending: [], unread: 0 };
  const JOURNAL_ICONS = { dance: 'dance', born: 'egg', died: 'skull', capped: 'capped', built: 'hex', found: 'flower', milestone: 'star', weather: 'cloud', day: 'sun', plant: 'sprout', warn: 'warn', info: 'leaf', bloom: 'flower', harvest: 'jar' };
  function buildJournal() {
    const sec = h('section', { class: 'card journal', 'aria-label': 'Garden journal' });
    const head = h('header', { class: 'j-head' }, [
      h('span', { class: 'hero-ico', html: icon('book') }),
      h('h2', { class: 'j-title', text: 'Garden journal' }),
      R.jBadge = h('span', { class: 'badge', hidden: true, text: '' }),
      R.jTicker = h('span', { class: 'j-ticker', text: '' }),
    ]);
    R.jToggle = iconBtn('caret', 'Collapse the journal', 'Collapse journal (J)', () => setJournalCollapsed(!prefs.journal), 'j-toggle');
    head.appendChild(R.jToggle);
    sec.appendChild(head);
    R.jList = h('ol', { class: 'j-list', 'aria-live': 'off' });
    sec.appendChild(R.jList);
    return sec;
  }
  function setJournalCollapsed(c) {
    prefs.journal = !!c; savePrefs();
    setClass(R.journal, 'collapsed', prefs.journal);
    setAttr(R.jToggle, 'aria-expanded', prefs.journal ? 'false' : 'true');
    setAttr(R.jToggle, 'aria-label', prefs.journal ? 'Expand the journal' : 'Collapse the journal');
    setAttr(R.jToggle, 'data-tip', (prefs.journal ? 'Expand' : 'Collapse') + ' journal (J)');
    if (!prefs.journal) { journal.unread = 0; setHidden(R.jBadge, true); }
  }
  /** Add a journal line (public as UI.log). kind picks the colour and default icon. */
  function log(text, kind, iconName) {
    if (!text) return;
    const k = kind || 'info';
    const e = { text: String(text), kind: k, icon: ICONS[iconName] ? iconName : JOURNAL_ICONS[k] || 'leaf', day: sim.day, hour: sim.hour };
    journal.entries.push(e);
    if (journal.entries.length > JOURNAL_MAX) journal.entries.shift();
    journal.pending.push(e);
    if (journal.pending.length > JOURNAL_MAX) journal.pending.shift();
  }
  /** Write pending entries to the DOM in one batch (called at ≤ 5 Hz). */
  function flushJournal() {
    if (!journal.pending.length || !R.jList) return;
    const frag = document.createDocumentFragment();
    for (let i = journal.pending.length - 1; i >= 0; i--) {
      const e = journal.pending[i];
      frag.appendChild(h('li', { class: 'j-item k-' + e.kind }, [
        h('span', { class: 'j-ico', html: icon(e.icon) }),
        h('span', { class: 'j-text', text: e.text }),
        h('time', { class: 'j-time', text: clockStamp(e.day, e.hour) }),
      ]));
    }
    const latest = journal.pending[journal.pending.length - 1];
    if (prefs.journal) { journal.unread += journal.pending.length; setText(R.jBadge, journal.unread > 9 ? '9+' : String(journal.unread)); setHidden(R.jBadge, false); }
    journal.pending.length = 0;
    R.jList.insertBefore(frag, R.jList.firstChild);
    while (R.jList.children.length > JOURNAL_MAX) R.jList.removeChild(R.jList.lastChild);
    setText(R.jTicker, latest.text);
  }

  const agg = {
    dance: { n: 0, since: -1, places: new Map() },
    born: { n: 0, foragers: 0, since: -1 },
    died: { n: 0, since: -1, age: 0 },
    capped: { n: 0, since: -1 },
    built: { n: 0, since: -1 },
  };
  function aggTouch(b) { if (b.since < 0) b.since = sim.time; }
  function flushAgg(force) {
    const now = sim.time;
    const due = (b) => b.since >= 0 && (force || now - b.since >= AGG_WINDOW_S);
    let b = agg.dance;
    if (due(b)) {
      let top = '', tn = 0;
      for (const [k, v] of b.places) if (v > tn) { tn = v; top = k; }
      log(b.n === 1 ? 'A forager waggle-danced about ' + top : 'Foragers waggle-danced ' + b.n + ' times' + (top ? ' — mostly about ' + top : ''), 'dance');
      b.n = 0; b.since = -1; b.places.clear();
    }
    b = agg.born;
    if (due(b)) {
      const parts = [];
      if (b.n) parts.push(b.n === 1 ? 'A young bee emerged from her cell' : b.n + ' young bees emerged from their cells');
      if (b.foragers) parts.push(b.foragers === 1 ? 'one house bee became a forager' : b.foragers + ' house bees became foragers');
      if (parts.length) log(cap(parts.join(' · ')), 'born');
      b.n = 0; b.foragers = 0; b.since = -1;
    }
    b = agg.died;
    if (due(b)) {
      const lost = b.n - b.age;
      const parts = [];
      if (b.age) parts.push(b.age === 1 ? 'an old forager died peacefully' : b.age + ' old foragers died peacefully');
      if (lost > 0) parts.push(lost === 1 ? 'one forager was lost in the garden' : lost + ' foragers were lost in the garden');
      if (parts.length) log(cap(parts.join(' · ')), 'died');
      b.n = 0; b.age = 0; b.since = -1;
    }
    b = agg.capped;
    if (due(b)) { log('House bees sealed ' + b.n + ' cell' + (b.n === 1 ? '' : 's') + ' with fresh wax caps', 'capped'); b.n = 0; b.since = -1; }
    b = agg.built;
    if (due(b)) { log('Builders drew out ' + b.n + ' new cell' + (b.n === 1 ? '' : 's') + ' of comb', 'built'); b.n = 0; b.since = -1; }
  }

  const discovered = new Map();             // place → in-game total hours of the last logged discovery
  function wireEvents() {
    const E = BH.events;
    E.on('speed', refreshSpeed);
    E.on('follow', () => { refreshToggles(); refreshFollowPill(); if (insp.kind === 'bee') refreshInspector(); });
    E.on('audio', refreshToggles);
    E.on('sample', (s) => { chart.dirty = true; snapshotDay(); flushAgg(false); checkDawn(); });
    E.on('timeJump', () => { chart.dirty = true; });
    E.on('newDay', (d) => {
      pendingDawn = { day: d && d.day ? d.day : sim.day, nectar: today.nectar, honey: today.honey, born: today.born, trips: today.trips };
    });
    E.on('weather', (d) => {
      refreshWeatherBtn();
      if (!d || d.weather === d.prev) return;
      const w = weatherWord(d.weather);
      const rainy = (t) => t === 'rain' || t === 'storm';
      let text;
      if (rainy(d.prev) && !rainy(d.weather)) text = 'The rain has passed — ' + w.toLowerCase() + ' skies';
      else if (d.weather === 'storm') text = 'A thunderstorm rolls in — the foragers hurry home';
      else if (d.weather === 'rain') text = 'Rain begins to fall — the bees shelter';
      else if (d.weather === 'fog') text = 'Fog settles over the garden';
      else text = 'The weather turns ' + w.toLowerCase();
      const wi = weatherIcon(d.weather, !!envObj().isNight);
      log(text, 'weather', wi);
      if (TOAST_WEATHER[d.weather] || (rainy(d.prev) && !rainy(d.weather))) toast(text, 'weather', wi);
    });
    E.on('patchFound', (d) => {
      if (!d) return;
      const name = d.name || placeName(d.x, d.y);
      const th = BH.Clock.totalHours();
      const last = discovered.get(name);
      if (last !== undefined && th - last < DISCOVERY_REPEAT_H) return;
      discovered.set(name, th);
      // bees are named after plants, so say who is speaking: "Scout Borage found…"
      const who = d.bee && d.bee.name ? (d.bee.role === 'scout' ? 'Scout ' : 'Forager ') + d.bee.name : 'A scout';
      const sp = speciesName(d.speciesId);
      log(who + ' found ' + qualityWord(num(d.quality)) + ' ' + (sp ? sp.toLowerCase() : 'flowers') + ' in ' + name, 'found');
    });
    E.on('dance', (d) => {
      if (!d) return;
      aggTouch(agg.dance); agg.dance.n++;
      const sp = speciesName(d.speciesId);
      const place = Number.isFinite(d.x) ? placeName(d.x, d.y) : sp || 'a patch';
      agg.dance.places.set(place, (agg.dance.places.get(place) || 0) + 1);
    });
    E.on('beeBorn', (d) => {
      if (!d || d.initial) return;
      aggTouch(agg.born);
      if (d.house) agg.born.n++; else agg.born.foragers++;
    });
    E.on('beeDied', (d) => {
      if (!d) return;
      aggTouch(agg.died); agg.died.n++;
      if (d.cause === 'age' || d.cause === 'old age') agg.died.age++;
      const sel = UI.selected;
      if (sel && sel.type === 'bee' && sel.ref === d.bee) toast((d.bee.name || 'Your bee') + (d.cause === 'age' ? ' has died of old age' : ' did not come home'), 'warn');
    });
    E.on('cellCapped', (d) => { aggTouch(agg.capped); agg.capped.n += num(d && d.count) || 1; });
    E.on('cellBuilt', (d) => { aggTouch(agg.built); agg.built.n += num(d && d.count) || 1; });
    E.on('milestone', (d) => {
      if (!d || !d.text) return;
      const k = d.kind || '';
      const kind = k === 'starving' ? 'warn' : k === 'harvest' ? 'harvest' : k === 'bloom' || k === 'seed' || k === 'planted-bloom' ? 'bloom' : k === 'depleted' ? 'info' : 'milestone';
      log(d.text, kind);
      if (TOAST_MILESTONES[k]) toast(d.text, k === 'starving' ? 'warn' : 'milestone');
    });
    E.on('planted', (d) => {
      if (!d) return;
      const sp = speciesName(d.speciesId).toLowerCase();
      const where = placeName(d.x, d.y);
      log('You planted ' + num(d.count) + ' ' + sp + ' ' + (where.indexOf('near') === 0 || where.indexOf('out to') === 0 ? where : 'in ' + where), 'plant');
      toast('Planted ' + num(d.count) + ' ' + sp + ' — they’ll bloom within the hour', 'good');
    });
  }
  function snapshotDay() {
    const hs = hiveStats();
    today.nectar = num(hs.nectarToday); today.honey = num(hs.honeyToday); today.born = num(hs.bornToday);
    const c = BH.Bees && BH.Bees.colony;
    today.trips = c ? num(c.tripsToday) : 0;
  }
  /** Post yesterday's summary once the sun is up on the new day. */
  function checkDawn() {
    if (!pendingDawn || skip) return;
    if (sim.day === pendingDawn.day && sim.hour < Math.min(DAWN_HOUR, sunrise() - 0.2) - 0.05) return;
    const p = pendingDawn;
    pendingDawn = null;
    let text = 'Day ' + p.day + ' dawns';
    if (p.nectar >= 0.05) text += ' — yesterday the colony gathered ' + fmt.grams(p.nectar) + ' of nectar' + (p.trips ? ' on ' + fmt.int(p.trips) + ' trips' : '');
    else text += ' over a quiet hive';
    log(text, 'day');
    toast(text, 'day');
  }

  // ======================================================================
  // Toasts
  // ======================================================================
  const toastQ = [];
  let toastNext = 0, toastTimer = 0;
  const TOAST_ICONS = { info: 'leaf', good: 'sprout', warn: 'warn', milestone: 'star', weather: 'cloud', day: 'sun' };
  /** Show a short notice. kind: info|good|warn|milestone|weather|day; iconName overrides the kind's icon. */
  function toast(text, kind, iconName) {
    if (!text) return;
    text = String(text);
    for (const q of toastQ) if (q.text === text) return;
    if (R.toasts) for (const c of R.toasts.children) if (c._text === text && !c.classList.contains('out')) return;
    const k = TOAST_ICONS[kind] ? kind : 'info';
    if (k === 'weather') {
      // the sky changes quickly at high speed: a new weather notice replaces the previous one
      for (let i = toastQ.length - 1; i >= 0; i--) if (toastQ[i].kind === 'weather') toastQ.splice(i, 1);
      if (R.toasts) for (const c of R.toasts.children) if (c.classList.contains('k-weather')) dismissToast(c);
    }
    toastQ.push({ text, kind: k, icon: ICONS[iconName] ? iconName : TOAST_ICONS[k], at: sim.time });
    while (toastQ.length > TOAST_QUEUE) toastQ.shift();
    pumpToasts();
  }
  function pumpToasts() {
    while (toastQ.length && sim.time - toastQ[0].at > TOAST_STALE_S) toastQ.shift();
    if (!R.toasts || skip || !toastQ.length) return;
    const now = performance.now();
    if (now < toastNext) {
      if (!toastTimer) toastTimer = setTimeout(() => { toastTimer = 0; pumpToasts(); }, toastNext - now + 5);
      return;
    }
    const live = [];
    for (const c of R.toasts.children) if (!c.classList.contains('out')) live.push(c);
    while (live.length >= TOAST_MAX) dismissToast(live.shift());
    const t = toastQ.shift();
    const el = h('div', { class: 'card toast k-' + t.kind, role: 'status' }, [h('span', { class: 'toast-ico', html: icon(t.icon) }), h('span', { class: 'toast-text', text: t.text })]);
    el._text = t.text;
    el.addEventListener('click', () => dismissToast(el));
    R.toasts.appendChild(el);
    el._timer = setTimeout(() => dismissToast(el), TOAST_LIFE_MS);
    toastNext = now + TOAST_GAP_MS;
    if (toastQ.length && !toastTimer) toastTimer = setTimeout(() => { toastTimer = 0; pumpToasts(); }, TOAST_GAP_MS + 5);
  }
  function dismissToast(el) {
    if (!el || el.classList.contains('out')) return;
    clearTimeout(el._timer);
    el.classList.add('out');
    setTimeout(() => el.remove(), reducedMotion ? 0 : 320);
  }

  // ======================================================================
  // Help, intro hint, follow pill, night veil
  // ======================================================================
  function buildHelp() {
    const m = makeModal('help', 'How Bloomhollow works', 'help-modal');
    const coarse = !finePointer;
    const keys = [
      ['Space', 'Pause / play'], ['1 – 6', 'Speed ½× … 16×'], ['[  ]', 'Slower / faster'], ['N', 'Nectar map'], ['T', 'Bee trails'], ['L', 'Bed labels'],
      ['F', 'Follow a random bee / stop'], ['H', 'Look inside the hive'], ['P', 'Plant mode'], ['M', 'Sound'], ['I', 'Show / hide statistics'], ['J', 'Journal'],
      ['Esc', 'Close · deselect · stop'], ['?', 'This help'], ['Arrows / WASD', 'Pan the map'], ['+  −  0', 'Zoom in / out / reset'],
    ];
    const grid = h('div', { class: 'help-grid' });
    const col1 = h('div', { class: 'help-col' });
    col1.appendChild(h('h3', { text: 'Getting around' }));
    col1.appendChild(h('ul', { class: 'help-list' }, [
      h('li', { text: coarse ? 'Drag to pan, pinch to zoom.' : 'Drag to pan, scroll to zoom, double-click to zoom in (Shift: out).' }),
      h('li', { text: (coarse ? 'Tap' : 'Click') + ' a bee to follow her; a flower or the hive to inspect it.' }),
      h('li', { text: 'Use the toolbar for weather, map overlays and planting.' }),
    ]));
    col1.appendChild(h('h3', { text: 'What is simulated' }));
    const facts = [
      ['wing', 'Foraging', 'Foragers fly out when it is light, warm and dry, sip nectar flower to flower until their crop is full, then beeline home. Each plant holds a few milligrams and refills over hours, so busy beds run dry and bees range further.'],
      ['dance', 'Dances & scouts', 'Scouts explore; a forager back from a rich patch performs a waggle dance whose angle and length point the way. Idle foragers follow the dances, so good finds draw a crowd.'],
      ['flask', 'Ripening', 'Nectar is spread into cells and fanned until it thickens into honey (about 40 % of its weight), then capped with wax. Comb is drawn out as space runs short and supers are added on top.'],
      ['egg', 'Brood', 'The queen lays eggs; nurse bees feed the larvae pollen and honey; capped brood emerges as new bees, which work inside before becoming foragers.'],
      ['cloud', 'Weather & day', 'Sun, cloud, rain, storms and fog change light, temperature and foraging. Flowers open and close by the hour and bloom in multi-day cycles; at night the colony clusters and the garden refills.'],
    ];
    for (const f of facts) col1.appendChild(h('div', { class: 'fact' }, [h('span', { class: 'fact-ico', html: icon(f[0]) }), h('div', {}, [h('b', { text: f[1] }), h('p', { text: f[2] })])]));
    const col2 = h('div', { class: 'help-col' });
    col2.appendChild(h('h3', { text: 'Keyboard' }));
    const kl = h('dl', { class: 'keys' });
    for (const k of keys) { kl.appendChild(h('dt', {}, k[0].split('  ').map((s) => h('kbd', { text: s })))); kl.appendChild(h('dd', { text: k[1] })); }
    col2.appendChild(kl);
    col2.appendChild(h('p', { class: 'hint', text: 'Tip: the “Inside the hive” panel is live — open it large to see dancers, the queen and every cell.' }));
    grid.appendChild(col1); grid.appendChild(col2);
    m.body.appendChild(grid);
    return m;
  }
  function toggleHelp() { if (modal === R.help) closeModal(); else openModal(R.help); }

  let introTimer = 0;
  function showIntro() {
    const coarse = !finePointer;
    R.intro = h('div', { class: 'intro', role: 'note' }, [
      h('span', { class: 'intro-ico', html: icon('bees') }),
      h('span', { text: coarse ? 'Drag to pan · pinch to zoom · tap a bee to follow her' : 'Drag to pan · scroll to zoom · click a bee to follow her' }),
    ]);
    R.bottom.appendChild(R.intro);
    introTimer = setTimeout(dismissIntro, INTRO_MS);
    if (BH.canvas) {
      BH.canvas.addEventListener('pointerdown', dismissIntro, { once: true });
      BH.canvas.addEventListener('wheel', dismissIntro, { once: true, passive: true });
    }
  }
  function dismissIntro() {
    if (!R.intro || R.intro.classList.contains('out')) return;
    clearTimeout(introTimer);
    const el = R.intro;
    el.classList.add('out');
    setTimeout(() => { el.remove(); if (R.intro === el) R.intro = null; }, reducedMotion ? 0 : 600);
  }

  function buildFollowPill() {
    const pill = h('div', { class: 'card follow-pill', hidden: true, role: 'status' }, [
      h('span', { class: 'fp-ico', html: icon('target') }),
      R.fpText = h('span', { class: 'fp-text', text: '' }),
    ]);
    const stop = h('button', { type: 'button', class: 'btn tiny', text: 'Stop' });
    stop.addEventListener('click', () => { stopFollow(); refreshToggles(); });
    pill.appendChild(stop);
    return pill;
  }
  function refreshFollowPill() {
    const f = BH.camera && BH.camera.following;
    setHidden(R.follow, !f);
    if (!f) return;
    const labels = (BH.Bees && BH.Bees.STATE_LABELS) || EMPTY;
    const st = f.state ? labels[f.state] || cap(f.state) : '';
    setText(R.fpText, 'Following ' + (f.name || 'a ' + (f.kind || 'creature')) + (st ? ' · ' + st.toLowerCase() : ''));
  }

  function buildNightVeil() {
    const v = h('div', { class: 'night-pass', hidden: true, 'aria-live': 'polite' });
    v.innerHTML = '<div class="np-inner"><svg class="np-art" viewBox="0 0 120 66" aria-hidden="true">' +
      '<defs><clipPath id="bh-np-sky"><rect x="0" y="0" width="120" height="57"/></clipPath>' +
      '<radialGradient id="bh-np-sun"><stop offset="0" stop-color="#fff6c8"/><stop offset=".6" stop-color="#ffd35a"/><stop offset="1" stop-color="#f4a72b"/></radialGradient></defs>' +
      '<path d="M10 57 A50 50 0 0 1 110 57" class="np-arc"/>' +
      '<g clip-path="url(#bh-np-sky)"><g class="np-moon"><circle r="7" fill="#f6f1dc"/><circle cx="-1.6" cy="-1.8" r="1.4" fill="#e2dcc2"/><circle cx="2.2" cy="2" r="1" fill="#e2dcc2"/></g>' +
      '<g class="np-sun"><circle r="12" fill="rgba(255,200,90,.22)"/><circle r="7.5" fill="url(#bh-np-sun)"/></g></g>' +
      '<path d="M0 58 Q30 52 60 57 T120 56 V66 H0Z" fill="#2c3766"/></svg></div>';
    const inner = v.firstChild;
    R.npMoon = inner.querySelector('.np-moon');
    R.npSun = inner.querySelector('.np-sun');
    inner.appendChild(R.npClock = h('p', { class: 'np-clock', text: '' }));
    inner.appendChild(R.npTitle = h('p', { class: 'np-title', text: 'The night passes…' }));
    inner.appendChild(R.npSub = h('p', { class: 'np-sub', text: '' }));
    inner.appendChild(h('div', { class: 'np-bar' }, [R.npBar = h('i')]));
    return v;
  }

  // ======================================================================
  // Keyboard
  // ======================================================================
  function typing(t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
  function onKey(ev) {
    if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey || typing(ev.target)) return;
    const k = ev.key;
    if (k === 'Escape') { if (onEscape()) ev.preventDefault(); return; }
    if (skip) return;
    if (modal) {
      if (k === '?') { toggleHelp(); ev.preventDefault(); }
      else if ((k === 'h' || k === 'H') && modal === R.combModal) { closeModal(); ev.preventDefault(); }
      return;
    }
    // a focused button keeps Space/Enter for itself when the user is keyboard-navigating
    if ((k === ' ' || k === 'Spacebar') && ev.target && ev.target.tagName === 'BUTTON' && ev.target.matches(':focus-visible')) return;
    let handled = true;
    switch (k) {
      case ' ': case 'Spacebar': if (BH.togglePause) BH.togglePause(); break;
      case '1': case '2': case '3': case '4': case '5': case '6': setSpeed(SPEEDS[+k - 1]); break;
      case '[': stepSpeed(-1); break;
      case ']': stepSpeed(1); break;
      case 'n': case 'N': setOverlay('nectar', !UI.overlays.nectar); break;
      case 't': case 'T': setOverlay('trails', !UI.overlays.trails); break;
      case 'l': case 'L': setOverlay('labels', !UI.overlays.labels); break;
      case 'f': case 'F': followRandomBee(); break;
      case 'h': case 'H': openComb(); break;
      case 'p': case 'P': setPlantMode(!plant.on); break;
      case 'm': case 'M': toggleSound(); break;
      case 'i': case 'I': setSidebarCollapsed(!sidebarCollapsed()); break;
      case 'j': case 'J': setJournalCollapsed(!prefs.journal); break;
      case '?': toggleHelp(); break;
      default: handled = false;
    }
    if (handled) { ev.preventDefault(); dismissIntro(); }
  }
  /** Esc peels one layer: popover → modal → plant mode → follow → selection. */
  function onEscape() {
    if (pop) { closePop(); return true; }
    if (modal) { closeModal(); return true; }
    if (plant.on) { setPlantMode(false); return true; }
    if (BH.camera && BH.camera.following) { stopFollow(); refreshToggles(); return true; }
    if (UI.selected) { select(null); return true; }
    return false;
  }

  // ======================================================================
  // World & screen overlays (drawn every frame — no allocations here)
  // ======================================================================
  const DASH = [3, 4], DASH_Q = [1.5, 3];
  const PCT = [];
  for (let i = 0; i <= 100; i++) PCT.push(i + '%');
  function drawRing(ctx, x, y, r, px, t, accent) {
    ctx.lineWidth = 3.4 * px; ctx.strokeStyle = 'rgba(43,33,24,0.28)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 1.8 * px; ctx.strokeStyle = 'rgba(255,250,236,0.95)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    // two honey arcs drifting round the ring
    ctx.lineWidth = 2.4 * px; ctx.strokeStyle = accent; ctx.lineCap = 'round';
    const a = reducedMotion ? 0 : t * 1.4;
    ctx.beginPath(); ctx.arc(x, y, r, a, a + 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, a + Math.PI, a + Math.PI + 0.9); ctx.stroke();
    ctx.lineCap = 'butt';
  }
  function drawSelection(ctx, view) {
    const sel = UI.selected;
    if (!sel) return;
    const px = 1 / view.zoom, t = view.realTime;
    const pulse = reducedMotion ? 1 : 1 + 0.06 * Math.sin(t * 4);
    if (sel.type === 'bee') {
      const b = sel.ref;
      if (!b || b.dead || !b.visible) return;
      const bz = num(b.z), bx = b.x, by = b.y - bz;
      if (!view.inView(bx, by, 60)) return;
      // dashed line to where she is heading: her flower, or home
      let tx = 0, ty = 0, has = false;
      const tg = b.target;
      if (tg && Number.isFinite(tg.x)) { tx = tg.x + num(tg.swayX); ty = tg.y - num(tg.z); has = true; }
      else if ((b.state === 'returning' || b.state === 'entering') && BH.Hive && BH.Hive.entrance) { const e = BH.Hive.entrance; tx = e.x; ty = e.y - num(e.z); has = true; }
      if (has && M.dist2(bx, by, tx, ty) > 36) {
        DASH[0] = 3 * px; DASH[1] = 4.5 * px;
        ctx.setLineDash(DASH);
        ctx.lineDashOffset = reducedMotion ? 0 : -t * 16 * px;
        ctx.lineWidth = 3 * px; ctx.strokeStyle = 'rgba(43,33,24,0.25)';
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.lineWidth = 1.5 * px; ctx.strokeStyle = 'rgba(255,248,226,0.92)';
        ctx.stroke();
        ctx.setLineDash(NO_DASH); ctx.lineDashOffset = 0;
        ctx.lineWidth = 1.6 * px; ctx.strokeStyle = '#f4a72b';
        ctx.beginPath(); ctx.arc(tx, ty, Math.max(6 * px, 2.5), 0, TAU); ctx.stroke();
      }
      // altitude tether: from her ground shadow up to her body
      if (bz > 3) {
        DASH_Q[0] = 1.5 * px; DASH_Q[1] = 2.5 * px;
        ctx.setLineDash(DASH_Q);
        ctx.lineWidth = 1 * px; ctx.strokeStyle = 'rgba(255,250,236,0.55)';
        ctx.beginPath(); ctx.moveTo(bx, b.y); ctx.lineTo(bx, by); ctx.stroke();
        ctx.setLineDash(NO_DASH);
        ctx.beginPath(); ctx.ellipse(bx, b.y, Math.max(4 * px, 2.2), Math.max(2 * px, 1.1), 0, 0, TAU); ctx.stroke();
      }
      drawRing(ctx, bx, by, Math.max(12 * px, 6.5) * pulse, px, t, '#f4a72b');
    } else if (sel.type === 'flower') {
      const f = sel.ref;
      const hx = f.x + num(f.swayX), hy = f.y - num(f.z);
      if (!view.inView(hx, hy, 60)) return;
      ctx.lineWidth = 1.2 * px; ctx.strokeStyle = 'rgba(255,250,236,0.6)';
      ctx.beginPath(); ctx.ellipse(f.x, f.y, Math.max(8 * px, 5), Math.max(4 * px, 2.5), 0, 0, TAU); ctx.stroke();
      drawRing(ctx, hx, hy, Math.max(13 * px, num(f.w) * 0.45 || 6) * pulse, px, t, (f.species && f.species.color) || '#f4a72b');
    } else if (sel.type === 'hive') {
      const H = BH.Hive;
      if (!H || !view.inView(H.x, H.y, 120)) return;
      const rx = 50 * pulse, ry = 19 * pulse;
      ctx.beginPath(); ctx.ellipse(H.x, H.y + 3, rx, ry, 0, 0, TAU);
      ctx.lineWidth = 4 * px; ctx.strokeStyle = 'rgba(43,33,24,0.3)'; ctx.stroke();
      ctx.lineWidth = 2.2 * px; ctx.strokeStyle = 'rgba(255,250,236,0.95)'; ctx.stroke();
      DASH[0] = 10 * px; DASH[1] = 14 * px;
      ctx.setLineDash(DASH);
      ctx.lineDashOffset = reducedMotion ? 0 : -t * 14 * px;
      ctx.lineWidth = 2.6 * px; ctx.strokeStyle = '#f4a72b'; ctx.lineCap = 'round';
      ctx.stroke();
      ctx.setLineDash(NO_DASH); ctx.lineDashOffset = 0; ctx.lineCap = 'butt';
    } else {
      const o = sel.ref;
      if (o && Number.isFinite(o.x)) drawRing(ctx, o.x, o.y - num(o.z), Math.max(12 * px, 8) * pulse, px, t, '#8cc06a');
    }
  }
  function drawHoverMark(ctx, view) {
    if (!hover.ref || plant.on) return;
    const sel = UI.selected;
    if (sel && sel.ref === hover.ref) return;
    const px = 1 / view.zoom, o = hover.ref;
    ctx.lineWidth = 1.5 * px; ctx.strokeStyle = 'rgba(255,250,236,0.8)';
    ctx.beginPath();
    if (hover.type === 'bee') ctx.arc(o.x, o.y - num(o.z), Math.max(10 * px, 5.5), 0, TAU);
    else if (hover.type === 'flower') ctx.arc(o.x + num(o.swayX), o.y - num(o.z), Math.max(10 * px, num(o.w) * 0.4 || 5), 0, TAU);
    else if (hover.type === 'hive') ctx.ellipse(o.x, o.y + 2, 42, 15, 0, 0, TAU);
    else if (Number.isFinite(o.x)) ctx.arc(o.x, o.y - num(o.z), Math.max(10 * px, 6), 0, TAU);
    ctx.stroke();
  }
  /** Ghost of the cluster that would be planted: green where it can grow, red where not. */
  function drawPlantGhost(ctx, view) {
    if (!hover.active || modal) return;
    const x = hover.wx, y = hover.wy, px = 1 / view.zoom, ok = hover.plantOk;
    const sp = speciesOf(plant.species) || EMPTY;
    const fp = num(sp.footprint) || 10;
    const R0 = Math.max(fp * 2.1, 16);
    ctx.fillStyle = ok ? 'rgba(140,200,110,0.20)' : 'rgba(220,90,70,0.20)';
    ctx.beginPath(); ctx.ellipse(x, y, R0, R0 * 0.75, 0, 0, TAU); ctx.fill();
    DASH[0] = 4 * px; DASH[1] = 4 * px;
    ctx.setLineDash(DASH);
    ctx.lineDashOffset = reducedMotion ? 0 : -view.realTime * 12 * px;
    ctx.lineWidth = 1.6 * px; ctx.strokeStyle = ok ? 'rgba(236,255,220,0.95)' : 'rgba(255,214,204,0.95)';
    ctx.stroke();
    ctx.setLineDash(NO_DASH); ctx.lineDashOffset = 0;
    if (ok) {
      // the same loose sunflower-seed spiral the garden uses for a new cluster
      ctx.fillStyle = sp.color || '#f4a72b';
      ctx.strokeStyle = 'rgba(60,40,20,0.35)'; ctx.lineWidth = 0.8 * px;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.39996, d = i === 0 ? 0 : fp * 0.6 * Math.sqrt(i);
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75 - 2, Math.max(2.2, fp * 0.22), 0, TAU); ctx.fill(); ctx.stroke();
      }
    } else {
      const s = Math.max(5, 7 * px);
      ctx.lineWidth = 2.2 * px; ctx.strokeStyle = 'rgba(200,70,50,0.9)'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }
  /** A ring of little sparkles where something was just planted. */
  function drawPlantFx(ctx, view) {
    const L = plant.fx;
    if (!L.length) return;
    const now = view.realTime;
    while (L.length && now - L[0].t > 1.1) L.shift();
    for (let i = 0; i < L.length; i++) {
      const f = L[i], k = (now - f.t) / 1.1, e = M.easeOut(k);
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 2 / view.zoom; ctx.strokeStyle = '#fff6d8';
      ctx.beginPath(); ctx.ellipse(f.x, f.y, 10 + 34 * e, (10 + 34 * e) * 0.75, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = f.color;
      for (let j = 0; j < 8; j++) {
        const a = j * 0.785 + k, d = 8 + 30 * e;
        ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.75 - 10 * e, 2.4 * (1 - k) + 0.6, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---- labels (screen space)
  const labelRects = [];
  for (let i = 0; i < 64; i++) labelRects.push({ x0: 0, y0: 0, x1: 0, y1: 0 });
  const labelOrder = [];
  const bySize = (a, b) => b.flowers.length - a.flowers.length;
  let labelFont = '', labelSmall = '';
  let hiveLabel = '', pctW = 0;
  const labelCache = new WeakMap();                    // labelled object → {name, w} (measured once)
  const HIVE_KEY = {};
  function drawLabels(ctx, view) {
    const P = BH.Flowers && BH.Flowers.patches;
    if (!P || !P.length) return;
    const z = view.zoom;
    const minPlants = z < 0.9 ? 12 : z < 1.6 ? 5 : 2;
    labelOrder.length = 0;
    for (let i = 0; i < P.length; i++) { const pt = P[i]; if (pt.flowers && pt.flowers.length >= minPlants) labelOrder.push(pt); }
    labelOrder.sort(bySize);
    if (!pctW) { ctx.font = labelSmall; pctW = ctx.measureText('100%').width; }
    ctx.font = labelFont;
    ctx.textBaseline = 'middle';
    let n = 0;
    // the hive gets the first, unmissable label
    const H = BH.Hive;
    if (H && Number.isFinite(H.x)) n = drawPill(ctx, view, H.x, H.y - 84, 'The hive', hiveLabel, -1, '#f4a72b', n, HIVE_KEY);
    for (let i = 0; i < labelOrder.length && n < labelRects.length; i++) {
      const pt = labelOrder[i];
      const cx = Number.isFinite(pt.minX) ? (pt.minX + pt.maxX) / 2 : pt.x;
      const top = Number.isFinite(pt.minY) ? pt.minY - num(pt.maxZ) * 0.6 : pt.y - num(pt.r);
      const fr = Number.isFinite(pt.fraction) ? pt.fraction : pt.capacity ? pt.nectar / pt.capacity : 0;
      n = drawPill(ctx, view, cx, top, pt.name || (pt.bed && pt.bed.name) || 'Flower bed', '', fr, pt.color || '#f4a72b', n, pt);
    }
  }
  /** One label pill (name · nectar bar · %), skipped where it would overlap another. */
  function drawPill(ctx, view, wx, wy, name, extra, frac, color, n, key) {
    const z = view.zoom;
    const sx = (wx - view.cx) * z + view.w / 2, sy = (wy - view.cy) * z + view.h / 2 - 10;
    if (sx < -120 || sx > view.w + 120 || sy < -30 || sy > view.h + 30) return n;
    let lc = labelCache.get(key);
    if (!lc) { lc = { name: '', w: 0, extra: '', ew: 0 }; labelCache.set(key, lc); }
    if (lc.name !== name) { lc.name = name; ctx.font = labelFont; lc.w = ctx.measureText(name).width; }
    const pctText = frac >= 0 ? PCT[Math.round(clamp(frac, 0, 1) * 100)] : extra;
    if (frac < 0 && lc.extra !== extra) { lc.extra = extra; ctx.font = labelSmall; lc.ew = ctx.measureText(extra).width; }
    const w = 22 + lc.w + 9 + (frac >= 0 ? pctW : lc.ew) + 10, hh = 24, x0 = sx - w / 2, y0 = sy - hh / 2;
    for (let i = 0; i < n; i++) { const r = labelRects[i]; if (x0 < r.x1 && x0 + w > r.x0 && y0 < r.y1 && y0 + hh > r.y0) return n; }
    const r = labelRects[n];
    r.x0 = x0 - 4; r.y0 = y0 - 3; r.x1 = x0 + w + 4; r.y1 = y0 + hh + 3;
    ctx.fillStyle = 'rgba(255,250,238,0.93)';
    roundRect(ctx, x0, y0, w, hh, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,40,0.25)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x0 + 12, sy, 4.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3b2f22'; ctx.font = labelFont; ctx.textAlign = 'left';
    ctx.fillText(name, x0 + 22, frac >= 0 ? sy - 2 : sy);
    if (frac >= 0) {
      const bx = x0 + 22, bw = lc.w, by = sy + 6;
      ctx.fillStyle = 'rgba(120,90,40,0.16)'; ctx.fillRect(bx, by, bw, 2.5);
      ctx.fillStyle = frac < 0.2 ? '#c9624a' : '#e89a1e'; ctx.fillRect(bx, by, bw * clamp(frac, 0, 1), 2.5);
    }
    ctx.font = labelSmall; ctx.textAlign = 'right';
    ctx.fillStyle = frac >= 0 && frac < 0.2 ? '#a84a34' : '#9a6a12';
    ctx.fillText(pctText, x0 + w - 10, sy);
    ctx.textAlign = 'left';
    return n + 1;
  }
  /** Arrow at the screen edge pointing to an off-screen selection. */
  function drawOffscreen(ctx, view) {
    const sel = UI.selected;
    if (!sel || (BH.camera && BH.camera.following)) return;
    const o = sel.ref;
    if (!o || o.dead || (sel.type === 'bee' && !o.visible)) return;
    const wx = sel.type === 'flower' ? o.x + num(o.swayX) : o.x, wy = sel.type === 'hive' ? o.y - 30 : o.y - num(o.z);
    if (!Number.isFinite(wx)) return;
    const z = view.zoom, sx = (wx - view.cx) * z + view.w / 2, sy = (wy - view.cy) * z + view.h / 2;
    const m = 34;
    if (sx >= m && sx <= view.w - m && sy >= m && sy <= view.h - m) return;
    const cx = view.w / 2, cy = view.h / 2, dx = sx - cx, dy = sy - cy;
    const k = Math.min((view.w / 2 - m) / Math.max(1e-3, Math.abs(dx)), (view.h / 2 - m) / Math.max(1e-3, Math.abs(dy)));
    const ex = cx + dx * k, ey = cy + dy * k, a = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.fillStyle = 'rgba(255,250,238,0.95)'; ctx.strokeStyle = 'rgba(120,90,40,0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.rotate(a);
    ctx.fillStyle = '#e89a1e';
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(1, -6); ctx.lineTo(3, 0); ctx.lineTo(1, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ======================================================================
  // Layout & DOM assembly
  // ======================================================================
  function applyLayout() {
    const narrow = !!(window.matchMedia && window.matchMedia(LAYOUT_NARROW).matches);
    const medium = !narrow && !!(window.matchMedia && window.matchMedia(LAYOUT_MEDIUM).matches);
    const changed = narrow !== layout.narrow || medium !== layout.medium || !root.dataset.layout;
    layout.narrow = narrow; layout.medium = medium;
    root.dataset.layout = narrow ? 'narrow' : medium ? 'medium' : 'wide';
    if (changed) {
      // the journal lives in the left column on wide screens, inside the sheet on phones
      if (narrow && R.journal.parentNode !== R.sideBody) R.sideBody.appendChild(R.journal);
      else if (!narrow && R.journal.parentNode !== R.left) R.left.appendChild(R.journal);
      applySidebarState();
    }
    sizeChart(); sizeComb(); sizeCombBig();
    if (pop) placePop(pop.el, pop.anchor);
    // phones: notices appear just below the clock card instead of over it
    setStyle(R.top, 'top', narrow ? Math.round(R.clock.offsetHeight + 16) + 'px' : '');
  }

  function buildDom() {
    const host = document.getElementById('ui') || document.body.appendChild(h('div', { id: 'ui' }));
    root = h('div', { class: 'bh-ui' });
    host.appendChild(root);
    R.left = h('div', { class: 'col-left' });
    R.clock = buildClock();
    R.left.appendChild(R.clock);
    R.insp = h('section', { class: 'card inspector', hidden: true, 'aria-label': 'Inspector', 'aria-live': 'polite' });
    R.left.appendChild(R.insp);
    R.journal = buildJournal();
    R.left.appendChild(R.journal);
    root.appendChild(R.left);
    R.side = buildSidebar();
    root.appendChild(R.side);
    R.bottom = h('div', { class: 'col-bottom' });
    // column-reverse: the toolbar sits at the bottom, the plant tray and intro hint stack above it
    R.toolbar = buildToolbar();
    R.bottom.appendChild(R.toolbar);
    R.tray = buildPlantTray();
    R.bottom.appendChild(R.tray);
    root.appendChild(R.bottom);
    R.top = h('div', { class: 'col-top' });
    R.follow = buildFollowPill();
    R.top.appendChild(R.follow);
    R.toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
    R.top.appendChild(R.toasts);
    root.appendChild(R.top);
    R.wxMenu = buildWeatherMenu();
    root.appendChild(R.wxMenu);
    R.tip = h('div', { class: 'tip', hidden: true, role: 'tooltip' }, [R.tipTitle = h('b', { text: '' }), R.tipSub = h('span', { text: '' })]);
    R.tip._h = true;
    root.appendChild(R.tip);
    R.help = buildHelp();
    R.combModal = buildCombModal();
    R.night = buildNightVeil();
    root.appendChild(R.night);
    setJournalCollapsed(prefs.journal);
  }

  function refreshAll() {
    refreshClock(); refreshSpeed(); refreshStats(); refreshToggles(); refreshWeatherBtn(); refreshFollowPill();
    if (UI.selected) refreshInspector();
    chart.dirty = true;
  }

  // ======================================================================
  // Public API (BH.UI contract + additions)
  // ======================================================================
  const UI = (BH.UI = {
    overlays: { nectar: false, trails: false, labels: false },
    selected: null,

    init() {
      if (built) return;
      FONT = getComputedStyle(document.body).fontFamily || FONT;
      labelFont = '700 12px ' + FONT; labelSmall = '700 11px ' + FONT;
      buildDom();
      built = true;
      wireEvents();
      window.addEventListener('keydown', onKey);
      BH.events.on('resize', applyLayout);          // main re-emits window resizes (and DPR changes)
      document.addEventListener('pointerdown', (ev) => {
        if (pop && !pop.el.contains(ev.target) && !pop.anchor.contains(ev.target)) closePop();
      }, true);
      root.addEventListener('pointerdown', dismissIntro);
      if (window.ResizeObserver) {
        const ro = new ResizeObserver(() => { sizeChart(); sizeComb(); sizeCombBig(); });
        ro.observe(R.chartWrap); ro.observe(R.combWrap); ro.observe(R.combStage);
      }
      if (BH.Bees && BH.Bees.showTrails) UI.overlays.trails = true;
      snapshotDay();
      refreshAll();
      applyLayout();                                 // after the first fill, so measured heights are real
      showIntro();
      log('Day ' + sim.day + ' · the colony stirs before dawn', 'day');
    },

    update(dtReal) {
      if (!built) return;
      const view = BH.view;
      // comb views animate every frame while visible
      if (modal === R.combModal) renderCombBig(view); else renderCombPanel(view);
      hoverAcc += dtReal;
      if (hoverAcc >= HOVER_INTERVAL) { hoverAcc = 0; updateHover(); }
      domAcc += dtReal;
      if (domAcc >= DOM_INTERVAL) {
        domAcc = 0;
        refreshClock(); refreshSpeed();
        refreshStats();
        if (UI.selected) refreshInspector();
        refreshFollowPill(); refreshToggles(); refreshWeatherBtn();
        if (modal === R.combModal) refreshCombModal();
        snapshotDay(); flushAgg(false); checkDawn(); flushJournal();
        setClass(root, 'is-night', num(envObj().darkness) > 0.6);
      }
      chart.acc += dtReal;
      if (chart.hoverDirty || (chart.dirty && chart.acc >= CHART_INTERVAL)) {
        if (!sidebarCollapsed() && chart.w > 0) drawChart(); else chart.dirty = chart.hoverDirty = false;
      }
    },

    onWorldClick(wx, wy, ev, sp) {
      dismissIntro();
      closePop();
      if (skip) return;
      if (plant.on) { doPlant(wx, wy); return; }
      const hit = pickAt(wx, wy, { type: null, ref: null });
      if (hit.type === 'bee') { select('bee', hit.ref); followBee(hit.ref); }
      else if (hit.type) { select(hit.type, hit.ref); stopFollow(); }
      else { select(null); stopFollow(); }
      refreshToggles();
    },

    onWorldHover(wx, wy, ev, sp) {
      if (!(wx === wx) || !sp) {
        if (hover.active) { hover.active = false; hover.ref = null; hover.type = null; hideTip(); if (BH.canvas) setClass(BH.canvas, 'bh-pointer', false); }
        return;
      }
      if (!hover.active) hoverAcc = HOVER_INTERVAL;      // pick at once when the pointer arrives
      hover.active = true; hover.wx = wx; hover.wy = wy;
      if (hover.sx !== sp.x || hover.sy !== sp.y) {
        hover.sx = sp.x; hover.sy = sp.y;
        // keep a visible tooltip glued to the cursor between picks (transform only)
        if (R.tip && R.tip._h === false && !modal) {
          const tr = 'translate(' + Math.round(Math.min(sp.x + 16, window.innerWidth - 240)) + 'px,' + Math.round(sp.y + 18) + 'px)';
          if (R.tip._tr !== tr) { R.tip._tr = tr; R.tip.style.transform = tr; }
        }
      }
    },

    drawWorldOverlay(ctx, view) {
      if (UI.overlays.nectar) ask('Flowers', 'drawNectarOverlay', ctx, view);
      if (UI.overlays.trails && BH.Bees && typeof BH.Bees.drawTrails === 'function') ask('Bees', 'drawTrails', ctx, view);
      drawHoverMark(ctx, view);
      drawSelection(ctx, view);
      if (plant.on) drawPlantGhost(ctx, view);
      drawPlantFx(ctx, view);
    },

    drawScreenOverlay(ctx, view) {
      // the real nectar map already carries patch labels; don't stack two sets
      if (UI.overlays.labels && !(UI.overlays.nectar && BH.Flowers && !BH.Flowers.stub)) drawLabels(ctx, view);
      drawOffscreen(ctx, view);
    },

    toast,

    // ---- additions -------------------------------------------------------
    /** Add a line to the garden journal: log(text, kind). */
    log,
    /** Select something programmatically: select('bee'|'flower'|'hive'|'life', ref) or select(null). */
    select(type, ref) { select(type || null, ref || null); },
    setOverlay,
    setPlantMode,
    followRandomBee,
    skipToDawn,
    openHive: openComb,
    openHelp() { openModal(R.help); },
    closeModal,
    /** Journal entries (oldest first, last JOURNAL_MAX). */
    journal: journal.entries,
  });
})();
