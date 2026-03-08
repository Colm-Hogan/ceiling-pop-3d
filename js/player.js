window.Game = window.Game || {};

window.Game.Player = (function() {
  var C = null;   // set in init

  var player = {
    x: 40, y: 200,       // centre-x, bottom-y (feet position)
    vx: 0, vy: 0,
    w: 12, h: 16,
    onGround: false,
    facing: 1,            // 1=right, -1=left
    lives: 3,
    score: 0,
    coins: 0,
    alive: true,

    // Internal animation / physics helpers
    frameCounter: 0,
    coyoteFrames: 0,
    jumpBufferFrames: 0,
    _wasOnGround: false,
    _jumpReleased: true,  // for variable-jump: reset when jump is pressed
    _prevJump: false,
    _stomping: false,     // brief stomp visual
    _stompFrames: 0,

    // Death
    isDead: false,
    deathTimer: 0,
    deathVx: 0, deathVy: 0,
  };

  // Tile collision helpers
  function getTile(lv, px, py) {
    return lv.getTileAt(px, py);
  }

  function isSolid(tid) {
    return tid === 1 || tid === 2;
  }

  function resolveX(lv) {
    var hw = player.w / 2;
    var hh = player.h / 2;
    var newX = player.x + player.vx;

    // Check left and right edges at 3 vertical points (top, mid, bottom-1)
    var ys = [
      player.y - hh + 1,
      player.y,
      player.y + hh - 1,
    ];

    for (var i = 0; i < ys.length; i++) {
      var py = ys[i];

      // Right edge
      if (player.vx >= 0) {
        var tid = getTile(lv, newX + hw, py);
        if (isSolid(tid)) {
          var tx = Math.floor((newX + hw) / C.TILE_SIZE);
          newX = tx * C.TILE_SIZE - hw;
          player.vx = 0;
        }
      }
      // Left edge
      if (player.vx <= 0) {
        var tid2 = getTile(lv, newX - hw, py);
        if (isSolid(tid2)) {
          var tx2 = Math.floor((newX - hw) / C.TILE_SIZE);
          newX = (tx2 + 1) * C.TILE_SIZE + hw;
          player.vx = 0;
        }
      }
    }

    player.x = newX;
  }

  function resolveY(lv) {
    var hw = player.w / 2 - 1;
    var hh = player.h / 2;
    var newY = player.y + player.vy;
    var prevBottom = player.y + hh;  // bottom before this frame's Y movement
    player.onGround = false;

    // Check bottom (falling / standing)
    if (player.vy >= 0) {
      var newBottom = newY + hh;
      var xs = [player.x - hw, player.x + hw];

      for (var i = 0; i < xs.length; i++) {
        var px = xs[i];
        var tid = getTile(lv, px, newBottom);

        // Solid tile — always stop
        if (isSolid(tid)) {
          var ty = Math.floor(newBottom / C.TILE_SIZE);
          newY = ty * C.TILE_SIZE - hh;
          player.vy = 0;
          player.onGround = true;
          break;
        }

        // Platform tile — only stop if we were above it last frame
        if (tid === C.TILE_PLATFORM) {
          var tileTop = Math.floor(newBottom / C.TILE_SIZE) * C.TILE_SIZE;
          if (prevBottom <= tileTop + 1) {
            newY = tileTop - hh;
            player.vy = 0;
            player.onGround = true;
            break;
          }
        }

        // Spike — kill
        if (tid === C.TILE_SPIKE) {
          player.die();
          return;
        }
      }
    }

    // Check top (hitting ceiling)
    if (player.vy < 0) {
      var newTop = newY - hh;
      var xs2 = [player.x - hw, player.x + hw];
      for (var j = 0; j < xs2.length; j++) {
        var tid2 = getTile(lv, xs2[j], newTop);
        if (isSolid(tid2)) {
          var ty2 = Math.floor(newTop / C.TILE_SIZE);
          newY = (ty2 + 1) * C.TILE_SIZE + hh;
          player.vy = 0;
          break;
        }
      }
    }

    player.y = newY;
  }

  player.init = function(startX, startY) {
    C = window.Game.C;
    player.x = startX;
    player.y = startY;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    player.facing = 1;
    player.frameCounter = 0;
    player.coyoteFrames = 0;
    player.jumpBufferFrames = 0;
    player._wasOnGround = false;
    player._jumpReleased = true;
    player._prevJump = false;
    player._stomping = false;
    player._stompFrames = 0;
    player.isDead = false;
    player.deathTimer = 0;
    player.alive = true;
  };

  player.respawn = function(startX, startY) {
    player.init(startX, startY);
    player.lives    = player.lives;   // keep lives count
    player.score    = player.score;
    player.coins    = player.coins;
  };

  player.die = function() {
    if (player.isDead) return;
    player.isDead = true;
    player.alive  = false;
    player.deathTimer = 0;
    player.deathVx = player.vx * 0.5;
    player.deathVy = -10;
    window.Game.Audio.death();
  };

  player.stompBounce = function() {
    player.vy = -8;
    player._stomping = true;
    player._stompFrames = 8;
  };

  player.update = function(input, lv) {
    if (!C) C = window.Game.C;

    if (player.isDead) {
      // Death animation: arc upward then fall off screen
      player.deathVy += C.GRAVITY;
      player.x += player.deathVx;
      player.y += player.deathVy;
      player.deathTimer++;
      player.frameCounter++;
      return;
    }

    var inp = input;
    var speed = inp.run ? C.RUN_SPEED : C.WALK_SPEED;

    // --- Horizontal movement ---
    if (inp.left) {
      player.vx -= C.ACCELERATION;
      if (player.vx < -speed) player.vx = -speed;
      player.facing = -1;
    } else if (inp.right) {
      player.vx += C.ACCELERATION;
      if (player.vx > speed) player.vx = speed;
      player.facing = 1;
    } else {
      // Friction
      var fric = player.onGround ? C.FRICTION : C.AIR_FRICTION;
      player.vx *= fric;
      if (Math.abs(player.vx) < 0.1) player.vx = 0;
    }

    // --- Gravity ---
    player.vy += C.GRAVITY;
    if (player.vy > C.MAX_FALL_SPEED) player.vy = C.MAX_FALL_SPEED;

    // --- Stomp anim ---
    if (player._stomping) {
      player._stompFrames--;
      if (player._stompFrames <= 0) player._stomping = false;
    }

    // --- Move X, resolve X collisions ---
    resolveX(lv);

    // --- Move Y, resolve Y collisions ---
    resolveY(lv);

    // --- Coyote time ---
    if (player._wasOnGround && !player.onGround && player.vy > 0) {
      player.coyoteFrames = C.COYOTE_FRAMES;
    } else if (player.coyoteFrames > 0) {
      player.coyoteFrames--;
    }
    if (player.onGround) player.coyoteFrames = 0;

    // --- Jump buffer ---
    var jumpJustPressed = inp.jump && !player._prevJump;
    if (jumpJustPressed) {
      player.jumpBufferFrames = C.JUMP_BUFFER_FRAMES;
    } else if (player.jumpBufferFrames > 0) {
      player.jumpBufferFrames--;
    }

    // --- Execute jump ---
    var canJump = player.onGround || player.coyoteFrames > 0;
    if (player.jumpBufferFrames > 0 && canJump) {
      player.vy = C.JUMP_FORCE;
      player.onGround = false;
      player.coyoteFrames = 0;
      player.jumpBufferFrames = 0;
      player._jumpReleased = false;
      window.Game.Audio.jump();
    }

    // --- Variable jump: releasing early cuts velocity ---
    if (!inp.jump && !player._jumpReleased && player.vy < 0) {
      player.vy *= 0.5;
      player._jumpReleased = true;
    }
    if (inp.jump && player.onGround) {
      player._jumpReleased = false;
    }

    // --- Kill plane (fell below level) ---
    if (player.y > lv.height * C.TILE_SIZE + 32) {
      player.die();
    }

    // Save state for next frame
    player._wasOnGround = player.onGround;
    player._prevJump    = inp.jump;
    player.frameCounter++;
  };

  // ---- DRAWING ----
  player.draw = function(ctx) {
    if (!C) return;
    var x = Math.round(player.x);
    var y = Math.round(player.y);
    var fc = player.frameCounter;

    ctx.save();
    ctx.translate(x, y);

    if (player.isDead) {
      // Spin while dead
      ctx.rotate(fc * 0.2);
      drawBody(ctx, 0, 0, false, true);
      ctx.restore();
      return;
    }

    if (player.facing === -1) {
      ctx.scale(-1, 1);
    }

    var inAir = !player.onGround;
    drawBody(ctx, 0, 0, inAir, false, fc, player.vx);
    ctx.restore();
  };

  function drawBody(ctx, ox, oy, inAir, dead, fc, vx) {
    fc = fc || 0;
    vx = vx || 0;

    // ---- Hat ----
    ctx.fillStyle = '#cc2200';
    ctx.fillRect(ox - 5, oy - 15, 10, 4);
    // Hat brim
    ctx.fillRect(ox - 7, oy - 12, 14, 2);

    // ---- Head ----
    ctx.fillStyle = '#f4c67a';
    ctx.fillRect(ox - 5, oy - 11, 10, 8);

    // Eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(ox + 1, oy - 10, 3, 3);
    ctx.fillStyle = '#000';
    ctx.fillRect(ox + 2, oy - 9, 2, 2);

    // Moustache
    ctx.fillStyle = '#5c3317';
    ctx.fillRect(ox - 2, oy - 5, 7, 2);

    // ---- Body (overalls) ----
    ctx.fillStyle = '#3366cc';
    ctx.fillRect(ox - 5, oy - 3, 10, 7);
    // Overall straps
    ctx.fillStyle = '#cc2200';
    ctx.fillRect(ox - 5, oy - 3, 10, 3);

    // ---- Legs ----
    if (inAir || dead) {
      // Jump/fall pose: legs spread
      ctx.fillStyle = '#cc2200';
      ctx.fillRect(ox - 5, oy + 4, 4, 7);
      ctx.fillRect(ox + 1, oy + 4, 4, 7);
      // Boots
      ctx.fillStyle = '#5c3317';
      ctx.fillRect(ox - 6, oy + 9, 5, 3);
      ctx.fillRect(ox + 1, oy + 9, 5, 3);
    } else {
      // Run animation
      var isMoving = Math.abs(vx) > 0.2;
      var swing = isMoving ? Math.sin(fc * 0.35) * 3 : 0;
      ctx.fillStyle = '#cc2200';
      ctx.fillRect(ox - 5, oy + 4, 4, 6 + Math.round(swing));
      ctx.fillRect(ox + 1, oy + 4, 4, 6 - Math.round(swing));
      // Boots
      ctx.fillStyle = '#5c3317';
      ctx.fillRect(ox - 6, oy + 8 + Math.round(swing), 5, 3);
      ctx.fillRect(ox + 1, oy + 8 - Math.round(swing), 5, 3);
    }
  }

  return player;
})();
