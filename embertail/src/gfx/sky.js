// STUB — replaced by the background artist
const Sky = {
  clear() {}, back(g, W, th) { g.setTransform(1, 0, 0, 1, 0, 0); const r = g.createLinearGradient(0, 0, 0, V.cv.height); th.sky.forEach((c, i) => r.addColorStop(i / (th.sky.length - 1), c)); g.fillStyle = r; g.fillRect(0, 0, V.cv.width, V.cv.height); },
  front(g, W, th, dt) {},
  menu(g, themeKey, t, x) { this.back(g, null, THEMES[themeKey]); },
};
