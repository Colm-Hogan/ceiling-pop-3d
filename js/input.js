window.Game = window.Game || {};

window.Game.Input = (function() {
  // Current frame state
  var state = {
    left: false, right: false, up: false, down: false,
    jump: false, run: false, start: false, select: false,
    jumpPressed: false,
    startPressed: false,
    selectPressed: false,
  };

  // Previous frame booleans for edge detection
  var prev = {
    jump: false, start: false, select: false,
  };

  // Keyboard state
  var keys = {};

  // Touch state: map from touch identifier → which actions it's pressing
  var touchActions = {};   // id → { jump, run, start, select }
  var touchDpadId = null;  // touch id controlling dpad (or null)

  // Touch-aggregated directional state
  var touchDir = { left: false, right: false, up: false, down: false };
  var touchButtons = { jump: false, run: false, start: false, select: false };

  // --- Keyboard ---
  function onKeyDown(e) {
    keys[e.code] = true;
    // Prevent default for game keys to stop page scrolling
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',
         'Space','KeyZ','KeyX','KeyC','ShiftLeft','ShiftRight',
         'Enter','Tab'].indexOf(e.code) !== -1) {
      e.preventDefault();
    }
    window.Game.Audio.unlock();
  }
  function onKeyUp(e) {
    keys[e.code] = false;
  }

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);

  // --- Touch ---
  var dpadEl      = null;
  var dpadRect    = null;

  function getDpadRect() {
    if (!dpadEl) dpadEl = document.getElementById('dpad');
    if (dpadEl) dpadRect = dpadEl.getBoundingClientRect();
    return dpadRect;
  }

  function updateDpadFromTouch(touch) {
    var r = getDpadRect();
    if (!r) return;
    var cx = r.left + r.width / 2;
    var cy = r.top  + r.height / 2;
    var dx = touch.clientX - cx;
    var dy = touch.clientY - cy;
    var threshold = r.width * 0.2;
    touchDir.left  = dx < -threshold;
    touchDir.right = dx >  threshold;
    touchDir.up    = dy < -threshold;
    touchDir.down  = dy >  threshold;
  }

  function clearDpad() {
    touchDir.left = touchDir.right = touchDir.up = touchDir.down = false;
  }

  function getActionFromEl(el) {
    if (!el) return null;
    var action = el.getAttribute('data-action');
    if (action) return action;
    var dir = el.getAttribute('data-dir');
    if (dir) return 'dpad';
    return null;
  }

  function isInDpad(touch) {
    var r = getDpadRect();
    if (!r) return false;
    return touch.clientX >= r.left && touch.clientX <= r.right &&
           touch.clientY >= r.top  && touch.clientY <= r.bottom;
  }

  function setButtonPressed(action, val) {
    if (action === 'jump')   touchButtons.jump   = val;
    if (action === 'run')    touchButtons.run    = val;
    if (action === 'start')  touchButtons.start  = val;
    if (action === 'select') touchButtons.select = val;
  }

  function applyPressedClass(el, pressed) {
    if (!el) return;
    if (pressed) el.classList.add('pressed');
    else         el.classList.remove('pressed');
  }

  var touchControl = document.getElementById('touch-controls');
  if (!touchControl) {
    // Defer setup until DOM ready
    document.addEventListener('DOMContentLoaded', setupTouch);
  } else {
    setupTouch();
  }

  function setupTouch() {
    var overlay = document.getElementById('touch-controls');
    if (!overlay) return;

    // Use the overlay as the capture target so multi-touch across elements works
    overlay.addEventListener('touchstart',  onTouchStart,  { passive: false });
    overlay.addEventListener('touchmove',   onTouchMove,   { passive: false });
    overlay.addEventListener('touchend',    onTouchEnd,    { passive: false });
    overlay.addEventListener('touchcancel', onTouchCancel, { passive: false });
  }

  document.addEventListener('DOMContentLoaded', setupTouch);

  function onTouchStart(e) {
    e.preventDefault();
    window.Game.Audio.unlock();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      var el = document.elementFromPoint(t.clientX, t.clientY);
      var action = getActionFromEl(el);

      if (action === 'dpad' || isInDpad(t)) {
        touchDpadId = t.identifier;
        updateDpadFromTouch(t);
        applyDpadVisual();
      } else if (action) {
        touchActions[t.identifier] = action;
        setButtonPressed(action, true);
        applyPressedClass(el, true);
      }
    }
  }

  function onTouchMove(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === touchDpadId) {
        updateDpadFromTouch(t);
        applyDpadVisual();
      }
    }
  }

  function onTouchEnd(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === touchDpadId) {
        touchDpadId = null;
        clearDpad();
        applyDpadVisual();
      } else {
        var action = touchActions[t.identifier];
        if (action) {
          setButtonPressed(action, false);
          // Remove pressed class from the element
          var el = document.querySelector('[data-action="' + action + '"]');
          applyPressedClass(el, false);
          delete touchActions[t.identifier];
        }
      }
    }
  }

  function onTouchCancel(e) {
    onTouchEnd(e);
  }

  function applyDpadVisual() {
    var dirs = ['up','down','left','right'];
    dirs.forEach(function(dir) {
      var el = document.getElementById('dpad-' + dir);
      if (!el) return;
      if (touchDir[dir]) el.classList.add('pressed');
      else               el.classList.remove('pressed');
    });
  }

  return {
    // Called once per frame from game loop
    update: function() {
      // Save previous
      prev.jump   = state.jump;
      prev.start  = state.start;
      prev.select = state.select;

      // Keyboard → booleans
      var kLeft   = keys['ArrowLeft']  || keys['KeyA'];
      var kRight  = keys['ArrowRight'] || keys['KeyD'];
      var kUp     = keys['ArrowUp']    || keys['KeyW'];
      var kDown   = keys['ArrowDown']  || keys['KeyS'];
      var kJump   = keys['KeyZ']       || keys['KeyX'];
      var kRun    = keys['KeyC']       || keys['Space'] || keys['ShiftLeft'] || keys['ShiftRight'];
      var kStart  = keys['Enter'];
      var kSelect = keys['Tab'];

      // Merge keyboard + touch + (gamepad merges directly into state via Gamepad.update)
      state.left   = kLeft   || touchDir.left   || state.left;
      state.right  = kRight  || touchDir.right  || state.right;
      state.up     = kUp     || touchDir.up     || state.up;
      state.down   = kDown   || touchDir.down   || state.down;
      state.jump   = kJump   || touchButtons.jump   || state.jump;
      state.run    = kRun    || touchButtons.run    || state.run;
      state.start  = kStart  || touchButtons.start  || state.start;
      state.select = kSelect || touchButtons.select || state.select;

      // Edge detections
      state.jumpPressed   = state.jump   && !prev.jump;
      state.startPressed  = state.start  && !prev.start;
      state.selectPressed = state.select && !prev.select;
    },

    // Called at START of each frame — resets merged state so gamepad/touch can fill it
    beginFrame: function() {
      // Keep raw keyboard state; clear the merged booleans so they are re-OR'd each frame
      var kLeft   = keys['ArrowLeft']  || keys['KeyA'];
      var kRight  = keys['ArrowRight'] || keys['KeyD'];
      var kUp     = keys['ArrowUp']    || keys['KeyW'];
      var kDown   = keys['ArrowDown']  || keys['KeyS'];
      var kJump   = keys['KeyZ']       || keys['KeyX'];
      var kRun    = keys['KeyC']       || keys['Space'] || keys['ShiftLeft'] || keys['ShiftRight'];
      var kStart  = keys['Enter'];
      var kSelect = keys['Tab'];

      state.left   = kLeft   || touchDir.left;
      state.right  = kRight  || touchDir.right;
      state.up     = kUp     || touchDir.up;
      state.down   = kDown   || touchDir.down;
      state.jump   = kJump   || touchButtons.jump;
      state.run    = kRun    || touchButtons.run;
      state.start  = kStart  || touchButtons.start;
      state.select = kSelect || touchButtons.select;
    },

    get: function() { return state; },
  };
})();
