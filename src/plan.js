/**
 * The rink on paper: how big it is, and where its boards are. x runs along it, z across; meters. The judges sit at −z, and
 * whoever is waiting for her marks waits for them at +z. Nothing here draws, so a bout can be fought without a page
 * (tools/sim.mjs, the tests).
 */
export const RINK = Object.freeze({
  length: 60, width: 30, corner: 8.5,
  boards: 1.07, kick: 0.2,
  /** Behind the boards at −z: the judges' table. At +z: the kiss and cry, where the marks are waited for. */
  table: [-5.4, 5.4], sofa: [-3, 3],
});

const HX = RINK.length / 2, HZ = RINK.width / 2;

/** How far inside the boards (x, z) is, and the way straight in from the nearest of them: { depth, nx, nz }. */
export function boardsAt(x, z) {
  const qx = Math.abs(x) - (HX - RINK.corner), qz = Math.abs(z) - (HZ - RINK.corner), sx = Math.sign(x) || 1, sz = Math.sign(z) || 1;
  if (qx > 0 && qz > 0) { const l = Math.hypot(qx, qz) || 1; return { depth: RINK.corner - l, nx: -sx * qx / l, nz: -sz * qz / l }; }
  return qx > qz ? { depth: RINK.corner - qx, nx: -sx, nz: 0 } : { depth: RINK.corner - qz, nx: 0, nz: -sz };
}

/** Keeps one of radius `r` at (x, z) on the ice: where she is held to, and what stopped her, if anything did. */
export function hold(x, z, r) {
  const w = boardsAt(x, z);
  if (w.depth >= r) return { x, z, hit: null };
  return { x: x + w.nx * (r - w.depth), z: z + w.nz * (r - w.depth), hit: { nx: w.nx, nz: w.nz } };
}

/**
 * The way round the boards, `out` meters outside them, in steps of about `step`: [{ x, z, nx, nz, s }, ...], closed (the last
 * is the first again), (nx, nz) the way in and `s` how far round. It starts at the middle of the +z side and goes toward +x.
 */
export function round(out = 0, step = 0.5) {
  const pts = [], R = RINK.corner + out, ax = HX - RINK.corner, az = HZ - RINK.corner;
  const straight = (x0, z0, x1, z1, nx, nz) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / step)); for (let i = 0; i < n; i++) pts.push({ x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n, nx, nz }); };
  const bend = (cx, cz, from) => { const n = Math.max(4, Math.round(R * Math.PI / 2 / step)); for (let i = 0; i < n; i++) { const a = from - Math.PI / 2 * i / n; pts.push({ x: cx + R * Math.cos(a), z: cz + R * Math.sin(a), nx: -Math.cos(a), nz: -Math.sin(a) }); } };
  straight(0, HZ + out, ax, HZ + out, 0, -1);
  bend(ax, az, Math.PI / 2);
  straight(HX + out, az, HX + out, -az, -1, 0);
  bend(ax, -az, 0);
  straight(ax, -HZ - out, -ax, -HZ - out, 0, 1);
  bend(-ax, -az, -Math.PI / 2);
  straight(-HX - out, -az, -HX - out, az, 1, 0);
  bend(-ax, az, Math.PI);
  straight(-ax, HZ + out, 0, HZ + out, 0, -1);
  pts.push({ ...pts[0] });
  let s = 0;
  pts.forEach((p, i) => { if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z); p.s = s; });
  return pts;
}
/** Where on `path` (from `round`) `s` meters round it is. */
export function along(path, s) {
  const all = path.at(-1).s;
  s = ((s % all) + all) % all;
  let lo = 0, hi = path.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path[m].s <= s) lo = m; else hi = m; }
  const a = path[lo], b = path[hi], k = (s - a.s) / (b.s - a.s || 1), m = (u, v) => u + (v - u) * k;
  const l = Math.hypot(m(a.nx, b.nx), m(a.nz, b.nz)) || 1;
  return { x: m(a.x, b.x), z: m(a.z, b.z), nx: m(a.nx, b.nx) / l, nz: m(a.nz, b.nz) / l, s };
}
