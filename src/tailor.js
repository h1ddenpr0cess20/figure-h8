/**
 * What she has on, kept where it was put. The engine moves every piece of a costume by the bones alone, so a skirt goes
 * through the thigh that lifts it, a crystal sewn where an arm starts is pulled out to a spike, and a waistband rides up over a
 * sash. This has the last word on the points themselves, once they are posed. No drawing: it runs as well in node.
 */
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WORN = /^(costume|tights)$/, CELL = 0.04;

/** Finds the nearest of the points `list` of `P`, within about CELL: they are sorted into a box of cells by `sort`, whenever they have moved. */
function finder(P, list) {
  const lo = [0, 0, 0], size = [1, 1, 1], cell = new Int32Array(list.length), order = new Int32Array(list.length);
  let from = new Int32Array(1);
  return {
    sort() {
      const hi = [-Infinity, -Infinity, -Infinity];
      lo.fill(Infinity);
      for (const i of list) for (let c = 0; c < 3; c++) { const v = P[3 * i + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
      for (let c = 0; c < 3; c++) size[c] = Math.floor((hi[c] - lo[c]) / CELL) + 1;
      const all = size[0] * size[1] * size[2] + 1;
      if (from.length < all) from = new Int32Array(all); else from.fill(0);
      list.forEach((i, k) => { const at = Math.floor((P[3 * i] - lo[0]) / CELL) + size[0] * (Math.floor((P[3 * i + 1] - lo[1]) / CELL) + size[1] * Math.floor((P[3 * i + 2] - lo[2]) / CELL)); cell[k] = at; from[at]++; });
      for (let k = 1; k < from.length; k++) from[k] += from[k - 1];
      for (let k = list.length - 1; k >= 0; k--) order[--from[cell[k]]] = list[k];
    },
    nearest(x, y, z) {
      const a = Math.floor((x - lo[0]) / CELL), b = Math.floor((y - lo[1]) / CELL), c = Math.floor((z - lo[2]) / CELL), a0 = Math.max(0, a - 1), a1 = Math.min(size[0] - 1, a + 1);
      let least = CELL * CELL, best = -1;
      if (a0 > a1) return best;
      for (let k = Math.max(0, c - 1); k <= Math.min(size[2] - 1, c + 1); k++) for (let j = Math.max(0, b - 1); j <= Math.min(size[1] - 1, b + 1); j++) {
        const row = size[0] * (j + size[1] * k);
        for (let q = from[row + a0], end = from[row + a1 + 1]; q < end; q++) { const o = 3 * order[q], d = (x - P[o]) ** 2 + (y - P[o + 1]) ** 2 + (z - P[o + 2]) ** 2; if (d < least) { least = d; best = order[q]; } }
      }
      return best;
    },
  };
}
const every = (n) => Array.from({ length: n }, (_, i) => i);
/** The nearest of `list` in `P` to each point of `Q` that `fits(point of Q, point of P)`. */
function nearest(Q, P, list, fits = () => true) {
  const out = new Int32Array(Q.length / 3);
  for (let i = 0; i < out.length; i++) {
    let least = Infinity;
    out[i] = -1;
    for (const j of list) { const d = (Q[3 * i] - P[3 * j]) ** 2 + (Q[3 * i + 1] - P[3 * j + 1]) ** 2 + (Q[3 * i + 2] - P[3 * j + 2]) ** 2; if (d < least && fits(i, j)) { least = d; out[i] = j; } }
  }
  return out;
}

/** A skirt, `rows` down and `cols` round, over `body`: the points and normals of what is under it, two lists run together. */
function skirtOver(skirt, lining, body) {
  const { rows, cols } = skirt, wide = cols + 1, n = (rows + 1) * wide, P = skirt.position, N = skirt.normal, L = lining?.position;
  let low = Infinity, high = -Infinity, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { low = Math.min(low, P[3 * i + 1]); high = Math.max(high, P[3 * i + 1]); cx += P[3 * i] / n; cz += P[3 * i + 2] / n; }
  body.gather();
  const near = every(body.P.length / 3).filter((i) => body.P[3 * i + 1] > low - 0.3 && body.P[3 * i + 1] < high + 0.12);
  // What is under each point of it as she stands: something that faces the way it does, so never the far side of a leg.
  const under = nearest(P, body.P, near, (i, j) => { const x = P[3 * i] - cx, z = P[3 * i + 2] - cz; return body.N[3 * j] * x + body.N[3 * j + 2] * z > 0.5 * Math.hypot(x, z); });
  // (Room under it for the lining, but for the top, which is sewn on.)
  const room = Float64Array.from({ length: n }, (_, i) => 0.002 + 0.009 * smooth(0, 0.35, Math.floor(i / wide) / rows));
  const D = new Float64Array(3 * n), E = new Float64Array(3 * n), was = new Float32Array(3 * n), out = new Float32Array(3 * n);
  const find = finder(body.P, near.filter((_, i) => i % 2 === 0)), touched = new Int32Array(n);
  /** Out by whatever it is into her: over what it lay on as she stood, and out of whatever else has come up under it (looked for again if `look`). */
  function push(look) {
    const { P: B, N: M } = body;
    for (let i = 0; i < n; i++) for (let pass = 0; pass < 2; pass++) {
      const o = 3 * i, x = was[o] + D[o], y = was[o + 1] + D[o + 1], z = was[o + 2] + D[o + 2];
      if (pass && look) touched[i] = find.nearest(x, y, z);
      const u = 3 * (pass ? touched[i] : under[i]);
      if (u < 0) continue;
      const deep = room[i] - ((x - B[u]) * M[u] + (y - B[u + 1]) * M[u + 1] + (z - B[u + 2]) * M[u + 2]);
      if (deep > 0) { D[o] += M[u] * deep; D[o + 1] += M[u + 1] * deep; D[o + 2] += M[u + 2] * deep; }
    }
  }
  /** What was pushed takes what is next to it along, so it drapes and does not dent. */
  function drape() {
    for (let r = 0; r <= rows; r++) for (let k = 0; k <= cols; k++) {
      const i = r * wide + k, a = r * wide + (k ? k - 1 : cols - 1), b = r * wide + (k < cols ? k + 1 : 1), up = r ? i - wide : i, down = r < rows ? i + wide : i;
      for (let c = 0; c < 3; c++) E[3 * i + c] = (D[3 * i + c] * 2 + D[3 * a + c] + D[3 * b + c] + D[3 * up + c] + D[3 * down + c]) / 6;
    }
    D.set(E);
  }
  /** Its normals again, from its own two ways across. */
  function relight(P, N) {
    for (let r = 0; r <= rows; r++) for (let k = 0; k <= cols; k++) {
      const i = 3 * (r * wide + k), a = 3 * (r * wide + (k ? k - 1 : cols - 1)), b = 3 * (r * wide + (k < cols ? k + 1 : 1)), u = 3 * (Math.max(0, r - 1) * wide + k), d = 3 * (Math.min(rows, r + 1) * wide + k);
      const ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2], dx = P[d] - P[u], dy = P[d + 1] - P[u + 1], dz = P[d + 2] - P[u + 2];
      const x = ay * dz - az * dy, y = az * dx - ax * dz, z = ax * dy - ay * dx, l = Math.hypot(x, y, z);
      if (l > 1e-12) { N[i] = x / l * turn; N[i + 1] = y / l * turn; N[i + 2] = z / l * turn; }
    }
  }
  // (Which way round the grid goes: so that its normals come out the way they were.)
  let turn = 1;
  { const t = new Float32Array(3 * n); relight(P, t); let s = 0; for (let i = 0; i < 3 * n; i++) s += t[i] * N[i]; turn = s < 0 ? -1 : 1; }
  return () => {
    body.gather();
    was.set(P); out.set(N); D.fill(0);
    find.sort();
    for (let round = 0; round < 4; round++) { push(round % 2 === 0); drape(); drape(); }
    push(true);
    for (let i = 0; i < 3 * n; i++) { P[i] = was[i] + D[i]; if (L) L[i] += D[i]; }
    relight(P, N);
    if (!L) return;
    // (The lining stays the inside of it, wherever the two were pressed together: inside as the bones have it, since in a fold its own normals turn over.)
    for (let i = 0; i < 3 * n; i += 3) { const d = (L[i] - P[i]) * out[i] + (L[i + 1] - P[i + 1]) * out[i + 1] + (L[i + 2] - P[i + 2]) * out[i + 2] + 0.004; if (d > 0) for (let c = 0; c < 3; c++) L[i + c] -= out[i + c] * d; }
    relight(L, lining.normal);
  };
}

/** Which points of a mesh hang together, by its triangles. */
function lumps(index, n) {
  const root = every(n), find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }, out = new Map();
  for (let t = 0; t < index.length; t += 3) for (const e of [1, 2]) root[find(index[t + e])] = find(index[t]);
  for (let i = 0; i < n; i++) { const r = find(i); if (!out.has(r)) out.set(r, []); out.get(r).push(i); }
  return [...out.values()];
}
/** Crystals, each of them whole, on the bit of `cloth` it was sewn to: that point, the way it faces, and one next to it. */
function sewn(gems, cloth) {
  const { position: P, normal: N } = gems, n = P.length / 3;
  // (A stone's faces share no points, only places.)
  const place = new Map(), same = Int32Array.from({ length: n }, (_, i) => { const k = [0, 1, 2].map((c) => Math.round(P[3 * i + c] * 1e5)).join(); if (!place.has(k)) place.set(k, i); return place.get(k); });
  const stones = lumps(Array.from(gems.index, (i) => same[i]), n).filter((l) => l.length > 1), whose = new Int32Array(n).fill(-1);
  stones.forEach((l, s) => { for (const i of l) whose[i] = s; });
  for (let i = 0; i < n; i++) whose[i] = whose[same[i]];
  const mids = new Float64Array(3 * stones.length), count = new Int32Array(stones.length);
  for (let i = 0; i < n; i++) if (whose[i] >= 0) { count[whose[i]]++; for (let c = 0; c < 3; c++) mids[3 * whose[i] + c] += P[3 * i + c]; }
  for (let i = 0; i < mids.length; i++) mids[i] /= count[Math.floor(i / 3)];
  const C = cloth.position, home = nearest(mids, C, every(C.length / 3)), next = new Int32Array(stones.length).fill(-1), at = new Map();
  home.forEach((h, s) => { if (!at.has(h)) at.set(h, []); at.get(h).push(s); });
  for (let t = 0; t < cloth.index.length; t += 3) for (let e = 0; e < 3; e++) for (const s of at.get(cloth.index[t + e]) ?? []) if (next[s] < 0) for (const f of [1, 2]) { const j = cloth.index[t + (e + f) % 3]; if (next[s] < 0 && Math.hypot(...[0, 1, 2].map((c) => C[3 * j + c] - C[3 * home[s] + c])) > 1e-4) next[s] = j; }
  /** The three ways of the cloth at a stone. */
  const frame = (s) => {
    const h = 3 * home[s], j = 3 * Math.max(0, next[s]), M = cloth.normal, z = [M[h], M[h + 1], M[h + 2]], l = Math.hypot(...z) || 1;
    for (let c = 0; c < 3; c++) z[c] /= l;
    const x = [C[j] - C[h], C[j + 1] - C[h + 1], C[j + 2] - C[h + 2]], k = x[0] * z[0] + x[1] * z[1] + x[2] * z[2];
    for (let c = 0; c < 3; c++) x[c] -= z[c] * k;
    const m = Math.hypot(...x) || 1;
    for (let c = 0; c < 3; c++) x[c] /= m;
    return [x, [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], z];
  };
  const own = new Float64Array(3 * n), faces = new Float64Array(3 * n);
  const rest = stones.map((_, s) => frame(s));
  for (let i = 0; i < n; i++) if (whose[i] >= 0) rest[whose[i]].forEach((w, a) => { const h = 3 * home[whose[i]]; for (let c = 0; c < 3; c++) { own[3 * i + a] += (P[3 * i + c] - C[h + c]) * w[c]; faces[3 * i + a] += N[3 * i + c] * w[c]; } });
  return () => {
    const now = stones.map((_, s) => frame(s));
    for (let i = 0; i < n; i++) {
      const s = whose[i];
      if (s < 0) continue;
      const [x, y, z] = now[s], h = 3 * home[s], o = 3 * i;
      for (let c = 0; c < 3; c++) { P[o + c] = C[h + c] + x[c] * own[o] + y[c] * own[o + 1] + z[c] * own[o + 2]; N[o + c] = x[c] * faces[o] + y[c] * faces[o + 1] + z[c] * faces[o + 2]; }
    }
  };
}

