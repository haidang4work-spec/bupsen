// Renderer, photo-studio lighting, tabletop and camera framing.
import * as THREE from "three";
const V = THREE.Vector3, deg = Math.PI / 180;

export function makeStudio(stage) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 400);
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const resize = (w, h) => { renderer.setSize(w, h, false); camera.aspect = w / h; };
  resize(stage.W, stage.H); stage.onResize(resize);

  // Environment: dark-ish room, big overhead softbox, two tall side strips, white table bounce
  const w = 512, h = 256, rgb = new Float32Array(w * h * 4);
  const box = (u, v, u0, u1, v0, v1, s) => {
    const f = (x, a, b) => Math.min(1, Math.max(0, Math.min(x - a, b - x) / s)); return f(u, u0, u1) * f(v, v0, v1);
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h;                       // v = 0 is straight down
    let l = v < .5 ? .62 - .3 * v : .36 + .25 * (v - .5);
    l += 4.2 * box(u, v, .0, 1, .84, 1.2, .05);
    l += 3.6 * box(u, v, .60, .70, .46, .80, .012);
    l += 2.3 * box(u, v, .10, .17, .44, .78, .012);
    l += .9 * box(u, v, .80, .98, .5, .74, .03);
    rgb.set([l, l * .992, l * .975, 1], 4 * (x + y * w));
  }
  const map = new THREE.DataTexture(rgb, w, h, THREE.RGBAFormat, THREE.FloatType);
  map.mapping = THREE.EquirectangularReflectionMapping; map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  scene.environment = map; scene.environmentIntensity = .72;

  const key = new THREE.DirectionalLight(0xfff4e6, 2.0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -.0012; key.shadow.normalBias = .07; key.shadow.radius = 5;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xeaf1ff, .7); rim.position.set(16, 14, -20); scene.add(rim);

  const BG = new THREE.Color("#cba372");
  scene.background = BG; scene.fog = new THREE.Fog(BG, 90, 210);
  const wood = new THREE.TextureLoader().load("assets/wood.jpg", () => { wood.userData.ready = true; });
  wood.colorSpace = THREE.SRGBColorSpace; wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(700 / 48, 700 / 24); wood.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ map: wood, roughness: .6, envMapIntensity: .6 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.01; ground.receiveShadow = true; scene.add(ground);

  // Soft contact shadow discs, one per standing object
  const c = document.createElement("canvas"); c.width = c.height = 256; const g2 = c.getContext("2d");
  const gr = g2.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, "rgba(40,30,22,.62)"); gr.addColorStop(.62, "rgba(40,30,22,.5)"); gr.addColorStop(.76, "rgba(40,30,22,.2)"); gr.addColorStop(1, "rgba(40,30,22,0)");
  g2.fillStyle = gr; g2.fillRect(0, 0, 256, 256);
  const blobTex = new THREE.CanvasTexture(c);
  function blob(r) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.9, r * 2.9), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = -1; return m;
  }

  // Camera: look at `target`, `size` cm visible across the free picture area
  // (above the caption). size = [width, height]; whichever is tighter decides.
  function look({ target, yaw = 0, pitch = 16, size, fov = 24, shiftX = stage.isPortrait ? 0 : .26 }) {
    const P = stage.isPortrait, W = stage.W, H = stage.H;
    const fx = P ? .92 : .42, y0 = P ? .455 : .17, y1 = P ? .765 : .85;  // area next to the panel photo
    camera.fov = fov;
    const tan = Math.tan(fov * deg / 2);
    const visH = Math.max(size[1] / (y1 - y0), size[0] / fx / (W / H));
    const d = visH / 2 / tan;
    const T = new V(...target), y = yaw * deg, p = pitch * deg;
    camera.position.set(T.x + d * Math.sin(y) * Math.cos(p), T.y + d * Math.sin(p), T.z + d * Math.cos(y) * Math.cos(p));
    camera.lookAt(T);
    camera.near = Math.max(1, d - 80); camera.far = d + 400;
    scene.fog.near = d + 30; scene.fog.far = d + 190;
    const cy = (y0 + y1) / 2;
    camera.setViewOffset(W, H, -shiftX * W, (.5 - cy) * H, W, H);
    camera.updateProjectionMatrix();
    const span = Math.max(size[0], size[1]) * .95 + 8;
    key.target.position.copy(T); key.position.set(T.x - 22, T.y + 44, T.z + 24);
    Object.assign(key.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 5, far: 120 });
    key.shadow.camera.updateProjectionMatrix();
  }
  return { wood, scene, camera, renderer, look, blob, key, ground };
}
