// Synthesised sound effects with WebAudio: no audio files, no network, nothing to
// load. Every effect is a few oscillators shaped by a gain envelope, so the game
// stays a handful of static files. Muted until the player first interacts.
export function createAudio() {
  let context = null;
  let muted = false;
  let gobbleStep = 0;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ freq = 440, to = null, type = 'sine', dur = 0.15, vol = 0.12, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noise({ dur = 0.2, vol = 0.1, delay = 0, low = 400 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    gobble() {
      // A turkey gobble: three quick descending blips, pitch wobbling each time.
      gobbleStep = (gobbleStep + 1) % 3;
      const base = 520 - gobbleStep * 60;
      tone({ freq: base, to: base * 0.55, type: 'square', dur: 0.09, vol: 0.07 });
      tone({ freq: base * 0.9, to: base * 0.5, type: 'square', dur: 0.09, vol: 0.07, delay: 0.1 });
      tone({ freq: base * 0.8, to: base * 0.45, type: 'square', dur: 0.12, vol: 0.07, delay: 0.2 });
    },
    pickup(combo = 1) {
      const f = 620 + Math.min(combo, 8) * 55;
      tone({ freq: f, to: f * 1.6, type: 'sine', dur: 0.12, vol: 0.1 });
      tone({ freq: f * 1.5, type: 'sine', dur: 0.1, vol: 0.06, delay: 0.06 });
    },
    dash() { noise({ dur: 0.22, vol: 0.14, low: 1800 }); tone({ freq: 300, to: 720, type: 'sine', dur: 0.18, vol: 0.05 }); },
    hit() {
      tone({ freq: 180, to: 60, type: 'sawtooth', dur: 0.3, vol: 0.16 });
      noise({ dur: 0.25, vol: 0.12, low: 700 });
    },
    alarm() {
      tone({ freq: 880, to: 880, type: 'square', dur: 0.09, vol: 0.06 });
      tone({ freq: 880, to: 880, type: 'square', dur: 0.09, vol: 0.06, delay: 0.14 });
    },
    hide() { tone({ freq: 420, to: 240, type: 'triangle', dur: 0.25, vol: 0.08 }); },
    caught() {
      [392, 311, 233, 175].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.28, vol: 0.12, delay: i * 0.22 }));
    },
    escaped() {
      [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.3, vol: 0.11, delay: i * 0.13 }));
      tone({ freq: 1319, type: 'sine', dur: 0.5, vol: 0.08, delay: 0.55 });
    },
    knife() { tone({ freq: 1400, to: 300, type: 'sine', dur: 0.16, vol: 0.06 }); },
    click() { tone({ freq: 700, type: 'sine', dur: 0.05, vol: 0.07 }); },
  };
}
