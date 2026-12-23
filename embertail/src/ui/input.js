// STUB — replaced by the UI engineer: touch, keyboard, gamepad, haptics
const Input = {
  down: 0, latch: 0, kind: 'touch',
  init() { const M = { ArrowLeft: IN.L, KeyA: IN.L, ArrowRight: IN.R, KeyD: IN.R, ArrowUp: IN.U, KeyW: IN.U, ArrowDown: IN.D, KeyS: IN.D, Space: IN.J, KeyZ: IN.J, KeyX: IN.A, ShiftLeft: IN.A, KeyC: IN.F }; addEventListener('keydown', e => { const b = M[e.code]; if (b) { e.preventDefault(); if (!e.repeat) this.latch |= b; this.down |= b; } }); addEventListener('keyup', e => { const b = M[e.code]; if (b) this.down &= ~b; }); },
  poll() {}, take() { const b = this.down | this.latch; this.latch = 0; return b; }, show(on) {}, layout() {}, haptic(ev) {}, clear() { this.down = this.latch = 0; },
};
