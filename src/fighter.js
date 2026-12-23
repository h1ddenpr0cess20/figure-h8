/**
 * One skater in a bout: where she is and how fast she is sliding, what she is doing, and how much she has left. Free of
 * anything that draws: `look()` says how she should be posed now, and skater.js does it.
 */
import { FIGURE_PLAYS } from 'madness-engine/people/figure/plays';
import { DEATH_SPIRAL, MOVES, TRICKS } from './moves.js';

export const RADIUS = 0.4;
/** Within this she squares up to the other. */
export const SQUARE = 3.1;
const TOP = 8, PUSH = 10, SHUFFLE = 2.8;
/** A guard put up this soon before a blow slips it. */
export const SLIP = 0.2;
/** What stopping to have her lace looked at is worth, once a period, and how badly off she has to be for anyone to believe it. */
export const LACE = Object.freeze({ below: 0.4, heals: 0.18 });

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const NONE = Object.freeze({ mx: 0, mz: 0, light: false, heavy: false, kick: false, art: false, dodge: false, taunt: false, block: false });

/** How long each thing done to her, or done by her with no blow in it, lasts. */
const LASTS = { rocked: 0.75, flinch: 0.32, spun: 1.1, fall: 1.05, down: 0.5, getup: 0.95, dodge: 0.42, slip: 0.4, stagger: 0.85, shoved: 0.5, held: 0.3, lace: FIGURE_PLAYS.lace.seconds / 1.15, intro: 1.6 };
const within = (span, t) => Boolean(span) && t > span[0] && t < span[1];

