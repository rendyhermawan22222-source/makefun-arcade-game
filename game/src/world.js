// The world: one state object, one fixed step, one rule per line. The player
// swims with inertia, eats plankton to build a combo, grazes hazards for risk
// pay, dashes through danger, and loses a life on any touch — with a clear reason
// shown for every death. A wave ends when its plankton quota is eaten.
import { GRAZE, HAZARD, PLANKTON, PLAYER, POWERUP, STEP, VIEW } from './config.js';
import { circlesGraze, circlesHit, KIND_BOSS, KIND_EEL, KIND_JELLY, KIND_PLANKTON, KIND_POWER, KIND_URCHIN, makeParticle, makePopup, POWER_INK, POWER_MAGNET, POWER_SHIELD } from './entities.js';
import { spawnWave, waveQuota } from './waves.js';

export const EVENT_NONE = 0;
export const EVENT_EAT = 1 << 0;
export const EVENT_GRAZE = 1 << 1;
export const EVENT_HIT = 1 << 2;
export const EVENT_WAVE = 1 << 3;
export const EVENT_OVER = 1 << 4;
export const EVENT_POWER = 1 << 5;

export function createWorld(rng) {
  const state = freshState();
  const world = {
    state,
    rng,
    reset() {
      Object.assign(state, freshState());
      state.wave = 1;
      spawnWave(rng, 1, state.hazards, state.food);
    },
    /** Advance one fixed step. `move` is the normalised input direction, `dash`
     *  is true on the frame the dash key is pressed. Returns an event bitmask. */
    step(dt, move, dash) {
      const s = state;
      let events = EVENT_NONE;
      s.time += dt;
      if (s.screen !== 'play') return events;
      if (s.waveBanner > 0) s.waveBanner -= dt;
      if (s.shake > 0) s.shake -= dt;
      if (s.hitFreeze > 0) { s.hitFreeze -= dt; return events; }

      const p = s.player;
      // Dash: a burst toward the held direction (or the last one), with a short
      // invulnerability window and a trail of light.
      if (dash && s.dashCooldown <= 0 && (move.x !== 0 || move.y !== 0 || p.dir.x !== 0)) {
        const dir = move.x !== 0 || move.y !== 0 ? move : p.dir;
        p.vx = dir.x * PLAYER.dashSpeed;
        p.vy = dir.y * PLAYER.dashSpeed;
        p.dir = dir;
        s.dashTime = PLAYER.dashTime;
        s.dashCooldown = PLAYER.dashCooldown;
        s.invuln = Math.max(s.invuln, PLAYER.dashInvuln);
        events |= EVENT_NONE;
        s.audio?.dash();
      }
      if (s.dashCooldown > 0) s.dashCooldown -= dt;
      if (s.dashTime > 0) {
        s.dashTime -= dt;
        s.trail.push({ x: p.x, y: p.y, life: 0.25 });
      }
      if (s.invuln > 0) s.invuln -= dt;
      if (s.magnet > 0) s.magnet -= dt;
      if (s.ink > 0) s.ink -= dt;

      // Swim: accelerate toward the held direction, drag the rest away.
      const accel = s.ink > 0 ? PLAYER.accel * 0.6 : PLAYER.accel;
      p.vx += move.x * accel * dt;
      p.vy += move.y * accel * dt;
      const drag = Math.exp(-PLAYER.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      const speed = Math.hypot(p.vx, p.vy);
      const max = s.dashTime > 0 ? PLAYER.dashSpeed : PLAYER.maxSpeed;
      if (speed > max) { p.vx = (p.vx / speed) * max; p.vy = (p.vy / speed) * max; }
      if (speed > 20) p.dir = { x: p.vx / speed, y: p.vy / speed };
      p.x = Math.min(VIEW.width - p.radius, Math.max(p.radius, p.x + p.vx * dt));
      p.y = Math.min(VIEW.height - p.radius, Math.max(64 + p.radius, p.y + p.vy * dt));
      if (p.x === p.radius || p.x === VIEW.width - p.radius) p.vx *= -0.4;
      if (p.y === 64 + p.radius || p.y === VIEW.height - p.radius) p.vy *= -0.4;

      // Combo clock: eat again within the window or the chain resets.
      if (s.combo > 0) {
        s.comboTimer -= dt;
        if (s.comboTimer <= 0) { s.combo = 0; }
      }

      // Plankton drift, magnet pull, and eating.
      for (const f of s.food) {
        if (f.eaten) continue;
        if (s.magnet > 0) {
          const dx = p.x - f.x;
          const dy = p.y - f.y;
          const d = Math.hypot(dx, dy) || 1;
          f.vx += (dx / d) * 260 * dt;
          f.vy += (dy / d) * 260 * dt;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.x < 20 || f.x > VIEW.width - 20) f.vx *= -1;
        if (f.y < 70 || f.y > VIEW.height - 20) f.vy *= -1;
        f.phase += dt * 3;
        if (circlesHit(p, f)) {
          f.eaten = true;
          s.combo = Math.min(s.combo + 1, PLANKTON.comboMax);
          s.comboTimer = PLANKTON.comboWindow;
          const gained = PLANKTON.baseScore * s.combo;
          s.score += gained;
          s.eaten += 1;
          s.eatenThisWave += 1;
          s.popups.push(makePopup(f.x, f.y - 14, `+${gained}`, '#ffd166'));
          for (let i = 0; i < 6; i += 1) s.particles.push(makeParticle(f.x, f.y, '#7fe7ff', 90, 0.5));
          events |= EVENT_EAT;
          s.audio?.eat(s.combo);
        }
      }
      s.food = s.food.filter((f) => !f.eaten);

      // Hazards move, graze, and kill.
      for (const h of s.hazards) {
        h.phase += dt * 2;
        if (h.kind === KIND_JELLY) {
          h.x += h.vx * dt * (s.ink > 0 ? 0.45 : 1);
          h.y += h.vy * dt * (s.ink > 0 ? 0.45 : 1);
          if (h.x < 40 || h.x > VIEW.width - 40) h.vx *= -1;
          if (h.y < 80 || h.y > VIEW.height - 40) h.vy *= -1;
        } else if (h.kind === KIND_EEL) {
          const dx = p.x - h.x;
          const dy = p.y - h.y;
          const d = Math.hypot(dx, dy) || 1;
          const sp = HAZARD.eelSpeed * (s.ink > 0 ? 0.45 : 1);
          h.vx += (dx / d) * sp * HAZARD.eelTurn * dt;
          h.vy += (dy / d) * sp * HAZARD.eelTurn * dt;
          const hs = Math.hypot(h.vx, h.vy) || 1;
          h.vx = (h.vx / hs) * Math.min(hs, sp * 1.6);
          h.vy = (h.vy / hs) * Math.min(hs, sp * 1.6);
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          h.trail.push({ x: h.x, y: h.y, life: 0.3 });
          if (h.trail.length > 14) h.trail.shift();
        } else if (h.kind === KIND_BOSS) {
          h.x += h.vx * dt * (s.ink > 0 ? 0.5 : 1);
          h.y += Math.sin(s.time * 1.4) * 22 * dt;
          h.trail.push({ x: h.x, y: h.y, life: 0.4 });
          if (h.trail.length > 22) h.trail.shift();
          if (h.x > VIEW.width + 160) h.gone = true;
        }
        if (h.kind === KIND_POWER) {
          h.y += h.vy * dt;
          if (h.y > VIEW.height - 30) h.vy = -8;
          if (circlesHit(p, h)) {
            h.taken = true;
            if (h.power === POWER_SHIELD) { s.shield = true; s.popups.push(makePopup(p.x, p.y - 24, 'BUBBLE SHIELD', '#7fe7ff')); }
            if (h.power === POWER_MAGNET) { s.magnet = POWERUP.magnetSeconds; s.popups.push(makePopup(p.x, p.y - 24, 'MAGNET 6s', '#ffd166')); }
            if (h.power === POWER_INK) { s.ink = POWERUP.inkSeconds; s.popups.push(makePopup(p.x, p.y - 24, 'SLOW INK 5s', '#b388ff')); }
            events |= EVENT_POWER;
            s.audio?.power();
          }
          continue;
        }
        if (!h.grazed && s.invuln <= 0 && circlesGraze(p, h)) {
          h.grazed = true;
          s.grazes += 1;
          s.combo = Math.min(s.combo + 1, PLANKTON.comboMax);
          s.comboTimer = PLANKTON.comboWindow;
          s.score += GRAZE.score;
          s.popups.push(makePopup(p.x, p.y - 26, `GRAZE +${GRAZE.score}`, '#ff7a6b'));
          events |= EVENT_GRAZE;
          s.audio?.graze();
        }
        if (s.invuln <= 0 && circlesHit(p, h)) {
          events |= loseLife(world, h);
          if (events & EVENT_OVER) return events;
        }
      }
      s.hazards = s.hazards.filter((h) => !h.taken && !h.gone);

      // Particles and popups age out.
      for (const pt of s.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
      s.particles = s.particles.filter((pt) => pt.life > 0);
      for (const pop of s.popups) { pop.y -= 22 * dt; pop.life -= dt; }
      s.popups = s.popups.filter((pop) => pop.life > 0);
      for (const t of s.trail) t.life -= dt;
      s.trail = s.trail.filter((t) => t.life > 0);

      // Wave complete: quota eaten, hazards melt into points, next wave spawns.
      if (s.eatenThisWave >= waveQuota(s.wave)) {
        let bonus = 0;
        for (const h of s.hazards) {
          if (h.kind === KIND_POWER) continue;
          bonus += 15;
          s.particles.push(makeParticle(h.x, h.y, '#ffd166', 120, 0.6));
        }
        s.score += bonus;
        s.wave += 1;
        s.eatenThisWave = 0;
        s.hazards = [];
        s.food = [];
        spawnWave(rng, s.wave, s.hazards, s.food);
        s.waveBanner = 2.2;
        s.popups.push(makePopup(VIEW.width / 2, VIEW.height / 2 - 40, `WAVE BONUS +${bonus}`, '#ffd166'));
        events |= EVENT_WAVE;
        s.audio?.wave();
      }
      return events;
    },
  };
  return world;
}

function freshState() {
  return {
    screen: 'title',
    time: 0,
    score: 0,
    best: 0,
    lives: PLAYER.startLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    eaten: 0,
    grazes: 0,
    eatenThisWave: 0,
    waveBanner: 0,
    shake: 0,
    hitFreeze: 0,
    invuln: 0,
    dashTime: 0,
    dashCooldown: 0,
    shield: false,
    magnet: 0,
    ink: 0,
    deathReason: '',
    player: { x: VIEW.width / 2, y: VIEW.height / 2 + 40, vx: 0, vy: 0, dir: { x: 1, y: 0 }, radius: PLAYER.radius },
    hazards: [],
    food: [],
    particles: [],
    popups: [],
    trail: [],
    audio: null,
  };
}

/** One hit: a shield pops instead of a life; otherwise a life is lost, the
 *  player is knocked back to the centre, and the reason is named on screen. */
function loseLife(world, hazard) {
  const s = world.state;
  const names = {
    urchin: 'Spiked on an urchin!',
    jelly: 'Stung by a jellyfish!',
    eel: 'Caught by an eel!',
    boss: 'Swallowed by the Leviathan!',
  };
  if (s.shield) {
    s.shield = false;
    s.invuln = 1.2;
    s.popups.push(makePopup(s.player.x, s.player.y - 26, 'SHIELD POPPED', '#7fe7ff'));
    for (let i = 0; i < 10; i += 1) s.particles.push(makeParticle(s.player.x, s.player.y, '#7fe7ff', 140, 0.5));
    s.audio?.hit();
    return EVENT_HIT;
  }
  s.lives -= 1;
  s.combo = 0;
  s.shake = 0.4;
  s.hitFreeze = 0.5;
  s.invuln = PLAYER.spawnInvuln;
  s.deathReason = names[hazard.kind] ?? 'Lost in the dark!';
  s.player.x = VIEW.width / 2;
  s.player.y = VIEW.height / 2 + 40;
  s.player.vx = 0;
  s.player.vy = 0;
  for (let i = 0; i < 14; i += 1) s.particles.push(makeParticle(s.player.x, s.player.y, '#ff7a6b', 160, 0.7));
  s.audio?.hit();
  if (s.lives <= 0) {
    s.screen = 'over';
    s.audio?.over();
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}
