// Synthesised sound, no audio files: every effect is a short WebAudio oscillator
// envelope, so the game ships no assets and never fetches anything. The eat blip
// climbs a semitone with the combo, so a long chain sounds like a rising scale.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (ac === null) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const now = ac.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp).connect(ac.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    eat(combo) {
      tone(520 * Math.pow(1.059463, Math.min(combo, 12)), 0.09, 'sine', 0.16, 780 * Math.pow(1.059463, Math.min(combo, 12)));
    },
    graze() { tone(1180, 0.12, 'triangle', 0.1, 1760); },
    dash() { tone(300, 0.16, 'sawtooth', 0.05, 90); },
    hit() { tone(160, 0.3, 'square', 0.18, 55); tone(70, 0.35, 'sine', 0.22, 40); },
    power() { tone(660, 0.1, 'sine', 0.14); setTimeout(() => tone(880, 0.12, 'sine', 0.14), 70); setTimeout(() => tone(1320, 0.16, 'sine', 0.12), 140); },
    wave() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.12), i * 80));
    },
    over() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.12), i * 160));
    },
  };
}
