// 3D model of the Tiger four-container lunch jar, proportioned from the product
// photos and the published capacities (rice 0.61 L, side dish 0.30 L x2, soup 0.27 L).
// Units: centimetres. Lid internals are simplified.
import * as THREE from "three";

export const V = THREE.Vector3;
const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
export const mixn = (a, b, f) => a + (b - a) * f;
export const rnd = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };

// ---- value noise -----------------------------------------------------------
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = v => v * v * (3 - 2 * v), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = mixn;
  return L(L(L(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), L(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    L(L(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), L(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w) * 2 - 1;
}

// ---- materials -------------------------------------------------------------
export const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .4, metalness: 0, side: THREE.DoubleSide, ...o });
function canvasTex(size, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grainTex = canvasTex(512, (x, n) => {
  const d = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 118 + 34 * rnd(i, 1); d.data.set([v, v, v, 255], i * 4); }
  x.putImageData(d, 0, 0);
}, false);
grainTex.repeat.set(10, 6);
const loadTex = (url, srgb) => new Promise((res, rej) => new THREE.TextureLoader().load(url, t => {
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t);
}, undefined, () => rej(new Error("missing " + url))));
const logoTex = await loadTex("assets/logo-plate.png", true);
const latchTex = canvasTex(1024, (x, n) => {                  // SAHARA emboss, outlined italic as on the real latch
  x.fillStyle = "#777"; x.fillRect(0, 0, n, n); x.filter = "blur(2px)";
  x.setTransform(1, 0, -.32, 1, n * .16, 0); x.font = "600 200px Inter, Arial"; x.textAlign = "center"; x.textBaseline = "middle";
  x.strokeStyle = "#fff"; x.lineWidth = 9; x.lineJoin = "round"; x.strokeText("SAHARA", n / 2, n * .5, n * .84); x.setTransform(1, 0, 0, 1, 0, 0);
}, false);

export const M = {
  body: phys("#cdbfb8", { metalness: .5, roughness: .4, clearcoat: .35, clearcoatRoughness: .25, bumpMap: grainTex, bumpScale: .12 }),
  jarLid: phys("#d3cbc2", { roughness: .27, clearcoat: .5, clearcoatRoughness: .18 }),
  grey: phys("#3f4649", { roughness: .38, clearcoat: .15, clearcoatRoughness: .3 }),
  greyCut: phys("#666e73", { roughness: .8 }),
  ivory: phys("#d3d4c6", { roughness: .36, clearcoat: .15, clearcoatRoughness: .35 }),
  ivoryCut: phys("#e2e2d6", { roughness: .85 }),
  milk: phys("#f3f3f0", { roughness: .42 }),
  milkPanel: phys("#dcdad2", { roughness: .5 }),
  steel: phys("#c9ccce", { metalness: 1, roughness: .27 }),
  steelCut: phys("#8e9398", { metalness: .4, roughness: .6 }),
  gasket: phys("#22262a", { roughness: .7 }),
  broth: phys("#c04e1c", { roughness: .08, clearcoat: 1, clearcoatRoughness: .04 }),
  plate: phys("#ffffff", { map: logoTex, roughness: .35 }),
  latch: phys("#3f4649", { roughness: .38, clearcoat: .15, bumpMap: latchTex, bumpScale: 3 }),
};
export function group(p) { const g = new THREE.Group(); if (p) p.add(g); return g; }
export function mesh(p, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; p.add(m); return m;
}