export function createFighter(def) {
  const f = {
    def, x: 0, z: 0, yaw: 0, vx: 0, vz: 0,
    maxHealth: def.health, health: def.health, wind: 100, legs: 100, heat: 0,
    /** What the judges have been shown this period, and what of it they had seen already. */
    style: 0, seen: new Map(), laced: false, crowned: false, sat: false,
    state: 'free', since: 0, clock: 0,
    move: null, trick: null, chain: 0, queued: null, covering: 0, side: 'right',
    lastHurt: 9, stats: { thrown: 0, landed: 0, damage: 0, tricks: 0, spirals: 0 },

    to(state, more = {}) { if (state !== f.state) f.turned = true; f.state = state; f.since = 0; Object.assign(f, more); },
    place(x, z, yaw) { Object.assign(f, { x, z, yaw, vx: 0, vz: 0 }); },
    /** A new period: her breath back, and clean cards. */
    reset() { Object.assign(f, { health: f.maxHealth, wind: 100, legs: 100, move: null, trick: null, chain: 0, queued: null, covering: 0, lastHurt: 9, style: 0, laced: false }); f.seen.clear(); f.to('free'); },
    get speed() { return Math.hypot(f.vx, f.vz); },
    /** Whether she can do as she is told. */
    get able() { return f.state === 'free'; },
    get downed() { return ['fall', 'down', 'getup', 'out'].includes(f.state); },
    /** Whether anything can touch her. */
    get safe() { return f.downed || f.state === 'spiraled' || f.state === 'spiraling' || (f.state === 'dodge' && f.since < 0.3); },
    get tired() { return f.wind < 12; },
    /** Whether she is off the ice, over anything low; and whether she is down on it, under anything high. */
    get aloft() { return f.state === 'trick' ? within(f.trick.def.air, f.trick.t) : f.state === 'strike' && within(f.move.def.air, f.move.t); },
    get under() { return f.state === 'trick' ? within(f.trick.def.ducks, f.trick.t) : f.state === 'strike' && within(f.move.def.ducks, f.move.t); },
    /** Shows the judges something worth `marks`: half as much the second time in a period, and so on down. */
    show(id, marks) { const n = f.seen.get(id) ?? 0, worth = marks / 2 ** n; f.seen.set(id, n + 1); f.style += worth; return worth; },

    begin(id, more = {}) {
      const m = MOVES[id], pace = m.pace * (0.5 + 0.5 * f.def.speed) * (f.tired ? 0.78 : 1) * (more.pace ?? 1);
      f.wind = Math.max(0, f.wind - m.wind);
      f.stats.thrown++;
      f.side = more.side ?? (id === 'backhand' ? 'right' : m.heavy ? (f.side === 'left' ? 'right' : 'left') : 'right');
      f.move = { id, def: m, t: 0, length: m.seconds / pace, side: f.side, hit: false, blow: 0 };
      f.to('strike');
      return f.move;
    },
    /** A trick, for its own sake. */
    perform(id) { const def = TRICKS[id]; f.trick = { id, def, t: 0, length: def.seconds / (def.pace * (0.6 + 0.4 * f.def.speed)) }; f.to('trick'); return f.trick; },

    /** How she stands now: the engine's clip and its place in it, `lean`, and whether she is after the other. */
    look() {
      const s = f.since, c = f.clock, at = (clip, seconds, from = 0, to = 1) => ({ clip, t: clamp(from + (to - from) * s / seconds, 0, 1) });
      switch (f.state) {
        case 'free': {
          if (f.covering > 0) return { state: { clip: 'cover', time: c } };
          const v = f.speed;
          // (Along the way she faces she strokes; across it, or squared up, she shuffles on her edges.)
          const ahead = f.vx * Math.sin(f.yaw) + f.vz * Math.cos(f.yaw), aside = f.vx * Math.cos(f.yaw) - f.vz * Math.sin(f.yaw);
          if (f.squared) return { state: { clip: 'ready', time: c * 1.6 }, lean: [ahead * 0.045, aside * 0.06, 0], foe: true };
          if (f.braking > 0) return { state: { clip: 'stop', t: clamp(0.25 + (0.45 - f.braking) * 0.9, 0, 1) } };
          const lean = [0.03, clamp(f.turning * 0.16, -0.4, 0.4), 0];
          if (v > 1.2 && f.pushing) return { state: { clip: ahead < -0.4 * v ? 'backskate' : 'skate', time: f.stride }, lean };
          return v > 0.8 ? { state: { clip: 'glide', time: c }, lean } : { state: { clip: 'ready', time: c } };
        }
        case 'strike': return { state: { clip: f.move.def.play, t: Math.min(1, f.move.t), side: f.move.side }, foe: true };
        case 'trick': return { state: { clip: f.trick.def.play, t: Math.min(1, f.trick.t) } };
        case 'spiraling': return { state: at('deathspiral', DEATH_SPIRAL.seconds) };
        case 'spiraled': return { state: at('spiraled', DEATH_SPIRAL.seconds) };
        case 'flinch': return { state: { ...at('hit', LASTS.flinch, 0.06, 0.6), side: f.hurtSide }, lean: f.knock };
        case 'held': return { state: at('hit', LASTS.held, 0.05, 0.3) };
        case 'rocked': return { state: { ...at(f.gut ? 'hitlow' : 'hit', LASTS.rocked), side: f.hurtSide } };
        case 'stagger': return { state: { clip: 'dizzy', time: c } };
        case 'spun': return { state: at('spinout', LASTS.spun) };
        case 'shoved': return { state: at('hitlow', LASTS.shoved) };
        case 'fall': return { state: at('fall', LASTS.fall) };
        case 'down': return { state: { clip: 'down', time: c } };
        // (Somebody has to ask why. Loudly, and on the ice.)
        case 'out': return { state: { clip: s < 1 && !f.sat ? 'down' : 'sob', time: c } };
        case 'getup': return { state: at('getup', LASTS.getup) };
        case 'dodge': return { state: at('dodge', LASTS.dodge), lean: [f.dodging[0] * 0.12, f.dodging[1] * 0.12, 0] };
        case 'slip': { const k = Math.sin(Math.PI * clamp(s / LASTS.slip, 0, 1)); return { state: { clip: 'ready', time: c }, lean: [-0.3 * k, (f.side === 'left' ? 1 : -1) * 0.5 * k, 0.1 * k], foe: true }; }
        case 'taunt': return { state: at('bow', LASTS.intro) };
        case 'lace': return { state: at('lace', LASTS.lace) };
        // (Stood back up by nothing but pride, if she was on the ice.)
        case 'dazed': return f.risen && s < 0.95 ? { state: at('getup', 0.95) } : { state: { clip: 'dizzy', time: c }, lean: [0.04, 0.07 * Math.sin(c * 1.7 + 1), 0.05] };
        case 'win': return { state: { clip: 'win', time: s } };
        case 'blowkiss': return { state: at('blowkiss', FIGURE_PLAYS.blowkiss.seconds) };
        case 'intro': return { state: at(f.entrance, LASTS.intro) };
        case 'finish': return f.finishLook ?? { state: { clip: 'ready', time: c } };
        default: return { state: { clip: 'ready', time: c } };
      }
    },
  };
  return f;
}

