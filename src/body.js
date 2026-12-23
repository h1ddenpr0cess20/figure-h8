/** Between a skater in a bout (fighter.js) and her body (skater.js): poses it as she stands, and leaves what steel leaves on ice. */
const MIX = 0.13;
/** Clips that begin where another one ends, near enough that it is only a blink from one to the other. */
const QUICK = new Set(['slap', 'backhand', 'pick', 'highkick', 'whack']);

export function createBody(GFX, { fighter: f, entry, fx, sound }) {
  const { skater } = entry, v = new GFX.Vector3(), feet = { L: null, R: null };
  let clock = 0, mix = 1, over = MIX, clip = null, cut = false, lean = [0, 0], went = 0, beat = 0, tears = 0, spun = 0;
  skater.shed = (why, things) => {
    const r = (k) => (Math.random() - 0.5) * k, w = body.blow ?? [0, 0];
    for (const t of things) { fx.toss(t, [w[0] * 2 + r(1), 2.8 + r(1), w[1] * 2 + r(1)], [r(14), r(14), r(14)], { bounce: 0.45, kind: 'crown' }); body.lost = true; }
  };
  const body = {
    fighter: f, entry, skater,
    /** The way the last blow to her went: where her tiara and her sequins go. */
    blow: null, lost: false,
    head: (out) => skater.point('head', [0, 0.04, 0.1], out),
    chest: (out) => skater.point('chest', [0, 0.05, 0.12], out),
    /** Sequins off her costume, `much` of them, from where she was hit. */
    shine(at, much) { const c = f.def.design.colors; fx.sequins(at, body.blow ?? [0, 0], [c.Costume, c.Skirt, c.Trim, c.Crystals ?? '#ffffff'], much); },
    update(dt, other, { pair = null, first = true } = {}) {
      const look = f.look();
      clock += dt;
      // (Skating, she goes from one thing to another within the one state: from a stride to a glide to a stop.)
      if (f.turned || look.state.clip !== clip) { over = QUICK.has(look.state.clip) ? 0.08 : f.turned ? MIX : 0.24; f.turned = false; clip = look.state.clip; cut = true; mix = 0; }
      const [a, b] = look.lean ?? [0, 0], k = 1 - Math.exp(-14 * dt);
      lean = [lean[0] + (a - lean[0]) * k, lean[1] + (b - lean[1]) * k];
      // A little of a lean is all of her, over on her edges; the rest is from the waist.
      const edges = lean.map((x) => Math.min(0.13, Math.max(-0.13, x)));
      mix = Math.min(1, mix + dt / over);
      skater.pose(mix < 1 ? { ...look.state, from: 'frozen', mix } : look.state, [f.x, f.z, f.yaw, ...edges], { pair, first, foe: other?.skater, aim: Boolean(look.foe) && !other.fighter.downed && Math.hypot(other.fighter.x - f.x, other.fighter.z - f.z) < 1.9, down: f.downed, clock, cut, bend: [lean[0] - edges[0], lean[1] - edges[1]], armed: clip === 'whack' || Boolean(f.def.goon && !['spiraling', 'fall', 'down', 'getup', 'out', 'lace'].includes(f.state)) });
      cut = false;
      // What her steel leaves on the ice, and the sound of it.
      const speed = Math.hypot(f.vx, f.vz);
      went += speed * dt;
      if (went > 0.3 && !['fall', 'down', 'out', 'getup', 'spiraled'].includes(f.state)) { went = 0; if (skater.stood) for (const S of ['L', 'R']) { skater.point(`foot${S}`, [0, 0, 0], v); const p = feet[S]; if (p && v.y < 0.24) { const dx = v.x - p[0], dz = v.z - p[1], l = Math.hypot(dx, dz); if (l > 0.08 && l < 0.9) fx.cut((v.x + p[0]) / 2, (v.z + p[1]) / 2, Math.atan2(dx, dz), l * 1.5); } feet[S] = [v.x, v.z]; } }
      // (A spin leaves its own: a small round flower, and a little snow.)
      const spinning = (f.state === 'trick' && !f.trick.def.jump) || f.state === 'spiraling' || (f.state === 'strike' && ['camelstorm', 'twizzle', 'sweep'].includes(clip));
      spun = spinning ? spun + dt : 0;
      if (spun > 0.09) { spun = 0; const turn = Math.random() * 7; fx.cut(f.x + 0.05 * Math.cos(turn), f.z + 0.05 * Math.sin(turn), turn, 0.22); }
      const step = Math.floor((f.stride ?? 0) / 0.65);
      if (step !== beat) { beat = step; if (f.pushing && speed > 1.5) sound.stride(Math.min(1.3, speed / 5)); }
      if (skater.stood) for (const S of ['L', 'R']) { skater.point(`foot${S}`, [0, -0.05, 0.05], v); if (v.y < 0.3) fx.kick(v.x, v.z, f.vx, f.vz); }
      if (clip === 'sob' && skater.stood) { tears -= dt; if (tears < 0) { tears = 0.09; fx.tear(skater.point('head', [Math.random() < 0.5 ? 0.03 : -0.03, 0.05, 0.1], v), f.yaw); } }
    },
    /** The bout is over with: what she lost in it she gets back before the next. */
    done() { skater.shed = null; if (body.lost) entry.dirty = true; },
  };
  return body;
}
