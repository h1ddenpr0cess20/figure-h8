/**
 * What can be thrown, skated and finished with: each on one of the engine's figure skating plays, which says how long it
 * takes, when it lands and from how far (people/figure/plays.js there). Damage is out of a hundred; `legs` is what it takes
 * out from under her, `wind` what it costs, `heat` what the crowd thinks of it.
 */
import { FIGURE_PLAYS } from 'madness-engine/people/figure/plays';

/**
 * `high`: over the head of anyone down in a sweep. `low`: under anyone in the air. `over`: comes down on a guard as if it
 * were not there. `ducks` and `air`: from when to when, as shares of it, she is under the high ones or over the low ones.
 */
const move = (play, o) => {
  const p = FIGURE_PLAYS[play];
  return Object.freeze({ play, seconds: p.seconds, hits: Object.freeze(p.hits ? [...p.hits] : [p.contact]), contact: p.hits?.[0] ?? p.contact, reach: p.reach, blade: p.strike === 'blade' || p.strike === 'pick', pace: 1, damage: 5, legs: 8, wind: 6, heat: 4, lunge: 0.5, ...o });
};
export const MOVES = Object.freeze({
  slap: move('slap', { name: 'Slap', pace: 1.15, damage: 4, legs: 6, wind: 5, lunge: 0.55 }),
  backhand: move('backhand', { name: 'Backhand', pace: 1.15, damage: 4.5, legs: 7, wind: 5, lunge: 0.5 }),
  // The third in a row, if the first two landed: each skater has one of these.
  pick: move('pick', { name: 'Toe Pick', pace: 1.05, damage: 7.5, legs: 16, wind: 7, heat: 6, lunge: 0.5 }),
  highkick: move('highkick', { name: 'Kickline', pace: 1.2, damage: 8, legs: 14, wind: 7, heat: 6, lunge: 0.5, high: true }),
  headbutt: move('headbutt', { name: 'Layback Headbutt', pace: 1.4, damage: 9, legs: 12, wind: 8, heat: 7, lunge: 0.6 }),
  // The big ones: which it is depends on the way she is told to go.
  bladekick: move('bladekick', { name: 'Spinning Blade Kick', pace: 1.02, damage: 13, legs: 34, wind: 14, heat: 12, heavy: true, lunge: 0.85, high: true }),
  splitkick: move('splitkick', { name: 'Split-Jump Kick', pace: 1.12, damage: 12, legs: 30, wind: 15, heat: 12, heavy: true, lunge: 1.7, air: [0.26, 0.66] }),
  sweep: move('sweep', { name: 'Sit-Spin Sweep', pace: 1.08, damage: 8, legs: 105, wind: 15, heat: 11, heavy: true, lunge: 0.6, low: true, ducks: [0.16, 0.8] }),
  illusion: move('illusion', { name: 'Illusion Kick', pace: 1.12, damage: 11, legs: 26, wind: 14, heat: 11, heavy: true, lunge: 0.6, over: true, ducks: [0.14, 0.34] }),
  whack: move('whack', { name: 'The Knee', pace: 0.95, damage: 12, legs: 60, wind: 14, heat: 5, heavy: true, lunge: 0.8, low: true }),
  // At speed.
  axelkick: move('axelkick', { name: 'Triple Axe Kick', pace: 1.08, damage: 14, legs: 60, wind: 16, heat: 15, heavy: true, fast: true, over: true, air: [0.24, 0.62], lunge: 2 }),
  butterflykick: move('butterflykick', { name: 'Butterfly Blades', pace: 1.1, damage: 8, legs: 40, wind: 17, heat: 15, heavy: true, fast: true, air: [0.22, 0.62], lunge: 2, high: true }),
  snowplow: move('snowplow', { name: 'Snowplow', pace: 1, damage: 5, legs: 20, wind: 10, heat: 12, heavy: true, fast: true, snow: true, lunge: 2 }),
  // Hand in hand.
  grab: move('grab', { name: 'Grab', pace: 1.15, damage: 0, legs: 0, wind: 6, heat: 2, grabs: true, lunge: 0.75 }),
  // The big number, once the crowd is on its feet. Nothing stops one of these.
  camelstorm: move('camelstorm', { name: 'Camel Storm', pace: 1.05, damage: 7, legs: 26, wind: 0, heat: 0, lunge: 2.4, sure: true, high: true }),
  twizzle: move('twizzle', { name: 'Twizzle Buzzsaw', pace: 1.05, damage: 6.8, legs: 26, wind: 0, heat: 0, lunge: 2.4, sure: true }),
  guillotine: move('guillotine', { name: 'The Guillotine', pace: 1.05, damage: 26, legs: 120, wind: 0, heat: 0, heavy: true, lunge: 2.4, sure: true, over: true }),
});

