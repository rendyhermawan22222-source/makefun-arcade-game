// The reef's creatures. Every entity is a plain object with a kind, a position and
// a velocity; the world steps them, the renderer draws them. Hazards are the only
// things that can end a run, plankton is the only thing that scores, and power-ups
// are the only mercy the reef offers.
import { GRAZE, HAZARD, PLANKTON, POWERUP, VIEW } from './config.js';

export const KIND_PLANKTON = 'plankton';
export const KIND_URCHIN = 'urchin';
export const KIND_JELLY = 'jelly';
export const KIND_EEL = 'eel';
export const KIND_BOSS = 'boss';
export const KIND_POWER = 'power';
export const POWER_SHIELD = 'shield';
export const POWER_MAGNET = 'magnet';
export const POWER_INK = 'ink';

export function makePlankton(rng, x, y) {
  return {
    kind: KIND_PLANKTON, x: x ?? rng.range(40, VIEW.width - 40), y: y ?? rng.range(70, VIEW.height - 50),
    vx: rng.range(-14, 14), vy: rng.range(-10, 10),
    radius: PLANKTON.radius, phase: rng.range(0, Math.PI * 2), eaten: false,
  };
}

export function makeUrchin(rng, x, y) {
  return {
    kind: KIND_URCHIN, x: x ?? rng.range(60, VIEW.width - 60), y: y ?? rng.range(90, VIEW.height - 60),
    vx: 0, vy: 0, radius: HAZARD.urchinRadius, phase: rng.range(0, Math.PI * 2),
    grazed: false,
  };
}

export function makeJelly(rng, x, y) {
  const angle = rng.range(0, Math.PI * 2);
  return {
    kind: KIND_JELLY, x: x ?? rng.range(60, VIEW.width - 60), y: y ?? rng.range(90, VIEW.height - 60),
    vx: Math.cos(angle) * rng.range(18, 34), vy: Math.sin(angle) * rng.range(18, 34),
    radius: HAZARD.jellyRadius, phase: rng.range(0, Math.PI * 2), grazed: false,
  };
}

export function makeEel(rng, x, y) {
  return {
    kind: KIND_EEL, x: x ?? rng.range(80, VIEW.width - 80), y: y ?? rng.range(100, VIEW.height - 80),
    vx: 0, vy: 0, radius: HAZARD.eelRadius, phase: rng.range(0, Math.PI * 2),
    grazed: false, trail: [],
  };
}

export function makeBoss(rng) {
  return {
    kind: KIND_BOSS, x: -120, y: rng.range(140, VIEW.height - 140),
    vx: 150, vy: 0, radius: 46, phase: 0, grazed: false, trail: [],
  };
}

export function makePowerup(rng, power) {
  return {
    kind: KIND_POWER, power,
    x: rng.range(60, VIEW.width - 60), y: rng.range(90, VIEW.height - 60),
    vx: 0, vy: 8, radius: POWERUP.radius, phase: rng.range(0, Math.PI * 2),
  };
}

export function makeParticle(x, y, color, speed, life) {
  const angle = Math.random() * Math.PI * 2;
  return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color, life, maxLife: life, radius: 2 + Math.random() * 2 };
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

/** True when two circles touch; the reef's only collision test. */
export function circlesHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

/** True when the player passes close to a hazard without touching it: a graze. */
export function circlesGraze(player, hazard) {
  const dx = player.x - hazard.x;
  const dy = player.y - hazard.y;
  const near = player.radius + hazard.radius + GRAZE.radius;
  const touch = player.radius + hazard.radius;
  const d2 = dx * dx + dy * dy;
  return d2 < near * near && d2 >= touch * touch;
}
