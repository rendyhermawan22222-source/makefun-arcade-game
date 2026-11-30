// Screenshot scenes behind ?shot=title|play|boss|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (swim toward the nearest plankton, steer away from hazards
// inside a danger radius, dash when cornered), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { STEP, VIEW } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;
const TITLE_SECONDS = 4;
const PLAY_SECONDS = 24;
const BOSS_SECONDS = 5;
const END_LIMIT_SECONDS = 600;

/** The autopilot's move: toward the nearest plankton, pushed away from hazards. */
function autopilotMove(state) {
  const p = state.player;
  let tx = 0;
  let ty = 0;
  let nearest = null;
  let nearestD = Infinity;
  for (const f of state.food) {
    const d = (f.x - p.x) ** 2 + (f.y - p.y) ** 2;
    if (d < nearestD) { nearestD = d; nearest = f; }
  }
  if (nearest !== null) {
    tx += (nearest.x - p.x) / (Math.sqrt(nearestD) || 1);
    ty += (nearest.y - p.y) / (Math.sqrt(nearestD) || 1);
  }
  for (const h of state.hazards) {
    if (h.kind === 'power') continue;
    const dx = p.x - h.x;
    const dy = p.y - h.y;
    const d = Math.hypot(dx, dy) || 1;
    const danger = h.radius + 70;
    if (d < danger) {
      const push = (danger - d) / danger * 2.2;
      tx += (dx / d) * push;
      ty += (dy / d) * push;
    }
  }
  // Stay inside the reef.
  if (p.x < 90) tx += 1;
  if (p.x > VIEW.width - 90) tx -= 1;
  if (p.y < 130) ty += 1;
  if (p.y > VIEW.height - 90) ty -= 1;
  const len = Math.hypot(tx, ty);
  return len === 0 ? { x: 0, y: 0 } : { x: tx / len, y: ty / len };
}

/** Dash when a hazard is close and ahead of the fish. */
function autopilotDash(state) {
  const p = state.player;
  for (const h of state.hazards) {
    if (h.kind === 'power') continue;
    const d = Math.hypot(p.x - h.x, p.y - h.y);
    if (d < h.radius + 46) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. title: the reef idles behind the title card. play: a
 * mid-wave-2 reef, combo running. boss: wave 5, the Leviathan crossing.
 * end: the autopilot plays badly until the reef takes its last life.
 */
export function stageShot(name, world) {
  const state = world.state;
  state.audio = null;
  world.reset();
  if (name === 'title') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false);
    state.screen = 'title';
    return { screen: SCREEN_TITLE, best: 0 };
  }
  state.screen = 'play';
  if (name === 'boss') {
    // Fast-forward to wave 5: eat each wave's quota instantly by clearing food.
    for (let w = 1; w < 5; w += 1) {
      state.eatenThisWave = 999;
      world.step(STEP, { x: 0, y: 0 }, false);
    }
    for (let i = 0; i < BOSS_SECONDS / STEP; i += 1) {
      world.step(STEP, autopilotMove(state), autopilotDash(state));
      if (state.screen === 'over') break;
    }
    return { screen: state.screen === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const reckless = name === 'end';
  for (let i = 0; i < limit / STEP; i += 1) {
    // The end scene's pilot ignores hazards entirely, so it is caught out as a
    // hurried player is; the play scene's pilot grazes and survives.
    const move = reckless ? (() => {
      let nearest = null;
      let nearestD = Infinity;
      for (const f of state.food) {
        const d = (f.x - state.player.x) ** 2 + (f.y - state.player.y) ** 2;
        if (d < nearestD) { nearestD = d; nearest = f; }
      }
      if (nearest === null) return { x: 0, y: 0 };
      const dx = nearest.x - state.player.x;
      const dy = nearest.y - state.player.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    })() : autopilotMove(state);
    if (world.step(STEP, move, reckless ? false : autopilotDash(state)) & EVENT_OVER) break;
    void SAMPLE;
  }
  const over = state.screen === 'over';
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