/** Slides her `dt` on: her own push, what the ice takes, and no more. */
export function slide(f, dt, drag = 0.55) {
  const k = Math.exp(-drag * dt);
  f.vx *= k; f.vz *= k;
  f.x += f.vx * dt; f.z += f.vz * dt;
}

/** Turns toward `yaw`, no quicker than `rate`. */
export function face(f, yaw, rate, dt) {
  const d = wrap(yaw - f.yaw), step = clamp(d, -rate * dt, rate * dt);
  f.yaw = wrap(f.yaw + step);
  f.turning = (f.turning ?? 0) + (step / Math.max(dt, 1e-4) - (f.turning ?? 0)) * Math.min(1, dt * 8);
}

/** One skater, `dt` on, told `intent`, with `foe` before her. `emit(name, data)` hears what comes of it. */
export function stepFighter(f, dt, intent, foe, emit) {
  f.clock += dt; f.since += dt; f.lastHurt += dt;
  const dx = foe.x - f.x, dz = foe.z - f.z, gap = Math.hypot(dx, dz) || 1e-6, toward = Math.atan2(dx, dz), S = f.def.speed;
  f.legs = Math.min(100, f.legs + 13 * dt);
  const resting = f.state === 'free' || f.state === 'dodge' || f.downed;
  f.wind = Math.min(100, f.wind + dt * (f.covering > 0 ? 3 : resting ? 17 * f.def.lungs : 5));
  const push = Math.hypot(intent.mx, intent.mz), px = push > 1 ? intent.mx / push : intent.mx, pz = push > 1 ? intent.mz / push : intent.mz;
  f.braking = Math.max(0, (f.braking ?? 0) - dt);

  switch (f.state) {
    case 'free': {
      f.squared = gap < SQUARE && !foe.downed && !(f.speed > 4.2 && !facing(f, foe, 0.2));
      const cover = intent.block && f.wind > 1;
      f.covering = cover ? f.covering + dt : 0;
      f.pushing = push > 0.15 && !cover;
      if (f.squared) {
        // Squared up: circling and closing on her edges, always to the other.
        face(f, toward, 9, dt);
        const top = SHUFFLE * S * (cover ? 0.5 : 1), k = 1 - Math.exp(-(f.speed > top * 1.3 ? 2.2 : 7) * dt);
        f.vx += (px * top - f.vx) * k; f.vz += (pz * top - f.vz) * k;
        slide(f, dt, 0);
      } else {
        const v = f.speed, along = v > 0.1 ? (f.vx * px + f.vz * pz) / v : 1;
        if (push > 0.15) {
          if (v > 3.4 && along < -0.35) { if (f.braking <= 0) emit('stop', f); f.braking = 0.45; }
          const grip = f.braking > 0 ? 13 : PUSH;
          f.vx += px * grip * S * dt; f.vz += pz * grip * S * dt;
          // Edges bite across the way she faces, so a turn is a curve and not a drift.
          const top = TOP * S * Math.max(0.35, push), now = f.speed;
          if (now > top) { const k = Math.exp(-3.5 * dt); f.vx *= k + (1 - k) * top / now; f.vz *= k + (1 - k) * top / now; }
          const l = Math.hypot(px, pz) || 1, sx = -pz / l, sz = px / l, side = f.vx * sx + f.vz * sz, kill = 1 - Math.exp(-3.2 * dt);
          f.vx -= sx * side * kill; f.vz -= sz * side * kill;
          face(f, f.braking > 0 ? Math.atan2(f.vx, f.vz) : Math.atan2(px, pz), 6.5, dt);
        } else face(f, v > 1 ? Math.atan2(f.vx, f.vz) : toward, 4, dt);
        slide(f, dt, push > 0.15 ? 0.25 : 0.7);
        f.stride = (f.stride ?? 0) + dt * clamp(f.speed / 6.4, 0.55, 1.25);
      }
      act(f, intent, foe, gap, emit);
      break;
    }
    case 'dodge': {
      const [, , vx, vz] = f.dodging, k = f.since < 0.22 ? 1 : 0.35;
      f.vx = vx * k; f.vz = vz * k;
      slide(f, dt, 0); face(f, toward, 9, dt);
      if (f.since > LASTS.dodge) { f.to('free'); act(f, intent, foe, gap, emit); }
      break;
    }
    case 'slip': face(f, toward, 9, dt); slide(f, dt, 5); if (f.since > LASTS.slip) f.to('free'); else if (f.since > 0.12 && (intent.light || intent.heavy || intent.kick)) { f.to('free'); act(f, intent, foe, gap, emit); } break;
    case 'taunt': face(f, toward, 5, dt); slide(f, dt, 1.4); if (f.since > LASTS.intro) { f.heat = Math.min(100, f.heat + 10); f.to('free'); } break;
    case 'lace': slide(f, dt, 3); if (f.since > LASTS.lace) { f.laced = true; f.health = Math.min(f.maxHealth, f.health + f.maxHealth * LACE.heals); f.wind = 100; f.to('free'); emit('laced', f); } break;
    case 'trick': {
      const t = f.trick, d = t.def;
      t.t += dt / t.length;
      // (A jump goes where she was going. A spin does not go anywhere.)
      if (d.jump) { if (f.speed > 1) face(f, Math.atan2(f.vx, f.vz), 3, dt); slide(f, dt, 0.25); } else slide(f, dt, d.play === 'eagle' || d.play === 'spiral' ? 0.3 : 2.4);
      if (t.t >= 1) {
        const worth = f.show(t.id, d.marks);
        f.stats.tricks++; f.heat = Math.min(100, f.heat + worth * 1.5); f.trick = null; f.to('free');
        emit('trick', { f, trick: d, worth });
      }
      break;
    }
    case 'strike': {
      const m = f.move, d = m.def, last = d.hits.at(-1);
      m.t += dt / m.length;
      face(f, toward, m.t < d.contact ? (d.fast ? 5 : 7) : d.hits.length > 1 && m.t < last ? 6 : 1.5, dt);
      if (m.t < last) {
        // Into it: as much of a step as puts the blade where it is going, and no more than she has in her.
        const due = d.hits.find((h) => h > m.t) ?? last, want = gap - d.reach, most = Math.max(d.lunge / (d.contact * m.length), d.fast ? 7 : d.sure ? 4.4 : 0), v = clamp(want / Math.max(0.05, (due - m.t) * m.length), -1.5, most), k = 1 - Math.exp(-14 * dt);
        f.vx += (dx / gap * v - f.vx) * k; f.vz += (dz / gap * v - f.vz) * k;
        slide(f, dt, 0);
      } else slide(f, dt, d.fast ? 1.6 : 5);
      if (!d.sure) { if (intent.light) f.queued = 'light'; else if (intent.heavy) f.queued = 'heavy'; else if (intent.kick) f.queued = 'kick'; }
      if (m.t >= 1 || (f.queued && m.hit && !d.heavy && m.t > last + 0.24)) {
        const next = f.queued, landed = m.hit, id = m.id;
        end(f);
        f.chain = next === 'light' && landed && (id === 'slap' || id === 'backhand') ? f.chain + 1 : 0;
        if (next) act(f, { ...NONE, mx: intent.mx, mz: intent.mz, [next]: true }, foe, gap, emit);
      }
      break;
    }
    case 'flinch': case 'rocked': case 'stagger': case 'spun': case 'shoved':
      slide(f, dt, f.state === 'spun' || f.state === 'shoved' ? 1.5 : 3.2);
      face(f, toward, 3, dt);
      if (f.since > LASTS[f.state]) f.to('free');
      break;
    case 'held': slide(f, dt, 6); break;
    case 'fall': slide(f, dt, 1.3); if (f.since > LASTS.fall) f.to(f.health > 0 ? 'down' : 'out'); break;
    case 'down': slide(f, dt, 2.4); if (f.since > LASTS.down) f.to('getup'); break;
    case 'getup': slide(f, dt, 4); face(f, toward, 1.6, dt); if (f.since > LASTS.getup) { f.legs = 100; f.to('free'); } break;
    case 'out': slide(f, dt, 2); break;
    case 'dazed': slide(f, dt, 2.5); face(f, toward, 1.5, dt); break;
    case 'win': case 'blowkiss': slide(f, dt, 1.2); break;
    default: break;
  }
  if (f.state !== 'free') { f.covering = 0; f.pushing = false; f.squared = false; }
}
function end(f) { f.move = null; f.queued = null; f.to('free'); }

