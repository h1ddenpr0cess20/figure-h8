/** The other skater's head, when nobody is playing her: what she does about where they are, told as buttons, as a player's are. */
import { LACE, NONE } from './fighter.js';
import { boardsAt } from './plan.js';

/**
 * @param f      whom it plays
 * @param level  how good she is (save.js: DIFFICULTIES)
 */
export function createBrain(f, level, random = Math.random) {
  const rand = (a, b) => a + (b - a) * random(), like = { heavy: 1, fast: 1, sweep: 1, grab: 1, cover: 1, trick: 1, ...f.def.style };
  let wait = 0.4, circle = random() < 0.5 ? -1 : 1, plan = 'close', planFor = 0, cover = 0, last = null, held = null;
  return (dt, foe, m) => {
    const out = { ...NONE }, dx = foe.x - f.x, dz = foe.z - f.z, gap = Math.hypot(dx, dz) || 1e-6, ux = dx / gap, uz = dz / gap;
    wait -= dt; planFor -= dt; cover -= dt;
    // (By the boards, any way she goes is a little toward the middle.)
    const wall = boardsAt(f.x, f.z), off = Math.max(0, 1 - wall.depth / 3.5) * 1.3;
    const go = (x, z) => { const l = Math.hypot(x, z) || 1, gx = x / l + wall.nx * off, gz = z / l + wall.nz * off, k = Math.hypot(gx, gz) || 1; out.mx = gx / k; out.mz = gz / k; };
    const lean = (x, z) => { out.mx = x; out.mz = z; };
    /** The big one, leaning whichever way it takes: 'toward', 'away', 'across' or 'still'. */
    const big = (way) => { out.mx = out.mz = 0; if (way === 'toward') lean(ux, uz); else if (way === 'away') lean(-ux, -uz); else if (way === 'across') lean(-uz * circle, ux * circle); out.heavy = true; };
    // By the wrist: she has a moment to want it back.
    if (m?.spiral) { if (m.spiral.of === f && held !== m.spiral) { held = m.spiral; if (random() < level.guard * 0.4) out.dodge = true; } return out; }
    // Something coming: seen after as long as it takes her, and once each.
    const coming = foe.move && !foe.move.hit && foe.move.t < foe.move.def.contact && gap < 2.8 ? foe.move : null;
    if (coming && coming !== last && f.able && coming.t * coming.length > level.react * (coming.def.heavy ? 1.2 : 1)) {
      last = coming;
      const u = random(), d = coming.def;
      // (A low one is jumped, if she is quick; a high one, ducked under and answered.)
      if (d.high && u < level.guard * 0.28 * like.sweep) { big('away'); return out; }
      if (!d.over && !d.grabs && u < level.guard * 0.6 * like.cover) cover = coming.length * (d.contact - coming.t) + rand(0.05, 0.3);
      else if (u < level.guard * 0.8 && f.wind > 20) { const side = random() < 0.5 ? 1 : -1; go(-uz * side - ux * 0.4, ux * side - uz * 0.4); out.dodge = true; return out; }
    }
    if (cover > 0) { out.block = true; if (f.wind < 8) cover = 0; return out; }

    if (foe.downed) {
      // She is let up; there are cameras. And while they are on, she may as well be looked at.
      if (gap < 3.3) { go(-ux, -uz); return out; }
      if (random() < dt * 1.6 * like.trick) { out.taunt = true; if (f.speed < 2.4) out.mx = out.mz = 0; }
      return out;
    }
    if (planFor <= 0) {
      planFor = rand(1.2, 2.8);
      circle = random() < 0.5 ? -1 : 1;
      const u = random();
      plan = f.wind < 25 && u < 0.6 ? 'rest' : f.health < f.maxHealth * LACE.below && !f.laced && u < 0.35 ? 'lace' : u < 0.16 * like.fast * level.aggression ? 'charge' : u < 0.3 ? 'circle' : u > 1 - 0.09 * like.trick ? 'show' : 'close';
      if (plan === 'charge' || plan === 'lace' || plan === 'show') planFor = 3.4;
    }
    if (plan === 'lace' || plan === 'show') {
      // Off to where there is time for it.
      if (gap < 5.2) { go(-ux - uz * circle * 0.7, -uz + ux * circle * 0.7); if (gap < 2.4 && f.wind > 40 && random() < dt * 2) out.dodge = true; } else if (plan === 'show' || f.speed < 2.2) { out.taunt = true; planFor = 0; }
      return out;
    }
    if (gap > 5) { go(ux - uz * circle * 0.15, uz + ux * circle * 0.15); if (plan === 'charge' && f.speed > 4.4 && gap < 5.6) out.heavy = true; return out; }
    if (plan === 'charge') {
      // Off round her for some speed, and back through her.
      if (f.speed < 4.4 && gap < 4.6) go(-ux * 0.9 - uz * circle * 0.6, -uz * 0.9 + ux * circle * 0.6); else { go(ux, uz); if (f.speed > 4.3 && gap < 3.8) { out.heavy = true; planFor = 0; } }
      return out;
    }
    if (plan === 'rest') { if (gap < 2.9) go(-ux - uz * circle * 0.8, -uz + ux * circle * 0.8); return out; }
    const near = plan === 'circle' ? 2.1 : 1.2, pull = Math.max(-1, Math.min(1, (gap - near) * 1.6));
    go(ux * pull - uz * circle * 0.55, uz * pull + ux * circle * 0.55);
    if (Math.abs(pull) < 0.3) { out.mx *= 0.6; out.mz *= 0.6; }
    if (f.state === 'strike') { if (f.move.hit && !f.move.def.heavy && random() < dt * 9 * level.aggression) out.light = true; return out; }
    if (wait > 0 || gap > 2.2 || !f.able) return out;
    wait = rand(0.35, 1.05) / level.aggression;
    if (f.wind < 14) { cover = rand(0.2, 0.5); return out; }
    const u = random(), open = ['stagger', 'rocked', 'taunt', 'trick', 'lace'].includes(foe.state);
    if (f.heat >= 100 && (open || u < 0.35)) out.art = true;
    else if (gap > 1.6) { if (u < 0.26 * like.heavy) big('toward'); } else if (open) big(['still', 'still', 'toward', 'across'][Math.floor(random() * 4)]);
    else if (foe.covering > 0 && u < 0.7) { if (u < 0.35) out.kick = true; else big('across'); } else if (u < 0.17 * like.heavy) big('still');
    else if (u < 0.17 * like.heavy + 0.08 * like.sweep) big('away');
    else if (u < 0.27 * like.heavy + 0.08) big(random() < 0.5 ? 'across' : 'toward');
    else if (u < 0.36 + 0.17 * like.grab) out.kick = true;
    else out.light = true;
    return out;
  };
}
