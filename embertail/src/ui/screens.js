// STUB — replaced by the UI engineer: title, map, shop, settings, pause, results, credits
const UI = { init() {}, go(name, data) { Game.mode = name === 'play' ? 'play' : name; if (name === 'title') Game.start('1-1'); }, frame(g, dt) {}, toast(msg) {}, results(r) { Game.start(r.next || '1-1'); }, pause(on) {} };
