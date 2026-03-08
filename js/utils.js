window.Game = window.Game || {};

window.Game.Utils = {
  clamp: function(v, min, max) {
    return v < min ? min : v > max ? max : v;
  },

  lerp: function(a, b, t) {
    return a + (b - a) * t;
  },

  // AABB overlap test. a and b: {x, y, w, h} where x,y = top-left corner
  rectOverlap: function(a, b) {
    return a.x < b.x + b.w &&
           a.x + a.w > b.x &&
           a.y < b.y + b.h &&
           a.y + a.h > b.y;
  },

  // Center-based rect overlap (x,y = center)
  centeredRectOverlap: function(a, b) {
    var hw1 = a.w / 2, hh1 = a.h / 2;
    var hw2 = b.w / 2, hh2 = b.h / 2;
    return Math.abs(a.x - b.x) < hw1 + hw2 &&
           Math.abs(a.y - b.y) < hh1 + hh2;
  },

  tileToPixel: function(tx, ty) {
    var T = window.Game.C.TILE_SIZE;
    return { x: tx * T, y: ty * T };
  },

  pixelToTile: function(px, py) {
    var T = window.Game.C.TILE_SIZE;
    return { tx: Math.floor(px / T), ty: Math.floor(py / T) };
  },

  // Pad number string with leading zeros
  zeroPad: function(n, digits) {
    var s = Math.floor(n).toString();
    while (s.length < digits) s = '0' + s;
    return s;
  },

  // Draw a rounded rectangle path (no fill/stroke — caller does that)
  roundRect: function(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  },
};
