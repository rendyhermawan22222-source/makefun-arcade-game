// Wave patterns: each wave is a readable formation, not a random scatter, so the
// player can learn it and the reef can escalate it. Wave 1 is a ring of urchins
// around a plankton feast; later waves add jelly drifts, eel packs, cross currents
// and, every fifth wave, the Leviathan crossing.
import { VIEW, WAVES } from './config.js';
import { makeBoss, makeEel, makeJelly, makePlankton, makePowerup, makeUrchin, POWER_INK, POWER_MAGNET, POWER_SHIELD } from './entities.js';

const POWERUP_DROP = 2;

/** How many plankton the wave asks the player to eat before it advances. */
export function waveQuota(wave) {
  return 8 + 2 * wave;
}

/** Spawn one wave's formation into `list` (hazards) and `food` (plankton). */
export function spawnWave(rng, wave, hazards, food) {
  const urchins = WAVES.urchinsBase + Math.floor(wave / 2);
  const jellies = WAVES.jelliesBase + Math.floor((wave - 1) / 2);
  const eels = Math.max(0, Math.floor((wave - 2) / 2));
  const cx = VIEW.width / 2;
  const cy = VIEW.height / 2 + 20;

  // A ring of urchins around the centre, with a gap the player can slip through.
  const gap = rng.range(0, Math.PI * 2);
  for (let i = 0; i < urchins; i += 1) {
    const a = (i / urchins) * Math.PI * 2;
    if (Math.abs(((a - gap + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.5) continue;
    hazards.push(makeUrchin(rng, cx + Math.cos(a) * 190, cy + Math.sin(a) * 130));
  }
  // Jelly drift: a loose line that pulses across the reef.
  for (let i = 0; i < jellies; i += 1) {
    hazards.push(makeJelly(rng, rng.range(80, VIEW.width - 80), 110 + i * 90));
  }
  // Eel pack: hunters that start at the edges and close in.
  for (let i = 0; i < eels; i += 1) {
    const side = i % 2 === 0;
    hazards.push(makeEel(rng, side ? 60 : VIEW.width - 60, rng.range(120, VIEW.height - 120)));
  }
  // The Leviathan crosses every fifth wave, trailing plankton in its wake.
  if (wave % WAVES.bossEvery === 0) {
    const boss = makeBoss(rng);
    hazards.push(boss);
    for (let i = 0; i < 6; i += 1) food.push(makePlankton(rng, 120 + i * 120, boss.y + (i % 2 === 0 ? -70 : 70)));
  }
  // Plankton feast: a scattered field the wave's quota is eaten from.
  const feast = waveQuota(wave) + 6;
  for (let i = 0; i < feast; i += 1) food.push(makePlankton(rng));
  // A power-up every second wave, cycling shield, magnet, ink.
  if (wave % POWERUP_DROP === 0) {
    const powers = [POWER_SHIELD, POWER_MAGNET, POWER_INK];
    hazards.push(makePowerup(rng, powers[Math.floor(wave / 2) % powers.length]));
  }
}
