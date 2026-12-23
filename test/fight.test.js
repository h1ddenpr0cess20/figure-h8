import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrain } from '../src/ai.js';
import { CAST, castById } from '../src/cast.js';
import { NONE, createFighter } from '../src/fighter.js';
import { createMatch } from '../src/match.js';
import { FINISHERS, MOVES } from '../src/moves.js';
import { boardsAt } from '../src/plan.js';
import { DIFFICULTIES } from '../src/save.js';

const DT = 1 / 60;
/** The same dice every time. */
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** Two of them squared up at center ice, the period under way. */
function squareUp(options = {}, a = 'kowalczyk', b = 'belladonskaya', gap = 1) {
  const events = [], A = createFighter(castById(a)), B = createFighter(castById(b)), m = createMatch([A, B], { cpu: [false, false], random: dice(5), emit: (name, d) => events.push([name, d]), ...options });
  m.start();
  const run = (s, one = NONE, two = NONE) => { for (let t = 0; t < s; t += DT) m.update(DT, [typeof one === 'function' ? one(t) : one, typeof two === 'function' ? two(t) : two]); };
  for (let i = 0; i < 1200 && m.phase !== 'fight'; i++) m.update(DT, [NONE, NONE]);
  assert.equal(m.phase, 'fight');
  A.x = -gap / 2; B.x = gap / 2; A.z = B.z = 0; A.yaw = Math.PI / 2; B.yaw = -Math.PI / 2; A.vx = A.vz = B.vx = B.vz = 0;
  events.length = 0;
  return { A, B, m, run, events, saw: (n) => events.some(([e]) => e === n) };
}
const press = (what, at = 0) => (t) => ({ ...NONE, [what]: t >= at && t < at + DT * 1.5 });

test('a slap lands, hurts, and costs wind', () => {
  const { A, B, run, saw } = squareUp();
  run(0.8, press('light'));
  assert.ok(saw('hit'));
  assert.ok(B.health < B.maxHealth && A.wind < 100 && A.health === A.maxHealth);
});

test('a spinning blade kick hurts more than a slap', () => {
  const slap = squareUp(), kick = squareUp();
  slap.run(1.3, press('light')); kick.run(1.3, press('heavy'));
  assert.equal(kick.events.find(([e]) => e === 'hit')[1].move, MOVES.bladekick);
  assert.ok(kick.B.maxHealth - kick.B.health > 1.8 * (slap.B.maxHealth - slap.B.health));
});

test('the way she is pushed is the kick she throws', () => {
  for (const [mx, mz, id] of [[1, 0, 'splitkick'], [-1, 0, 'sweep'], [0, 1, 'illusion'], [0, 0, 'bladekick']]) {
    const s = squareUp({}, 'kowalczyk', 'belladonskaya', 1.2);
    s.run(0.1, (t) => ({ ...NONE, mx, mz, heavy: t < DT * 1.5 }));
    assert.equal(s.A.move?.def, MOVES[id], id);
  }
});

test('a guard stops most of it, and a hand on her wrist goes through one', () => {
  const guard = { ...NONE, block: true }, s = squareUp();
  s.run(0.5, NONE, guard);
  s.run(0.8, press('light'), guard);
  assert.ok(s.saw('block') && !s.saw('hit'));
  s.run(0.9, press('kick'), guard);
  assert.ok(s.saw('wrist') && s.m.spiral);
  s.run(2.5);
  assert.ok(s.saw('thrown') && !s.m.spiral && s.B.health < s.B.maxHealth - 5, 'round and round, and let go');
});

test('quick enough, she has her hand back', () => {
  let broke = false;
  for (let at = 0.2; at < 0.8 && !broke; at += 0.05) { const s = squareUp(); s.run(1.2, press('kick'), press('dodge', at)); broke = s.saw('broke') && !s.saw('thrown'); }
  assert.ok(broke);
});

test('up just in time, it is slipped', () => {
  let slipped = false;
  for (let at = 0; at < 0.5 && !slipped; at += DT) { const s = squareUp(); s.run(1, press('light'), (t) => ({ ...NONE, block: t >= at })); slipped = s.saw('slip'); }
  assert.ok(slipped);
});

