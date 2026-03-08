window.Game = window.Game || {};

window.Game.Gamepad = (function() {
  var DEAD_ZONE = 0.25;

  return {
    update: function() {
      var gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      if (!gamepads) return;

      var inp = window.Game.Input.get();

      for (var gi = 0; gi < gamepads.length; gi++) {
        var gp = gamepads[gi];
        if (!gp || !gp.connected) continue;

        var ax0 = gp.axes[0] || 0;
        var ax1 = gp.axes[1] || 0;

        // Analogue stick
        if (ax0 < -DEAD_ZONE) inp.left  = true;
        if (ax0 >  DEAD_ZONE) inp.right = true;
        if (ax1 < -DEAD_ZONE) inp.up    = true;
        if (ax1 >  DEAD_ZONE) inp.down  = true;

        // D-pad buttons 12-15 (standard mapping)
        var btns = gp.buttons;
        if (btns[12] && btns[12].pressed) inp.up    = true;
        if (btns[13] && btns[13].pressed) inp.down  = true;
        if (btns[14] && btns[14].pressed) inp.left  = true;
        if (btns[15] && btns[15].pressed) inp.right = true;

        // Action buttons
        if (btns[0]  && btns[0].pressed)  inp.jump   = true;  // A
        if (btns[1]  && btns[1].pressed)  inp.run    = true;  // B
        if (btns[9]  && btns[9].pressed)  inp.start  = true;  // Start
        if (btns[8]  && btns[8].pressed)  inp.select = true;  // Select
      }
    },
  };
})();