// ---- revolved solids -------------------------------------------------------
// Profile points: [r, y, cornerRadius, flag]. flag 1 marks vertices moved by dy(x, z).
function soften(pts) {
  const out = [];
  pts.forEach((p, i) => {
    const a = pts[i - 1], b = pts[i + 1], c = p[2] || 0;
    if (!c || !a || !b) { out.push([p[0], p[1], p[3] || 0]); return; }
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const da = Math.min(c, la * .5) / la, db = Math.min(c, lb * .5) / lb;
    const A = [p[0] + (a[0] - p[0]) * da, p[1] + (a[1] - p[1]) * da], B = [p[0] + (b[0] - p[0]) * db, p[1] + (b[1] - p[1]) * db];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7, u = 1 - t;
      out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1], p[3] || 0]);
    }
  });
  return out;
}
function densify(pts, step, dense) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(L / (!(a[2] && b[2]) ? (dense ? step : Math.max(step, 1.2)) : i < pts.length / 2 ? step : step * 5)));   // fine rings only on the sculpted top
    for (let k = 1; k <= n; k++) out.push([mixn(a[0], b[0], k / n), mixn(a[1], b[1], k / n), a[2] && b[2] ? 1 : k === n ? b[2] : 0]);
  }
  return out;
}
// part: "full" | "back" (z<0, with the section filled at z=0) | "front" (z>0, no section)
export function rev(parent, profile, mat, o = {}) {
  const { seg = 192, part = "full", rad = null, dy = null, step = 1.2, cutMat = null } = o;
  const pts = densify(soften(profile), step, !dy), n = pts.length;
  const t0 = part === "back" ? Math.PI / 2 : part === "front" ? -Math.PI / 2 : 0;
  const len = part === "full" ? TAU : Math.PI, S = part === "full" ? seg : seg / 2;
  const at = (i, th) => {
    let [r, y, f] = pts[i];
    if (rad) r = rad(th, y, r);
    const x = r * Math.sin(th), z = r * Math.cos(th);
    if (dy && f) y += dy(x, z);
    return [x, y, z];
  };
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= S; j++) for (let i = 0; i < n; i++) {
    pos.push(...at(i, t0 + len * j / S)); uv.push((part === "full" ? j / S : j / S / 2), pts[i][1] / 20);
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  if (part === "full") {
    const N = g.attributes.normal;
    for (let i = 0; i < n; i++) {
      const b = S * n + i, v = new V(N.getX(i) + N.getX(b), N.getY(i) + N.getY(b), N.getZ(i) + N.getZ(b)).normalize();
      N.setXYZ(i, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z);
    }
  }
  mesh(parent, g, mat);
  if (part === "back") for (const th of [Math.PI / 2, Math.PI * 1.5]) {
    const sh = new THREE.Shape(pts.map((_, i) => { const p = at(i, th); return new THREE.Vector2(p[0], p[1]); }));
    mesh(parent, new THREE.ShapeGeometry(sh), cutMat || mat);
  }
}
// Rounded slab wrapped on a cylinder of radius R (faces +z)
function bentSlab(parent, w, h, d, R, mat, rr = .3) {
  const nx = 40, ny = 30, pos = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, v = j / ny * 2 - 1;
    const e = Math.sin(u * Math.PI / 2), f = Math.sin(v * Math.PI / 2);      // denser near the edges
    const x = e * w / 2, y = f * h / 2;
    const ed = Math.min(w / 2 - Math.abs(x), h / 2 - Math.abs(y));
    const k = clamp(ed / rr), z = d * Math.sqrt(1 - (1 - k) * (1 - k));
    const a = x / R; pos.push((R + z) * Math.sin(a), y, (R + z) * Math.cos(a)); uv.push(e / 2 + .5, f / 2 + .5);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return mesh(parent, g, mat);
}

