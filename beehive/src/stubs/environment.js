/* STUB Env — minimal reference implementation of the BH.Env contract.
 * Sun/daylight from the clock, fixed breeze, optional forced rain, simple
 * multiply darkness with additive lights. */
(function () {
  'use strict';
  const BH = window.BH, M = BH.math, P = BH.palette;
  const lights = [];
  let lightCanvas = null;

  const Env = (BH.Env = {
    stub: true,
    light: 1, darkness: 0,
    sun: { altitude: 1, dirX: 0, dirY: -1, shadowX: 0, shadowY: 0.3, shadowAlpha: 1, color: '#fff6e0' },
    moon: { altitude: -1, dirX: 0, dirY: -1, phase: 0.5 },
    wind: { x: 6, y: 2, strength: 0.25, gust: 0 },
    rain: 0, cloud: 0.15, fog: 0, wetness: 0, temperature: 18,
    weather: 'clear', weatherMode: 'auto', forage: 1, isNight: false, phase: 'morning',

    init() { this.update(0, BH.sim); },
    update(dt, sim) {
      const h = sim.hour;
      // sun: rises at 6, sets at 20 → altitude in [-1, 1]
      const dayT = (h - 6) / 14;
      const alt = Math.sin(dayT * Math.PI);
      this.sun.altitude = h >= 6 && h <= 20 ? alt : -Math.abs(Math.sin(((h + 4) % 24) / 10 * Math.PI)) * 0.5;
      const az = M.lerp(0, Math.PI, M.clamp(dayT, 0, 1)); // east (0) → west (PI) via south... in world: east = +x
      this.sun.dirX = Math.cos(az); this.sun.dirY = -Math.sin(az) * 0.6 - 0.2;
      const up = Math.max(0.15, this.sun.altitude);
      const len = Math.min(2.2, 0.35 / up);
      this.sun.shadowX = -this.sun.dirX * len; this.sun.shadowY = -this.sun.dirY * len;
      this.sun.shadowAlpha = M.smoothstep(0.0, 0.25, this.sun.altitude) * (1 - this.cloud * 0.7);
      this.rain = this.weatherMode === 'rain' || this.weatherMode === 'storm' ? 1 : 0;
      this.weather = this.rain ? 'rain' : 'clear';
      this.cloud = this.rain ? 0.9 : 0.15;
      this.light = M.smoothstep(-0.15, 0.35, this.sun.altitude) * (1 - this.cloud * 0.35);
      this.darkness = 1 - M.smoothstep(-0.2, 0.25, this.sun.altitude);
      this.temperature = 12 + 10 * Math.max(0, alt) - this.rain * 4;
      this.isNight = this.sun.altitude < -0.05;
      this.phase = BH.Clock.phase(h);
      this.forage = M.smoothstep(0.15, 0.5, this.light) * (1 - this.rain) * M.smoothstep(10, 14, this.temperature);
    },
    setWeather(mode) { this.weatherMode = mode; BH.events.emit('weather', { weather: mode }); },
    addLight(x, y, radius, color, intensity = 1) { if (lights.length < 400) lights.push({ x, y, radius, color, intensity }); },
    describe() { return (this.rain ? 'Rain' : 'Clear') + ', ' + BH.fmt.temp(this.temperature); },
    drawGroundFX() {},
    drawWorldFX(ctx) {
      if (!this.rain) { return; }
      ctx.strokeStyle = 'rgba(200,220,255,0.4)'; ctx.lineWidth = 1;
      const v = BH.view; ctx.beginPath();
      for (let i = 0; i < 300; i++) { const x = v.left + Math.random() * (v.right - v.left), y = v.top + Math.random() * (v.bottom - v.top); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 14); }
      ctx.stroke();
    },
    drawLighting(ctx, view) {
      const d = this.darkness;
      if (d > 0.01) {
        const w = Math.ceil(view.w / 2), h = Math.ceil(view.h / 2);
        if (!lightCanvas || lightCanvas.width !== w || lightCanvas.height !== h) lightCanvas = BH.makeCanvas(w, h);
        const lc = lightCanvas.getContext('2d');
        lc.globalCompositeOperation = 'source-over';
        lc.fillStyle = BH.color.mix('#ffffff', P.nightTint, d * 0.85); lc.fillRect(0, 0, w, h);
        lc.globalCompositeOperation = 'lighter';
        for (const L of lights) {
          const s = view.worldToScreen(L.x, L.y);
          const r = L.radius * view.zoom / 2;
          const g = lc.createRadialGradient(s.x / 2, s.y / 2, 0, s.x / 2, s.y / 2, r);
          g.addColorStop(0, BH.color.rgba(L.color, 0.6 * L.intensity * d)); g.addColorStop(1, BH.color.rgba(L.color, 0));
          lc.fillStyle = g; lc.fillRect(s.x / 2 - r, s.y / 2 - r, r * 2, r * 2);
        }
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(lightCanvas, 0, 0, view.w, view.h);
        ctx.globalCompositeOperation = 'source-over';
      }
      lights.length = 0;
    },
    drawScreenFX() {},
  });
})();
