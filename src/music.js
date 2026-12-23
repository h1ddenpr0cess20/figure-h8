/**
 * The music, played by the browser: the programs every skater has skated to, by composers a hundred years past minding, and
 * the rock band the rink could get to play them. Each piece is chords and a tune in sixteenths, looked up a bar at a time and
 * scheduled a little ahead. The band comes in with the bout: strings alone, then the drums, the bass, and the guitars.
 */
import { NOTE } from 'madness-engine/audio';

/** Eighths, one after another, as a bar of [note, step, how long]. */
const eighths = (...notes) => notes.map((n, i) => [n, i * 2, 2]).filter(([n]) => n);
const LAKE = [[[78, 0, 8], [71, 8, 2], [73, 10, 2], [74, 12, 2], [76, 14, 2]], [[78, 0, 6], [74, 6, 2], [78, 8, 6], [74, 14, 2]], [[78, 0, 6], [71, 6, 2], [74, 8, 2], [71, 10, 2], [67, 12, 2], [74, 14, 2]]];
/** `bars`, a root each (as MIDI notes) and the third over it; `tune`, a bar at a time; `bass`, steps from the root, or null, in sixteenths. */
const _ = null;
export const PIECES = Object.freeze({
  // A waltz of our own, for the lobby.
  menu: { steps: 12, bpm: 138, kit: 'waltz', bars: [48, 48, 43, 43, 43, 43, 48, 48, 53, 53, 48, 45, 50, 43, 48, 48], third: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 4, 4, 4],
    tune: [[[76, 0, 12]], [[79, 0, 8], [76, 8, 4]], [[74, 0, 12]], [[71, 0, 8], [74, 8, 4]], [[77, 0, 12]], [[74, 0, 8], [71, 8, 4]], [[72, 0, 4], [74, 4, 4], [76, 8, 4]], [[79, 0, 12]], [[81, 0, 12]], [[84, 0, 8], [81, 8, 4]], [[79, 0, 8], [76, 8, 4]], [[72, 0, 12]], [[74, 0, 4], [77, 4, 4], [81, 8, 4]], [[79, 0, 8], [74, 8, 4]], [[72, 0, 12]], []] },
  // Tchaikovsky, 1876: the swans' own tune.
  lake: { steps: 16, bpm: 126, kit: 'rock', bars: [47, 47, 43, 47, 47, 47, 43, 47], third: [3, 3, 4, 3, 3, 3, 4, 3], bass: [0, _, 0, 0, _, 0, 7, _, 0, _, 0, 0, _, 0, 7, 5],
    tune: [...LAKE, [[71, 0, 10], [76, 10, 2], [74, 12, 2], [73, 14, 2]], ...LAKE, [[71, 0, 14]]] },
  // Bizet, 1875: the habanera, and nobody has skated a season without it since.
  habanera: { steps: 16, bpm: 118, kit: 'habanera', bars: [38, 38, 38, 38, 45, 45, 38, 38], third: [3, 3, 3, 3, 4, 4, 3, 3], bass: [0, _, _, 7, 3, _, 7, _, 0, _, _, 7, 3, _, 7, _],
    tune: [[[74, 0, 4], [73, 4, 4], [72, 8, 3], [72, 11, 1], [71, 12, 2], [70, 14, 2]], [[69, 0, 4], [69, 4, 3], [69, 7, 1], [68, 8, 4], [67, 12, 4]], [[65, 0, 3], [67, 3, 1], [65, 4, 2], [64, 6, 2], [65, 8, 3], [67, 11, 1], [65, 12, 2], [64, 14, 2]], [[62, 0, 12]], [[74, 0, 4], [73, 4, 4], [72, 8, 3], [72, 11, 1], [71, 12, 2], [70, 14, 2]], [[69, 0, 4], [69, 4, 3], [69, 7, 1], [68, 8, 4], [67, 12, 4]], [[64, 0, 3], [65, 3, 1], [64, 4, 2], [62, 6, 2], [64, 8, 4], [61, 12, 4]], [[62, 0, 12]]] },
  // Grieg, 1875: it was always about somebody being chased.
  mountain: { steps: 16, bpm: 146, kit: 'punk', bars: [47, 47, 47, 50, 47, 47, 47, 47], third: [3, 3, 3, 4, 3, 3, 3, 3], bass: [0, 0, 7, 0, 0, 0, 7, 0, 0, 0, 7, 0, 0, 7, 5, 3],
    tune: [eighths(71, 73, 74, 76, 78, 74, 78, _), eighths(77, 73, 77, _, 76, 72, 76, _), eighths(71, 73, 74, 76, 78, 74, 78, 83), eighths(81, 78, 74, 78, 81, _, _, _), eighths(71, 73, 74, 76, 78, 74, 78, _), eighths(77, 73, 77, _, 76, 72, 76, _), eighths(71, 73, 74, 76, 78, 74, 78, 83), eighths(83, _, 78, _, 71, _, _, _)] },
});
const KITS = {
  rock: { kick: '1000001010100000', snare: '0000100000001000', hat: '1010101010101010' },
  punk: { kick: '1001001010010010', snare: '0010001000100010', hat: '1111111111111111' },
  habanera: { kick: '1001001010010010', snare: '0000100000001000', hat: '1011101010111010' },
  waltz: { kick: '100000000000', snare: '000000000000', hat: '000010001000' },
};
/** What the band plays when something happens, in eighths: made up, all of them. */
export const RIFFS = Object.freeze({
  rally: [[62, 0], [66, 1], [69, 2], [74, 3], [73, 4], [74, 5]],
  win: [[67, 0], [67, 0.5], [72, 1], [76, 2], [74, 3], [76, 3.5], [79, 4], [84, 5.5]],
  lose: [[74, 0], [73, 1], [72, 2], [71, 3], [66, 4.5]],
  period: [[59, 0], [66, 0.5], [71, 1], [74, 1.5], [78, 2], [76, 2.5], [74, 3]],
});

