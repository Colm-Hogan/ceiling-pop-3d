window.Game = window.Game || {};

window.Game.Renderer = (function() {
  var C = null;
  var canvas, ctx;

  // Background data (precomputed at load)
  var clouds = [];
  var mountains = [];
  var trees = [];

  function buildBackground() {
    clouds = [];
    mountains = [];
    trees = [];

    // Clouds — span 2× game width so wrapping looks seamless
    var totalW = C.GAME_W * 2;
    for (var i = 0; i < 8; i++) {
      clouds.push({
        x: (i / 8) * totalW + Math.random() * 80,
        y: 20 + Math.random() * 60,
        r1: 10 + Math.random() * 14,
        r2: 7  + Math.random() * 8,
        r3: 8  + Math.random() * 8,
      });
    }

    // Mountains — span ~2.5× game width
    var mtW = C.GAME_W * 2.5;
    for (var j = 0; j < 6; j++) {
      mountains.push({
        x: (j / 6) * mtW + Math.random() * 60,
        h: 50 + Math.random() * 60,
        w: 60 + Math.random() * 50,
      });
    }

    // Trees — span 2× game width
    var trW = C.GAME_W * 2;
    for (var k = 0; k < 14; k++) {
      trees.push({
        x: (k / 14) * trW + Math.random() * 40,
        h: 22 + Math.random() * 14,
        trunkW: 4 + Math.floor(Math.random() * 4),
        foliageR: 10 + Math.random() * 7,
        dark: Math.random() > 0.5,
      });
    }
  }

  function drawBackground(cameraX) {
    var gw = C.GAME_W;
    var gh = C.GAME_H;

    // Layer 1: sky gradient
    var grad = ctx.createLinearGradient(0, 0, 0, gh);
    grad.addColorStop(0, '#5c94fc');
    grad.addColorStop(1, '#a8d8f0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, gw, gh);

    // Layer 2: distant mountains (parallax 0.20)
    var mtOff = (cameraX * 0.20) % (C.GAME_W * 2.5);
    ctx.fillStyle = '#8899bb';
    for (var i = 0; i < mountains.length; i++) {
      var mt = mountains[i];
      var mx = mt.x - mtOff;
      // Wrap
      if (mx < -mt.w) mx += C.GAME_W * 2.5;
      if (mx > gw + mt.w) continue;
      var baseY = gh - 40;
      ctx.beginPath();
      ctx.moveTo(mx, baseY);
      ctx.lineTo(mx + mt.w / 2, baseY - mt.h);
      ctx.lineTo(mx + mt.w, baseY);
      ctx.closePath();
      ctx.fill();
      // Snow cap
      ctx.fillStyle = '#ddeeff';
      ctx.beginPath();
      ctx.moveTo(mx + mt.w / 2 - 5, baseY - mt.h + 14);
      ctx.lineTo(mx + mt.w / 2, baseY - mt.h);
      ctx.lineTo(mx + mt.w / 2 + 5, baseY - mt.h + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8899bb';
    }

    // Layer 3: clouds (parallax 0.15)
    var clOff = (cameraX * 0.15) % (C.GAME_W * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (var j = 0; j < clouds.length; j++) {
      var cl = clouds[j];
      var cx = cl.x - clOff;
      if (cx < -(cl.r1 + cl.r2 + cl.r3)) cx += C.GAME_W * 2;
      if (cx > gw + cl.r1 + cl.r2 + cl.r3) continue;
      ctx.beginPath();
      ctx.arc(cx, cl.y, cl.r1, 0, Math.PI * 2);
      ctx.arc(cx + cl.r1 * 0.8, cl.y - cl.r2 * 0.4, cl.r2, 0, Math.PI * 2);
      ctx.arc(cx - cl.r1 * 0.7, cl.y - cl.r3 * 0.3, cl.r3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 4: midground trees (parallax 0.55)
    var trOff = (cameraX * 0.55) % (C.GAME_W * 2);
    for (var k = 0; k < trees.length; k++) {
      var tr = trees[k];
      var tx = tr.x - trOff;
      if (tx < -(tr.foliageR * 2 + 10)) tx += C.GAME_W * 2;
      if (tx > gw + tr.foliageR + 10) continue;
      var baseY2 = gh - 14;
      // Trunk
      ctx.fillStyle = '#7a5010';
      ctx.fillRect(tx - tr.trunkW / 2, baseY2 - tr.h, tr.trunkW, tr.h);
      // Foliage
      ctx.fillStyle = tr.dark ? '#2a6e1a' : '#3a9420';
      ctx.beginPath();
      ctx.arc(tx, baseY2 - tr.h, tr.foliageR, 0, Math.PI * 2);
      ctx.fill();
      // Highlight on foliage
      ctx.fillStyle = tr.dark ? '#3a8a28' : '#5ab83a';
      ctx.beginPath();
      ctx.arc(tx - 2, baseY2 - tr.h - 2, tr.foliageR * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground strip at very bottom of background (behind tiles)
    ctx.fillStyle = '#3a8c2a';
    ctx.fillRect(0, gh - 14, gw, 14);
    ctx.fillStyle = '#7a5c2e';
    ctx.fillRect(0, gh - 10, gw, 10);
  }

  return {
    init: function(canvasEl) {
      C = window.Game.C;
      canvas = canvasEl;
      ctx = canvas.getContext('2d');

      canvas.width  = C.GAME_W;
      canvas.height = C.GAME_H;
      ctx.imageSmoothingEnabled = false;

      buildBackground();
    },

    getCtx: function() { return ctx; },

    clear: function() {
      ctx.clearRect(0, 0, C.GAME_W, C.GAME_H);
    },

    drawBackground: function(cameraX) {
      drawBackground(cameraX);
    },

    // Rebuild background (call when level changes)
    rebuildBackground: function() {
      buildBackground();
    },
  };
})();