// ---- rice container: tall, four tapering flats, drop-on lid ------------------
export const RICE = { h: 8, ri: 4.95, lidH: .95 };
export function riceBowl(part = "full") {
  const g = group();
  const flat = (th, y, r) => {
    if (r < 4.9 || y > 6.4) return r;
    const d = 5.2 - .4 * Math.pow(clamp((6.4 - y) / 6.4), 1.15);
    let c = 0; for (let k = 0; k < 4; k++) c = Math.max(c, Math.cos(th - (.62 + k * Math.PI / 2)));
    return Math.min(r, d / c);
  };
  rev(g, [[0, .1], [4.4, .1], [4.6, 0, .1], [5.22, 0, .35], [5.25, 7.0], [5.28, 8, .1], [4.98, 8, .08], [4.95, 7.0], [4.72, .47, .5], [0, .45]],
    M.ivory, { part, rad: flat, seg: 288, step: .35, cutMat: M.ivoryCut });
  return g;
}
const riceWell = (x, z) => {                         // two crescent wells either side of a bossed grip
  const r = Math.hypot(x * 1.0, z * 1.12);
  const bar = .62 + .62 * Math.exp(-Math.pow(x / 1.05, 2)) + .12 * Math.abs(x);
  return -.72 * ss(3.3, 3.05, r) * ss(bar, bar + .3, Math.abs(z));
};
export function riceLid(part = "full", gap = 0) {
  const g = group();
  rev(g, [[0, .86, 0, 1], [3.9, .86, 0, 1], [4.75, .86, .08], [4.85, 1.0, .06], [5.2, 1.0, .1], [5.26, .84, .05], [5.18, .76, .04], [5.36, .68, .08], [5.36 + gap, gap - .3, .1], [5.29 + gap, gap - .3, .03], [5.29 + gap, gap, .03],
    [4.72 - gap, gap, .05], [4.68 - gap, -.95, .1], [4.45, -.95, .1], [4.4, .1, .3], [3.9, .6, 0, 1], [0, .6, 0, 1]],
    M.grey, { part, dy: riceWell, step: .06, seg: 448, cutMat: M.greyCut });
  return g;
}
// ---- soup bowl: ribbed, flanged, threaded neck, screw lid with a gasket ------
export const SOUP = { h: 4.4, ri: 4.98, lidH: 1.1 };
export function soupBowl(part = "full") {
  const g = group();
  const ribs = (th, y, r) => {
    if (y > 3.0 || y < .5 || r < 5.1) return r;
    let e = 0; for (let k = 0; k < 8; k++) { const a = Math.atan2(Math.sin(th - k * TAU / 8 - .2), Math.cos(th - k * TAU / 8 - .2)); e = Math.max(e, ss(.045, .02, Math.abs(a))); }
    return r + .11 * e * ss(.5, .95, y) * ss(3.0, 2.85, y);
  };
  rev(g, [[0, .1], [3.7, .1], [3.9, 0, .1], [4.75, 0, .5], [5.36, .8, .7], [5.46, 3.15, .05], [5.84, 3.2, .1], [5.84, 3.45, .1], [5.3, 3.49, .05],
    [5.3, 3.63, .03], [5.44, 3.71, .06], [5.3, 3.79, .03], [5.3, 3.97, .03], [5.44, 4.05, .06], [5.3, 4.13, .03], [5.28, 4.4, .08], [5.0, 4.4, .08], [4.98, 1.0], [4.4, .35, .5], [0, .32]],
    M.ivory, { part, rad: ribs, seg: 384, step: .4, cutMat: M.ivoryCut });
  return g;
}
const soupWell = (x, z) => {                         // wide grip bar, two deep D-shaped wells
  const r = Math.hypot(x, z);
  const deep = mixn(.75, 1.0, clamp((Math.abs(z) - 1.6) / 2));
  return -.95 * deep * ss(4.1, 3.85, r) * ss(1.56, 1.9, Math.abs(z)) - .07 * ss(3.7, 3.5, r) * ss(1.45, 1.35, Math.abs(z));
};
export function soupLid(part = "full") {
  const g = group();
  const facets = (th, y, r) => (r > 5.7 && y < .7 ? r - .03 * Math.pow(Math.abs(Math.sin(th * 7)), 6) : r);
  rev(g, [[0, 1.02, 0, 1], [4.4, 1.02, 0, 1], [5.05, 1.02, .2], [5.55, .95, .3], [5.86, .62, .25], [5.9, -.84, .1], [5.52, -.84, .06],
    [5.5, -.72, .03], [5.36, -.64, .05], [5.5, -.55, .03], [5.5, -.38, .03], [5.36, -.3, .05], [5.5, -.2, .03], [5.48, .12, .06], [4.4, .12, .1], [4.3, .72, 0, 1], [0, .72, 0, 1]],
    M.grey, { part, dy: soupWell, rad: facets, step: .055, seg: 448, cutMat: M.greyCut });
  rev(g, [[4.92, .12], [4.92, 0, .05], [5.4, 0, .05], [5.4, .12]], M.gasket, { part });
  return g;
}
// ---- side-dish bowl with a milky press-on lid -------------------------------
export const DISH = { h: 3.6, ri: 5.1, lidH: .35 };
export function dishBowl() {
  const g = group();
  rev(g, [[0, .12], [4.5, .12], [4.6, 0, .08], [4.95, 0, .12], [5.2, .35, .12], [5.36, 3.3, .05], [5.46, 3.38, .05], [5.46, 3.6, .1], [5.16, 3.6, .08], [5.1, 3.2], [4.95, .6, .4], [0, .4]],
    M.ivory, { step: .5, seg: 224 });
  return g;
}
export function dishLid() {
  const g = group();
  rev(g, [[4.7, .14], [4.8, .14, .06], [4.95, .36, .14], [5.55, .38, .16], [5.72, .14, .12], [5.7, -.38, .1], [5.5, -.38, .06], [5.48, .05, .06], [5.05, .05, .05], [4.95, -.12, .06], [0, -.12]], M.milk, { seg: 224, step: .6 });
  rev(g, [[0, .14], [4.75, .14]], M.milkPanel, { seg: 96, step: .8 });
  const oct = (th, y, r) => { if (r < 1) return r; const a = TAU / 12; const d = ((th % a) + a) % a - a / 2; return Math.min(r, r * .985 / Math.cos(d)); };
  rev(g, [[0, .8], [1.62, .8, .14], [1.74, .1, .05]], M.milk, { rad: oct, seg: 224 });
  return g;
}

