import test from 'node:test';
import assert from 'node:assert/strict';
import { carry, clasp, girthOf, part, settle, through, tidy } from '../src/apart.js';

/** A skater of nothing but bones, arms down, `z` out in front of where she stands. */
const PIVOTS = {
  hips: [0, 0.95, 0], spine: [0, 1.1, 0], chest: [0, 1.25, 0], neck: [0, 1.5, 0], head: [0, 1.58, 0], eyeL: [0.03, 1.68, 0.08],
  ...Object.fromEntries([['L', 1], ['R', -1]].flatMap(([S, m]) => [
    [`arm${S}`, [m * 0.2, 1.43, 0]], [`fore${S}`, [m * 0.3, 1.18, 0]], [`hand${S}`, [m * 0.36, 0.95, 0]], [`middle1${S}`, [m * 0.38, 0.86, 0]],
    [`thigh${S}`, [m * 0.1, 0.92, 0]], [`shin${S}`, [m * 0.12, 0.52, 0]], [`foot${S}`, [m * 0.13, 0.12, 0]],
  ])),
};
const FROM = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', eyeL: 'head', ...Object.fromEntries(['L', 'R'].flatMap((S) => [[`arm${S}`, 'chest'], [`fore${S}`, `arm${S}`], [`hand${S}`, `fore${S}`], [`middle1${S}`, `hand${S}`], [`thigh${S}`, 'hips'], [`shin${S}`, `thigh${S}`], [`foot${S}`, `shin${S}`]])) };
function bones() {
  const names = Object.keys(PIVOTS), index = new Map(names.map((n, i) => [n, i])), matrices = new Float32Array(names.length * 12);
  names.forEach((_, i) => matrices.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], i * 12));
  return { names, index, matrices, pivots: names.map((n) => PIVOTS[n]), parents: names.map((n) => (FROM[n] ? index.get(FROM[n]) : -1)) };
}
const GIRTH = {
  trunk: ['hips', 'spine', 'chest'].map((bone, i) => ({ bone, at: [0, [0.98, 1.15, 1.35][i], 0], half: 0.08, r: 0.14 })),
  blades: { L: [[0.13, 0, -0.1], [0.13, 0, 0.15]], R: [[-0.13, 0, -0.1], [-0.13, 0, 0.15]] },
  head: 0.118, arm: 0.07, fore: 0.055, wrist: 0.036, fist: 0.05, thigh: 0.1, shin: 0.07,
};
const joint = (s, n) => through(s.matrices, s.index.get(n), PIVOTS[n]);
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Two of them face to face, `gap` between: a point of either's space in the other's. */
const facing = (gap) => (p) => [-p[0], p[1], gap - p[2]];
const pair = (gap) => { const T = facing(gap), a = { skeleton: bones(), girth: GIRTH, T }, b = { skeleton: bones(), girth: GIRTH, T }; return [a, b, T]; };

test('two who are clear of each other are left as they stood', () => {
  const [a, b] = pair(1.4), was = a.skeleton.matrices.slice();
  part(a, b);
  a.skeleton.matrices.forEach((v, i) => assert.ok(Math.abs(v - was[i]) < 1e-6));
});

test('two who are in each other come apart, and no bone of theirs is any longer', () => {
  // (Bent at the waist, the both of them, till their heads are one.)
  const [a, b, T] = pair(0.48), heads = () => apart(joint(a.skeleton, 'head'), T(joint(b.skeleton, 'head')));
  for (const f of [a, b]) settle(f.skeleton, GIRTH, { bend: [0.45, 0] });
  const was = heads();
  assert.ok(was < 0.12, `they met: ${was}`);
  part(a, b);
  assert.ok(heads() > 0.21, `${was} to ${heads()}`);
  for (const f of [a, b]) for (const [n, from] of Object.entries(FROM)) assert.ok(Math.abs(apart(joint(f.skeleton, n), joint(f.skeleton, from)) - apart(PIVOTS[n], PIVOTS[from])) < 1e-4, n);
  assert.ok([...a.skeleton.matrices, ...b.skeleton.matrices].every(Number.isFinite));
});

