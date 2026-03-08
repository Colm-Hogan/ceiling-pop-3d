window.Game = window.Game || {};

window.Game.HUD = (function() {
  var C = null;
  var U = null;

  function setFont(ctx, size) {
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.textBaseline = 'top';
  }

  function drawText(ctx, text, x, y, fillColor, shadowColor) {
    if (shadowColor) {
      ctx.fillStyle = shadowColor;
      ctx.fillText(text, x + 1, y + 1);
    }
    ctx.fillStyle = fillColor || '#ffffff';
    ctx.fillText(text, x, y);
  }

  // Small coin icon drawn on canvas
  function drawCoinIcon(ctx, x, y) {
    ctx.fillStyle = '#ffee00';
    ctx.beginPath();
    ctx.arc(x, y + 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cc9900';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y + 3, 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Draw a semi-transparent backing panel
  function drawPanel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  }

  return {
    draw: function(ctx, player, lv, gameState, timer, fc) {
      if (!C) C = window.Game.C;
      if (!U) U = window.Game.Utils;

      setFont(ctx, 8);

      // --- Score (top-left) ---
      var scoreStr = 'SCORE ' + U.zeroPad(player.score, 6);
      drawPanel(ctx, 4, 4, 72, 10);
      drawText(ctx, scoreStr, 4, 4, '#ffffff', '#000000');

      // --- Coins (below score) ---
      drawCoinIcon(ctx, 8, 16);
      drawText(ctx, 'x' + U.zeroPad(player.coins, 2), 16, 16, '#ffee00', '#000000');

      // --- Level name (top-center) ---
      var lvName = lv.name || 'Level';
      var nameW = lvName.length * 5;
      var nameX = Math.floor(C.GAME_W / 2 - nameW / 2);
      drawPanel(ctx, nameX - 4, 4, nameW + 8, 10);
      drawText(ctx, lvName, nameX, 4, '#ffffff', '#000000');

      // --- Lives (top-right) ---
      var livesStr = String.fromCharCode(9829) + ' x' + player.lives;
      var livesX = C.GAME_W - 44;
      drawPanel(ctx, livesX - 2, 4, 42, 10);
      drawText(ctx, livesStr, livesX, 4, '#ff8888', '#000000');

      // --- Timer (right of lives) ---
      var timeStr = 'TIME ' + U.zeroPad(timer, 3);
      var timeX = C.GAME_W - 48;
      drawPanel(ctx, timeX - 2, 16, 50, 10);
      var timeColor = timer < 60 ? '#ff4444' : '#ffffff';
      drawText(ctx, timeStr, timeX, 16, timeColor, '#000000');
    },
  };
})();
