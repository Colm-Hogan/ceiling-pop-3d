window.Game = window.Game || {};

window.Game.Camera = (function() {
  var C = null;
  var U = null;

  var cam = {
    x: 0,
    y: 0,
    _targetX: 0,
    _targetY: 0,
  };

  cam.init = function(levelWidth, levelHeight) {
    C = window.Game.C;
    U = window.Game.Utils;
    cam.x = 0;
    cam.y = 0;
    cam._targetX = 0;
    cam._targetY = 0;
  };

  cam.update = function(player, lv) {
    if (!C) C = window.Game.C;
    if (!U) U = window.Game.Utils;

    var maxX = lv.width  * C.TILE_SIZE - C.GAME_W;
    var maxY = lv.height * C.TILE_SIZE - C.GAME_H;

    // Horizontal: follow player with look-ahead
    var targetX = player.x + player.vx * 20 - C.GAME_W / 2;
    targetX = U.clamp(targetX, 0, maxX);
    cam.x = U.lerp(cam.x, targetX, 0.1);
    cam.x = U.clamp(cam.x, 0, maxX);

    // Vertical: ground-lock most of the time; pan up only if player is high
    var groundCamY = lv.groundRow * C.TILE_SIZE - C.GAME_H + C.TILE_SIZE * 2;
    groundCamY = U.clamp(groundCamY, 0, maxY);

    var highThreshold = cam.y + C.GAME_H * 0.35;
    var targetY;
    if (player.y < highThreshold) {
      targetY = player.y - C.GAME_H * 0.4;
    } else {
      targetY = groundCamY;
    }
    targetY = U.clamp(targetY, 0, maxY);
    cam.y = U.lerp(cam.y, targetY, 0.08);
    cam.y = U.clamp(cam.y, 0, maxY);

    // Round to integers to avoid sub-pixel shimmer
    cam.x = Math.round(cam.x);
    cam.y = Math.round(cam.y);
  };

  cam.apply = function(ctx) {
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
  };

  cam.restore = function(ctx) {
    ctx.restore();
  };

  return cam;
})();
