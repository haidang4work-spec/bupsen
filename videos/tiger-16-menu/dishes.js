// One 3D dish per cooking menu. Units: centimetres, origin on the table under the dish.
import * as THREE from "three";
import * as K from "./kit.js";
const { group, mesh, phys, rev, lump, rnd, noise, mixn, clamp, ss, broccoli, canvasTex, grainTex } = K;
const TAU = Math.PI * 2;
const cream = phys("#efe6d8", { roughness: .3, clearcoat: .5, clearcoatRoughness: .2 });
const clay = phys("#d9bd97", { roughness: .55 });

// Cream bowl with a sand-coloured outside, as on the product photo table
function bowl(g, R = 6.4, h = 4.2) {
  rev(g, [[0, .35], [2.5, .35], [2.6, 0, .1], [3.0, 0, .1], [3.1, .5, .2], [R * .72, h * .42, 1.2], [R, h - .25, .3], [R, h, .12], [R - .28, h, .1], [R * .7, h * .5, 1.2], [2.4, .75, .6], [0, .7]], cream, { step: .3, seg: 192, rad: (th, y, r) => r });
  for (let i = 0; i < 5; i++) { const y = h * (.47 + .085 * i), r = R * (.72 + .28 * (y - .42 * h) / (.58 * h - .25)) + .005; const t = mesh(g, new THREE.TorusGeometry(r, .045, 8, 160), clay, 0, y, 0); t.rotation.x = Math.PI / 2; }
}
function plate(g, R = 9) { rev(g, [[0, .25], [4.5, .25], [4.6, 0, .1], [5.2, 0, .1], [R, 1.05, .5], [R, 1.25, .1], [R - .3, 1.25, .1], [6, .5, .8], [0, .45]], cream, { step: .5, seg: 192 }); }
// Cooked grains over a dome. tones: [[colour, share], …]
function grains(g, { R = 5.35, y = 3.5, h = 1.35, n = 3600, r = .15, len = .36, tones = [["#f7f4ea", 1]], gloss = .35, seed = 0, pow = 2.2, lift = .3 }) {
  const dome = q => y + h * (1 - Math.pow(q / R, pow));
  rev(g, Array.from({ length: 13 }, (_, i) => { const q = R * i / 12; return [q, dome(q) - .1]; }), phys(tones[0][0], { roughness: .85, emissive: tones[0][0], emissiveIntensity: .22 }), { seg: 72 });
  const im = new THREE.InstancedMesh(new THREE.CapsuleGeometry(r, len, 3, 7), phys("#ffffff", { roughness: .42 - .2 * gloss, clearcoat: gloss * .45, clearcoatRoughness: .35, side: THREE.FrontSide, emissive: "#ffe9c8", emissiveIntensity: .05 }), n); im.userData.grain = true;
  const m = new THREE.Matrix4(), p = new K.V(), q = new THREE.Quaternion(), s = new K.V(), up = new K.V(0, 1, 0), e = new K.V(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const d = R * Math.sqrt((i + .5) / n), a = i * 2.39996 + seed, x = d * Math.cos(a), z = d * Math.sin(a);
    p.set(x, dome(d) + lift * (rnd(i, 2 + seed) - .4) + .13 * noise(x * 1.1, seed, z * 1.1), z);
    e.set(Math.cos(rnd(i, 3) * TAU), .75 * (rnd(i, 4) - .5), Math.sin(rnd(i, 3) * TAU)).normalize(); q.setFromUnitVectors(up, e);
    s.setScalar(.85 + .3 * rnd(i, 5)); im.setMatrixAt(i, m.compose(p, q, s));
    let f = rnd(i, 6 + seed), t = tones[0][0]; for (const [col, w] of tones) { if (f < w) { t = col; break; } f -= w; }
    c.set(t).multiplyScalar(.93 + .09 * rnd(i, 8)); im.setColorAt(i, c);
  }
  im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return dome;
}
const WHITE = [["#ece7da", 1]], TAN = [["#c09a63", .6], ["#a97f4a", .25], ["#d3b27d", .15]];
// toppings scattered on a dome; returned so they can drop in
function scatter(g, dome, R, n, make, seed = 0, sink = .1) {
  return Array.from({ length: n }, (_, i) => {
    const d = R * Math.sqrt((i + .6) / n) * .9, a = i * 2.4 + seed + rnd(i, seed) * .7, o = make(i);
    o.position.set(d * Math.cos(a), dome(d) + sink + .12 * rnd(i, 9), d * Math.sin(a)); o.rotation.set(rnd(i, 11) * 1.2 - .6, rnd(i, 12) * 6, rnd(i, 13) * 1.2 - .6);
    o.traverse?.(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); o.userData.y = o.position.y; g.add(o); return o;
  });
}
const falling = (list, span = 1.1) => t => list.forEach((o, i) => { const k = clamp((t - .1 - span * i / list.length) / .42); o.visible = k > 0; o.position.y = o.userData.y + 9 * (1 - k * k); });
const box = (x, y, z, c, o = {}) => new THREE.Mesh(roundBox(x, y, z), phys(c, { roughness: .38, clearcoat: .3, ...o }));
function roundBox(x, y, z) {                                 // softly rounded, slightly irregular chunk
  const g = new THREE.BoxGeometry(x, y, z, 8, 8, 8), p = g.attributes.position, v = new K.V();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i) / x * 2, p.getY(i) / y * 2, p.getZ(i) / z * 2); const l = Math.pow(v.x ** 6 + v.y ** 6 + v.z ** 6, 1 / 6), k = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) / l; const w = 1 + .05 * noise(v.x * 1.5 + x, v.y * 1.5, v.z * 1.5); p.setXYZ(i, p.getX(i) * k * w, p.getY(i) * k * w, p.getZ(i) * k * w); }
  g.computeVertexNormals(); return g;
}
const pea = () => new THREE.Mesh(new THREE.SphereGeometry(.33, 20, 14), phys("#6fae34", { roughness: .3, clearcoat: .4 }));
const bean = c => { const m = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 16), phys(c, { roughness: .25, clearcoat: .5 })); m.scale.set(1.35, .8, .85); return m; };
const scallion = () => new THREE.Mesh(new THREE.TorusGeometry(.2, .075, 8, 20), phys("#58a02e", { roughness: .4 }));
const shroom = () => { const s = new THREE.Shape(); s.moveTo(-.16, -.6); s.lineTo(.16, -.6); s.lineTo(.18, 0); s.quadraticCurveTo(.75, -.05, .66, .22); s.quadraticCurveTo(0, .75, -.66, .22); s.quadraticCurveTo(-.75, -.05, -.18, 0); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .16, bevelSize: .03, bevelThickness: .03 }), phys("#a87a4c", { roughness: .6 })); };
const chicken = (i, r = .85) => new THREE.Mesh(lump(r, .2 * r, 1.4, i * 3 + 1, 22), phys(i % 2 ? "#b9793a" : "#a5642b", { roughness: .4, clearcoat: .5, bumpMap: grainTex, bumpScale: .8 }));
function sticks(g, x, z, y = .22, ry = .5, L = 21) { const m = phys("#4a2418", { roughness: .3, clearcoat: .6 }); for (const k of [-.32, .32]) { const s = mesh(g, new THREE.CylinderGeometry(.15, .28, L, 14), m, x + k * Math.cos(ry), y, z - k * Math.sin(ry)); s.rotation.set(Math.PI / 2, 0, -ry, "YXZ"); s.rotation.set(0, 0, 0); s.rotateY(ry); s.rotateX(Math.PI / 2); } }
function liquid(g, R, y, base, spots, seed = 1) {
  const tex = canvasTex(512, (x, n) => { x.fillStyle = base; x.fillRect(0, 0, n, n); for (let i = 0; i < 420; i++) { x.fillStyle = spots[i % spots.length]; x.globalAlpha = .1 + .3 * rnd(i, seed); x.beginPath(); x.arc(rnd(i, 2) * n, rnd(i, 3) * n, 3 + 22 * rnd(i, 4) ** 3, 0, TAU); x.fill(); } });
  const geo = new THREE.CircleGeometry(R, 90); geo.rotateX(-Math.PI / 2); return mesh(g, geo, phys("#ffffff", { map: tex, roughness: .16, clearcoat: .7, clearcoatRoughness: .1 }), 0, y, 0);
}
function porridge(g, tones, base, spots) { bowl(g); liquid(g, 5.72, 3.35, base, spots); const d = grains(g, { R: 5.3, y: 3.18, h: .1, n: 850, r: .19, len: .2, tones, gloss: .6, lift: .3 }); return d; }

