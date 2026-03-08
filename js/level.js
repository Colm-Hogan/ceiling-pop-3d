window.Game = window.Game || {};

window.Game.Level = (function() {
  var C = null;

  var lv = {
    data: null,
    tiles: [],
    width: 0,
    height: 0,
    name: '',
    startX: 0,
    startY: 0,
    coins: [],
    checkpoints: [],
    goal: null,
    groundRow: 14,   // row index used for camera vertical clamping
  };

  // ---- Tile queries ----
  lv.getTileAt = function(px, py) {
    if (!C) C = window.Game.C;
    var tx = Math.floor(px / C.TILE_SIZE);
    var ty = Math.floor(py / C.TILE_SIZE);
    if (tx < 0 || tx >= lv.width || ty < 0 || ty >= lv.height) return 0;
    var row = lv.tiles[ty];
    if (!row) return 0;
    return row[tx] || 0;
  };

  lv.isSolid = function(id) { return id === 1 || id === 2; };
  lv.isPlatform = function(id) { return id === 3; };
  lv.isHazard = function(id) { return id === 4; };

  // ---- Load level data ----
  lv.load = function(levelData) {
    C = window.Game.C;
    lv.data   = levelData;
    lv.tiles  = levelData.tiles;
    lv.width  = levelData.width;
    lv.height = levelData.height;
    lv.name   = levelData.name || 'Level';
    lv.startX = levelData.startX || C.TILE_SIZE * 2;
    lv.startY = levelData.startY || (lv.height - 4) * C.TILE_SIZE;

    // Detect ground row (first row from bottom that is mostly solid)
    lv.groundRow = levelData.groundRow || (lv.height - 3);

    // Spawn coins
    lv.coins = [];
    lv.checkpoints = [];
    lv.goal = null;

    var entities = levelData.entities || [];
    for (var i = 0; i < entities.length; i++) {
      var ent = entities[i];
      var px = ent.tx * C.TILE_SIZE + C.TILE_SIZE / 2;
      var py = ent.ty * C.TILE_SIZE + C.TILE_SIZE / 2;

      if (ent.type === 'coin') {
        lv.coins.push({ x: px, y: py, collected: false, frame: 0 });
      } else if (ent.type === 'checkpoint') {
        lv.checkpoints.push({ x: px, y: py, activated: false });
      } else if (ent.type === 'goal') {
        lv.goal = { x: ent.tx * C.TILE_SIZE, y: ent.ty * C.TILE_SIZE, frame: 0 };
      } else if (ent.type === 'enemy_walker') {
        window.Game.Enemies.spawn('walker', px, py);
      } else if (ent.type === 'enemy_flyer') {
        window.Game.Enemies.spawn('flyer', px, py);
      }
    }
  };

  lv.update = function(fc) {
    // Animate coins
    for (var i = 0; i < lv.coins.length; i++) {
      if (!lv.coins[i].collected) lv.coins[i].frame = fc;
    }
    // Animate goal
    if (lv.goal) lv.goal.frame = fc;
  };

  lv.checkCoinCollision = function(player) {
    var phw = player.w / 2 + 4;
    var phh = player.h / 2 + 4;
    var collected = 0;
    for (var i = 0; i < lv.coins.length; i++) {
      var c = lv.coins[i];
      if (c.collected) continue;
      if (Math.abs(player.x - c.x) < phw && Math.abs(player.y - c.y) < phh) {
        c.collected = true;
        player.coins++;
        player.score += window.Game.C.COIN_SCORE;
        window.Game.Audio.coin();
        collected++;
      }
    }
    return collected;
  };

  lv.checkGoalCollision = function(player) {
    if (!lv.goal) return false;
    var g = lv.goal;
    var phw = player.w / 2;
    var phh = player.h / 2;
    var gw = 16, gh = 48;  // goal hitbox
    if (player.x + phw > g.x && player.x - phw < g.x + gw &&
        player.y + phh > g.y && player.y - phh < g.y + gh) {
      return true;
    }
    return false;
  };

  // ---- Drawing ----
  lv.draw = function(ctx, cameraX, cameraY, fc) {
    if (!C) return;
    var T = C.TILE_SIZE;

    // Visible tile range
    var startTX = Math.max(0, Math.floor(cameraX / T) - 1);
    var endTX   = Math.min(lv.width - 1, Math.ceil((cameraX + C.GAME_W) / T) + 1);
    var startTY = Math.max(0, Math.floor(cameraY / T) - 1);
    var endTY   = Math.min(lv.height - 1, Math.ceil((cameraY + C.GAME_H) / T) + 1);

    for (var ty = startTY; ty <= endTY; ty++) {
      var row = lv.tiles[ty];
      if (!row) continue;
      for (var tx = startTX; tx <= endTX; tx++) {
        var tid = row[tx];
        if (!tid) continue;
        var px = tx * T;
        var py = ty * T;
        drawTile(ctx, tid, px, py, T);
      }
    }

    // Draw coins
    for (var i = 0; i < lv.coins.length; i++) {
      var c = lv.coins[i];
      if (c.collected) continue;
      if (c.x < cameraX - T || c.x > cameraX + C.GAME_W + T) continue;
      drawCoin(ctx, c.x, c.y, c.frame);
    }

    // Draw checkpoints
    for (var ci = 0; ci < lv.checkpoints.length; ci++) {
      var cp = lv.checkpoints[ci];
      drawCheckpoint(ctx, cp.x, cp.y, cp.activated);
    }

    // Draw goal
    if (lv.goal) {
      drawGoal(ctx, lv.goal.x, lv.goal.y, lv.goal.frame);
    }
  };

  function drawTile(ctx, tid, x, y, T) {
    if (tid === 1) {
      // Solid ground tile
      // Main body (brown)
      ctx.fillStyle = '#7a5c2e';
      ctx.fillRect(x, y, T, T);

      // Dark sides
      ctx.fillStyle = '#5a3e1a';
      ctx.fillRect(x, y + 2, 2, T - 2);
      ctx.fillRect(x + T - 2, y + 2, 2, T - 2);
      ctx.fillRect(x, y + T - 2, T, 2);

      // Grass top strip
      ctx.fillStyle = '#3a8c2a';
      ctx.fillRect(x, y, T, 4);

      // Grass highlight
      ctx.fillStyle = '#5ab83a';
      ctx.fillRect(x + 1, y, T - 2, 2);

      // Grass tufts
      ctx.fillStyle = '#5ab83a';
      ctx.fillRect(x + 2, y - 2, 2, 2);
      ctx.fillRect(x + 7, y - 3, 2, 3);
      ctx.fillRect(x + 12, y - 2, 2, 2);

    } else if (tid === 2) {
      // Brick tile
      ctx.fillStyle = '#b85030';
      ctx.fillRect(x, y, T, T);

      // Mortar grid
      ctx.fillStyle = '#d09070';
      // Horizontal mortar lines
      ctx.fillRect(x, y + 7, T, 2);
      // Vertical mortar (staggered per row)
      var stagger = (Math.floor(y / T) % 2 === 0) ? 0 : T / 2;
      ctx.fillRect(x + stagger, y, 2, 7);
      ctx.fillRect(x + stagger + 8, y, 2, 7);
      ctx.fillRect(x + stagger - 8, y + 9, 2, 7);
      ctx.fillRect(x + stagger + 4, y + 9, 2, 7);

      // Highlight top-left bevel
      ctx.fillStyle = '#e07050';
      ctx.fillRect(x, y, T, 1);
      ctx.fillRect(x, y, 1, T);

    } else if (tid === 3) {
      // Platform tile — thin plank
      ctx.fillStyle = '#8B6914';
      ctx.fillRect(x, y, T, 6);
      // Top highlight
      ctx.fillStyle = '#c8a040';
      ctx.fillRect(x, y, T, 2);
      // Wood grain
      ctx.fillStyle = '#6a4e0e';
      ctx.fillRect(x + 4, y + 2, 1, 4);
      ctx.fillRect(x + 10, y + 2, 1, 4);

    } else if (tid === 4) {
      // Spike hazard
      ctx.fillStyle = '#aaaaaa';
      // Draw 3 spike triangles
      var num = 3;
      var sw = T / num;
      for (var s = 0; s < num; s++) {
        ctx.beginPath();
        ctx.moveTo(x + s * sw, y + T);
        ctx.lineTo(x + s * sw + sw / 2, y + 2);
        ctx.lineTo(x + s * sw + sw, y + T);
        ctx.closePath();
        ctx.fill();
      }
      // Spike shine
      ctx.fillStyle = '#dddddd';
      for (var s2 = 0; s2 < num; s2++) {
        ctx.beginPath();
        ctx.moveTo(x + s2 * sw + 1, y + T - 2);
        ctx.lineTo(x + s2 * sw + sw / 2, y + 3);
        ctx.lineTo(x + s2 * sw + sw / 2 + 1, y + 3);
        ctx.lineTo(x + s2 * sw + 2, y + T - 2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawCoin(ctx, cx, cy, fc) {
    var pulse = 0.85 + Math.sin(fc * 0.12) * 0.15;
    var r = 5 * pulse;

    // Coin glow
    ctx.fillStyle = '#ffee00';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner highlight
    ctx.fillStyle = '#ffff88';
    ctx.beginPath();
    ctx.arc(cx - 1, cy - 1, r * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Coin outline
    ctx.strokeStyle = '#cc9900';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawCheckpoint(ctx, cx, cy, activated) {
    // Pole
    ctx.fillStyle = '#888';
    ctx.fillRect(cx - 1, cy - 24, 2, 24);

    // Flag
    ctx.fillStyle = activated ? '#ffcc00' : '#ffffff';
    ctx.fillRect(cx + 1, cy - 24, 10, 8);
    ctx.fillStyle = activated ? '#cc8800' : '#aaaaaa';
    ctx.fillRect(cx + 1, cy - 23, 10, 3);
  }

  function drawGoal(ctx, gx, gy, fc) {
    // Ground block for the goal pole
    ctx.fillStyle = '#3366cc';
    ctx.fillRect(gx, gy + 32, 16, 16);

    // Pole
    ctx.fillStyle = '#cccccc';
    ctx.fillRect(gx + 7, gy - 32, 3, 64);

    // Animated flag (sine wave bend)
    var wave = Math.sin(fc * 0.08) * 3;
    ctx.fillStyle = '#22cc44';
    ctx.beginPath();
    ctx.moveTo(gx + 10, gy - 32);
    ctx.lineTo(gx + 10 + wave, gy - 24);
    ctx.lineTo(gx + 22 + wave, gy - 28);
    ctx.lineTo(gx + 22, gy - 32);
    ctx.closePath();
    ctx.fill();

    // Star on top of pole
    var starX = gx + 8;
    var starY = gy - 36;
    var starPulse = 1 + Math.sin(fc * 0.15) * 0.2;
    drawStar(ctx, starX, starY, 5 * starPulse, '#ffff00');
  }

  function drawStar(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var outerA = (i * 2 * Math.PI / 5) - Math.PI / 2;
      var innerA = outerA + Math.PI / 5;
      if (i === 0) ctx.moveTo(cx + r * Math.cos(outerA), cy + r * Math.sin(outerA));
      else         ctx.lineTo(cx + r * Math.cos(outerA), cy + r * Math.sin(outerA));
      ctx.lineTo(cx + r * 0.4 * Math.cos(innerA), cy + r * 0.4 * Math.sin(innerA));
    }
    ctx.closePath();
    ctx.fill();
  }

  return lv;
})();
