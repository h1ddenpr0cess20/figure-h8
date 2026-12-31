/** Engine-synthesized rink effects and score, with recorded play-by-play. */
import { createAnnouncer } from './announcer.js';
import { createAudio } from 'madness-engine/audio';
import { createScore } from './music.js';

const rand = (a, b) => a + Math.random() * (b - a);

// Keep the number of synthesized takes bounded. The listener follows the broadcast camera.
const hits = {
  light: ['body', 0.5, 0.28, 0.46],
  heavy: ['body', 1, 0.48, 0.66],
  boards: ['hollow', 1, 1.7, 0.78],
  glass: ['glass', 0.75, 1.2, 0.22],
  guard: ['leather', 0.75, 0.3, 0.45],
  blade: ['steel', 0.75, 0.32, 0.27],
  landing: ['snow', 0.75, 0.24, 0.3],
};
const point = (f, y) => f && { x: f.x, y, z: f.z };

export function createSound(settings) {
  let wanted = null, playing = null, score = null, heat = 0, crowd = null, level = 0.1;
  const audio = createAudio({ storageKey: 'figure-h8.muted', glue: true, space: 'hall', volume: { music: settings.music, sfx: settings.sfx }, onWake: () => { begin(); if (wanted) play(wanted); } });
  const announcer = createAnnouncer(audio, settings.announcer);
  function hit(key, fighter, level = 1, y = 1.3, at = 0) {
    const [material, hard, size, gain] = hits[key];
    audio.hit(material, { hard, size, reach: 5, gain: gain * level, position: point(fighter, y), at });
  }
  function swing(heavy, fighter) {
    audio.whoosh({ speed: heavy ? 1 : 0.5, body: 0.44, gain: heavy ? 0.36 : 0.22, position: point(fighter, 1.35), size: 5 });
  }
  // Make one set at a time between frames, after the first gesture.
  audio.onWake(() => {
    const warm = [...Object.keys(hits).map((key) => () => hit(key)), () => swing(false), () => swing(true)];
    const next = () => {
      audio.prepare(warm.shift());
      if (warm.length) setTimeout(next, 50);
    };
    setTimeout(next, 50);
  });
  /** The crowd: the noise of ten thousand people is noise, with the vowels of it moving about. */
  function begin() {
    const { ctx, noise, sfx } = audio, out = ctx.createGain();
    out.gain.value = 0.0001; out.connect(sfx);
    const voices = [[320, 0.8, 1], [620, 1.6, 0.8], [1150, 2.2, 0.42], [2500, 1.2, 0.12]].map(([freq, q, g], i) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), n = ctx.createGain(), l = ctx.createOscillator(), d = ctx.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = 0.8 + i * 0.13; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; n.gain.value = g; l.frequency.value = 0.13 + i * 0.09; d.gain.value = g * 0.3; l.connect(d).connect(n.gain); l.start(); s.connect(f).connect(n).connect(out); s.start(0, i * 0.4); return { f, freq }; });
    crowd = { out, voices };
  }
  function play(id) { wanted = id; if (!audio.ctx) return; score ??= createScore(audio.ctx, audio.music, audio.noise); if (playing === id && score.playing) return; score.start(id); score.heat(heat); playing = id; }
  const { burst, tone, jingle } = audio;
  const glide = (param, v, k = 0.2) => param.setTargetAtTime(v, audio.ctx.currentTime, k);

  const s = {
    audio, announcer, wake: () => audio.wake(), music: play,
    heat(v) { heat = v; score?.heat(v); },
    stopMusic(fade) { wanted = playing = null; score?.stop(fade); },
    riff(id, delay) { if (audio.ctx) { score ??= createScore(audio.ctx, audio.music, audio.noise); score.riff(id, delay); } },
    setVolume: (which, v) => audio.setVolume(which, v),
    toggleMute() { audio.setMuted(!audio.muted); announcer.muteChanged(); },
    /** How loud they are, 0..1; higher in the throat, the louder. */
    crowd(v) { level = v; if (crowd) { glide(crowd.out.gain, 0.02 + 0.3 * v * v + 0.05 * v, 0.35); for (const c of crowd.voices) glide(c.f.frequency, c.freq * (0.85 + 0.45 * v), 0.4); } },
    /** All at once: "ohhh", for a big one. */
    ooh(much = 1) { burst({ length: 0.9 + 0.5 * much, type: 'bandpass', freq: 420, q: 1.1, gain: 0.32 * much, sweep: 250 }); burst({ at: 0.05, length: 1.1, type: 'bandpass', freq: 850, q: 1.8, gain: 0.2 * much, sweep: 520 }); },
    roar() { burst({ length: 3.2, type: 'bandpass', freq: 700, q: 0.5, gain: 0.5, sweep: 480 }); burst({ at: 0.1, length: 2.6, type: 'bandpass', freq: 1700, q: 0.8, gain: 0.2, sweep: 1200 }); for (let i = 0; i < 5; i++) tone({ at: rand(0.1, 1.5), freq: rand(1700, 2300), to: rand(2300, 2900), length: 0.35, type: 'sine', gain: 0.025 }); },
    boo() { burst({ length: 2.2, type: 'bandpass', freq: 240, q: 2.4, gain: 0.5, sweep: 170 }); },
    /** A smattering, and then all of it: polite applause. */
    applause(much = 1) { for (let i = 0; i < 46 * much; i++) burst({ at: rand(0, 1.7), length: 0.03, type: 'bandpass', freq: rand(900, 2300), q: 1.2, gain: rand(0.03, 0.1) }); },
    /** Ten thousand people breathing in. */
    gasp() { burst({ length: 0.5, type: 'bandpass', freq: 900, q: 0.9, gain: 0.28, sweep: 2100 }); },

    swing,
    /** An open hand, all rings. */
    slap(fighter) { hit('light', fighter, 0.65, 1.55); burst({ length: 0.05, type: 'bandpass', freq: 2100, q: 0.8, gain: 0.8, sweep: 900 }); burst({ length: 0.11, type: 'highpass', freq: 1500, gain: 0.32 }); tone({ freq: 240, to: 120, length: 0.06, type: 'triangle', gain: 0.24 }); },
    /** A blow landing: the smack of it, and the dull give of the body behind it. Noise only, never a pitch, so that it is a hit and not a drum. */
    punch(heavy) {
      // Up front, over the crowd and the rink. Most of it is the thud, so that it lands with weight and not just a click.
      const k = rand(0.85, 1.1) * (heavy ? 7 : 4.5);
      // The smack: short and bright, a little higher or lower each time, and the knuckles right behind it.
      burst({ length: heavy ? rand(0.018, 0.026) : rand(0.012, 0.018), type: 'bandpass', freq: rand(1500, 2600), q: rand(0.6, 0.9), gain: (heavy ? 0.3 : 0.24) * k });
      burst({ at: rand(0.002, 0.006), length: 0.01, type: 'highpass', freq: rand(3500, 5000), gain: (heavy ? 0.1 : 0.07) * k });
      // The thud: muffled, with no pitch to it. A heavy one goes deeper and lasts longer.
      burst({ at: 0.003, length: heavy ? rand(0.11, 0.15) : rand(0.07, 0.1), type: 'lowpass', freq: heavy ? rand(320, 420) : rand(450, 600), q: 0.5, gain: (heavy ? 1.5 : 1.1) * k, sweep: heavy ? 140 : 220 });
      burst({ at: 0.005, length: heavy ? rand(0.09, 0.12) : rand(0.05, 0.07), type: 'lowpass', freq: heavy ? rand(160, 210) : rand(220, 280), q: 0.4, gain: (heavy ? 2.4 : 1.2) * k });
    },
    block(fighter) { hit('guard', fighter); tone({ freq: 120, to: 70, length: 0.09, type: 'sine', gain: 0.18 }); },
    slip() { burst({ length: 0.2, type: 'bandpass', freq: 1300, q: 1.6, gain: 0.26, sweep: 380 }); jingle([79, 86], { step: 0.05, type: 'triangle', length: 0.18, gain: 0.07 }); },
    grab() { for (let i = 0; i < 3; i++) burst({ at: i * 0.045, length: 0.08, type: 'bandpass', freq: rand(500, 1100), q: 0.9, gain: 0.24 }); },
    /** A blade, and how long it rings. */
    blade(k = 1) { for (const [f, g] of [[2380, 0.12], [3710, 0.08], [5240, 0.05]]) tone({ freq: f * rand(0.98, 1.02), to: f * 0.99, length: 0.5 * k, type: 'sine', gain: g * k }); burst({ length: 0.06, type: 'highpass', freq: 4200, gain: 0.24 * k }); },
    /** Two of them, on each other. */
    clash(fighter) { hit('blade', fighter, 1.6); hit('blade', fighter, 0.85, 1.05, 0.025); burst({ length: 0.12, type: 'highpass', freq: 3000, gain: 0.36 }); },
    /** Round and round, and faster. */
    spin(length = 1.2) { for (let i = 0; i < 9; i++) burst({ at: length * (i / 9) ** 0.8, length: 0.13, type: 'bandpass', freq: 700 + i * 130, q: 1.6, gain: 0.07 + i * 0.012, sweep: 1500 + i * 120 }); },
    /** Off the ice, and back on it. */
    leap() { burst({ length: 0.09, type: 'highpass', freq: 2100, gain: 0.3 }); burst({ at: 0.05, length: 0.3, type: 'bandpass', freq: 500, q: 1, gain: 0.12, sweep: 1500 }); },
    land(fighter) { hit('landing', fighter, 1, 0.04); hit('blade', fighter, 0.45, 0.04); tone({ freq: 95, to: 48, length: 0.16, type: 'sine', gain: 0.45 }); burst({ length: 0.3, type: 'highpass', freq: 2600, gain: 0.22, sweep: 1300 }); },
    /** Sequins, going everywhere. */
    shimmer(k = 1) { for (let i = 0; i < 9 * k; i++) tone({ at: rand(0.02, 0.5), freq: rand(4200, 8600), length: 0.05, type: 'sine', gain: 0.022 }); },
    /** Somebody, into the boards. */
    boards(k = 1, fighter) {
      hit('boards', fighter, k, 0.9);
      hit('glass', fighter, k, 1.8, 0.035);
      tone({ freq: 92, to: 38, length: 0.42, type: 'sine', gain: 0.62 * k });
    },
    /** Why. Why. Why. */
    sob() { for (let i = 0; i < 3; i++) { const at = 0.2 + i * 0.75; tone({ at, freq: rand(620, 700), to: 430, length: 0.5, type: 'triangle', gain: 0.12, vibrato: 8 }); burst({ at: at + 0.55, length: 0.12, type: 'bandpass', freq: 1500, q: 2, gain: 0.07, sweep: 2600 }); } },
    body() { tone({ freq: 105, to: 44, length: 0.24, type: 'sine', gain: 0.75 }); burst({ length: 0.13, type: 'lowpass', freq: 950, gain: 0.7, sweep: 200 }); burst({ at: 0.02, length: 0.06, type: 'bandpass', freq: 1700, q: 1.2, gain: 0.3 }); },
    fall() { tone({ freq: 78, to: 34, length: 0.3, type: 'sine', gain: 0.6 }); burst({ length: 0.16, type: 'lowpass', freq: 620, gain: 0.42 }); burst({ at: 0.1, length: 0.7, type: 'highpass', freq: 3000, gain: 0.1, sweep: 1500 }); },
    /** A tiara on the ice: it takes a while to finish. */
    tiara() { for (let i = 0; i < 7; i++) tone({ at: 0.45 + i * 0.1 * (1 - i * 0.07), freq: 2600 - i * 60, to: 2300, length: 0.13, type: 'triangle', gain: 0.13 * (1 - i * 0.12) }); },
    /** One stride: the edge biting, and letting go. */
    stride(k = 1) { burst({ length: 0.2, type: 'bandpass', freq: rand(2300, 3000), q: 0.8, gain: 0.075 * k, sweep: 4600 }); burst({ length: 0.07, type: 'lowpass', freq: 500, gain: 0.07 * k }); },
    stop(k = 1) { burst({ length: 0.42, type: 'highpass', freq: 2400, gain: 0.3 * k, sweep: 1100 }); burst({ length: 0.3, type: 'bandpass', freq: 1500, q: 0.6, gain: 0.22 * k, sweep: 700 }); },
    /** Skaters, take the ice: three notes, over the loudspeakers. */
    chime() { jingle([79, 83, 86], { step: 0.16, type: 'sine', length: 0.55, gain: 0.16 }); },
    /** The horn, for when the music stops: brass, and a great deal of it. */
    horn(length = 2.4) { for (const [f, g] of [[146.8, 0.13], [220, 0.11], [293.7, 0.1], [370, 0.08], [73.4, 0.13]]) { tone({ freq: f, to: f * 0.995, length, type: 'sawtooth', gain: g, attack: 0.03 }); tone({ freq: f * 1.006, to: f, length, type: 'sawtooth', gain: g * 0.7, attack: 0.03 }); } },
    /** A card going up. */
    card(i = 0) { burst({ at: i * 0.22, length: 0.05, type: 'bandpass', freq: 1500, q: 1, gain: 0.26 }); tone({ at: i * 0.22, freq: 523 * 2 ** (i / 6), length: 0.12, type: 'triangle', gain: 0.1 }); },
    ready() { jingle([72, 76, 79, 84], { step: 0.05, type: 'square', length: 0.12, gain: 0.05 }); },
    taunt() { jingle([84, 88, 91], { step: 0.06, type: 'sine', length: 0.16, gain: 0.06 }); },
    /** A bear, from the balcony. */
    plush() { tone({ freq: 150, to: 70, length: 0.12, type: 'sine', gain: 0.3 }); burst({ length: 0.08, type: 'lowpass', freq: 700, gain: 0.25 }); },

    move() { tone({ freq: 520, to: 420, length: 0.035, type: 'triangle', gain: 0.12 }); },
    select() { burst({ length: 0.05, type: 'lowpass', freq: 1300, gain: 0.35 }); tone({ freq: 210, to: 120, length: 0.1, type: 'triangle', gain: 0.28 }); },
    back() { tone({ freq: 300, to: 180, length: 0.09, type: 'triangle', gain: 0.18 }); },
    buy() { jingle([67, 72, 76, 79], { step: 0.07, type: 'square', length: 0.12, gain: 0.06 }); },
    nope() { tone({ freq: 130, length: 0.18, type: 'square', gain: 0.09 }); },
  };
  return s;
}