// ---- insulated jar ----------------------------------------------------------
export const JAR = { floor: .9, mouth: 19.6, h: 26.5 };
export function jarBody(part = "full") {
  const g = group();
  const c = { part, step: 1.5, seg: 256 };
  rev(g, [[0, .15], [5.9, .15], [6.1, 0, .1], [6.55, 0, .15], [6.62, .5, .2], [6.42, .75, .2], [6.33, 8], [6.36, 13.8], [6.66, 17.4], [6.5, 17.4], [6.18, 13.8], [6.14, 8], [6.2, .8, .4], [0, .45]],
    M.body, { ...c, cutMat: M.steelCut });
  rev(g, [[0, .7], [5.7, .7, .3], [6.0, 1.1, .3], [6.0, 19.3], [5.93, 19.3], [5.92, 1.2, .3], [5.6, .85, .2], [0, .85]], M.steel, { ...c, cutMat: M.steelCut });
  rev(g, [[6.0, 17.3], [6.7, 17.3, .04], [6.86, 17.5, .12], [6.92, 19.45, .12], [6.55, 19.6, .1], [6.45, 20.1, .1], [6.05, 20.1, .1], [5.94, 19.2, .1]], M.grey, { ...c, cutMat: M.greyCut });
  if (part !== "back") {
    const p = bentSlab(g, 4, 1.29, .05, 6.4, M.plate, .1); p.position.y = 1.75;
  }
  if (part !== "front") for (const s of [-1, 1]) {
    const a = mesh(g, new THREE.CylinderGeometry(.34, .34, 1.1, 32), M.grey, s * 7.2, 18.8, 0); a.rotation.z = Math.PI / 2;
    const cap = mesh(g, new THREE.SphereGeometry(.56, 32, 20), M.grey, s * 7.8, 18.8, 0); cap.scale.set(.42, 1, 1);
  }
  return g;
}
export function jarLid(part = "full") {                      // origin at the seam, y = JAR.mouth
  const g = group();
  rev(g, [[0, 6.9], [4.4, 6.82], [5.5, 6.7, 1.0], [6.66, 5.9, 1.3], [6.76, 3], [6.86, 0, .1], [6.55, 0, .05], [6.45, 3], [6.3, 5.4, 1.1], [5.2, 6.05, .8], [0, 6.3]],
    M.jarLid, { part, step: .8, seg: 256, cutMat: M.ivoryCut });
  if (part !== "back") for (const s of [-1, 1]) {
    const h = group(g); h.rotation.y = s * .42;
    const r = bentSlab(h, .62, 3.1, .5, 6.62, M.jarLid, .3); r.position.y = 1.6; r.rotation.x = -.012;
  }
  return g;
}
export function jarLatch() {                                 // origin at its lower edge
  const g = group();
  const s = bentSlab(g, 4.75, 3.9, .42, 6.8, M.latch, .2); s.position.y = 1.95;
  const b = bentSlab(g, 4.5, 3.7, .1, 6.72, M.grey, .1); b.position.y = 1.95;
  g.userData.pivot = 6.9;
  return g;
}