test('a hand through her own chest is brought out of it', () => {
  const s = bones();
  // (Her right forearm swung across, elbow and all, into the middle of her.)
  for (const n of ['armR', 'foreR', 'handR', 'middle1R']) { s.matrices[s.index.get(n) * 12 + 3] = 0.3; s.matrices[s.index.get(n) * 12 + 7] = 0.25; }
  const deep = () => Math.hypot(joint(s, 'middle1R')[0], joint(s, 'middle1R')[2]), was = deep();
  tidy(s, GIRTH);
  assert.ok(deep() > was, `${was} to ${deep()}`);
});

test('a skate is not under the ice', () => {
  const s = bones();
  for (let i = 7; i < s.matrices.length; i += 12) s.matrices[i] -= 0.1;
  settle(s, GIRTH, { up: [0, 1, 0, 0] });
  for (const S of ['L', 'R']) for (const p of GIRTH.blades[S]) assert.ok(through(s.matrices, s.index.get(`foot${S}`), p)[1] > -0.005);
});

test('how big around she is, from what she has on', () => {
  const s = bones(), clothes = [], steel = [];
  for (let y = 0.9; y < 1.45; y += 0.02) for (let k = 0; k < 24; k++) clothes.push(Math.sin(k / 24 * 2 * Math.PI) * 0.17, y, Math.cos(k / 24 * 2 * Math.PI) * 0.13);
  for (const m of [-1, 1]) for (let z = -0.1; z < 0.16; z += 0.02) steel.push(m * 0.13, 0, z);
  const g = girthOf(s, new Float32Array(clothes), new Float32Array(steel));
  for (const r of g.trunk) assert.ok(r.r > 0.1 && r.r < 0.16, `${r.bone}: ${r.r}`);
  assert.ok(Math.abs(g.blades.L[0][0] - 0.13) < 1e-6 && Math.abs(g.blades.R[0][0] + 0.13) < 1e-6);
});

test('in a death spiral each has the other by the hand, and nobody’s arm is any longer', () => {
  const [a, b, T] = pair(0.9), palm = (s) => { const [h, m] = [joint(s, 'handR'), joint(s, 'middle1R')]; return h.map((v, i) => v + (m[i] - v) * 0.6); }, gap = () => apart(palm(a.skeleton), T(palm(b.skeleton)));
  const was = gap();
  clasp(a, b, 0);
  assert.ok(Math.abs(gap() - was) < 1e-6, 'none of it is none of it');
  clasp(a, b, 1);
  assert.ok(gap() < 0.03, `${was} to ${gap()}`);
  for (const f of [a, b]) for (const [n, from] of Object.entries(FROM)) assert.ok(Math.abs(apart(joint(f.skeleton, n), joint(f.skeleton, from)) - apart(PIVOTS[n], PIVOTS[from])) < 1e-4, n);
});

test('a baton is held out of her own face, and left alone when it is clear', () => {
  const s = bones(), at = [-0.25, 1.35, 0.25], ends = [-0.06, 0.546], into = [0.55, 0.55, -0.35], l = Math.hypot(...into), dir = into.map((v) => v / l), head = [0, 1.68, 0];
  const near = (d) => Math.min(...Array.from({ length: 60 }, (_, i) => apart(at.map((v, c) => v + d[c] * (ends[0] + (ends[1] - ends[0]) * i / 59)), head)));
  assert.ok(near(dir) < 0.1, `it was in it: ${near(dir)}`);
  const { dir: now, turn } = carry(s, GIRTH, 'R', at, dir, ends);
  assert.ok(near(now) > 0.118, `${near(dir)} to ${near(now)}`);
  assert.ok(Math.abs(Math.hypot(...now) - 1) < 1e-6);
  // From where it was left, it stays there.
  assert.ok(apart(carry(s, GIRTH, 'R', at, dir, ends, turn).dir, now) < 1e-6);
  const clear = carry(s, GIRTH, 'R', at, [-1, 0, 0], ends);
  assert.deepEqual([clear.dir, clear.turn], [[-1, 0, 0], [0, 0, 0]]);
});
