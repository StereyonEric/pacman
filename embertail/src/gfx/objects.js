// STUB — replaced by the object artist: platforms, triggers, items, goal, shots
for (const k in EN) DRAW[k] ||= (g, e, W, x, y) => { if (e.off || e.ghost) g.globalAlpha = .3; const c = { foe: '#e44', plat: '#ca8', trig: '#4df', haz: '#f80', relic: '#ff5', boss: '#a0f', shot: '#ff0', deco: '#888' }[EN[e.t].kind]; g.fillStyle = e.fz > 0 ? '#aef' : c; g.fillRect(x, y, e.w, e.h); };