export function createScore(ctx, out, noise) {
  const bus = ctx.createGain(), fuzz = ctx.createWaveShaper(), tone = ctx.createBiquadFilter(), fuzzOut = ctx.createGain(), hall = ctx.createDelay(1), wet = ctx.createGain(), back = ctx.createGain();
  bus.connect(out);
  fuzz.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 7)); fuzz.oversample = '2x';
  tone.type = 'lowpass'; tone.frequency.value = 2600; fuzzOut.gain.value = 0.16;
  fuzz.connect(tone).connect(fuzzOut).connect(bus);
  // (An empty arena answers back.)
  hall.delayTime.value = 0.19; wet.gain.value = 0.2; back.gain.value = 0.34;
  hall.connect(back).connect(hall); hall.connect(wet).connect(bus);
  let piece = null, at = 0, step = 0, bar = 0, heat = 0, timer = null;

  const env = (t, a, hold, r, g) => { const n = ctx.createGain(); n.gain.setValueAtTime(0.0001, t); n.gain.linearRampToValueAtTime(g, t + a); n.gain.setValueAtTime(g, t + hold); n.gain.exponentialRampToValueAtTime(0.0001, t + hold + r); return n; };
  /** A section of strings: six of them, none quite together, and all of them meaning it. `bright` for the tune. */
  function strings(note, t, length, gain, bright = false) {
    const n = env(t, bright ? 0.035 : 0.12, Math.max(0.05, length), bright ? 0.14 : 0.3, gain), f = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = bright ? 3600 : 1500; f.Q.value = 0.4;
    lfo.frequency.value = 5.6; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(bright ? 13 : 6, t + Math.min(0.5, length)); lfo.connect(depth); lfo.start(t); lfo.stop(t + length + 0.5);
    for (const [d, k] of bright ? [[-7, 1], [0, 1], [6, 1], [4, 0.5]] : [[-9, 1], [8, 1]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = NOTE(note) * k; o.detune.value = d; depth.connect(o.detune); a.gain.value = 0.3; o.connect(a).connect(f); o.start(t); o.stop(t + length + 0.5); }
    f.connect(n); n.connect(bus); n.connect(hall);
  }
  /** Plucked, all together. */
  function pluck(note, t, gain) { const n = env(t, 0.002, 0.02, 0.22, gain), f = ctx.createBiquadFilter(), o = ctx.createOscillator(); f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.2); o.type = 'triangle'; o.frequency.value = NOTE(note); o.connect(f).connect(n); n.connect(bus); n.connect(hall); o.start(t); o.stop(t + 0.4); }
  function guitar(root, t, length, gain) { const n = env(t, 0.003, length, 0.03, gain); for (const [k, d] of [[0, -5], [0, 6], [7, -3], [12, 4]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NOTE(root + k); o.detune.value = d; o.connect(n); o.start(t); o.stop(t + length + 0.05); } n.connect(fuzz); }
  function bass(note, t, length, gain) { const n = env(t, 0.004, length, 0.05, gain), f = ctx.createBiquadFilter(), o = ctx.createOscillator(); f.type = 'lowpass'; f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(240, t + length); o.type = 'sawtooth'; o.frequency.value = NOTE(note - 12); o.connect(f).connect(n).connect(bus); o.start(t); o.stop(t + length + 0.1); }
  function hiss(t, length, type, freq, gain) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), n = env(t, 0.001, 0.004, length, gain); s.buffer = noise; f.type = type; f.frequency.value = freq; s.connect(f).connect(n).connect(bus); s.start(t, Math.random()); s.stop(t + length + 0.05); return n; }
  const kick = (t, g) => { const o = ctx.createOscillator(), n = env(t, 0.001, 0.02, 0.2, g); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); o.connect(n).connect(bus); o.start(t); o.stop(t + 0.3); };
  const snare = (t, g) => { hiss(t, 0.16, 'highpass', 1500, g).connect(hall); const o = ctx.createOscillator(), n = env(t, 0.001, 0.02, 0.09, g * 0.7); o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08); o.connect(n).connect(bus); o.start(t); o.stop(t + 0.2); };

  function beat(p, i, t, len) {
    const b = bar % p.bars.length, root = p.bars[b], kit = KITS[p.kit], menu = p.steps === 12, chord = [0, p.third[b], 7], fill = b === 7 && i > 11, again = Math.floor(bar / p.bars.length) % 2;
    // The tune, whatever else is going on; up an octave the second time round, if they are worked up enough.
    for (const [n, at, long] of p.tune[b]) if (at === i) { strings(n - (menu ? 0 : 12) + (again && heat > 0.55 ? 12 : 0), t, long * len * 0.94, menu ? 0.1 : 0.13, true); if (heat > 0.75) guitar(n - 24, t, long * len * 0.8, 0.1); }
    if (menu) {
      if (i === 0) pluck(root - (bar % 2 ? 5 : 0), t, 0.3); else if (i === 4 || i === 8) for (const k of chord) pluck(root + 12 + k, t, 0.1);
      if (i === 0) for (const k of chord) strings(root + 12 + k, t, len * 11, 0.028);
      if (kit.hat[i] === '1') hiss(t, 0.05, 'highpass', 8200, 0.02);
      return;
    }
    if (i === 0) for (const k of chord) strings(root + 12 + k, t, len * 15, 0.03);
    if (heat > 0.18 && kit.kick[i] === '1') kick(t, 0.6);
    if (heat > 0.18 && (kit.snare[i] === '1' || (fill && heat > 0.3))) snare(t, 0.28 * (fill ? 0.6 + i * 0.03 : 1));
    if (heat > 0.18 && kit.hat[i] === '1') hiss(t, 0.035, 'highpass', 7500, i % 4 ? 0.04 : 0.07);
    if (i === 0 && b % 4 === 0 && heat > 0.18) hiss(t, 1.1, 'highpass', 5200, 0.12);
    const n = p.bass[i];
    if (n === null) return;
    if (heat > 0.12) bass(root + n, t, len * 0.9, 0.3);
    if (heat > 0.32) guitar(root + n, t, len * (p.bass[(i + 1) % 16] === null ? 1.8 : 0.72), 0.17);
  }
  function ahead() {
    const p = piece;
    if (!p) return;
    // (A tab that was away picks up from now, not from where it left off.)
    if (at < ctx.currentTime - 0.2) at = ctx.currentTime + 0.05;
    while (at < ctx.currentTime + 0.22) { const len = 60 / p.bpm / 4; beat(p, step, at, len); at += len; if (++step === p.steps) { step = 0; bar++; } }
  }
  return {
    get playing() { return piece; },
    start(id) { piece = PIECES[id]; step = 0; bar = 0; at = ctx.currentTime + 0.08; bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(1, ctx.currentTime, 0.03); timer ??= setInterval(ahead, 60); },
    stop(fade = 0.25) { piece = null; bus.gain.setTargetAtTime(0.0001, ctx.currentTime, fade / 3); clearInterval(timer); timer = null; },
    heat(v) { heat = v; },
    /** The brass, for a moment of its own. */
    riff(id, delay = 0) { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(1, ctx.currentTime, 0.02); const L = 0.17, t = ctx.currentTime + 0.05 + delay; for (const [n, k] of RIFFS[id]) { strings(n, t + k * L, L * 0.9, 0.2, true); strings(n - 12, t + k * L, L * 0.9, 0.12, true); } },
  };
}
