// STUB — replaced by the tile artist
const Tiles = {
  chunk(g, W, c0, r0, n, a = c0, b = r0, c = c0 + n - 1, d = r0 + n - 1) {
    const th = themeOf(W); for (let r = Math.max(r0, b); r <= Math.min(r0 + n - 1, d); r++) for (let q = Math.max(c0, a); q <= Math.min(c0 + n - 1, c); q++) {
      const t = tAt(W, q, Math.min(r, W.h - 1)), x = q * T, y = r * T; if (!t) continue;
      if (t === SOLID || t === ICE) { g.fillStyle = t === ICE ? th.acc : th.body; g.fillRect(x, y, T, T); if (!sol(W, q, r - 1)) { g.fillStyle = th.top; g.fillRect(x, y, T, 5); } }
      else if (isSlope(t)) { g.fillStyle = th.top; g.beginPath(); g.moveTo(x, y + T); g.lineTo(x + T, y + T); g.lineTo(t === SLR ? x + T : x, y); g.fill(); }
      else if (t === ONEWAY) { g.fillStyle = th.bodyHi; g.fillRect(x, y, T, 6); }
      else if (t === SPIKE || t === SPIKED) { g.fillStyle = '#ddd'; g.beginPath(); g.moveTo(x, y + (t === SPIKE ? T : 0)); g.lineTo(x + 8, y + (t === SPIKE ? 3 : 13)); g.lineTo(x + T, y + (t === SPIKE ? T : 0)); g.fill(); }
      else if (t === HARD || t === PIPE || t === BRICK || t === CRACK || t === CONVL || t === CONVR || t === USED) { g.fillStyle = t === PIPE ? '#3c6' : t === BRICK ? '#c63' : th.bodyHi; g.fillRect(x + .5, y + .5, T - 1, T - 1); }
    }
  },
  dynamic(g, W, th) { this.each(W, (t, c, r) => { const x = c * T, y = r * T, i = r * W.w + c; if (t === BOX) { g.fillStyle = th.acc; g.fillRect(x + 1, y + 1, 14, 14); } else if (t === PHA || t === PHB) { g.fillStyle = t === PHA ? '#f36' : '#36f'; g.globalAlpha = sol(W, c, r) ? 1 : .25; g.fillRect(x, y, T, T); g.globalAlpha = 1; } else if (t === LEAF) { g.fillStyle = '#6d6'; g.globalAlpha = W.bloomT > 0 ? 1 : .2; g.fillRect(x, y, T, 5); g.globalAlpha = 1; } if (W.coins[i]) { g.fillStyle = '#fd4'; g.beginPath(); g.arc(x + 8, y + 8, W.coins[i] > 1 ? 7 : 4, 0, TAU); g.fill(); } }); },
  front(g, W, th) { this.each(W, (t, c, r) => { if (t === WATER || t === LAVA) { g.fillStyle = t === LAVA ? 'rgba(255,90,20,.9)' : rgba(th.water, .4); g.fillRect(c * T, r * T, T, T); } else if (t === FAKE) { g.fillStyle = rgba(th.body, .9); g.fillRect(c * T, r * T, T, T); } }); if (W.rise && W.rise.on) { g.fillStyle = 'rgba(255,90,20,.9)'; g.fillRect(V.x, W.rise.y, 2000, 2000); } if (W.wall && W.wall.on) { g.fillStyle = '#304'; g.fillRect(W.wall.x - 900, V.y, 900, 900); } },
  each(W, f) { const c0 = Math.max(0, Math.floor(V.x / T)), c1 = Math.min(W.w - 1, Math.floor((V.x + V.vw / V.zoom) / T)), r0 = Math.max(0, Math.floor(V.y / T)), r1 = Math.min(W.h - 1, Math.floor((V.y + V.vh / V.zoom) / T)); for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = r * W.w + c; if (W.tiles[i] || W.coins[i]) f(W.tiles[i], c, r, i); } },
};
