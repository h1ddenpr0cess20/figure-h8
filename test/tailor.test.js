import test from 'node:test';
import assert from 'node:assert/strict';
import * as GFX from 'madness-engine/gfx';
import { createFigureSkater } from 'madness-engine/people/figure-skater';
import { CAST } from '../src/cast.js';
import { tailor } from '../src/tailor.js';

/** One of the cast, dressed: `pose` her, and `on` is what she has on by name, as it then is. */
async function dressed(id) {
  const player = await createFigureSkater(GFX, CAST.find((c) => c.id === id).design), pieces = [];
  player.pose({ clip: 'idle', t: 0, settle(k) { for (let i = 0; i < k.matrices.length; i++) k.matrices[i] = i % 12 % 5 ? 0 : 1; } });
  player.group.traverse((o) => { if (o.isMesh && o.visible) pieces.push({ name: o.name, position: o.geometry.getAttribute('position').array, normal: o.geometry.getAttribute('normal').array, index: o.geometry.index?.array ?? [] }); });
  return { pose: (clip, t) => player.pose({ clip, t }), fit: tailor(pieces), on: Object.fromEntries(pieces.map((p) => [p.name, p])) };
}
/** What share of `skirt`'s points are inside of the nearest thing under it. */
function inside(skirt, under) {
  const P = skirt.position;
  let n = 0;
  for (let i = 0; i < P.length; i += 3) {
    let least = Infinity, out = 0;
    for (const { position: A, normal: N } of under) for (let j = 0; j < A.length; j += 3) { const x = P[i] - A[j], y = P[i + 1] - A[j + 1], z = P[i + 2] - A[j + 2], d = x * x + y * y + z * z; if (d < least) { least = d; out = x * N[j] + y * N[j + 1] + z * N[j + 2]; } }
    if (out < -5e-4) n++;
  }
  return n / (P.length / 3);
}
/** The longest edge of any crystal. */
const longest = ({ position: P, index }) => { let l = 0; for (let t = 0; t < index.length; t += 3) l = Math.max(l, Math.hypot(...[0, 1, 2].map((c) => P[3 * index[t] + c] - P[3 * index[t + 1] + c]))); return l; };

test('a skirt is over her legs and not in them, whatever she does with them', async () => {
  const { pose, fit, on } = await dressed('santacruz');
  for (const [clip, t] of [['ready', 0], ['highkick', 0.44], ['sweep', 0.46], ['illusion', 0.54]]) {
    pose(clip, t);
    const was = inside(on.skirt, [on.costume, on.tights]);
    fit();
    const now = inside(on.skirt, [on.costume, on.tights]);
    assert.ok(was > 0.02 && now < 0.01, `${clip}: ${was} to ${now}`);
    for (const name of ['skirt', 'skirt lining', 'skirt hem', 'crystals']) for (const k of ['position', 'normal']) assert.ok(on[name][k].every(Number.isFinite), name);
  }
});

test('a crystal is a crystal, with his arms up or down', async () => {
  const { pose, fit, on } = await dressed('fontaine');
  pose('win', 0.1);
  assert.ok(longest(on.crystals) > 0.03);
  fit();
  assert.ok(longest(on.crystals) < 0.008, `${longest(on.crystals)}`);
});
