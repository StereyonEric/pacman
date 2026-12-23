// STUB — replaced by the UI engineer
const HUD = { draw(g, W, dt) { g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(`HP ${W.P.hp}  coins ${W.coinsGot}  x${comboMult(W)}  combo ${W.combo}  ${W.time.toFixed(2)}`, 40, 24); }, event(ev, W) {} };