test('at speed, the big one is her own', () => {
  const s = squareUp({}, 'kowalczyk', 'belladonskaya', 5);
  s.run(0.8, (t) => ({ ...NONE, mx: 1, heavy: t > 0.7 }));
  assert.equal(s.A.move?.def, MOVES.axelkick);
});

test('a jump and a spin are worth something to the judges, and less of it the second time', () => {
  const s = squareUp({ time: 0 }, 'kowalczyk', 'belladonskaya', 9), worth = () => s.events.filter(([e]) => e === 'trick').map(([, d]) => d.worth);
  // (She has two spins, and does the one they have not seen.)
  for (let n = 0; n < 3; n++) s.run(4, press('taunt'));
  const [first, second, third] = worth();
  assert.ok(first > 0 && second > 0 && s.A.style > 0);
  assert.ok(third < first * 0.75, `${first}, and then ${third}`);
});

test('her lace heals her some, once a period, if anyone believes it', () => {
  const s = squareUp({ time: 0 }, 'kowalczyk', 'belladonskaya', 9);
  s.A.health = s.A.maxHealth * 0.3;
  s.run(3.5, press('taunt'));
  assert.ok(s.saw('laced'));
  const now = s.A.health;
  assert.ok(now > s.A.maxHealth * 0.4);
  s.A.health = s.A.maxHealth * 0.3;
  s.run(3.5, press('taunt'));
  assert.equal(s.events.filter(([e]) => e === 'laced').length, 1);
});

test('when the music stops, the judges have it', () => {
  const s = squareUp({ rounds: 1, time: 3 });
  s.B.health *= 0.4;
  s.run(8);
  const [, d] = s.events.find(([e]) => e === 'time');
  assert.equal(d.marks.length, 2);
  assert.equal(d.winner, 0);
  assert.equal(s.m.winner, 0);
  assert.equal(s.B.state, 'out', 'and she takes it as well as can be expected');
});

test('no time, no change', () => {
  const s = squareUp(), was = [s.A.x, s.B.x, s.m.clock];
  s.m.update(0, [NONE, NONE]);
  assert.deepEqual([s.A.x, s.B.x, s.m.clock], was);
});

test('every finisher runs to its end', () => {
  for (const f of FINISHERS) {
    const s = squareUp({ rounds: 1, finishers: [f.id, f.id] });
    s.B.health = 0.5;
    for (let i = 0; i < 60 * 40 && s.m.phase !== 'done'; i++) s.m.update(DT, [{ ...NONE, light: s.m.phase === 'fight' && i % 30 === 0, heavy: s.m.phase === 'finish' && !f.mercy, kick: s.m.phase === 'finish' && Boolean(f.mercy) }, NONE]);
    assert.equal(s.m.phase, 'done', f.id);
    assert.equal(s.m.winner, 0, f.id);
    assert.ok(Number.isFinite(s.B.x) && boardsAt(s.B.x, s.B.z).depth > 0, f.id);
  }
});

test('in the warm-up there is no ceremony', () => {
  const s = squareUp({ rounds: 1, time: 0, finale: false });
  s.B.health = 0.5;
  for (let i = 0; i < 60 * 20 && s.m.phase !== 'done'; i++) s.m.update(DT, [{ ...NONE, light: i % 30 === 0 }, NONE]);
  assert.equal(s.m.phase, 'done');
  assert.ok(!s.saw('finish') && s.saw('done'));
});

for (const [level, how] of Object.entries(DIFFICULTIES)) test(`the computer fights itself to an end: ${level}`, () => {
  const random = dice(77);
  for (let n = 0; n < 24; n++) {
    const A = createFighter(CAST[n % CAST.length]), B = createFighter(CAST[(n * 5 + 1) % CAST.length]), m = createMatch([A, B], { cpu: [true, true], random }), one = createBrain(A, how, random), two = createBrain(B, how, random);
    m.start();
    let t = 0;
    for (; m.phase !== 'done' && t < 400; t += DT) {
      m.update(DT, [one(DT, B, m), two(DT, A, m)]);
      for (const f of [A, B]) assert.ok(Number.isFinite(f.x + f.z + f.yaw + f.health) && boardsAt(f.x, f.z).depth > 0.2, `${f.def.id} is on the ice`);
    }
    assert.equal(m.phase, 'done', `${A.def.id} and ${B.def.id}`);
    assert.ok(m.wins[m.winner] === 2);
  }
});