/** The top of `trousers`, in under what is tucked into them from the middle of `sash` up. */
function tucked(trousers, sash) {
  const { position: P, normal: N } = trousers, S = sash.position, n = P.length / 3, by = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let low = Infinity, high = -Infinity;
    for (let j = 0; j < S.length; j += 3) if (Math.hypot(S[j] - P[3 * i], S[j + 2] - P[3 * i + 2]) < 0.03) { low = Math.min(low, S[j + 1]); high = Math.max(high, S[j + 1]); }
    if (high > low) by[i] = 0.012 * smooth(low + (high - low) * 0.3, low + (high - low) * 0.7, P[3 * i + 1]);
  }
  return () => { for (let i = 0; i < n; i++) if (by[i]) for (let c = 0; c < 3; c++) P[3 * i + c] -= N[3 * i + c] * by[i]; };
}

/**
 * @param {Array<object>} pieces All she has on, { name, position, normal, index }, their points where they are at rest, every bone as
 *   it was made. They are read again, and changed in place, by what this returns: to be called whenever she has been posed.
 */
export function tailor(pieces) {
  const named = (name) => pieces.find((p) => p.name === name), jobs = [];
  const skirt = named('skirt'), lining = named('skirt lining'), sash = named('sash');
  const under = pieces.filter((p) => WORN.test(p.name));
  // (The skirt is a grid: its top row is round once, the first point of it and the last in the same place.)
  if (skirt && under.length) {
    const P = skirt.position;
    let cols = 1;
    while (cols < P.length / 3 && Math.hypot(P[3 * cols] - P[0], P[3 * cols + 1] - P[1], P[3 * cols + 2] - P[2]) > 1e-5) cols++;
    const rows = P.length / 3 / (cols + 1) - 1;
    if (Number.isInteger(rows) && rows > 0) {
      const size = under.reduce((s, p) => s + p.position.length, 0), body = { P: new Float32Array(size), N: new Float32Array(size), gather() { let o = 0; for (const p of under) { this.P.set(p.position, o); this.N.set(p.normal, o); o += p.position.length; } } };
      jobs.push(skirtOver({ ...skirt, rows, cols }, lining?.position.length === P.length ? lining : null, body));
    }
  }
  if (sash) for (const name of ['trousers', 'trouser stripe']) if (named(name)) jobs.push(tucked(named(name), sash));
  for (const [gems, cloth] of [['skirt hem', skirt], ['crystals', named('costume') ?? named('shirt')]]) if (named(gems) && cloth) jobs.push(sewn(named(gems), cloth));
  return () => { for (const job of jobs) job(); };
}
