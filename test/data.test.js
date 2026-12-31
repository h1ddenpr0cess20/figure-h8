import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MARK_COLORS, MARK_LIMITS, MARKS } from 'madness-engine/people/hero/marks';
import { HERO_BEARDS } from 'madness-engine/people/hero/beard';
import { BODY_ART } from 'madness-engine/people/hero/creator';
import { FIGURE_SKATER_COLORS, FIGURE_SKATER_GEAR } from 'madness-engine/people/figure-skater';
import { FIGURE_PLAYS } from 'madness-engine/people/figure/plays';
import { CAST, castById, isUnlocked, words } from '../src/cast.js';
import { createFighter } from '../src/fighter.js';
import { JUDGES, mark } from '../src/judges.js';
import { FINISHERS, MOVES, TRICKS, finisherById } from '../src/moves.js';
import { RINK, boardsAt, hold } from '../src/plan.js';
import { buy, checkSave, freshSave } from '../src/save.js';

test('everyone in the cast is whole', () => {
  assert.equal(new Set(CAST.map((c) => c.id)).size, CAST.length);
  for (const c of CAST) {
    assert.ok(c.name && c.short && c.title && c.from && c.blurb, c.id);
    assert.match(c.hue, /^#[0-9a-f]{6}$/, `${c.id}: a color of her own`);
    for (const k of ['health', 'speed', 'power', 'chin', 'lungs', 'weight']) assert.ok(c[k] > 0, `${c.id} ${k}`);
    for (const k of ['ender', 'stand', 'fast', 'number']) assert.ok(MOVES[c.kit[k]], `${c.id}: her ${k}, ${c.kit[k]}`);
    for (const k of [...c.kit.jump, ...c.kit.spin]) assert.ok(TRICKS[k], `${c.id}: ${k}`);
    assert.ok(c.kit.called && words(c).them, c.id);
    for (const [k, v] of Object.entries(c.design.gear)) assert.ok(FIGURE_SKATER_GEAR[k]?.includes(v), `${c.id}: ${k} ${v}`);
    assert.ok(existsSync(new URL(`../public/portraits/${c.id}.webp`, import.meta.url)), `${c.id} has a portrait`);
  }
  assert.equal(castById('nobody'), CAST[0]);
  assert.ok(CAST.filter((c) => isUnlocked(c, 0)).length >= 7, 'enough of them for a first Grand Prix');
  assert.equal(CAST.filter((c) => c.boss).length, 1);
  assert.ok(CAST.filter((c) => c.design.figure === 'female').length > CAST.length * 0.7, 'mostly women');
});

test('every move, trick and finisher is one the engine can pose', () => {
  for (const [id, m] of [...Object.entries(MOVES), ...Object.entries(TRICKS)]) assert.ok(FIGURE_PLAYS[m.play], `${id}: ${m.play}`);
  assert.equal(new Set(FINISHERS.map((f) => f.id)).size, FINISHERS.length);
  for (const f of FINISHERS) assert.equal(finisherById(f.id), f);
  assert.ok(FINISHERS.some((f) => !f.cost && !f.mercy), 'one to start with');
});

test('nobody leaves the rink', () => {
  assert.ok(boardsAt(0, 0).depth > 5);
  for (let i = 0; i < 400; i++) {
    const a = i * 2.4, r = (i % 40) * 1.4, p = hold(r * Math.cos(a), r * Math.sin(a), 0.42), b = boardsAt(p.x, p.z);
    assert.ok(b.depth > 0.41, `in off the boards at ${p.x}, ${p.z}`);
    assert.ok(Math.abs(Math.hypot(b.nx, b.nz) - 1) < 1e-6);
  }
  assert.ok(hold(RINK.length, 0, 0.42).hit);
});

test('five judges, five cards, and none of them over six', () => {
  assert.equal(JUDGES.length, 5);
  for (const c of CAST) {
    const f = createFighter(c), foe = createFighter(CAST[0]);
    for (const style of [0, 30, 400]) { f.style = style; const m = mark(f, foe, Math.random); assert.equal(m.cards.length, 5); for (const k of m.cards) for (const v of [k.technical, k.artistic]) assert.ok(v >= 0 && v <= 6, `${c.id}: ${v}`); assert.ok(m.total <= 60); }
  }
  const plain = createFighter(CAST[0]), fancy = createFighter(CAST[0]), foe = createFighter(CAST[1]);
  fancy.style = 60;
  assert.ok(mark(fancy, foe, () => 0.5).artistic > mark(plain, foe, () => 0.5).artistic, 'they came to see a jump');
});

test('a save survives anything', () => {
  for (const bad of [null, 5, 'x', [], { roses: 'lots', finishers: 7, settings: { time: 13, music: 9, rounds: 99, difficulty: 'toString' } }]) {
    const s = checkSave(bad);
    assert.ok(s.roses >= 0 && s.finishers.includes('toepick') && [30, 60, 90, 0].includes(s.settings.time) && s.settings.music <= 1 && s.settings.rounds <= 3 && s.settings.difficulty === 'senior');
  }
  const s = { ...freshSave(), roses: 123, titles: 2, champions: ['valcour', 'nobody'] };
  assert.deepEqual(checkSave(JSON.parse(JSON.stringify(s))).champions, ['valcour']);
  assert.equal(checkSave(s).roses, 123);
});

test('finishers are paid for in roses', () => {
  const s = freshSave(), f = finisherById('spincycle');
  assert.ok(!buy(s, f));
  s.roses = f.cost + 1;
  assert.ok(buy(s, f));
  assert.equal(s.roses, 1);
  assert.ok(s.finishers.includes('spincycle'));
  s.roses = 999;
  buy(s, f);
  assert.equal(s.roses, 999, 'and only once');
});

test('the creator accepts the colors, marks, and jewelry of every skater', () => {
  for (const { id, design } of CAST) {
    for (const [k, v] of Object.entries(design.colors)) {
      assert.ok(['Skin', 'Hair'].includes(k) || k in MARK_COLORS || k in FIGURE_SKATER_COLORS, `${id}: the color of ${k}`);
      assert.match(v, /^#[0-9a-f]{6}$/i);
    }
    if (design.beard) assert.ok(HERO_BEARDS.includes(design.beard), id);
    for (const [k, options] of Object.entries(MARKS)) if (design[k]) assert.ok(options.includes(design[k]), id);
    for (const [k, [lo, hi]] of Object.entries(MARK_LIMITS)) {
      const v = design.features[k];
      if (v != null) assert.ok(v >= lo && v <= hi, `${id}: ${k}`);
    }
    for (const [kind, [, validate]] of Object.entries(BODY_ART)) {
      for (const [spot, v] of Object.entries(design[kind] ?? {})) assert.doesNotThrow(() => validate(spot, v), id);
    }
  }
});

test('the new skaters can start immediately and resume from a save', () => {
  for (const id of ['baptiste', 'kerr', 'vega']) {
    const c = castById(id);
    assert.equal(c.id, id);
    assert.ok(isUnlocked(c, 0));
    const s = checkSave({ ...freshSave(), fighter: id, champions: [id] });
    assert.equal(s.fighter, id);
    assert.deepEqual(s.champions, [id]);
  }
});

test('the cast wears a spread of haircuts, with no one style crowding the rest', () => {
  const counts = {};
  for (const { design } of CAST) counts[design.hairStyle] = (counts[design.hairStyle] ?? 0) + 1;
  assert.ok(Object.keys(counts).length >= 12, JSON.stringify(counts));
  for (const [style, n] of Object.entries(counts)) assert.ok(n <= 2, `${style} is worn ${n} times`);
  for (const style of ['curls', 'mohawk']) assert.ok((counts[style] ?? 0) <= 1, `${style} is worn ${counts[style]} times`);
});
