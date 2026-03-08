window.Game = window.Game || {};

window.Game.Enemies = (function() {
  var C = null;
  var list = [];

  // ---- Walker ----
  function Walker(x, y) {
    this.type = 'walker';
    this.x = x;
    this.y = y;
    this.vx = -1.0;   // starts moving left
    this.vy = 0;
    this.w = 14;
    this.h = 12;
    this.alive = true;
    this.frameCounter = 0;
    this.stomped = false;
    this.stompFrames = 0;
  }

  Walker.prototype.update = function(lv) {
    if (this.stomped) {
      this.stompFrames--;
      if (this.stompFrames <= 0) this.alive = false;
      return;
    }

    // Gravity
    this.vy += C.GRAVITY;
    if (this.vy > C.MAX_FALL_SPEED) this.vy = C.MAX_FALL_SPEED;

    // Move X
    this.x += this.vx;

    // Wall collision (solid tiles on left/right)
    var hw = this.w / 2;
    var hh = this.h / 2;
    var checkX = this.vx > 0 ? this.x + hw : this.x - hw;
    var tid = lv.getTileAt(checkX, this.y);
    if (tid === C.TILE_SOLID || tid === C.TILE_BRICK) {
      this.vx = -this.vx;
      this.x += this.vx;
    }

    // Edge detection: check if tile directly ahead at foot level is solid
    var aheadX = this.x + (this.vx > 0 ? hw + 1 : -hw - 1);
    var footY  = this.y + hh + 1;
    var aheadTile = lv.getTileAt(aheadX, footY);
    if (aheadTile === C.TILE_EMPTY || aheadTile === C.TILE_PLATFORM) {
      this.vx = -this.vx;
    }

    // Move Y then resolve
    this.y += this.vy;

    // Floor collision
    var botTid = lv.getTileAt(this.x, this.y + hh + 1);
    if (botTid === C.TILE_SOLID || botTid === C.TILE_BRICK || botTid === C.TILE_PLATFORM) {
      var ty = Math.floor((this.y + hh + 1) / C.TILE_SIZE);
      this.y = ty * C.TILE_SIZE - hh;
      this.vy = 0;
    }

    this.frameCounter++;
  };

  Walker.prototype.stomp = function() {
    this.stomped = true;
    this.stompFrames = 12;
    this.vx = 0;
    this.vy = 0;
    window.Game.Audio.stomp();
  };

  Walker.prototype.draw = function(ctx) {
    var x = Math.round(this.x);
    var y = Math.round(this.y);
    var fc = this.frameCounter;

    if (this.stomped) {
      // Squash
      var sq = this.stompFrames / 12;
      ctx.save();
      ctx.translate(x, y + this.h / 2);
      ctx.scale(1 + (1 - sq) * 0.5, sq * 0.5);
      ctx.translate(-x, -(y + this.h / 2));
      drawWalkerBody(ctx, x, y, fc, false);
      ctx.restore();
      return;
    }

    drawWalkerBody(ctx, x, y, fc, true);
  };

  function drawWalkerBody(ctx, x, y, fc, animated) {
    // Body — mushroom-like
    ctx.fillStyle = '#8B4513';
    // Main body dome
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spots on cap
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x - 3, y - 4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 3, y - 4, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = '#f4c67a';
    ctx.fillRect(x - 6, y + 2, 12, 6);

    // Angry eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 5, y + 3, 4, 3);
    ctx.fillRect(x + 1, y + 3, 4, 3);
    ctx.fillStyle = '#000';
    ctx.fillRect(x - 4, y + 4, 2, 2);
    ctx.fillRect(x + 2, y + 4, 2, 2);

    // Brow (angry)
    ctx.fillStyle = '#5c3317';
    ctx.fillRect(x - 6, y + 2, 5, 2);
    ctx.fillRect(x + 1, y + 2, 5, 2);

    // Feet — animated
    var swing = animated ? Math.sin(fc * 0.25) * 3 : 0;
    ctx.fillStyle = '#5c3317';
    ctx.fillRect(x - 6, y + 7, 5, 3 + Math.round(swing));
    ctx.fillRect(x + 1, y + 7, 5, 3 - Math.round(swing));
  }

  // ---- Flyer ----
  function Flyer(x, y) {
    this.type = 'flyer';
    this.x = x;
    this.baseY = y;
    this.y = y;
    this.vx = -1.5;
    this.w = 16;
    this.h = 12;
    this.alive = true;
    this.frameCounter = 0;
  }

  Flyer.prototype.update = function(lv) {
    this.x += this.vx;

    // Bounce off left/right level bounds
    if (this.x < this.w / 2) {
      this.vx = Math.abs(this.vx);
    } else if (this.x > lv.width * C.TILE_SIZE - this.w / 2) {
      this.vx = -Math.abs(this.vx);
    }

    // Sine wave vertical movement
    this.y = this.baseY + Math.sin(this.frameCounter * 0.05) * 28;

    // Wall bounce
    var hw = this.w / 2;
    var xCheck = this.vx > 0 ? this.x + hw : this.x - hw;
    var tid = lv.getTileAt(xCheck, this.y);
    if (tid === C.TILE_SOLID || tid === C.TILE_BRICK) {
      this.vx = -this.vx;
    }

    this.frameCounter++;
  };

  Flyer.prototype.draw = function(ctx) {
    var x = Math.round(this.x);
    var y = Math.round(this.y);
    var fc = this.frameCounter;

    var wingFlap = Math.sin(fc * 0.18) * 6;

    // Wings
    ctx.fillStyle = 'rgba(180, 100, 220, 0.8)';
    // Left wing
    ctx.beginPath();
    ctx.moveTo(x - 2, y);
    ctx.lineTo(x - 14, y - 4 - wingFlap);
    ctx.lineTo(x - 10, y + 4);
    ctx.closePath();
    ctx.fill();
    // Right wing
    ctx.beginPath();
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + 14, y - 4 - wingFlap);
    ctx.lineTo(x + 10, y + 4);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = '#9966cc';
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (red, menacing)
    ctx.fillStyle = '#ff2200';
    ctx.beginPath();
    ctx.arc(x - 2, y - 1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 2, y - 1, 2, 0, Math.PI * 2);
    ctx.fill();

    // Pupils
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(x - 2, y - 1, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 2, y - 1, 1, 0, Math.PI * 2);
    ctx.fill();

    // Stinger / tail
    ctx.fillStyle = '#cc44aa';
    ctx.beginPath();
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x - 2, y + 9);
    ctx.lineTo(x + 2, y + 9);
    ctx.closePath();
    ctx.fill();
  };

  // ---- Public API ----
  return {
    init: function() {
      C = window.Game.C;
      list = [];
    },

    spawn: function(type, x, y) {
      if (type === 'walker') {
        list.push(new Walker(x, y));
      } else if (type === 'flyer') {
        list.push(new Flyer(x, y));
      }
    },

    update: function(lv) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].alive) list[i].update(lv);
      }
      // Remove dead enemies
      list = list.filter(function(e) { return e.alive; });
    },

    // Check collision with player. Returns 'stomp', 'hurt', or null
    checkPlayerCollision: function(player) {
      if (player.isDead) return null;
      var phw = player.w / 2;
      var phh = player.h / 2;
      var pLeft   = player.x - phw;
      var pRight  = player.x + phw;
      var pTop    = player.y - phh;
      var pBottom = player.y + phh;

      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        if (!e.alive || e.stomped) continue;

        var ehw = e.w / 2;
        var ehh = e.h / 2;
        var eLeft   = e.x - ehw;
        var eRight  = e.x + ehw;
        var eTop    = e.y - ehh;
        var eBottom = e.y + ehh;

        // AABB overlap
        if (pRight <= eLeft || pLeft >= eRight ||
            pBottom <= eTop || pTop >= eBottom) continue;

        // Stomp: player falling, player feet near enemy top
        if (e.type === 'walker' && player.vy > 0 && pBottom - eTop < 10) {
          e.stomp();
          player.stompBounce();
          player.score += window.Game.C.STOMP_SCORE;
          return 'stomp';
        }

        // Otherwise hurt player
        return 'hurt';
      }
      return null;
    },

    draw: function(ctx) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].alive) list[i].draw(ctx);
      }
    },

    getList: function() { return list; },
  };
})();
