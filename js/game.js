window.Game = window.Game || {};

(function() {
  var C, U, Audio, Input, GP, Player, Enemies, Level, Camera, Renderer, HUD;

  // ---- State ----
  var state       = null;
  var frameCount  = 0;
  var currentLevel = 1;
  var totalLevels  = 2;
  var timer        = 300;   // seconds countdown
  var timerTick    = 0;     // frames since last second
  var stateTimer   = 0;     // frames in current sub-state (dying, level_complete)
  var blinkFrame   = 0;     // for blinking text

  var canvas, ctx;

  // ---- Init ----
  function init() {
    C        = window.Game.C;
    U        = window.Game.Utils;
    Audio    = window.Game.Audio;
    Input    = window.Game.Input;
    GP       = window.Game.Gamepad;
    Player   = window.Game.Player;
    Enemies  = window.Game.Enemies;
    Level    = window.Game.Level;
    Camera   = window.Game.Camera;
    Renderer = window.Game.Renderer;
    HUD      = window.Game.HUD;

    canvas = document.getElementById('gameCanvas');
    Renderer.init(canvas);
    ctx = Renderer.getCtx();

    // Unlock audio on any interaction
    var unlockOnce = function() {
      Audio.unlock();
      document.removeEventListener('touchstart', unlockOnce);
      document.removeEventListener('keydown', unlockOnce);
      document.removeEventListener('mousedown', unlockOnce);
    };
    document.addEventListener('touchstart', unlockOnce, { passive: true });
    document.addEventListener('keydown', unlockOnce);
    document.addEventListener('mousedown', unlockOnce);

    // Player persistent data
    Player.lives = C.START_LIVES;
    Player.score = 0;
    Player.coins = 0;

    setState(C.STATE_TITLE);
    requestAnimationFrame(gameLoop);
  }

  function setState(s) {
    state = s;
    stateTimer = 0;
  }

  // ---- Level load ----
  function loadLevel(n) {
    currentLevel = n;
    var data = window.Game.levels['level' + n];
    if (!data) {
      setState(C.STATE_WIN);
      return;
    }
    Enemies.init();
    Level.load(data);
    Camera.init(data.width, data.height);

    // Position player at level start
    Player.init(data.startX, data.startY);

    timer     = C.LEVEL_TIME;
    timerTick = 0;

    Renderer.rebuildBackground();
  }

  // ---- Main loop ----
  function gameLoop() {
    requestAnimationFrame(gameLoop);

    // Input: reset to keyboard+touch baseline, then let gamepad OR in
    Input.beginFrame();
    GP.update();
    Input.update();

    var inp = Input.get();

    switch (state) {
      case C.STATE_TITLE:          updateTitle(inp);         break;
      case C.STATE_PLAYING:        updatePlaying(inp);       break;
      case C.STATE_PAUSED:         updatePaused(inp);        break;
      case C.STATE_DYING:          updateDying(inp);         break;
      case C.STATE_LEVEL_COMPLETE: updateLevelComplete(inp); break;
      case C.STATE_GAME_OVER:      updateGameOver(inp);      break;
      case C.STATE_WIN:            updateWin(inp);           break;
    }

    render();
    frameCount++;
    blinkFrame++;
  }

  // ---- State updates ----

  function updateTitle(inp) {
    if (inp.startPressed || inp.jumpPressed) {
      Player.lives = C.START_LIVES;
      Player.score = 0;
      Player.coins = 0;
      loadLevel(1);
      setState(C.STATE_PLAYING);
    }
  }

  function updatePlaying(inp) {
    // Timer
    timerTick++;
    if (timerTick >= 60) {
      timerTick = 0;
      timer--;
      if (timer < 0) {
        timer = 0;
        Player.die();
      }
    }

    // Update game objects
    Player.update(inp, Level);
    Enemies.update(Level);
    Level.update(frameCount);

    // Coin collection
    Level.checkCoinCollision(Player);

    // Enemy collision
    var collision = Enemies.checkPlayerCollision(Player);
    if (collision === 'hurt' && !Player.isDead) {
      Player.die();
    }

    // Goal collision
    if (!Player.isDead && Level.checkGoalCollision(Player)) {
      Audio.levelComplete();
      setState(C.STATE_LEVEL_COMPLETE);
    }

    // Camera update
    Camera.update(Player, Level);

    // Transition to dying
    if (Player.isDead) {
      setState(C.STATE_DYING);
    }

    // Pause
    if (inp.startPressed) {
      setState(C.STATE_PAUSED);
    }
  }

  function updatePaused(inp) {
    if (inp.startPressed || inp.jumpPressed) {
      setState(C.STATE_PLAYING);
    }
  }

  function updateDying(inp) {
    stateTimer++;
    // Keep animating player death
    Player.update(inp, Level);
    Camera.update(Player, Level);

    if (stateTimer >= C.DEATH_FRAMES) {
      Player.lives--;
      if (Player.lives <= 0) {
        setState(C.STATE_GAME_OVER);
      } else {
        loadLevel(currentLevel);
        setState(C.STATE_PLAYING);
      }
    }
  }

  function updateLevelComplete(inp) {
    stateTimer++;
    Level.update(frameCount);
    Camera.update(Player, Level);

    if (stateTimer >= C.LEVEL_COMPLETE_FRAMES) {
      var nextLevel = currentLevel + 1;
      if (nextLevel > totalLevels) {
        setState(C.STATE_WIN);
      } else {
        loadLevel(nextLevel);
        setState(C.STATE_PLAYING);
      }
    }
  }

  function updateGameOver(inp) {
    if (inp.startPressed || inp.jumpPressed) {
      setState(C.STATE_TITLE);
    }
  }

  function updateWin(inp) {
    if (inp.startPressed || inp.jumpPressed) {
      setState(C.STATE_TITLE);
    }
  }

  // ---- Rendering ----

  function render() {
    ctx.imageSmoothingEnabled = false;
    Renderer.clear();

    // Always draw background
    Renderer.drawBackground(Camera.x);

    // Draw world (camera-relative)
    Camera.apply(ctx);
    Level.draw(ctx, Camera.x, Camera.y, frameCount);
    Enemies.draw(ctx);

    // Draw player (flicker when dying)
    var showPlayer = true;
    if (state === C.STATE_DYING) {
      showPlayer = (stateTimer % 6 < 4);  // flicker
    }
    if (showPlayer) {
      Player.draw(ctx);
    }
    Camera.restore(ctx);

    // Draw HUD over canvas (screen-space)
    HUD.draw(ctx, Player, Level, state, timer, frameCount);

    // State overlays
    switch (state) {
      case C.STATE_TITLE:         drawTitleOverlay();         break;
      case C.STATE_PAUSED:        drawPausedOverlay();        break;
      case C.STATE_LEVEL_COMPLETE:drawLevelCompleteOverlay(); break;
      case C.STATE_GAME_OVER:     drawGameOverOverlay();      break;
      case C.STATE_WIN:           drawWinOverlay();           break;
    }
  }

  // ---- Overlay helpers ----

  function overlay(alpha) {
    ctx.fillStyle = 'rgba(0,0,0,' + alpha + ')';
    ctx.fillRect(0, 0, C.GAME_W, C.GAME_H);
  }

  function centeredText(text, y, size, color, shadow) {
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillText(text, C.GAME_W / 2 + 1, y + 1);
    }
    ctx.fillStyle = color || '#ffffff';
    ctx.fillText(text, C.GAME_W / 2, y);
    ctx.textAlign = 'left';
  }

  function blinking(text, y, size, color) {
    if (Math.floor(blinkFrame / 25) % 2 === 0) {
      centeredText(text, y, size, color, '#000');
    }
  }

  function drawTitleOverlay() {
    overlay(0.55);

    // Title
    centeredText('SUPER', 50, 20, '#ffdd00', '#8B4500');
    centeredText('PLUMBER BROS', 74, 16, '#ffdd00', '#8B4500');

    // Sub-title
    centeredText('A CLASSIC PLATFORMER', 100, 7, '#aaddff', '#000');

    blinking('PRESS START', 125, 9, '#ffffff');

    // Controls legend
    ctx.font = '6px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('ARROWS/WASD: Move   Z/X: Jump   C/SHIFT: Run', C.GAME_W / 2, 155);
    ctx.fillText('Touch: D-Pad + A/B buttons', C.GAME_W / 2, 164);
    ctx.textAlign = 'left';

    // Decorative player silhouette
    drawDecorativePlayer(ctx, 80, 120);
    drawDecorativePlayer(ctx, C.GAME_W - 80, 120);
  }

  function drawDecorativePlayer(c, x, y) {
    c.save();
    c.translate(x, y);
    // Hat
    c.fillStyle = '#cc2200';
    c.fillRect(-5, -18, 10, 4);
    c.fillRect(-7, -15, 14, 2);
    // Head
    c.fillStyle = '#f4c67a';
    c.fillRect(-5, -13, 10, 8);
    // Body
    c.fillStyle = '#3366cc';
    c.fillRect(-5, -5, 10, 8);
    c.restore();
  }

  function drawPausedOverlay() {
    overlay(0.6);
    centeredText('PAUSED', C.GAME_H / 2 - 20, 16, '#ffffff', '#000');
    blinking('PRESS START TO RESUME', C.GAME_H / 2 + 10, 7, '#aaffaa');
  }

  function drawLevelCompleteOverlay() {
    if (stateTimer < 30) return;  // brief delay before showing
    overlay(0.5);

    centeredText('LEVEL COMPLETE!', C.GAME_H / 2 - 30, 14, '#ffdd00', '#8B4500');

    if (stateTimer > 60) {
      var scoreBonus = Math.max(0, timer) * 100;
      centeredText('TIME BONUS: ' + scoreBonus, C.GAME_H / 2 - 8, 8, '#ffffff', '#000');
      centeredText('COINS: ' + Player.coins + ' x100', C.GAME_H / 2 + 6, 8, '#ffee00', '#000');
    }

    if (stateTimer > 120) {
      blinking('PRESS START / CONTINUE', C.GAME_H / 2 + 24, 7, '#aaffaa');
    }
  }

  function drawGameOverOverlay() {
    overlay(0.7);
    centeredText('GAME OVER', C.GAME_H / 2 - 25, 18, '#ff4444', '#880000');
    centeredText('SCORE: ' + window.Game.Utils.zeroPad(Player.score, 6), C.GAME_H / 2 + 2, 9, '#ffffff', '#000');
    blinking('PRESS START', C.GAME_H / 2 + 22, 8, '#ffdd00');
  }

  function drawWinOverlay() {
    overlay(0.6);

    // Star burst
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2 + frameCount * 0.02;
      var r = 40 + Math.sin(frameCount * 0.05 + i) * 5;
      ctx.fillStyle = i % 2 === 0 ? '#ffdd00' : '#ff8800';
      ctx.beginPath();
      ctx.arc(C.GAME_W / 2 + Math.cos(a) * r, C.GAME_H / 2 - 15 + Math.sin(a) * r, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    centeredText('YOU WIN!', C.GAME_H / 2 - 34, 18, '#ffdd00', '#8B4500');
    centeredText('CONGRATULATIONS!', C.GAME_H / 2 - 10, 8, '#ffffff', '#000');
    centeredText('FINAL SCORE: ' + window.Game.Utils.zeroPad(Player.score, 6), C.GAME_H / 2 + 6, 8, '#aaffaa', '#000');
    blinking('PRESS START', C.GAME_H / 2 + 24, 8, '#ffdd00');
  }

  // ---- Bootstrap ----
  window.onload = init;

})();