/** Round by the wrist, an inch off the ice, and let go: how long it lasts, when she lets go, and how far apart they are in it. */
export const DEATH_SPIRAL = Object.freeze({ name: 'Death Spiral', seconds: FIGURE_PLAYS.deathspiral.seconds, contact: FIGURE_PLAYS.deathspiral.contact, damage: 14, wind: 12, heat: 14, breakIn: 0.3 });

/** What the judges came for. `marks` is what it adds to artistic impression; `air`, when nothing low can touch her. */
const trick = (play, name, marks, o = {}) => Object.freeze({ play, name, marks, seconds: FIGURE_PLAYS[play].seconds, pace: 1, ...o });
export const TRICKS = Object.freeze({
  waltz: trick('waltz', 'Waltz Jump', 6, { jump: true, air: [0.28, 0.64] }),
  splitjump: trick('splitjump', 'Split Jump', 8, { jump: true, air: [0.3, 0.66] }),
  butterfly: trick('butterfly', 'Butterfly', 10, { jump: true, air: [0.26, 0.7] }),
  lutz: trick('lutz', 'Triple Lutz', 13, { jump: true, air: [0.26, 0.64] }),
  axel: trick('axel', 'Triple Axel', 16, { jump: true, air: [0.26, 0.64] }),
  eagle: trick('eagle', 'Spread Eagle', 8, { pace: 1.25 }),
  spiral: trick('spiral', 'Spiral', 9, { pace: 1.35 }),
  scratch: trick('scratch', 'Scratch Spin', 10, { pace: 1.45 }),
  sitspin: trick('sitspin', 'Sit Spin', 11, { pace: 1.45, ducks: [0.2, 0.85] }),
  camel: trick('camel', 'Camel Spin', 11, { pace: 1.45 }),
  layback: trick('layback', 'Layback Spin', 13, { pace: 1.45 }),
  biellmann: trick('biellmann', 'Biellmann Spin', 16, { pace: 1.4 }),
});

/** How the last one is ended: what is thrown, one after another, and how. `cost` in roses. */
const blow = (play, o = {}) => ({ play, pace: 1, ...o });
export const FINISHERS = Object.freeze([
  { id: 'toepick', name: 'Toe Pick', cost: 0, blurb: 'Everybody forgets it is there. Once.', blows: [blow('pick', { pace: 0.8, last: true })] },
  { id: 'silver', name: 'Take the Silver', cost: 0, mercy: true, blurb: 'Let her have second place. Wave. She will think about it for the rest of her life.', blows: [] },
  { id: 'slaps', name: 'Slap Heard Round the Rink', cost: 60, blurb: 'It is five slaps. The last one is the one they heard.', blows: [blow('slap', { pace: 1.3 }), blow('backhand', { pace: 1.3 }), blow('slap', { pace: 1.3 }), blow('backhand', { pace: 1.3 }), blow('slap', { pace: 0.55, last: true })] },
  { id: 'spincycle', name: 'Spin Cycle', cost: 90, blurb: 'Wash, rinse, and a blade to the jaw on tumble dry.', blows: [blow('illusion', { pace: 1.15 }), blow('bladekick', { pace: 1.05, side: 'left' }), blow('bladekick', { pace: 0.9, last: true })] },
  { id: 'storm', name: 'Eye of the Camel', cost: 150, blurb: 'One camel spin, four times round. She is standing in all four of them.', blows: [blow('camelstorm', { pace: 0.9, last: true })] },
  { id: 'axe', name: 'Triple Axe', cost: 220, blurb: 'A full lap for speed, three turns in the air, and the heel first.', run: 7.5, blows: [blow('axelkick', { pace: 0.95, last: true })] },
  { id: 'associate', name: 'Phone a Friend', cost: 260, blurb: 'You have never met this baton before in your life, Your Honor.', blows: [blow('whack', { pace: 1.1 }), blow('whack', { pace: 1.1, side: 'left' }), blow('whack', { pace: 0.7, last: true })] },
  { id: 'freeskate', name: 'The Free Skate', cost: 400, blurb: 'Four and a half minutes of choreography, all of it on one person.', run: 5.5, blows: [blow('splitkick', { pace: 1.2 }), blow('backhand', { pace: 1.3 }), blow('illusion', { pace: 1.2 }), blow('twizzle', { pace: 1.1 }), blow('guillotine', { pace: 0.95, last: true })] },
].map(Object.freeze));
export const finisherById = (id) => FINISHERS.find((f) => f.id === id) ?? FINISHERS[0];
