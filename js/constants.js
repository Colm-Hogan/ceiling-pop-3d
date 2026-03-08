window.Game = window.Game || {};

window.Game.C = {
  // Canvas / resolution
  GAME_W: 480,
  GAME_H: 270,
  TILE_SIZE: 16,

  // Physics
  GRAVITY: 0.5,
  JUMP_FORCE: -12,
  MAX_FALL_SPEED: 15,
  WALK_SPEED: 2.5,
  RUN_SPEED: 4.5,
  ACCELERATION: 0.4,
  FRICTION: 0.8,
  AIR_FRICTION: 0.95,
  COYOTE_FRAMES: 6,
  JUMP_BUFFER_FRAMES: 8,

  // Player hitbox (pixels)
  PLAYER_W: 12,
  PLAYER_H: 16,

  // Tile IDs
  TILE_EMPTY: 0,
  TILE_SOLID: 1,
  TILE_BRICK: 2,
  TILE_PLATFORM: 3,
  TILE_SPIKE: 4,

  // Game states
  STATE_TITLE:          'TITLE',
  STATE_PLAYING:        'PLAYING',
  STATE_PAUSED:         'PAUSED',
  STATE_DYING:          'DYING',
  STATE_LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  STATE_GAME_OVER:      'GAME_OVER',
  STATE_WIN:            'WIN',

  // Scoring
  COIN_SCORE:  100,
  STOMP_SCORE: 200,

  // Player start lives
  START_LIVES: 3,

  // Level timer (seconds)
  LEVEL_TIME: 300,

  // Death animation frames
  DEATH_FRAMES: 90,

  // Level complete wait frames
  LEVEL_COMPLETE_FRAMES: 180,
};
