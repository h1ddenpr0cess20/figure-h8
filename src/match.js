/**
 * A bout: two skaters, so many periods to win, and the clock. It goes
 *
 *   intro (each skates on, and shows them something) → ready → fight → ko or time → (the next period) ready …
 *
 * and the knockout that settles it leaves the loser on her feet, only just: `finish`, a few seconds for the winner to end it
 * how she likes (moves.js: FINISHERS), or leave her the silver; then `end`, and `over`. A period that runs out of clock is
 * the judges' (judges.js). What happens is told to `emit(name, data)`. Nothing here draws, so it runs as well in node.
 */
import { FIGURE_PLAYS } from 'madness-engine/people/figure/plays';
import { along } from 'madness-engine/people/athlete/limbs';
import { NONE, RADIUS, SLIP, face, facing, slide, stepFighter } from './fighter.js';
import { mark } from './judges.js';
import { DEATH_SPIRAL, finisherById } from './moves.js';
import { hold } from './plan.js';

export const PHASES = Object.freeze({ intro: 4, ready: 1.5, ko: 3.2, time: 4.2, finish: 4.2, over: 3.6 });
export const SLOW = Object.freeze({ scale: 0.28, time: 1.1 });
/** How close she stands to end it, and how far apart two hand in hand are. */
const NEAR = 1, ARM = 0.78;
/** How far round the one in the middle of a death spiral has turned, `t` of the way through it, in radians: as the engine has her. */
const ROUND = FIGURE_PLAYS.deathspiral.keys.map(([t, p]) => [t, [(p.spin ?? 0) * Math.PI / 180]]);
export const roundAt = (t) => along(ROUND, Math.min(1, Math.max(0, t)))[0];
/** How far back and how far ahead of where she stood a skater on the ice reaches: her head, and her skates. */
function lying(f) { const k = f.state === 'fall' ? Math.min(1, f.since / 0.55) : f.state === 'getup' ? Math.max(0, 1 - f.since / 0.4) : f.state === 'out' && f.since > 1 ? 0.45 : 1; return [-0.95 * k, 0.5 * (f.state === 'fall' ? Math.min(1, f.since / 0.18) : k)]; }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createMatch([a, b], { rounds = 2, time = 60, finishers = ['toepick', 'toepick'], cpu = [false, true], emit = () => {}, random = Math.random, entrance = true, finale = true } = {}) {
  const fighters = [a, b], other = (f) => (f === a ? b : a);
  const m = {
    /** Whether there is a clock on it. */
    timed: time > 0,
    fighters, wins: [0, 0], round: 0, phase: 'intro', t: 0, clock: time, scale: 1, slow: 0,
    roundWinner: null, winner: null, results: [], finisher: null,
    /** While one has the other by the wrist: { by, of, t, from (which way they faced), let (whether she has let go) }. */
    spiral: null,
  };
  const to = (phase) => { m.phase = phase; m.t = 0; };
  const decides = (w) => m.wins[w] + 1 >= rounds;

  function startRound() {
    m.round++;
    m.spiral = null; m.roundWinner = null; m.clock = time;
    for (const f of fighters) f.reset();
    const first = m.round === 1 && entrance;
    a.place(-(first ? 6.4 : 1.4), 0, Math.PI / 2); b.place(first ? 6.4 : 1.4, 0, -Math.PI / 2);
    if (first) { to('intro'); for (const f of fighters) { f.shown = false; f.entrance = f.def.goon ? 'glide' : f.def.kit.jump[0]; } emit('intro', {}); } else { to('ready'); emit('ready', { round: m.round, last: m.wins[0] === rounds - 1 && m.wins[1] === rounds - 1 }); }
  }

  // ———— what a blow does

  function hurt(f, by, amount, legs, { heavy = false, sure = false } = {}) {
    const from = f.health;
    // (Nobody is quite as easy to finish as she looks.)
    amount *= 1.14 * (by.toll ?? 1) * by.def.power / f.def.chin * (by.tired ? 0.72 : 1) * (f.health < f.maxHealth * 0.25 ? 0.86 : 1);
    f.health = Math.max(0, f.health - amount);
    f.legs -= legs * by.def.power;
    f.lastHurt = 0;
    by.stats.landed++; by.stats.damage += from - f.health;
    const heat = (heavy ? 8 : 3.4) * (sure ? 0 : 1);
    by.heat = Math.min(100, by.heat + heat); f.heat = Math.min(100, f.heat + heat * 0.45);
    f.move = null; f.trick = null; f.queued = null; f.chain = 0;
    const share = f.health / f.maxHealth;
    if (heavy && f.crowned && share < 0.7 && random() < 0.7) { f.crowned = false; emit('crown', { a: by, b: f }); }
    return { heavy, amount, share, sure };
  }
  /** Slides `f` off, away from `by`. */
  function knock(f, by, speed) { const dx = f.x - by.x, dz = f.z - by.z, l = Math.hypot(dx, dz) || 1; f.vx = dx / l * speed; f.vz = dz / l * speed; }

  function floor(f, by, how) {
    if (f.health <= 0) { knockout(f, by, how); return; }
    f.legs = 100;
    f.to(how.spun ? 'spun' : how.lies ? 'down' : 'fall');
    if (!how.spun) emit('down', { a: by, b: f, ...how });
  }
  function knockout(f, by, how = {}) {
    const w = fighters.indexOf(by), perfect = by.health >= by.maxHealth;
    emit('ko', { a: by, b: f, ...how });
    m.roundWinner = w;
    m.results.push({ winner: w, perfect, by: 'ko' });
    m.slow = SLOW.time;
    const last = decides(w), drop = () => f.to(how.lies ? 'out' : 'fall');
    m.wins[w]++;
    if (last && finale) { f.to('dazed', { risen: Boolean(how.lies) }); to('finish'); emit('finish', { winner: w, loser: 1 - w, perfect, finisher: finisherById(finishers[w]) }); }
    else if (last) { drop(); m.winner = w; to('over'); emit('done', { winner: w }); }
    else { drop(); to('ko'); emit('roundKo', { winner: w, perfect, loser: 1 - w }); }
  }

  /** Whether what `f` is throwing has got there, and what comes of it. */
  function resolve(f) {
    const g = other(f), move = f.move, d = move?.def;
    if (!move || f.state !== 'strike') return;
    const due = d.hits.filter((h) => move.t >= h).length;
    if (move.blow >= due) return;
    move.blow = due;
    const gap = gapOf(f, g), final = due === d.hits.length;
    const missed = gap > d.reach + (d.fast ? 0.45 : 0.32) || !facing(f, g, d.fast ? 0.1 : 0.3) || g.safe;
    // Jumped, or ducked: the crowd likes that more than the kick.
    const dodged = !missed && !d.sure && !d.grabs && ((d.low && g.aloft) || (d.high && g.under));
    if (missed || dodged) {
      emit(dodged ? (d.low ? 'jumped' : 'ducked') : 'miss', { a: f, b: g, move: d });
      if (dodged || g.state === 'dodge') { g.heat = Math.min(100, g.heat + (dodged ? 14 : 8)); if (dodged) g.show('nerve', 7); }
      return;
    }
    // Steel on steel: two blades there at once, and neither of them gives.
    const its = g.move;
    if (d.blade && g.state === 'strike' && its.def.blade && !d.sure && !its.def.sure && !its.hit && Math.abs(its.t - its.def.hits.find((h) => h >= its.t - 0.1)) < 0.13 && facing(g, f, 0.3)) {
      f.move = g.move = null;
      knock(f, g, 3); knock(g, f, 3);
      for (const q of fighters) { q.knock = [-0.1, 0, 0]; q.to('flinch'); q.heat = Math.min(100, q.heat + 10); q.show('clash', 5); }
      emit('clash', { a: f, b: g });
      return;
    }
    move.hit = true;
    if (d.grabs) { if (g.covering > 0 && g.covering < SLIP) { slipped(g, f, move); return; } takeWrist(f, g); return; }
    // Seen coming: slipped, or taken on the arms. (Not if it is coming down on them.)
    const guarded = g.covering > 0 && !d.sure && facing(g, f, 0.1);
    if (guarded && g.covering < SLIP) { slipped(g, f, move); return; }
    if (guarded && !d.over) {
      const cost = d.damage * (d.heavy ? 1.1 : 0.9) * (d.fast ? 1.4 : 1);
      g.wind = Math.max(0, g.wind - cost);
      g.health = Math.max(1, g.health - d.damage * 0.14); g.lastHurt = 0;
      f.stats.landed++;
      f.heat = Math.min(100, f.heat + 2); g.heat = Math.min(100, g.heat + 4);
      knock(g, f, d.heavy ? 1.9 : 0.8);
      emit('block', { a: f, b: g, heavy: d.heavy, move: d });
      if (g.wind <= 0) { g.to('stagger'); emit('open', { a: f, b: g }); }
      return;
    }
    const winding = g.move && !g.move.hit && g.move.t < g.move.def.contact && !g.move.def.sure, showing = g.state === 'trick';
    const how = hurt(g, f, d.damage * (winding ? 1.25 : 1) * (guarded ? 0.7 : 1), d.legs * (winding ? 1.4 : 1), { heavy: Boolean(d.heavy), sure: d.sure });
    // What it was is worth something at the table, the first time.
    f.show(move.id, d.heavy ? 9 : 4);
    g.hurtSide = move.side; g.gut = d.play === 'splitkick' || d.play === 'snowplow';
    emit('hit', { a: f, b: g, move: d, final, counter: Boolean(winding && d.heavy), showing, broke: guarded, ...how });
    if (g.health <= 0) { floor(g, f, { sweep: d.low }); return; }
    if (d.snow) { knock(g, f, 2.4); g.to('stagger'); emit('snow', { a: f, b: g }); return; }
    if (g.legs <= 0) { knock(g, f, d.low ? 1 : 3); floor(g, f, { sweep: d.low, spun: !d.low && random() < 0.4 }); return; }
    knock(g, f, d.heavy ? 2.6 : d.sure || !final ? 0.5 : 1.1);
    g.knock = [-0.16, move.side === 'left' ? -0.12 : 0.12, 0];
    g.to(d.heavy && final ? 'rocked' : 'flinch');
  }
  const gapOf = (f, g) => Math.hypot(f.x - g.x, f.z - g.z);
  function slipped(g, f, move) {
    g.to('slip', { side: move.side });
    g.heat = Math.min(100, g.heat + 14); g.wind = Math.min(100, g.wind + 10); g.show('slip', 6);
    f.move = null; f.to('stagger');
    emit('slip', { a: f, b: g });
  }

  // ———— by the wrist

  function takeWrist(f, g) {
    f.move = g.move = null; g.trick = null;
    f.to('spiraling'); g.to('spiraled');
    f.vx = f.vz = g.vx = g.vz = 0;
    m.spiral = { by: f, of: g, t: 0, from: Math.atan2(g.x - f.x, g.z - f.z), start: gapOf(f, g), let: false };
    f.wind = Math.max(0, f.wind - DEATH_SPIRAL.wind);
    emit('wrist', { a: f, b: g });
  }
  function stepSpiral(dt, intents) {
    const s = m.spiral, { by: f, of: g } = s;
    for (const q of fighters) { q.clock += dt; q.since += dt; q.lastHurt += dt; }
    s.t += dt / DEATH_SPIRAL.seconds;
    // A chance to have her hand back, before they are up to speed.
    if (s.t < DEATH_SPIRAL.breakIn * 0.6 && s.t > 0.03 && (intents[fighters.indexOf(g)].dodge || intents[fighters.indexOf(g)].kick)) {
      m.spiral = null;
      g.heat = Math.min(100, g.heat + 8);
      knock(g, f, 3); knock(f, g, 3); f.to('shoved'); g.to('free');
      emit('broke', { a: f, b: g });
      return;
    }
    if (!s.let) {
      // (Laid out along the way she is going, near enough, and not feet first at whoever has her.)
      const way = s.from + roundAt(s.t), k = Math.min(1, s.t / 0.16), out = s.start + (ARM - s.start) * k;
      f.yaw = s.from;
      g.x = f.x + Math.sin(way) * out; g.z = f.z + Math.cos(way) * out; g.yaw = way + Math.PI + 1.1 * k;
      if (s.t >= DEATH_SPIRAL.contact) {
        s.let = true;
        const v = 5.2;
        g.vx = (Math.sin(way) * 0.8 + Math.cos(way) * 0.6) * v; g.vz = (Math.cos(way) * 0.8 - Math.sin(way) * 0.6) * v;
        const how = hurt(g, f, DEATH_SPIRAL.damage, 0, { heavy: true });
        f.heat = Math.min(100, f.heat + 6); f.show('deathspiral', 14); f.stats.spirals++;
        emit('thrown', { a: f, b: g, ...how });
      }
    } else { slide(g, dt, 1.4); slide(f, dt, 3); }
    if (s.t >= 1) { m.spiral = null; f.to('free'); g.boarded = false; floor(g, f, { lies: true }); }
  }

  // ———— the end of it

  function begin(w, id) {
    const f = fighters[w], v = other(f), fin = finisherById(id);
    m.finisher = fin;
    f.move = null;
    const dx = v.x - f.x, dz = v.z - f.z, l = Math.hypot(dx, dz) || 1;
    m.end = { w, fin, f, v, i: -1, t: 0, since: 0, stage: fin.run ? 'back' : 'close', dir: { x: dx / l, z: dz / l } };
    f.to('finish'); f.finishLook = null;
    to('end');
    emit('finisher', { winner: w, finisher: fin, a: f, b: v });
    if (fin.mercy) { f.to('blowkiss'); v.to('fall'); v.health = 0; emit('mercy', { a: f, b: v }); }
  }
  /** True when it is done. */
  function stepEnd(dt) {
    const e = m.end, { f, v, fin } = e;
    if (fin.mercy) return m.t > 1.7;
    f.clock += dt; f.since += dt; e.t += dt; e.since += dt;
    const dx = v.x - f.x, dz = v.z - f.z, gap = Math.hypot(dx, dz) || 1e-6, toward = Math.atan2(dx, dz);
    if (e.stage === 'back') {
      // Off for a run at her: back the way she came, or round the other side if there are boards there.
      if (e.t <= dt) { let best = null; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = v.x + Math.sin(a) * fin.run, z = v.z + Math.cos(a) * fin.run, h = hold(x, z, 1.2), s = (h.hit ? -5 : 0) - Math.hypot(x - f.x, z - f.z); if (!best || s > best.s) best = { s, x: h.x, z: h.z }; } e.mark = best; }
      const mx = e.mark.x - f.x, mz = e.mark.z - f.z, d = Math.hypot(mx, mz) || 1;
      f.vx += (mx / d * Math.min(6.4, 1.5 + d * 2.4) - f.vx) * Math.min(1, dt * 5); f.vz += (mz / d * Math.min(6.4, 1.5 + d * 2.4) - f.vz) * Math.min(1, dt * 5);
      slide(f, dt, 0); face(f, d > 1.4 ? Math.atan2(f.vx, f.vz) : toward, 7, dt);
      f.stride = (f.stride ?? 0) + dt * 1.1;
      f.finishLook = { state: { clip: 'skate', time: f.stride } };
      if (d < 0.5 || e.t > 3) { e.stage = 'close'; e.t = 0; emit('run', f); }
      return false;
    }
    if (e.stage === 'close') {
      const near = fin.run ? 2.4 : NEAR;
      face(f, toward, 8, dt);
      const v1 = fin.run ? 7.4 : 2.6, k = Math.min(1, dt * (fin.run ? 3.5 : 7));
      f.vx += (dx / gap * v1 * Math.sign(gap - near) * Math.min(1, Math.abs(gap - near) * 5) - f.vx) * k; f.vz += (dz / gap * v1 * Math.sign(gap - near) * Math.min(1, Math.abs(gap - near) * 5) - f.vz) * k;
      slide(f, dt, 0);
      f.stride = (f.stride ?? 0) + dt * 1.2;
      f.finishLook = fin.run ? { state: { clip: 'skate', time: f.stride } } : { state: { clip: 'ready', time: f.clock }, foe: true };
      if (fin.run ? gap < near + 0.35 : Math.abs(gap - near) < 0.08 || e.t > 1.4) next();
      return false;
    }
    const b = fin.blows[e.i], play = FIGURE_PLAYS[b.play], hits = play.hits ?? [play.contact], last = hits.at(-1);
    e.k += dt * b.pace / play.seconds;
    f.finishLook = { state: { clip: b.play, t: Math.min(1, e.k), side: b.side ?? 'right' }, foe: e.k < 0.9 };
    if (e.k < last) {
      // Wherever she is by then, this is how far off the kick is best thrown from.
      const left = Math.max(0.05, ((hits.find((h) => h > e.k) ?? last) - e.k) * play.seconds / b.pace), v1 = clamp((gap - play.reach) / left, -2, 7), k = Math.min(1, dt * 14);
      f.vx += (dx / gap * v1 - f.vx) * k; f.vz += (dz / gap * v1 - f.vz) * k;
      slide(f, dt, 0); face(f, toward, 7, dt);
    } else slide(f, dt, 5);
    if (e.struck < hits.length && e.k >= hits[e.struck]) {
      const end = Boolean(b.last) && e.struck === hits.length - 1;
      e.struck++;
      emit('finisherHit', { a: f, b: v, last: end, finisher: fin, move: b.play, i: e.i });
      if (v.crowned && end) { v.crowned = false; emit('crown', { a: f, b: v }); }
      if (end) { v.health = 0; v.to('fall'); knock(v, f, fin.run ? 5 : 2.6); } else { v.to('dazed', { risen: false }); v.clock += 0.7; knock(v, f, 0.7); }
    }
    if (e.k >= 1) { if (b.last) { f.to('win'); return true; } next(); }
    return false;
    function next() { e.i++; e.k = 0; e.struck = 0; e.stage = 'blow'; f.vx *= 0.3; f.vz *= 0.3; emit('swing', f); }
  }

  m.start = startRound;
  /** On by `dt` real seconds, each side told its `intents`. Gives back how much time went by in the fight. */
  m.update = (dt, intents) => {
    if (m.slow > 0) { m.slow -= dt; m.scale = SLOW.scale + (1 - SLOW.scale) * Math.max(0, 1 - m.slow / SLOW.time) ** 4; } else m.scale = 1;
    const g = dt * m.scale;
    // (In steps short enough that nothing is skated through.)
    const n = Math.max(1, Math.ceil(g / (1 / 60) - 1e-6));
    for (let k = 0; k < n; k++) step(g / n, k ? intents.map((i) => ({ ...NONE, mx: i.mx, mz: i.mz, block: i.block })) : intents);
    return g;
  };

  function step(dt, told) {
    m.t += dt;
    const fighting = m.phase === 'fight', intents = fighting ? told : [NONE, NONE];
    if (m.phase === 'finish') {
      const w = m.roundWinner, wants = cpu[w] ? m.t > 1.5 : m.t > 0.5 && (told[w].heavy || told[w].light || told[w].art), spares = !cpu[w] && m.t > 0.5 && told[w].kick;
      if (wants || spares) begin(w, spares ? 'silver' : finishers[w]);
      else if (m.t > PHASES.finish) begin(w, 'silver');
    }
    if (m.phase === 'intro') {
      // On from either end; each shows them the jump they came for, and comes to a stop toe to toe.
      for (const f of fighters) {
        const g = other(f), d = Math.abs(g.x - f.x), dir = Math.sign(g.x - f.x), v = clamp((d - 2.5) * 1.1, 0, 3.6);
        f.clock += dt; f.since += dt; f.vx = dir * v; f.vz = 0; slide(f, dt, 0); f.yaw = dir * Math.PI / 2; f.pushing = false; f.turning = 0;
        if (m.t > (f === a ? 0.35 : 0.8) && !f.shown) { f.shown = true; f.to('intro'); emit('entrance', f); }
        if (f.state === 'intro' && f.since > 1.6) f.to('free');
      }
    } else if (m.phase === 'end') {
      const { v } = m.end;
      if (stepEnd(dt)) { m.winner = m.end.w; to('over'); emit('done', { winner: m.winner }); }
      stepFighter(v, dt, NONE, m.end.f, emit);
      if (m.phase === 'over' || m.end.fin.mercy) stepFighter(m.end.f, dt, NONE, v, emit);
    } else if (m.spiral) {
      stepSpiral(dt, intents);
    } else {
      stepFighter(a, dt, intents[0], b, emit); stepFighter(b, dt, intents[1], a, emit);
    }
    if (fighting) { const first = m.round % 2 ? [a, b] : [b, a]; for (const f of first) if (m.phase === 'fight') resolve(f); for (const f of fighters) { if (f.heat >= 100 && !f.ready) { f.ready = true; emit('ready100', f); } if (f.heat < 100) f.ready = false; } }
    keep();

    switch (m.phase) {
      case 'intro': if (m.t >= PHASES.intro) { for (const f of fighters) f.to('free'); to('ready'); emit('ready', { round: 1, last: false }); } break;
      case 'ready': if (m.t >= PHASES.ready) { to('fight'); emit('fight', { round: m.round }); } break;
      case 'fight':
        if (time > 0) {
          m.clock = Math.max(0, m.clock - dt);
          if (m.clock <= 0) {
            m.spiral = null;
            // (Whatever anyone is in the middle of, the music has stopped.)
            const marks = [mark(a, b, random), mark(b, a, random)], w = marks[0].total === marks[1].total ? null : marks[0].total > marks[1].total ? 0 : 1;
            for (const f of fighters) { f.move = f.trick = null; if (!f.downed) f.to(f.state === 'spiraled' ? 'down' : 'free'); }
            m.roundWinner = w;
            m.results.push({ winner: w, perfect: false, by: 'time', marks });
            if (w !== null) m.wins[w]++;
            emit('time', { winner: w, marks });
            // (Settled at the table, there is nobody to finish.)
            if (w !== null && m.wins[w] >= rounds) { m.winner = w; to('over'); fighters[w].to('win'); fighters[1 - w].to('out', { sat: true }); emit('done', { winner: w }); } else to('time');
          }
        }
        break;
      case 'ko': case 'time':
        if (m.t > 1.1 && m.roundWinner !== null && fighters[m.roundWinner].state === 'free') fighters[m.roundWinner].to('win');
        if (m.t >= PHASES[m.phase]) {
          // (Draw after draw, somebody has to have it.)
          if (m.round >= rounds * 2 + 2) { m.winner = m.wins[0] === m.wins[1] ? (a.health >= b.health ? 0 : 1) : m.wins[0] > m.wins[1] ? 0 : 1; to('done'); emit('over', { winner: m.winner }); } else startRound();
        }
        break;
      case 'over':
        if (m.t > 0.9 && fighters[m.winner].state === 'free') fighters[m.winner].to('win');
        if (m.t >= PHASES.over) { to('done'); emit('over', { winner: m.winner }); } break;
      default: break;
    }
  }

  /** On the ice, and not in each other. */
  function keep() {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-6, least = 0.92;
    if (m.spiral) {
      // (Room to go round in: the two of them are moved off the boards as one.)
      const { by, of, let: gone } = m.spiral, h = hold(by.x, by.z, gone ? RADIUS : 2.5);
      if (h.hit) { const k = gone ? 1 : 0.2, x = (h.x - by.x) * k, z = (h.z - by.z) * k; by.x += x; by.z += z; if (!gone) { of.x += x; of.z += z; } }
    } else if (a.downed || b.downed) {
      // (On the ice, she is as long as she is tall: whoever is up keeps off all of her.)
      const low = a.downed ? a : b, tall = other(low), [back, front] = lying(low), s = Math.sin(low.yaw), c = Math.cos(low.yaw), t = clamp((tall.x - low.x) * s + (tall.z - low.z) * c, back, front);
      const ox = tall.x - low.x - s * t, oz = tall.z - low.z - c * t, l = Math.hypot(ox, oz) || 1e-6, short = 0.66 - l;
      if (short > 0) { tall.x += ox / l * short; tall.z += oz / l * short; }
    } else if (d < least && m.phase !== 'end') { const s = (least - d) / 2; a.x -= dx / d * s; a.z -= dz / d * s; b.x += dx / d * s; b.z += dz / d * s; }
    // Head and heels of her inside the boards, too.
    for (const f of fighters) if (f.downed || (f.state === 'spiraled' && m.spiral?.let)) for (const t of lying(f)) { const x = f.x + Math.sin(f.yaw) * t, z = f.z + Math.cos(f.yaw) * t, h = hold(x, z, 0.24); f.x += h.x - x; f.z += h.z - z; }
    for (const f of fighters) {
      const h = hold(f.x, f.z, RADIUS);
      f.x = h.x; f.z = h.z;
      if (!h.hit) continue;
      const into = -(f.vx * h.hit.nx + f.vz * h.hit.nz);
      if (into > 0) {
        f.vx += h.hit.nx * into * 1.15; f.vz += h.hit.nz * into * 1.15;
        if (into > 2.6 && ['spun', 'fall', 'shoved', 'rocked', 'spiraled'].includes(f.state) && !f.boarded) {
          f.boarded = true;
          if (m.phase === 'fight') { f.health = Math.max(1, f.health - 5); f.lastHurt = 0; }
          emit('boards', { b: f, at: h.hit, speed: into });
        } else if (into > 3) emit('bump', { b: f, at: h.hit });
      }
    }
    for (const f of fighters) if (f.state === 'free') f.boarded = false;
  }
  return m;
}
