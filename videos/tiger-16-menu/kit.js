// Geometry, noise and material helpers. Units: centimetres.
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
export function canvasTex(size, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const grainTex = canvasTex(512, (x, n) => {
  const d = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 118 + 34 * rnd(i, 1); d.data.set([v, v, v, 255], i * 4); }
  x.putImageData(d, 0, 0);
}, false);
grainTex.repeat.set(10, 6);
const loadTex = (url, srgb) => new Promise((res, rej) => new THREE.TextureLoader().load(url, t => {
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t);
}, undefined, () => rej(new Error("missing " + url))));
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
export function lettuce(seed, size = 3.4) {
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
export function broccoli(seed, r = 1.15) {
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
export function tomato(r) {
  const g = group(), geo = new THREE.SphereGeometry(r, 48, 32), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / r; p.setY(i, p.getY(i) * .93 - r * .12 * Math.exp(-Math.pow((1 - y) / .06, 2) * 3)); }
  geo.computeVertexNormals(); mesh(g, geo, phys("#c41a10", { roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }));
  for (let i = 0; i < 5; i++) { const l = mesh(g, new THREE.ConeGeometry(r * .13, r * .75, 6), phys("#4c8429", { roughness: .6 })); l.scale.z = .3; l.rotation.set(0, i * TAU / 5, 1.42, "YXZ"); l.position.set(-r * .34 * Math.cos(i * TAU / 5), r * .9, r * .34 * Math.sin(i * TAU / 5)); }
  return g;
}
const wrap = o => { const g = group(); g.add(o); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return g; };
