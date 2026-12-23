/**
 * What comes off a figure skating fight: sequins in the air and all over the ice, sparks when two blades meet, snow off the
 * steel, the marks it leaves, tears, a tiara; and what comes down out of the seats: roses, bouquets, and bears.
 */
import { ICE_ORDER } from './skater.js';
import { boardsAt } from './plan.js';

const G = 9.81;
const rand = (a = 0, b = 1) => a + (b - a) * Math.random();
const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export function createFx(GFX, scene, { mirror = null } = {}) {
  const root = new GFX.Group();
  scene.add(root);
  const reflections = new GFX.Group();
  (mirror ?? root).add(reflections);
  const up = new GFX.Vector3(), Q = new GFX.Quaternion();

  // ———— drops and flakes
  /** So many small things in the air at once, each { x, y, z, vx, vy, vz, r, life }. */
  function airborne(geometry, material, most, { drag = 0, land = null } = {}) {
    const mesh = new GFX.InstancedMesh(geometry, material, most), list = [];
    mesh.frustumCulled = false; mesh.renderOrder = 4;
    root.add(mesh);
    return {
      list,
      add(p) { if (list.length >= most) list.shift(); list.push({ age: 0, ...p }); },
      update(dt) {
        const k = Math.exp(-drag * dt);
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.age += dt; p.vy -= G * dt * (p.g ?? 1); p.vx *= k; p.vy *= drag ? k : 1; p.vz *= k;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.y <= 0 || p.age > p.life) { if (p.y <= 0) land?.(p); list.splice(i, 1); }
        }
        mesh.count = 0;
        for (const p of list) mesh.add(p.x, p.y, p.z, p.spin ? p.age * p.spin : 0, p.r * (p.fade ? 1 - p.age / p.life : 1), p.tint);
        mesh.visible = mesh.count > 0;
        mesh.instancePlace.needsUpdate = mesh.instanceLook.needsUpdate = true;
      },
      clear() { list.length = 0; },
    };
  }

  // ———— marks on the ice
  /** A square of ice, `wide` by one. */
  function patch(wide = 1) {
    const flat = new GFX.PlaneGeometry(1, 1), p = flat.getAttribute('position'), n = flat.getAttribute('normal'); for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) * wide, 0, -p.getY(i)); n.setXYZ(i, 0, 1, 0); }
    return flat;
  }
  const flat = patch();
  /** As many marks as `most`, the oldest going as new ones come. */
  function marks(canvas, most, { color, opacity, order, y, geometry = flat, roughness = 0.15 }) {
    const map = new GFX.CanvasTexture(canvas);
    map.anisotropy = 8;
    const mesh = new GFX.InstancedMesh(geometry, new GFX.MeshStandardMaterial({ name: 'marks', map, color: new GFX.Color(color), transparent: true, opacity, depthWrite: false, roughness }), most);
    mesh.frustumCulled = false; mesh.renderOrder = ICE_ORDER + order; mesh.receiveShadow = true;
    root.add(mesh);
    let next = 0;
    return {
      put(x, z, yaw, scale, shade = 1) { mesh.setInstance(next, x, y, z, yaw, scale, [shade, shade, shade]); next = (next + 1) % most; mesh.count = Math.min(most, Math.max(mesh.count, next || most)); mesh.instancePlace.needsUpdate = mesh.instanceLook.needsUpdate = true; mesh.visible = true; },
      clear() { mesh.count = 0; next = 0; mesh.visible = false; },
    };
  }
  const cutCanvas = canvasOf(32, 256);
  { const g = cutCanvas.getContext('2d'), s = g.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.2, 'rgba(255,255,255,1)'); s.addColorStop(0.8, 'rgba(255,255,255,1)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(9, 0, 5, 256); g.globalAlpha = 0.5; g.fillRect(14, 0, 9, 256); }
  const cuts = marks(cutCanvas, 900, { color: '#ffffff', opacity: 0.6, order: 7, y: 0.0062, geometry: patch(0.055), roughness: 0.7 });
  const snowCanvas = canvasOf(128);
  { const g = snowCanvas.getContext('2d'); for (let i = 0; i < 260; i++) { const a = rand(0, 7), d = Math.abs(rand(-1, 1) * rand()) * 60; g.fillStyle = `rgba(255,255,255,${rand(0.2, 0.9)})`; g.beginPath(); g.arc(64 + d * Math.cos(a), 64 + d * Math.sin(a), rand(0.6, 3), 0, 7); g.fill(); } }
  const drift = marks(snowCanvas, 60, { color: '#ffffff', opacity: 0.9, order: 8, y: 0.007, roughness: 0.95 });

  // ———— sequins: thrown, and then underfoot for the rest of the bout
  let shiny = true;
  /** A disc on its edge, near enough, so it flashes as it turns. */
  const disc = (tilt) => { const g = new GFX.CylinderGeometry(1, 1, 0.16, 7); for (const name of ['position', 'normal']) { const p = g.getAttribute(name), c = Math.cos(tilt), s = Math.sin(tilt); for (let i = 0; i < p.count; i++) { const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, px, py * c - pz * s, py * s + pz * c); } } return g; };
  const foil = () => new GFX.MeshStandardMaterial({ name: 'sequins', color: new GFX.Color('#ffffff'), roughness: 0.16, metalness: 0.75, envMapIntensity: 2.2 });
  const LITTER = 700, litter = new GFX.InstancedMesh(disc(0.12), foil(), LITTER);
  litter.frustumCulled = false; litter.count = 0; litter.visible = false;
  root.add(litter);
  let dropped = 0;
  const sequins = airborne(disc(1.1), foil(), 420, { drag: 1.1, land(p) {
    if (boardsAt(p.x, p.z).depth < 0.05) return;
    litter.setInstance(dropped, p.x, 0.008, p.z, p.age * p.spin, p.r, p.tint); dropped = (dropped + 1) % LITTER;
    litter.count = Math.max(litter.count, dropped || LITTER); litter.visible = true; litter.instancePlace.needsUpdate = litter.instanceLook.needsUpdate = true;
  } });
  const sparks = airborne(new GFX.IcosahedronGeometry(1, 0), new GFX.MeshBasicMaterial({ name: 'sparks', color: new GFX.Color('#ffe9a8'), toneMapped: false }), 120, { drag: 0.6 });
  const tears = airborne(new GFX.IcosahedronGeometry(1, 1), new GFX.MeshStandardMaterial({ name: 'tears', color: new GFX.Color('#bfe4ff'), roughness: 0.05, envMapIntensity: 2 }), 80);
  const snow = airborne(new GFX.IcosahedronGeometry(1, 0), new GFX.MeshStandardMaterial({ name: 'snow', color: new GFX.Color('#ffffff'), roughness: 1, emissive: new GFX.Color('#8fa0b0'), emissiveIntensity: 0.35 }), 420, { drag: 1.6 });

  // ———— gear
  const loose = [];
  /** Lets `thing` ({ group, points }) go: thrown at `v`, spinning at `w`. It bounces, slides and stops. */
  function toss(thing, v, w, { bounce = 0.32, grip = 0.09, kind = thing.kind } = {}) {
    root.add(thing.group);
    const twin = new GFX.Group();
    thing.group.traverse((o) => { if (o.isMesh) { const m = new GFX.Mesh(o.geometry, o.material); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.renderOrder = ICE_ORDER - 10; twin.add(m); } });
    reflections.add(twin);
    let r2 = 0;
    for (const p of thing.points) r2 += p[0] ** 2 + p[1] ** 2 + p[2] ** 2;
    r2 = Math.max(0.0015, r2 / Math.max(1, thing.points.length));
    // (Fewer points are enough to bounce it on: those furthest out, every way.)
    const ways = []; for (let i = 0; i < 40; i++) { const y = 1 - 2 * (i + 0.5) / 40, a = i * 2.399963; const s = Math.sqrt(1 - y * y); ways.push([s * Math.cos(a), y, s * Math.sin(a)]); }
    const hull = [...new Set(ways.map((d) => thing.points.reduce((b, p, i) => { const k = p[0] * d[0] + p[1] * d[1] + p[2] * d[2]; return k > b[0] ? [k, i] : b; }, [-1e9, 0])[1]))].map((i) => thing.points[i]);
    const it = { ...thing, twin, hull, kind, v: new GFX.Vector3(...v), w: new GFX.Vector3(...w), r2, bounce, grip, still: 0, asleep: false };
    loose.push(it);
    follow(it);
    if (loose.length > 44) discard(loose[0]);
    return it;
  }
  function follow(it) { it.twin.position.copy(it.group.position); it.twin.quaternion.copy(it.group.quaternion); }
  function discard(it) { loose.splice(loose.indexOf(it), 1); it.group.parent?.remove(it.group); it.twin.parent?.remove(it.twin); if (it.kind === 'crown') it.group.traverse((o) => o.geometry?.dispose()); }
  const r = new GFX.Vector3(), rv = new GFX.Vector3(), n = new GFX.Vector3(), j = new GFX.Vector3(), t = new GFX.Vector3();
  function tumble(it, dt) {
    if (it.asleep) return;
    const { group: g, v: V, w: W } = it;
    V.y -= G * dt;
    g.position.addScaledVector(V, dt);
    const s = W.length();
    if (s > 1e-5) { up.copy(W).multiplyScalar(1 / s); Q.setFromAxisAngle(up, s * dt); g.quaternion.premultiply(Q).normalize(); }
    // Every point of it that is under the ice, or through the boards, is pushed back the way it came.
    let deep = 0, touching = 0;
    const wall = boardsAt(g.position.x, g.position.z);
    const planes = wall.depth < 1.2 ? [[0, 1, 0, 0], [wall.nx, 0, wall.nz, wall.depth]] : [[0, 1, 0, 0]];
    for (const [nx, ny, nz, off] of planes) {
      n.set(nx, ny, nz); deep = 0;
      for (const p of it.hull) {
        r.set(p[0], p[1], p[2]).applyQuaternion(g.quaternion);
        const d = ny ? g.position.y + r.y : off + r.dot(n);
        if (d >= 0.001) continue;
        deep = Math.min(deep, d); touching++;
        rv.copy(W).cross(r).add(V);
        const vn = rv.dot(n);
        if (vn < 0) {
          t.copy(r).cross(n);
          const k = 1 + t.lengthSq() / it.r2, f = -(1 + (vn < -0.5 ? it.bounce : 0)) * vn / k * 0.5;
          t.copy(rv).addScaledVector(n, -vn);
          const slip = t.length();
          j.copy(n).multiplyScalar(f);
          if (slip > 1e-4) j.addScaledVector(t, -Math.min(it.grip * f / slip, 0.4 / k));
          V.add(j);
          W.addScaledVector(rv.copy(r).cross(j), 1 / it.r2);
        }
      }
      if (deep < -0.001) g.position.addScaledVector(n, -deep * 0.6);
    }
    const damp = Math.exp(-(touching ? 1.9 : 0.1) * dt);
    W.multiplyScalar(damp); V.x *= Math.exp(-(touching ? 0.5 : 0.05) * dt); V.z *= Math.exp(-(touching ? 0.5 : 0.05) * dt);
    it.still = V.lengthSq() < 0.02 && W.lengthSq() < 0.25 ? it.still + dt : 0;
    if (it.still > 0.6) it.asleep = true;
    follow(it);
  }

  // ———— out of the seats
  const std = (name, color, o = {}) => new GFX.MeshStandardMaterial({ name, color: new GFX.Color(color), roughness: 0.6, ...o });
  const made = new Map();
  /** One of what they throw, put together once: `draw(ball, rod)`. */
  function pattern(kind, draw) {
    if (!made.has(kind)) {
      const parts = [], points = [];
      const put = (geometry, material, [px, py, pz], turn = [0, 0, 0], scale = [1, 1, 1]) => { parts.push({ geometry, material, p: [px, py, pz], turn, scale }); };
      const ball = (material, x, y, z, r, [sx, sy, sz] = [1, 1, 1]) => { put(new GFX.SphereGeometry(r, 20, 14), material, [x, y, z], [0, 0, 0], [sx, sy, sz]); points.push([x, y - r * sy, z], [x, y + r * sy, z], [x + r * sx, y, z], [x - r * sx, y, z], [x, y, z + r * sz], [x, y, z - r * sz]); };
      /** A cone or a rod standing on (x, y, z), `r1` wide at the top. */
      const rod = (material, x, y, z, r0, r1, tall, turn = [0, 0, 0]) => { put(new GFX.CylinderGeometry(r1, r0, tall, 18, 1, false), material, [x, y + tall / 2, z], turn); for (const [r, h] of [[r0, 0], [r1, tall]]) for (let k = 0; k < 4; k++) points.push([x + r * Math.cos(k * Math.PI / 2), y + h, z + r * Math.sin(k * Math.PI / 2)]); };
      draw(ball, rod);
      const mid = [0, 1, 2].map((c) => points.reduce((s, p) => s + p[c], 0) / points.length);
      made.set(kind, { parts: parts.map((q) => ({ ...q, p: q.p.map((v, c) => v - mid[c]) })), points: points.map((p) => p.map((v, c) => v - mid[c])) });
    }
    const { parts, points } = made.get(kind), group = new GFX.Group();
    for (const q of parts) { const m = new GFX.Mesh(q.geometry, q.material); m.position.set(...q.p); m.rotation.set(...q.turn); m.scale.set(...q.scale); m.castShadow = true; m.receiveShadow = true; group.add(m); }
    return { kind, group, points };
  }
  const red = std('rose', '#c2122c', { roughness: 0.45 }), deep = std('rose heart', '#7d0a1c'), pink = std('pink rose', '#f08aa8'), leaf = std('leaf', '#2f6b34'), wrap = std('wrapping', '#fbf3f6', { roughness: 0.3 }), ribbon = std('ribbon', '#e0407a', { roughness: 0.35 });
  const bloom = (ball, x, y, z, r, m = red) => { ball(deep, x, y + r * 0.25, z, r * 0.62); for (let k = 0; k < 5; k++) { const a = k * 1.2566; ball(m, x + r * 0.42 * Math.cos(a), y + r * (0.05 + 0.1 * (k % 2)), z + r * 0.42 * Math.sin(a), r * 0.6, [0.9, 0.95, 0.9]); } };
  const fur = [std('bear', '#a9713f', { roughness: 0.95 }), std('polar bear', '#f0ece4', { roughness: 0.95 }), std('pink bear', '#ef9dbd', { roughness: 0.95 })], pad = std('muzzle', '#ead7ba', { roughness: 0.9 }), ink = std('button eyes', '#15110f', { roughness: 0.15 });
  const GIFTS = {
    rose: () => pattern('rose', (ball, rod) => { rod(leaf, 0, 0, 0, 0.0045, 0.0045, 0.36); bloom(ball, 0, 0.375, 0, 0.034); for (const s of [-1, 1]) ball(leaf, s * 0.03, 0.17 + s * 0.05, 0, 0.03, [1, 0.3, 0.5]); }),
    bouquet: () => pattern('bouquet', (ball, rod) => { rod(wrap, 0, 0, 0, 0.018, 0.115, 0.34); [[0, 0, 0], [0.062, 0, 0], [-0.03, 0, 0.055], [-0.035, 0, -0.055], [0.02, 0, 0.066], [0.02, 0, -0.068], [-0.068, 0, 0]].forEach(([x, , z], i) => bloom(ball, x, 0.36 + (i ? 0 : 0.03), z, 0.036, i % 3 === 1 ? pink : red)); ball(ribbon, 0.05, 0.13, 0.04, 0.03, [1.3, 0.8, 0.4]); ball(ribbon, -0.05, 0.13, 0.04, 0.03, [1.3, 0.8, 0.4]); ball(ribbon, 0, 0.13, 0.055, 0.016); }),
    ...Object.fromEntries([0, 1, 2].map((n) => [`bear${n}`, () => pattern(`bear${n}`, (ball) => { const m = fur[n]; ball(m, 0, 0.12, 0, 0.105, [1, 1.1, 0.9]); ball(pad, 0, 0.115, 0.045, 0.062, [1, 1.1, 0.9]); ball(m, 0, 0.29, 0.005, 0.085); ball(pad, 0, 0.27, 0.07, 0.036, [1, 0.8, 0.9]); ball(ink, 0, 0.285, 0.102, 0.011); for (const s of [-1, 1]) { ball(m, s * 0.066, 0.36, 0, 0.031, [1, 1, 0.6]); ball(ink, s * 0.031, 0.31, 0.076, 0.0095); ball(m, s * 0.115, 0.17, 0.03, 0.042, [0.85, 1.5, 0.9]); ball(m, s * 0.06, 0.035, 0.09, 0.046, [0.9, 0.9, 1.6]); ball(ribbon, s * 0.032, 0.205, 0.075, 0.024, [1.3, 0.8, 0.5]); } })])),
  };

  const fx = {
    shine(on) { shiny = on; },
    /** Sequins off a costume at `at`, the way the blow went ([x, z]), in its `colors`. */
    sequins(at, way, colors, much = 1) {
      if (!shiny) return;
      const c = new GFX.Color();
      for (let i = 0; i < 9 + 26 * much; i++) { c.set(colors[Math.floor(Math.random() * colors.length)]); sequins.add({ x: at.x + rand(-0.06, 0.06), y: at.y + rand(-0.06, 0.06), z: at.z + rand(-0.06, 0.06), vx: way[0] * rand(0.4, 3) + rand(-1.3, 1.3), vy: rand(0.2, 3.2), vz: way[1] * rand(0.4, 3) + rand(-1.3, 1.3), r: rand(0.005, 0.0105), life: 5, g: 0.6, spin: rand(8, 26), tint: [c.r * 1.3 + 0.1, c.g * 1.3 + 0.1, c.b * 1.3 + 0.1] }); }
    },
    /** Steel on steel. */
    clash(x, y, z) { for (let i = 0; i < 70; i++) { const a = rand(0, 7), s = rand(1, 5.5); sparks.add({ x, y, z, vx: s * Math.cos(a), vy: rand(-1, 3.5), vz: s * Math.sin(a), r: rand(0.004, 0.013), life: rand(0.15, 0.6), fade: true }); } },
    /** One tear, thrown a good deal further than they go. */
    tear(at, yaw) { const s = rand(-0.9, 0.9); tears.add({ x: at.x, y: at.y, z: at.z, vx: Math.sin(yaw + s) * 0.9, vy: rand(0.9, 1.7), vz: Math.cos(yaw + s) * 0.9, r: rand(0.007, 0.012), life: 2 }); },
    /** Snow off the steel at (x, z), going (vx, vz). */
    spray(x, z, vx, vz, much = 1) {
      for (let i = 0; i < 46 * much; i++) { const s = rand(0.25, 0.95); snow.add({ x: x + rand(-0.22, 0.22), y: rand(0.01, 0.08), z: z + rand(-0.22, 0.22), vx: vx * s + rand(-0.7, 0.7), vy: rand(0.5, 2.7) * Math.min(1, much), vz: vz * s + rand(-0.7, 0.7), r: rand(0.006, 0.02), life: rand(0.35, 0.8), g: 0.75, fade: true }); }
      drift.put(x + vx * 0.06, z + vz * 0.06, rand(0, 7), rand(0.7, 1.3) * Math.min(1.1, 0.6 + much * 0.5));
    },
    /** What a blade leaves: half a meter of cut, along `yaw`. */
    cut(x, z, yaw, long = 0.5) { cuts.put(x, z, yaw, long); },
    toss, gift: (kind) => GIFTS[kind](), loose,
    /** A skate at (x, z), going (vx, vz): what is lying there is knocked out from under it. */
    kick(x, z, vx, vz) {
      const s = Math.hypot(vx, vz);
      for (const it of loose) {
        const p = it.group.position, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1e-3, r = it.kind === 'rose' ? 0.1 : 0.22;
        if (d > r || p.y > 0.35) continue;
        it.asleep = false; it.still = 0;
        p.x += dx / d * (r - d) * 0.5; p.z += dz / d * (r - d) * 0.5;
        const go = Math.min(3, 0.5 + s * 0.8);
        it.v.x += (dx / d * go - it.v.x) * 0.5; it.v.z += (dz / d * go - it.v.z) * 0.5;
        if (s > 1.5) { it.v.y = Math.max(it.v.y, 0.3); it.w.y += rand(-4, 4); }
      }
    },
    update(dt) {
      if (dt <= 0) return;
      for (const p of [sequins, sparks, tears, snow]) p.update(dt);
      const steps = Math.min(4, Math.max(1, Math.ceil(dt / 0.009)));
      for (const it of loose) if (!it.asleep) for (let k = 0; k < steps; k++) tumble(it, dt / steps);
    },
    /** A clean sheet: what is lying on it taken off, and (`all`) the ice flooded. */
    clear(all = true) { for (const it of [...loose]) discard(it); for (const p of [sequins, sparks, tears, snow]) p.clear(); if (all) { for (const m of [cuts, drift]) m.clear(); litter.count = dropped = 0; litter.visible = false; } },
  };
  fx.clear();
  return fx;
}
