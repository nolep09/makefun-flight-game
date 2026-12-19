// Tiny WebAudio engine hum, ring chime and landing thump — no audio files.
export function createAudio() {
  let ctx = null, engine = null, gain = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth';
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      gain = ctx.createGain(); gain.gain.value = 0;
      engine.connect(filter).connect(gain).connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'sine', vol = 0.16, when = 0) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    const t = ctx.currentTime + when;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    unlock: ensure,
    engine(throttle, speed, on) {
      if (!ctx || !engine) return;
      engine.frequency.value = 52 + throttle * 74 + speed * 0.24;
      gain.gain.value = on ? 0.028 + throttle * 0.03 : 0;
    },
    ring() { tone(880, 0.22); tone(1318, 0.34, 'sine', 0.14, 0.09); },
    warn() { tone(220, 0.16, 'square', 0.06); },
    thump() { tone(72, 0.4, 'sine', 0.3); tone(48, 0.55, 'sine', 0.24, 0.05); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.17, i * 0.13)); },
  };
}
