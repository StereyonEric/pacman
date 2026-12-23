// STUB — replaced by the character artist
const SKINS = [{ id: 'ember', name: 'Cinder', price: 0 }];
const TRAILS = [{ id: 'spark', name: 'Sparks', price: 0 }];
const Hero = {
  draw(g, W, x, y, dt) { const P = W.P; if (P.inv > 0 && Math.floor(V.t * 16) % 2) g.globalAlpha = .5; g.fillStyle = P.over > 0 ? '#fff' : P.pow === 'plasma' ? '#f5f' : P.pow === 'frost' ? '#8ef' : P.pow === 'cloak' ? '#6f8' : '#f83'; g.fillRect(x, y, 10, 15); g.fillStyle = '#fff'; g.fillRect(x + (P.face > 0 ? 6 : 1), y + 4, 3, 3); g.globalAlpha = 1; light(x + 5, y + 8, 90, '#ffb060', 1); },
  portrait(g, skin, x, y, s, t, pose) { g.fillStyle = '#f83'; g.fillRect(x - 8 * s, y - 16 * s, 16 * s, 16 * s); },
  reset() {}, event(ev, W) {},
};
