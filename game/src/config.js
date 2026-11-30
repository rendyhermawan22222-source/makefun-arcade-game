// LUMEN REEF — tuning constants. One place for every number the game balances on,
// so a wave or a mechanic can be retuned without touching the logic.
export const VIEW = { width: 960, height: 640 };
export const STEP = 1 / 60;
export const BEST_KEY = 'lumen-reef-best';

export const PLAYER = {
  radius: 14,
  accel: 1500,
  maxSpeed: 320,
  drag: 2.6,
  dashSpeed: 780,
  dashTime: 0.22,
  dashCooldown: 1.1,
  dashInvuln: 0.45,
  startLives: 3,
  spawnInvuln: 1.5,
};

export const PLANKTON = {
  radius: 9,
  baseScore: 10,
  comboWindow: 3.0,
  comboMax: 8,
  quotaBase: 8,
  quotaPerWave: 2,
};

export const GRAZE = { radius: 30, score: 25 };

export const HAZARD = {
  urchinRadius: 20,
  jellyRadius: 22,
  eelRadius: 16,
  eelSpeed: 95,
  eelTurn: 2.4,
};

export const POWERUP = {
  radius: 13,
  shieldSeconds: 0,
  magnetSeconds: 6,
  inkSeconds: 5,
  dropEveryWave: 2,
};

export const WAVES = {
  bossEvery: 5,
  urchinsBase: 3,
  jelliesBase: 1,
  eelsBase: 0,
};

export const COLORS = {
  deep: '#06121f',
  reef: '#0a2436',
  glow: '#7fe7ff',
  coral: '#ff7a6b',
  gold: '#ffd166',
  violet: '#b388ff',
  ink: '#e8f6ff',
};