/** Whether `f` looks at `foe`, to within `by` radians or so (as a cosine). */
export const facing = (f, foe, cos = 0.35) => { const dx = foe.x - f.x, dz = foe.z - f.z, l = Math.hypot(dx, dz) || 1; return (dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)) / l > cos; };

/** Which way she is told to go, to her: toward the other, away, or across. */
export function bearing(f, intent) {
  if (Math.hypot(intent.mx, intent.mz) < 0.35) return 'still';
  const ahead = intent.mx * Math.sin(f.yaw) + intent.mz * Math.cos(f.yaw), l = Math.hypot(intent.mx, intent.mz);
  return ahead / l > 0.6 ? 'toward' : ahead / l < -0.6 ? 'away' : 'across';
}
/** The big one `f` would throw, told to go `way`: each way is a kick of its own. */
export const bigOne = (f, way) => ({ toward: 'splitkick', away: 'sweep', across: 'illusion', still: f.def.kit.stand })[way];

/** Does as she is told, if she is free to. */
function act(f, intent, foe, gap, emit) {
  if (f.state !== 'free') return;
  if (intent.art && f.heat >= 100 && gap < 3.4) { f.heat = 0; f.begin(f.def.kit.number); emit('number', f); return; }
  if (intent.dodge && f.wind > 6) {
    const l = Math.hypot(intent.mx, intent.mz), V = 5.8 * f.def.speed;
    const [ux, uz] = l > 0.2 ? [intent.mx / l, intent.mz / l] : [-Math.sin(f.yaw), -Math.cos(f.yaw)];
    if (f.squared || l <= 0.2) {
      f.dodging = [ux * Math.sin(f.yaw) + uz * Math.cos(f.yaw), ux * Math.cos(f.yaw) - uz * Math.sin(f.yaw), ux * V, uz * V];
      f.wind -= 9; f.to('dodge'); emit('dodge', f);
    } else { const v = Math.max(f.speed + 2.4, 6.4) * f.def.speed; f.vx = ux * v; f.vz = uz * v; f.wind -= 9; emit('burst', f); }
    return;
  }
  if (intent.heavy) {
    // At speed, whatever she does at speed; standing, whichever way she leans.
    if (f.speed > 3.9 && gap < 7) { f.begin(f.def.kit.fast); emit('charge', f); return; }
    f.begin(f.squared || gap < SQUARE ? bigOne(f, bearing(f, intent)) : f.def.kit.stand); emit('swing', f); return;
  }
  if (intent.kick) { f.begin('grab'); emit('reach', f); return; }
  if (intent.light) { f.begin(['slap', 'backhand', f.def.kit.ender][f.chain % 3]); emit('swing', f); return; }
  if (intent.taunt) {
    // Going somewhere, a jump; standing, a spin; toe to toe, a curtsy. And in enough trouble, the lace.
    const far = gap > SQUARE, list = f.speed > 2.4 ? f.def.kit.jump : f.def.kit.spin;
    if (far && f.speed < 2.4 && !f.laced && f.health < f.maxHealth * LACE.below) { f.to('lace'); emit('lace', f); return; }
    if (!far && f.speed < 2.4) { f.to('taunt'); emit('taunt', f); return; }
    f.turn = (f.turn ?? -1) + 1;
    f.perform(list[f.turn % list.length]); emit('perform', { f, trick: f.trick.def });
  }
}