// ---- food -------------------------------------------------------------------
export function lump(r, amp, freq, seed, detail = 24) {
  const g = new THREE.SphereGeometry(r, detail * 2, detail), p = g.attributes.position, v = new V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const k = noise(n.x * freq + seed, n.y * freq, n.z * freq) + .45 * noise(n.x * freq * 2.7, n.y * freq * 2.7 + seed, n.z * freq * 2.7);
    v.addScaledVector(n, amp * k); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
// Rice: a mound of individual grains that can fall into place
export function riceFill(R, count = 3900) {
  const g = group();
  const mound = r => .95 * (1 - Math.pow(r / R, 2.4)) + .12;
  const geo = new THREE.CapsuleGeometry(.128, .4, 3, 6);
  const mat = phys("#f6f3ea", { roughness: .38, clearcoat: .25, clearcoatRoughness: .4 });
  const im = new THREE.InstancedMesh(geo, mat, count);
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  const base = rev(g, [[0, 1.0], [R * .5, .84], [R * .8, .42], [R, 0], [R, -4], [0, -4]], phys("#ebe7da", { roughness: .8 }), { seg: 64 });
  const it = [];
  for (let i = 0; i < count; i++) {
    const r = R * .985 * Math.sqrt((i + .5) / count), a = i * 2.39996;
    it.push({ x: r * Math.cos(a), z: r * Math.sin(a), y: mound(r) + .12 * (rnd(i, 2) - .35) + .1 * noise(r * Math.cos(a), 3, r * Math.sin(a)), d: rnd(i, 7),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + .75 * (rnd(i, 3) - .5), 0, rnd(i, 4) * TAU)), s: .85 + .3 * rnd(i, 5) });
  }
  const m = new THREE.Matrix4(), p = new V(), s = new V();
  // f: 0 = still in the air, 1 = settled
  let last = -1;
  g.userData.fill = f => {
    if (f === last) return; last = f;
    for (let i = 0; i < count; i++) {
      const o = it[i], k = clamp((f - o.d * .72) / .28), e = 1 - k * k;
      p.set(o.x * (1 - .6 * e), o.y - (1 - f) * 4.2 * (1 - e) + e * 15, o.z * (1 - .6 * e));
      s.setScalar(k <= 0 ? .0001 : o.s); m.compose(p, o.q, s); im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
    g.children.forEach(c => { if (c !== im) { c.position.y = -(1 - f) * 4.4; c.visible = f > .12; } });
  };
  g.userData.fill(1);
  return g;
}
const brothMap = canvasTex(1024, (x, n) => {
  x.fillStyle = "#ad4418"; x.fillRect(0, 0, n, n);
  const d = x.getImageData(0, 0, n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = noise(i / 70, j / 70, 1) * .6 + noise(i / 22, j / 22, 4) * .4, o = 4 * (i + j * n);
    d.data[o] = 172 + 34 * k; d.data[o + 1] = 66 + 32 * k; d.data[o + 2] = 22 + 14 * k;
  }
  x.putImageData(d, 0, 0);
  for (let i = 0; i < 260; i++) {
    x.fillStyle = `rgba(236,140,50,${.18 + .3 * rnd(i, 1)})`; x.beginPath();
    x.arc(rnd(i, 2) * n, rnd(i, 3) * n, 2 + 9 * rnd(i, 4) ** 3, 0, TAU); x.fill();
  }
});
export function brothSurface(R) {                             // origin at the liquid level
  const g = group();
  const geo = new THREE.CircleGeometry(R, 96); geo.rotateX(-Math.PI / 2);
  const s = mesh(g, geo, phys("#ffffff", { map: brothMap, roughness: .1, clearcoat: .8, clearcoatRoughness: .05 })); s.castShadow = false;
  const bits = group(g), mats = [phys("#e07a1c", { roughness: .4 }), phys("#d9c48c", { roughness: .5 }), phys("#8a9a3a", { roughness: .5 })];
  for (let i = 0; i < 15; i++) {
    const r = R * .82 * Math.sqrt(rnd(i, 11)), a = i * 2.4;
    const m = mesh(bits, lump(.34 + .2 * rnd(i, 12), .1, 1.6, i, 12), mats[i % 3], r * Math.cos(a), -.14, r * Math.sin(a)); m.scale.y = .62;
  }
  const leafM = phys("#3f7a2c", { roughness: .5 });
  for (let i = 0; i < 6; i++) {
    const L = new THREE.PlaneGeometry(1.25, .6, 14, 8), p = L.attributes.position;
    for (let k = 0; k < p.count; k++) { const u = p.getX(k) / .625, v = p.getY(k); p.setXYZ(k, p.getX(k), .06 + .1 * v * v * 6 + .05 * Math.sin(u * 5), v * Math.sqrt(Math.max(0, 1 - u * u)) * (1.15 - .3 * u)); }
    L.computeVertexNormals();
    const r = R * .62 * Math.sqrt(rnd(i, 31)), a = i * 1.9 + .6; const m = mesh(bits, L, leafM, r * Math.cos(a), .02, r * Math.sin(a)); m.rotation.y = i * 1.3;
  }
  g.userData.bits = bits;
  return g;
}
function lettuce(seed, size = 3.4) {
  const nu = 60, nv = 24, pos = [], col = [], idx = [], a = new THREE.Color("#b9cf6b"), b = new THREE.Color("#3f8a22"), c = new THREE.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = j / nv, th = (i / nu - .5) * 2.3, r = size * v;
    const ruff = Math.pow(v, 3) * (.42 * Math.sin(i * .85 + seed) + .25 * Math.sin(i * 1.9 + seed * 2));
    pos.push(r * Math.sin(th) * .8, r * Math.cos(th) * (1 + .05 * Math.sin(i * .7)), ruff - .35 * v * v * size * .5);
    c.copy(a).lerp(b, Math.pow(v, 1.3) * (.8 + .2 * Math.sin(i * .6))); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, w = q + nu + 1; idx.push(q, w, q + 1, w, w + 1, q + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, phys("#ffffff", { vertexColors: true, roughness: .48, clearcoat: .2 }));
}
function broccoli(seed, r = 1.15) {
  const g = group();
  const st = mesh(g, new THREE.CylinderGeometry(r * .36, r * .28, r * 1.3, 18), phys("#a5bf6d", { roughness: .6 }), 0, -r * .5, 0);
  const mat = phys("#ffffff", { roughness: .85, vertexColors: true });
  const deep = new THREE.Color("#1f4d14"), lite = new THREE.Color("#4f8a2b"), c = new THREE.Color();
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, e = Math.sqrt((i + .3) / 13), geo = new THREE.SphereGeometry(r * .43, 30, 20), p = geo.attributes.position, col = [], v = new V();
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k); const n = v.clone().normalize(), q = 8.5;
      const b = Math.abs(noise(n.x * q + i, n.y * q + seed, n.z * q)), h = 1 - Math.min(1, b * 2.4);
      v.addScaledVector(n, r * (.09 * (1 - h) )); p.setXYZ(k, v.x, v.y, v.z); c.copy(deep).lerp(lite, 1 - h); col.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    mesh(g, geo, mat, r * .78 * e * Math.cos(a), r * (.5 - .5 * e * e), r * .78 * e * Math.sin(a));
  }
  return g;
}
function citrusSlice(r, rind, flesh, core) {
  const tex = canvasTex(512, (x, n) => {
    const c = n / 2; x.fillStyle = rind; x.fillRect(0, 0, n, n);
    x.fillStyle = core; x.beginPath(); x.arc(c, c, c * .9, 0, TAU); x.fill();
    for (let i = 0; i < 10; i++) {
      x.save(); x.translate(c, c); x.rotate(i * TAU / 10); const g = x.createLinearGradient(0, 0, c, 0); g.addColorStop(0, flesh[0]); g.addColorStop(1, flesh[1]); x.fillStyle = g;
      x.beginPath(); x.moveTo(c * .1, 0); x.lineTo(c * .82, -c * .22); x.quadraticCurveTo(c * .9, 0, c * .82, c * .22); x.closePath(); x.fill(); x.restore();
    }
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .45, 64), [phys(rind, { roughness: .5 }), phys("#fff", { map: tex, roughness: .25, clearcoat: .5 }), phys("#fff", { map: tex, roughness: .25, clearcoat: .5 })]);
  return m;
}
function kiwiSlice(r) {
  const tex = canvasTex(512, (x, n) => {
    const c = n / 2, g = x.createRadialGradient(c, c, 0, c, c, c); g.addColorStop(0, "#eef0c4"); g.addColorStop(.24, "#dfe6a0"); g.addColorStop(.34, "#8fbb35"); g.addColorStop(.92, "#7aa82a"); g.addColorStop(1, "#6b5a2c");
    x.fillStyle = g; x.fillRect(0, 0, n, n); x.fillStyle = "#1d1a12";
    for (let i = 0; i < 44; i++) { x.save(); x.translate(c, c); x.rotate(i * TAU / 44); x.beginPath(); x.ellipse(c * (.4 + .09 * (i % 3)), 0, 10, 4.5, 0, 0, TAU); x.fill(); x.restore(); }
  });
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, .4, 64), [phys("#6b5a2c", { roughness: .8 }), phys("#fff", { map: tex, roughness: .22, clearcoat: .6 }), phys("#fff", { map: tex, roughness: .22 })]);
}
function tomato(r) {
  const g = group(), geo = new THREE.SphereGeometry(r, 48, 32), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / r; p.setY(i, p.getY(i) * .93 - r * .12 * Math.exp(-Math.pow((1 - y) / .06, 2) * 3)); }
  geo.computeVertexNormals(); mesh(g, geo, phys("#c41a10", { roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }));
  for (let i = 0; i < 5; i++) { const l = mesh(g, new THREE.ConeGeometry(r * .13, r * .75, 6), phys("#4c8429", { roughness: .6 })); l.scale.z = .3; l.rotation.set(0, i * TAU / 5, 1.42, "YXZ"); l.position.set(-r * .34 * Math.cos(i * TAU / 5), r * .9, r * .34 * Math.sin(i * TAU / 5)); }
  return g;
}
const wrap = o => { const g = group(); g.add(o); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; };
// Items carry a rest pose; fill(f) drops them in one after another.
function dishFill(items) {
  const g = group();
  items.forEach(([o, x, y, z, rx = 0, ry = 0, rz = 0]) => { const w = wrap(o); w.position.set(x, y, z); w.rotation.set(rx, ry, rz); w.userData.y = y; g.add(w); });
  g.userData.fill = f => g.children.forEach((c, i) => {
    const k = clamp((f - .7 * i / g.children.length) / .3); c.visible = k > 0; c.position.y = c.userData.y + 14 * (1 - k * k);
  });
  return g;
}
export function dishVeg() {
  return dishFill([
    [lettuce(1, 4.0), -1.6, .6, -3.0, -.35, .2, .1], [lettuce(4, 3.8), 1.8, .6, -3.1, -.3, -.3, -.15], [lettuce(7, 2.7), -3.0, .8, -.4, -.2, 1.3, .2],
    [broccoli(1, 1.3), .1, 2.35, 2.55], [broccoli(5, 1.2), 2.15, 2.3, 2.0, 0, 1], [broccoli(9, 1.25), -1.0, 2.3, .7, 0, 2],
    [tomato(1.12), -1.9, 2.65, -1.2, -.15, 0, .2], [tomato(1.05), 3.3, 2.5, -.6, .1, 1, -.25],
    [citrusSlice(1.65, "#e8820e", ["#ffc04a", "#f58e12"], "#ffe2a0"), 1.35, 2.7, -.7, 1.05, .2, .1], [citrusSlice(1.6, "#e8820e", ["#ffc04a", "#f58e12"], "#ffe2a0"), 1.9, 2.6, -1.7, 1.0, .4, 0],
    [kiwiSlice(1.35), -3.05, 2.5, 1.35, 1.0, -.7, .1], [kiwiSlice(1.3), -2.1, 2.45, 2.7, 1.1, -.35, 0],
  ]);
}
const carrotGeo = r => new THREE.LatheGeometry([[0, .2], [r * .35, .19], [r * .42, .16], [r * .5, .19], [r * .86, .18], [r, .06], [r, -.06], [r * .86, -.18], [0, -.2]].map(p => new THREE.Vector2(...p)).reverse(), 48);
export function dishMeat() {
  const fry = (s, r) => { const g = lump(r, .26 * r, 1.5, s, 40), p = g.attributes.position, col = [], a = new THREE.Color("#8a4312"), b = new THREE.Color("#d8913a"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const k = noise(p.getX(i) * 2.6 + s, p.getY(i) * 2.6, p.getZ(i) * 2.6); c.copy(a).lerp(b, clamp(.55 + .6 * k)); col.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return new THREE.Mesh(g, phys("#fff", { vertexColors: true, roughness: .5, clearcoat: .35, clearcoatRoughness: .35, bumpMap: grainTex, bumpScale: 1.2 })); };
  const cube = (c, s) => new THREE.Mesh(lump(s, .12, 1.2, s * 9, 16), phys(c, { roughness: .2, clearcoat: .7 }));
  const coin = r => new THREE.Mesh(carrotGeo(r), phys("#d9620f", { roughness: .4, clearcoat: .3, bumpMap: grainTex, bumpScale: 1 }));
  return dishFill([
    [lettuce(2, 4.1), -2.0, .5, -2.9, -.3, .3, .1], [lettuce(6, 4.0), 2.2, .5, -2.9, -.3, -.4, -.1], [lettuce(9, 2.7), 3.0, .7, .2, -.2, -1.3, -.2],
    [fry(1, 1.55), -1.9, 2.5, -.9, 0, .3], [fry(4, 1.5), 1.1, 2.6, -1.6, 0, 1], [fry(7, 1.6), .1, 2.55, 1.1, 0, 2], [fry(11, 1.35), 2.9, 2.4, .2, 0, 4],
    [coin(1.0), -2.9, 2.55, 1.5, .8, .3, .3], [coin(1.05), -2.1, 2.5, 2.5, .9, -.2, .1], [cube("#c41f14", .75), 2.0, 2.6, 2.3], [cube("#f0bc1a", .8), -3.6, 2.45, .1], [cube("#c41f14", .65), -.5, 3.1, -2.4],
    [broccoli(3, 1.0), .6, 2.3, 3.2],
  ]);
}

// ---- liquid ------------------------------------------------------------------
// Volume inside a half-cut container, levelled against gravity while the container
// tilts by phi about z (clockwise, towards +x). Lives in the container's own frame.
export function tiltLiquid(R, floor, ceil) {
  const nr = 26, nt = 48, g = new THREE.BufferGeometry();
  const nTop = (nr + 1) * (nt + 1), nx = 90, pos = new Float32Array((nTop + (nx + 1) * 2) * 3), idx = [];
  for (let j = 0; j < nt; j++) for (let i = 0; i < nr; i++) { const a = j * (nr + 1) + i, b = a + nr + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  for (let i = 0; i < nx; i++) { const a = nTop + i * 2; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, phys("#b84c1c", { roughness: .12, clearcoat: .8, transparent: true, opacity: .94 }));
  m.receiveShadow = true; m.frustumCulled = false;
  m.userData.set = (level, phi) => {
    const y = x => clamp(level + x * Math.tan(phi), floor, ceil(Math.abs(x)));
    let q = 0;
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= nr; i++) {
      const th = Math.PI / 2 + Math.PI * j / nt, r = R * i / nr, x = r * Math.sin(th);
      pos.set([x, clamp(level + x * Math.tan(phi), floor, ceil(r)), r * Math.cos(th)], q); q += 3;
    }
    for (let i = 0; i <= nx; i++) { const x = R * (i / nx * 2 - 1), lo = floor + .55 * ss(4.2, 5, Math.abs(x)); pos.set([x, Math.min(lo, y(x)), -.012, x, y(x), -.012], q); q += 6; }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}
// Falling stream between two heights; f0..f1 is the visible part (0 = top)
export function stream(parent, r = .34) {
  const nv = 60, nu = 14, geo = new THREE.CylinderGeometry(1, 1, 1, nu, nv, false), p = geo.attributes.position, o = p.array.slice();
  const m = mesh(parent, geo, M.broth); m.frustumCulled = false;
  m.userData.set = (x, y0, y1, z, t, k = 1, seed = 0) => {
    m.visible = k > .01 && y0 - y1 > .05; if (!m.visible) return;
    const L = y0 - y1;
    for (let i = 0; i < p.count; i++) {
      const f = .5 - o[i * 3 + 1], d = f * L;
      const thin = r * k * (.72 + .28 / Math.sqrt(1 + d * .35)) * (1 + .09 * noise(d * .55 - t * 9, seed, 1) + .04 * noise(d * 1.6 - t * 14, seed, 5));
      p.setXYZ(i, x + o[i * 3] * thin + .1 * noise(d * .22 - t * 3, seed, 8), y0 - d, z + o[i * 3 + 2] * thin + .1 * noise(d * .22 - t * 3, seed, 12));
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}
export function puddle(parent, seed = 0) {
  const nr = 18, nt = 120, pos = new Float32Array((nr + 1) * (nt + 1) * 3), idx = [];
  for (let j = 0; j < nt; j++) for (let i = 0; i < nr; i++) { const a = j * (nr + 1) + i, b = a + nr + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = mesh(parent, g, phys("#ab4217", { roughness: .06, clearcoat: 1, clearcoatRoughness: .03 })); m.castShadow = false; m.frustumCulled = false;
  m.userData.set = (x, z, size, sx = 1) => {
    m.visible = size > .05; if (!m.visible) return; let q = 0;
    for (let j = 0; j <= nt; j++) {
      const th = TAU * j / nt, c = Math.cos(th), s = Math.sin(th);
      const R = size * (1 + .2 * noise(c * 1.5 + seed, s * 1.5, size * .12) + .07 * noise(c * 4, s * 4 + seed, 2));
      for (let i = 0; i <= nr; i++) { const f = 1 - Math.pow(1 - i / nr, 2), h = .16 * Math.sqrt(Math.max(0, 1 - Math.pow(f, 6))); pos.set([x + R * f * c * sx, .004 + h * Math.min(1, size), z + R * f * s], q); q += 3; }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
  return m;
}
