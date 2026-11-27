/* STUB Audio — the BH.Audio contract, silent. */
(function () {
  'use strict';
  window.BH.Audio = {
    stub: true,
    enabled: false,
    volume: 0.6,
    init() {},
    update() {},
    setEnabled(on) { this.enabled = !!on; BH.events.emit('audio', { enabled: this.enabled }); },
    setVolume(v) { this.volume = v; },
  };
})();
