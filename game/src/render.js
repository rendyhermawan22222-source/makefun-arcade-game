// The renderer: one canvas, procedural vector art, no images. The reef is a deep
// indigo gradient with drifting motes and coral silhouettes; the fish glows, the
// hazards read at a glance (spikes, bells, hunters), and the HUD is always on one
// screen: score at the top, lives in a corner, the wave number opposite.
import { COLORS, PLANKTON, VIEW } from './config.js';
import { KIND_BOSS, KIND_EEL, KIND_JELLY, KIND_PLANKTON, KIND_POWER, KIND_URCHIN, POWER_INK, POWER_MAGNET, POWER_SHIELD } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const motes = [];
  for (let i = 0; i < 70; i += 1) {
    motes.push({ x: Math.random() * VIEW.width, y: Math.random() * VIEW.height, r: 0.6 + Math.random() * 1.8, s: 4 + Math.random() * 10, p: Math.random() * Math.PI * 2 });
  }
  const corals = [];
  for (let i = 0; i < 9; i += 1) {
    corals.push({ x: 40 + i * 110 + Math.random() * 40, h: 30 + Math.random() * 70, w: 18 + Math.random() * 26, hue: Math.random() });
  }

  function background(state) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, '#0a2436');
    g.addColorStop(0.6, '#06121f');
    g.addColorStop(1, '#030a14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // God rays from the surface.
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#7fe7ff';
    for (let i = 0; i < 5; i += 1) {
      const x = 120 + i * 190 + Math.sin(state.time * 0.2 + i) * 20;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 60, 0);
      ctx.lineTo(x + 140, VIEW.height);
      ctx.lineTo(x + 40, VIEW.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Drifting motes.
    ctx.fillStyle = '#9fd8ef';
    for (const m of motes) {
      const y = (m.y + state.time * m.s) % VIEW.height;
      ctx.globalAlpha = 0.12 + 0.1 * Math.sin(state.time + m.p);
      ctx.beginPath();
      ctx.arc(m.x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Coral silhouettes along the floor.
    for (const c of corals) {
      ctx.fillStyle = c.hue > 0.5 ? '#123a4d' : '#0e2f40';
      ctx.beginPath();
      ctx.moveTo(c.x - c.w, VIEW.height);
      ctx.quadraticCurveTo(c.x - c.w * 0.4, VIEW.height - c.h, c.x, VIEW.height - c.h - 12);
      ctx.quadraticCurveTo(c.x + c.w * 0.4, VIEW.height - c.h, c.x + c.w, VIEW.height);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawFish(p, state) {
    const blink = state.invuln > 0 && Math.floor(state.time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(p.x, p.y);
    const angle = Math.atan2(p.dir.y, p.dir.x);
    ctx.rotate(angle);
    ctx.globalAlpha = blink ? 0.35 : 1;
    // Glow.
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    glow.addColorStop(0, 'rgba(127,231,255,0.5)');
    glow.addColorStop(1, 'rgba(127,231,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    // Tail.
    const wag = Math.sin(state.time * 10) * 4;
    ctx.fillStyle = '#3fb6d9';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-26, -10 + wag);
    ctx.lineTo(-26, 10 + wag);
    ctx.closePath();
    ctx.fill();
    // Body.
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lantern lure.
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.quadraticCurveTo(24, -16, 30, -8);
    ctx.stroke();
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(31, -8, 4 + Math.sin(state.time * 6) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#06121f';
    ctx.beginPath();
    ctx.arc(9, -3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Shield bubble.
    if (state.shield) {
      ctx.strokeStyle = 'rgba(127,231,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawPlankton(f) {
    const pulse = 1 + Math.sin(f.phase) * 0.18;
    const glow = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, 22 * pulse);
    glow.addColorStop(0, 'rgba(127,231,255,0.85)');
    glow.addColorStop(1, 'rgba(127,231,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 22 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.arc(f.x, f.y, 5 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawUrchin(h) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.fillStyle = '#2b1a2e';
    ctx.strokeStyle = '#ff7a6b';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + h.phase * 0.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a6b';
    ctx.beginPath();
    ctx.arc(-3, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawJelly(h) {
    const pulse = 1 + Math.sin(h.phase * 2) * 0.15;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.scale(pulse, 1 / pulse);
    const g = ctx.createRadialGradient(0, -4, 2, 0, 0, 26);
    g.addColorStop(0, 'rgba(179,136,255,0.9)');
    g.addColorStop(1, 'rgba(179,136,255,0.25)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(216,190,255,0.8)';
    ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 7, 2);
      ctx.quadraticCurveTo(i * 7 + Math.sin(h.phase + i) * 5, 18, i * 7, 30 + Math.sin(h.phase * 1.5 + i) * 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEel(h) {
    ctx.save();
    ctx.strokeStyle = '#ff5d8f';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const pts = [{ x: h.x, y: h.y }, ...h.trail];
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    ctx.arc(h.x, h.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(h.x + 5, h.y - 4, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06121f';
    ctx.beginPath();
    ctx.arc(h.x + 6, h.y - 4, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBoss(h) {
    ctx.save();
    ctx.strokeStyle = '#c9184a';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(h.x, h.y);
    for (const t of h.trail) ctx.lineTo(t.x, t.y);
    ctx.globalAlpha = 0.45;
    ctx.stroke();
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, 60);
    g.addColorStop(0, 'rgba(255,93,143,0.7)');
    g.addColorStop(1, 'rgba(255,93,143,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath();
    ctx.arc(h.x, h.y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(h.x + 14, h.y - 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9184a';
    ctx.beginPath();
    ctx.arc(h.x + 16, h.y - 10, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPower(h) {
    const colors = { [POWER_SHIELD]: '#7fe7ff', [POWER_MAGNET]: '#ffd166', [POWER_INK]: '#b388ff' };
    const labels = { [POWER_SHIELD]: 'S', [POWER_MAGNET]: 'M', [POWER_INK]: 'I' };
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.fillStyle = colors[h.power] ?? '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 13 + Math.sin(h.phase) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06121f';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[h.power] ?? '?', 0, 1);
    ctx.restore();
  }

  function hud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(3,10,20,0.55)';
    ctx.fillRect(0, 0, VIEW.width, 56);
    ctx.fillStyle = '#0a2436';
    ctx.fillRect(0, 56, VIEW.width, 2);
    // Lives, top-left: lantern icons.
    for (let i = 0; i < 3; i += 1) {
      const x = 26 + i * 30;
      const y = 28;
      ctx.save();
      ctx.globalAlpha = i < state.lives ? 1 : 0.18;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6c9';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Score, top-centre.
    ctx.fillStyle = '#e8f6ff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 26);
    ctx.fillStyle = '#7fa8bd';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('SCORE', VIEW.width / 2, 46);
    // Wave, top-right.
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`WAVE ${state.wave}`, VIEW.width - 24, 24);
    ctx.fillStyle = '#7fa8bd';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, VIEW.width - 24, 44);
    // Combo meter, bottom-left.
    if (state.combo > 1) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ff7a6b';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText(`COMBO x${state.combo}`, 24, VIEW.height - 24);
      ctx.fillStyle = '#123a4d';
      ctx.fillRect(24, VIEW.height - 16, 120, 5);
      ctx.fillStyle = '#ff7a6b';
      ctx.fillRect(24, VIEW.height - 16, 120 * (state.comboTimer / PLANKTON.comboWindow), 5);
    }
    // Dash cooldown, bottom-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = state.dashCooldown <= 0 ? '#7fe7ff' : '#4a6b7d';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(state.dashCooldown <= 0 ? 'DASH READY [SPACE]' : 'DASH…', VIEW.width - 24, VIEW.height - 24);
    if (state.magnet > 0 || state.ink > 0 || state.shield) {
      const bits = [];
      if (state.shield) bits.push('SHIELD');
      if (state.magnet > 0) bits.push(`MAGNET ${Math.ceil(state.magnet)}s`);
      if (state.ink > 0) bits.push(`INK ${Math.ceil(state.ink)}s`);
      ctx.fillStyle = '#b388ff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(bits.join('  ·  '), VIEW.width - 24, VIEW.height - 46);
    }
  }

  function centreText(title, sub, color) {
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 60);
    ctx.fillStyle = '#e8f6ff';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(sub, VIEW.width / 2, VIEW.height / 2 - 16);
  }

  return {
    draw(state, screen, best) {
      ctx.save();
      if (state.shake > 0) {
        ctx.translate((Math.random() - 0.5) * state.shake * 30, (Math.random() - 0.5) * state.shake * 30);
      }
      background(state);
      // Dash trail.
      for (const t of state.trail) {
        ctx.globalAlpha = t.life * 2;
        ctx.fillStyle = '#7fe7ff';
        ctx.beginPath();
        ctx.arc(t.x, t.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const f of state.food) drawPlankton(f);
      for (const h of state.hazards) {
        if (h.kind === KIND_URCHIN) drawUrchin(h);
        else if (h.kind === KIND_JELLY) drawJelly(h);
        else if (h.kind === KIND_EEL) drawEel(h);
        else if (h.kind === KIND_BOSS) drawBoss(h);
        else if (h.kind === KIND_POWER) drawPower(h);
      }
      // Particles.
      for (const pt of state.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (screen !== SCREEN_TITLE) drawFish(state.player, state);
      // Popups.
      ctx.textAlign = 'center';
      for (const pop of state.popups) {
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.fillStyle = pop.color;
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) hud(state, best);
      if (state.waveBanner > 0 && screen === SCREEN_PLAY) {
        ctx.textAlign = 'center';
        ctx.globalAlpha = Math.min(1, state.waveBanner);
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 40px system-ui, sans-serif';
        ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, 150);
        ctx.globalAlpha = 1;
      }
      if (screen === SCREEN_TITLE) {
        ctx.fillStyle = 'rgba(3,10,20,0.45)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        centreText('LUMEN REEF', 'A lanternfish arcade — eat the glow, graze the dark.', '#7fe7ff');
        ctx.fillStyle = '#e8f6ff';
        ctx.font = '17px system-ui, sans-serif';
        ctx.fillText('WASD / ARROWS to swim · SPACE or CLICK to dash', VIEW.width / 2, VIEW.height / 2 + 22);
        ctx.fillText('Eat plankton to build a combo · skim hazards for GRAZE points', VIEW.width / 2, VIEW.height / 2 + 48);
        ctx.fillText('3 lives · a wave ends when its plankton quota is eaten', VIEW.width / 2, VIEW.height / 2 + 74);
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.fillText('PRESS ENTER OR CLICK TO DIVE IN', VIEW.width / 2, VIEW.height / 2 + 116);
        if (best > 0) {
          ctx.fillStyle = '#7fa8bd';
          ctx.font = '15px system-ui, sans-serif';
          ctx.fillText(`BEST ${best}`, VIEW.width / 2, VIEW.height / 2 + 146);
        }
      }
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(3,10,20,0.55)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        centreText('PAUSED', 'Press P to keep swimming.', '#e8f6ff');
      }
      if (screen === SCREEN_OVER) {
        ctx.fillStyle = 'rgba(3,10,20,0.6)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        centreText('GAME OVER', state.deathReason, '#ff7a6b');
        ctx.fillStyle = '#e8f6ff';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.fillText(`FINAL SCORE  ${state.score}`, VIEW.width / 2, VIEW.height / 2 + 30);
        ctx.font = '17px system-ui, sans-serif';
        ctx.fillStyle = '#7fa8bd';
        ctx.fillText(`Wave ${state.wave}  ·  ${state.eaten} plankton eaten  ·  ${state.grazes} grazes`, VIEW.width / 2, VIEW.height / 2 + 66);
        if (state.score >= best && state.score > 0) {
          ctx.fillStyle = '#ffd166';
          ctx.font = 'bold 18px system-ui, sans-serif';
          ctx.fillText('NEW BEST!', VIEW.width / 2, VIEW.height / 2 + 96);
        }
        ctx.fillStyle = '#ffd166';
        ctx.font = 'bold 19px system-ui, sans-serif';
        ctx.fillText('PRESS R TO SWIM AGAIN', VIEW.width / 2, VIEW.height / 2 + 130);
      }
      ctx.restore();
    },
  };
}
