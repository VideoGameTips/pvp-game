// Older iPads and iPhones (Safari 15) lack a few things this game uses without asking: PLAY did nothing there before 15.4, and everything that is painted with
// round corners stood still. A browser that has them keeps its own. First of all scripts. (The bar of sushigamelab.com does the same for its other games.)
(() => {
  'use strict';
  const teach = (thing, name, how) => { if (thing && !thing[name]) Object.defineProperty(thing, name, { value: how, writable: true, configurable: true }); };
  for (const pen of [window.CanvasRenderingContext2D, window.Path2D]) teach(pen?.prototype, 'roundRect', function (x, y, width, height, round = 0) {
    let [a, b = a, c = a, d = b] = [round].flat().map(r => Math.max(0, Number(r?.x ?? r) || 0));      // from the upper left, clockwise
    if (width < 0) { x += width; width = -width; [a, b, c, d] = [b, a, d, c]; }
    if (height < 0) { y += height; height = -height; [a, b, c, d] = [d, c, b, a]; }
    const fit = Math.min(1, ...[width / (a + b), height / (b + c), width / (c + d), height / (d + a)].filter(n => n >= 0));
    this.moveTo(x + a * fit, y);
    this.arcTo(x + width, y, x + width, y + height, b * fit);
    this.arcTo(x + width, y + height, x, y + height, c * fit);
    this.arcTo(x, y + height, x, y, d * fit);
    this.arcTo(x, y, x + width, y, a * fit);
    this.closePath(); this.moveTo(x, y);
  });
  const at = function (place) { const n = Math.trunc(place) || 0; return this[n < 0 ? this.length + n : n]; };
  for (const list of [Array, String, Object.getPrototypeOf(Int8Array)]) teach(list.prototype, 'at', at);
  teach(Object, 'hasOwn', (thing, name) => Object.prototype.hasOwnProperty.call(thing, name));
  teach(window.AbortSignal, 'timeout', wait => { const stop = new AbortController(); setTimeout(() => stop.abort(), wait); return stop.signal; });
})();