// Each builder fills g and returns an update(t) where t = seconds since the menu appears
export const DISHES = {
  plain(g) { bowl(g); grains(g, { tones: WHITE }); sticks(g, 9, 1.5, .25, .25); },
  premium(g) { bowl(g); grains(g, { tones: [["#f1ecdf", 1]], gloss: 1, h: 2.1, n: 3900 }); const u = K.phys("#7a1c2c", { roughness: .5 }); const m = mesh(g, lump(.75, .1, 2, 3, 24), u, 0, 5.75, 0); m.scale.y = .8; },
  eco(g) { bowl(g); grains(g, { tones: WHITE, h: 1.0, gloss: .2 }); const b = group(g); b.position.set(-10.5, 0, -6); bowl(b, 5.2, 3.4); grains(b, { tones: WHITE, R: 4.3, y: 2.85, h: .9, n: 2300, gloss: .2, seed: 3 }); },
  quick(g) {
    const b = group(g); b.position.set(-4.6, 0, -1.5); bowl(b); grains(b, { tones: WHITE });
    const p = group(g); p.position.set(9.4, 0, 2.6); p.scale.setScalar(.86); plate(p, 7.6);
    [[-1.8, -1], [1.5, -1.6], [0, 1.3], [2.8, 1]].forEach(([x, z], i) => { const c = chicken(i, 1.65); c.position.set(x, 1.8, z); c.castShadow = c.receiveShadow = true; p.add(c); });
    const br = broccoli(2, 1.1); br.position.set(-3.6, 1.6, 1.6); p.add(br);
  },
  limited(g) {                                               // a small helping next to the measuring cup
    const b = group(g); b.position.set(-4, 0, 0); bowl(b, 5, 3.3); grains(b, { R: 3.95, y: 2.6, h: .8, n: 1900, tones: WHITE });
    const c = group(g); c.position.set(6.2, 0, 1.8);
    rev(c, [[0, .15], [2.5, .15], [2.6, 0, .1], [2.7, 0, .1], [3.1, 6.2, .1], [2.95, 6.2, .08], [2.55, .3, .2], [0, .3]], phys("#e8f1f4", { roughness: .08, transparent: true, opacity: .32, depthWrite: false }), { seg: 96 });
    rev(c, [[0, .32], [2.5, .32], [2.9, 5.6]], phys("#e9e2cf", { roughness: .8, bumpMap: grainTex, bumpScale: 2 }), { seg: 72 });
    grains(c, { R: 2.85, y: 5.6, h: .06, n: 900, r: .1, len: .3, tones: [["#efe8d6", .8], ["#e2d9c2", .2]], gloss: 0, lift: .16 });
  },
  long(g) { bowl(g); grains(g, { r: .1, len: .78, n: 3900, tones: [["#ece6d6", 1]], h: 1.5, lift: .5, gloss: .25 }); const l = mesh(g, new THREE.SphereGeometry(.5, 20, 14), phys("#4d8f2c"), 0, 5.3, 0); l.scale.set(1.5, .14, .7); const k = l.clone(); k.rotation.y = 1.8; k.position.x = .6; g.add(k); },
  sushi(g) {
    const s = mesh(g, new THREE.BoxGeometry(22, .9, 10), phys("#33302e", { roughness: .7, bumpMap: grainTex, bumpScale: 1.5 }), 0, .45, 0); s.receiveShadow = true;
    const fish = (c1, c2) => canvasTex(256, (x, n) => { x.fillStyle = c1; x.fillRect(0, 0, n, n); x.strokeStyle = c2; x.lineWidth = 9; for (let i = -3; i < 9; i++) { x.beginPath(); x.moveTo(i * 38, 0); x.quadraticCurveTo(i * 38 + 70, n / 2, i * 38 + 20, n); x.stroke(); } });
    const tops = [fish("#f0763a", "#fbc9a2"), fish("#b3202c", "#c94a4e"), fish("#f0763a", "#fbc9a2")];
    tops.forEach((m, i) => {
      const n = group(g); n.position.set(-7 + i * 4.6, .9, -.3); n.rotation.y = .28;
      const count = 900, im = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.14, .34, 3, 7), phys("#f9f6ee", { roughness: .35, clearcoat: .4 }), count), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const core = mesh(n, roundBox(2.5, 1.7, 5.4), phys("#efeadd", { roughness: .8 }), 0, .85, 0);
      for (let k = 0; k < count; k++) { const a = rnd(k, 1) * TAU, v = rnd(k, 2) * 2 - 1, w = Math.sqrt(1 - v * v), f = x => Math.sign(x) * Math.pow(Math.abs(x), .45); const y = .85 + .85 * f(v); q.setFromEuler(e.set(rnd(k, 3) * 6, rnd(k, 4) * 6, rnd(k, 5) * 6)); M.compose(new K.V(1.25 * f(w * Math.cos(a)), y, 2.7 * f(w * Math.sin(a))), q, new K.V(1, 1, 1)); im.setMatrixAt(k, M); }
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false; n.add(im);
      const geo = new THREE.BoxGeometry(2.9, .42, 6.9, 12, 3, 30), p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const z = p.getZ(k) / 3.45, x = p.getX(k) / 1.45; p.setY(k, p.getY(k) * (1 - .35 * Math.abs(z) ** 4) - .85 * z * z - .22 * x * x); p.setX(k, p.getX(k) * (1 - .28 * z ** 4)); } geo.computeVertexNormals();
      mesh(n, geo, phys("#ffffff", { map: m, roughness: .22, clearcoat: .7, clearcoatRoughness: .15 }), 0, 2.4, 0);
    });
    for (let i = 0; i < 2; i++) { const r = group(g); r.position.set(6.6 + (i ? 1.1 : 0), .9, i ? 2.2 : -1.9); rev(r, [[1.72, 0], [1.72, 2.5, .05], [1.6, 2.5, .05], [1.6, 0]], phys("#16231a", { roughness: .55, bumpMap: grainTex, bumpScale: 1 }), { seg: 72 }); grains(r, { R: 1.6, y: 2.42, h: .06, n: 330, tones: WHITE, lift: .14 }); const f = mesh(r, new THREE.CylinderGeometry(.62, .62, .5, 24), phys(i ? "#f0763a" : "#7fb344", { roughness: .3 }), 0, 2.45, 0); f.scale.z = .8; }
  },
  mixed(g) {
    bowl(g); const d = grains(g, { tones: [["#e6cda0", .7], ["#d9b983", .3]], h: 1.6 });
    const l = [...scatter(g, d, 5, 13, () => box(.62, .62, .62, "#e5701a"), 1, .2), ...scatter(g, d, 5, 14, pea, 2.2, .22), ...scatter(g, d, 4.6, 8, i => shroom(), 3.7, .35), ...scatter(g, d, 4.2, 6, i => chicken(i, .8), 5, .35)];
    return falling(l.sort((a, b) => a.position.x * 7 % 3 - b.position.x * 7 % 3), 1.0);
  },
  sweet(g) { plate(g, 8.6); const d = grains(g, { R: 5.4, y: .6, h: 3.1, n: 3300, r: .17, len: .28, tones: [["#f6efd9", .8], ["#efe2bd", .2]], gloss: 1, pow: 2.6 }); scatter(g, d, 5, 34, i => bean(i % 5 ? "#6d1c1a" : "#8a2a20"), 1.3, .12); },
  multi(g) { bowl(g); grains(g, { tones: [["#ebe5d5", .66], ["#4a2430", .11], ["#b4633a", .1], ["#d9b24c", .13]], h: 1.8 }); },
  brown(g) { bowl(g); grains(g, { tones: TAN, r: .14, h: 1.7, gloss: .2, lift: .36 }); },
  gaba(g) { bowl(g); grains(g, { tones: [["#cfab74", .62], ["#b98f59", .2], ["#e3cb9a", .18]], r: .175, len: .4, h: 1.9, gloss: .8, n: 3300 }); sticks(g, 9, 1.5, .25, .25); },
  porridge(g) { const d = porridge(g, [["#eee9dc", 1]], "#f3eee1", ["#ffffff", "#e9e2d0"]); return falling(scatter(g, () => 3.55, 3.4, 16, scallion, 1, .05), .9); },
  bporridge(g) { porridge(g, [["#cfae7b", .7], ["#b48d58", .3]], "#d9c096", ["#e6d2ac", "#c2a270"]); const y = mesh(g, lump(.8, .08, 2, 5, 22), phys("#7a1c2c", { roughness: .5 }), 0, 3.75, 0); y.scale.y = .7; },
  soup(g) {                                                  // served from the black inner pot
    rev(g, [[0, .2], [4.6, .2], [7.4, 0.9, 2.2], [9.1, 4.2, 2.5], [9.0, 9.6], [9.6, 10.1, .3], [9.6, 10.3, .08], [8.9, 10.2, .1], [8.7, 9.6], [8.8, 4.2, 2.5], [7.2, 1.2, 2.2], [0, .6]], phys("#3a3637", { roughness: .5, metalness: .25, clearcoat: .2 }), { step: .5, seg: 200 });
    for (const s of [-1, 1]) { const h = mesh(g, roundBox(1.9, 1.5, 3.4), phys("#232122", { roughness: .6 }), s * 9.9, 9.7, 0); h.castShadow = true; }
    liquid(g, 8.72, 7.9, "#b4702c", ["#d99a48", "#8f4f1c", "#e8b566"], 4); const f = () => 7.9;
    const l = [...scatter(g, f, 8, 11, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, .75, 30), phys("#e36a17", { roughness: .35, clearcoat: .5 })); return m; }, 1, .1), ...scatter(g, f, 7.6, 10, () => box(2, 1.6, 1.8, "#ecd58f"), 2.6, .1), ...scatter(g, f, 7.4, 9, i => chicken(i, 1.35), 4.1, .15), ...scatter(g, f, 7.6, 24, scallion, 5.2, .32)];
    return falling(l, 1.3);
  },
  cake(g) {
    plate(g, 11.4); const c = group(g); c.position.y = .75; const R = 8.2, H = 4.6;
    const crumb = canvasTex(512, (x, n) => { x.fillStyle = "#f4dc93"; x.fillRect(0, 0, n, n); for (let i = 0; i < 1500; i++) { x.fillStyle = i % 3 ? "#e3c06a" : "#fbecb8"; x.globalAlpha = .5; x.beginPath(); x.ellipse(rnd(i, 1) * n, rnd(i, 2) * n, 1 + 5 * rnd(i, 3) ** 2, 1 + 3 * rnd(i, 4) ** 2, 0, 0, TAU); x.fill(); } });
    const bake = (c, dark, light) => { const t = canvasTex(1024, (x, n) => { x.fillStyle = c; x.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { const s = 2 + 46 * rnd(i, 3) ** 5; x.fillStyle = i % 2 ? dark : light; x.globalAlpha = .05 + .13 * rnd(i, 4); x.beginPath(); x.ellipse(rnd(i, 1) * n, rnd(i, 2) * n, s * 1.3, s, i, 0, TAU); x.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1); return t; },
      side = phys("#ffffff", { map: bake("#c08d4c", "#8d5a24", "#e3bd7c"), roughness: .9, bumpMap: grainTex, bumpScale: 2 }), top = phys("#ffffff", { map: bake("#8a5024", "#5d3012", "#b0733a"), roughness: .75, bumpMap: grainTex, bumpScale: 1.6 }), cut = phys("#ffffff", { map: crumb, roughness: .9, bumpMap: crumb, bumpScale: 2 });
    const wedge = (p, a0, len) => {
      const pr = [[0, H], [R * .86, H - .05], [R - .25, H - .3], [R, H - .9], [R - .05, .6], [R - .4, 0]], v = pr.map(q => new THREE.Vector2(...q));
      mesh(p, new THREE.LatheGeometry(v.slice(0, 4).reverse(), 96, a0, len), top); mesh(p, new THREE.LatheGeometry(v.slice(3).reverse(), 96, a0, len), side);
      const sh = new THREE.Shape([new THREE.Vector2(0, 0), ...v.slice().reverse(), new THREE.Vector2(0, H)]), geo = new THREE.ShapeGeometry(sh), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 8);
      for (const a of [a0, a0 + len]) { const m = mesh(p, geo, cut); m.rotation.y = a - Math.PI / 2; }
    };
    const a0 = -.32, w = .7; wedge(c, a0 + w, TAU - w); const s = group(c); wedge(s, a0, w); const d = a0 + w / 2;
    return t => { const k = ss(.35, 1.5, t); s.position.set(Math.sin(d) * 3.1 * k, .35 * Math.sin(Math.PI * k), Math.cos(d) * 3.1 * k); };
  },
};
// camera: target height, visible width, pitch
export const VIEW = { plain: [3, 17, 30], premium: [4.1, 11.5, 24], eco: [2.6, 25, 30], quick: [2.6, 26, 34], limited: [3, 19, 28], long: [3.6, 14, 28], sushi: [2, 22, 30], mixed: [3.4, 15.5, 36], sweet: [2.2, 18.5, 28], multi: [3.8, 13, 32], brown: [3.7, 13.5, 30], gaba: [3.4, 16.5, 28], porridge: [3, 15, 40], bporridge: [3, 15, 38], soup: [6, 23, 40], cake: [2.6, 26, 28] };
