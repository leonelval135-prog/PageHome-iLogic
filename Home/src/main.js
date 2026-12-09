import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ============================================================
   e-Onyx · escena 3D guiada por scroll
   Estaciones (una por sección): 0 inicio · 1 ecosistema · 2 plataformas · 3 nosotros · 4 contacto
   ============================================================ */
const root = document.documentElement;
const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
function trk(u, k) {
  if (u <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (u <= k[i][0]) {
      const t = (u - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return lerp(k[i - 1][1], k[i][1], t * t * (3 - 2 * t));
    }
  }
  return k[k.length - 1][1];
}
function trkColor(u, keys, out, a, b) {
  const n = keys.length;
  if (u <= keys[0][0]) return out.copy(keys[0][1]);
  for (let i = 1; i < n; i++) {
    if (u <= keys[i][0]) {
      const t = (u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
      return out.copy(keys[i - 1][1]).lerp(keys[i][1], t * t * (3 - 2 * t));
    }
  }
  return out.copy(keys[n - 1][1]);
}

const canvas = document.getElementById('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  root.classList.add('no-gl');
  document.getElementById('loader')?.remove();
  root.classList.add('ready');
  throw e;
}
const DPR = Math.min(window.devicePixelRatio || 1, 1.75);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 220);
let mobile = innerWidth < 820;

/* ---------- Fondo (degradado a pantalla completa) ---------- */
const bgMat = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { top: { value: new THREE.Color('#efeeec') }, bot: { value: new THREE.Color('#d6d5d1') }, glow: { value: new THREE.Color('#ff3b1f') }, glowAmt: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.0,1.0); }',
  fragmentShader: 'varying vec2 vUv; uniform vec3 top; uniform vec3 bot; uniform vec3 glow; uniform float glowAmt; void main(){ vec3 c=mix(bot,top,smoothstep(0.0,1.0,vUv.y)); float d=distance(vUv,vec2(0.62,0.42)); c+=glow*glowAmt*smoothstep(0.75,0.0,d); gl_FragColor=vec4(c,1.0); }',
});
const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
bgMesh.frustumCulled = false; bgMesh.renderOrder = -100;
scene.add(bgMesh);
const C = (h) => new THREE.Color(h);
const BG_TOP = [[0, C('#f4f3f1')], [1, C('#2c2c31')], [2, C('#1f1f24')], [3, C('#45100a')], [4, C('#e3481c')]];
const BG_BOT = [[0, C('#dedcd8')], [1, C('#0d0d10')], [2, C('#09090b')], [3, C('#0b0302')], [4, C('#3a0c05')]];

/* ---------- Luces ---------- */
scene.add(new THREE.AmbientLight(0xffffff, 0.25));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(6, 9, 9); scene.add(key);
const cyanL = new THREE.PointLight(0x46e3ff, 0, 0, 1.6); scene.add(cyanL);
const redL = new THREE.PointLight(0xff3b1f, 0, 0, 1.6); scene.add(redL);

/* ---------- Materiales ---------- */
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.13 });
const darkChrome = new THREE.MeshStandardMaterial({ color: 0x2c2c36, metalness: 1, roughness: 0.2 });
const redGloss = new THREE.MeshPhysicalMaterial({ color: 0xe8180a, metalness: 0.1, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.18, envMapIntensity: 0.55 });
const cyanGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x46e3ff).multiplyScalar(3.2), toneMapped: false });

/* ---------- Cadena ---------- */
class Stadium extends THREE.Curve {
  constructor(r, s) { super(); this.r = r; this.s = s; }
  getPoint(t, target = new THREE.Vector3()) {
    const { r, s } = this; const P = 2 * s + 2 * Math.PI * r; let d = t * P;
    if (d < s) return target.set(-s / 2 + d, -r, 0);
    d -= s;
    if (d < Math.PI * r) { const a = -Math.PI / 2 + d / r; return target.set(s / 2 + r * Math.cos(a), r * Math.sin(a), 0); }
    d -= Math.PI * r;
    if (d < s) return target.set(s / 2 - d, r, 0);
    d -= s; const a = Math.PI / 2 + d / r;
    return target.set(-s / 2 + r * Math.cos(a), r * Math.sin(a), 0);
  }
}
const LINK_R = 0.2, LINK_S = 0.2, LINK_T = 0.058;
const PITCH = LINK_S + 2 * LINK_R - 2 * LINK_T;
const linkGeo = new THREE.TubeGeometry(new Stadium(LINK_R, LINK_S), 64, LINK_T, 12, true);
const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3(), _r = new THREE.Vector3();
function setLink(mesh, i, pos, tan, ref, twist) {
  _x.copy(tan).normalize();
  _z.copy(ref).addScaledVector(_x, -ref.dot(_x)).normalize();
  _y.crossVectors(_z, _x);
  if (twist) { const c = Math.cos(twist), s = Math.sin(twist); const y2 = _y.clone().multiplyScalar(c).addScaledVector(_z, s); const z2 = _z.clone().multiplyScalar(c).addScaledVector(_y, -s); _y.copy(y2); _z.copy(z2); }
  if (i & 1) { const t = _y.clone(); _y.copy(_z); _z.copy(t).negate(); }
  _m.makeBasis(_x, _y, _z); _m.setPosition(pos);
  mesh.setMatrixAt(i, _m);
}

/* Cadena larga que atraviesa todas las estaciones */
const ST = 18;                       // separación entre estaciones en X
const LONG_X0 = -9, LONG_X1 = 80;
const LONG_N = Math.ceil((LONG_X1 - LONG_X0) * 1.12 / PITCH) + 4;
const longChain = new THREE.InstancedMesh(linkGeo, chromeMat, LONG_N);
longChain.frustumCulled = false; scene.add(longChain);
const SAMPLES = 900, sp = new Float32Array(SAMPLES * 3), cum = new Float32Array(SAMPLES);
function chainPt(x, time, amp, out) {
  let y = 0.9 * Math.sin(x * 0.33 + 0.4) + 0.45 * Math.sin(x * 0.12 + 1.3);
  let z = 1.3 * Math.sin(x * 0.22 + 0.7) - 0.4;
  const h = Math.exp(-Math.pow((x - 1.2) / 5.2, 2));
  y += h * ((x - 1.2) * 0.34 - 0.9); z += h * 3.0;
  y += -1.5 * Math.exp(-Math.pow((x - ST) / 5, 2));            // estación 1: pasa por debajo del titular
  y += 3.2 * Math.exp(-Math.pow((x - 3 * ST) / 6, 2));         // estación 3: pasa por encima del texto
  y += 9 * sstep(4 * ST - 11, 4 * ST - 1, x);                   // al final sube y sale por arriba
  y += amp * 0.22 * Math.sin(x * 1.1 + time * 1.3); z += amp * 0.22 * Math.cos(x * 0.9 + time * 1.1);
  return out.set(x, y, z);
}
const _ref = new THREE.Vector3(0, 0, 1), _t = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
function updateLongChain(time, amp) {
  let L = 0;
  for (let i = 0; i < SAMPLES; i++) {
    chainPt(LONG_X0 + (LONG_X1 - LONG_X0) * (i / (SAMPLES - 1)), time, amp, _p);
    sp[i * 3] = _p.x; sp[i * 3 + 1] = _p.y; sp[i * 3 + 2] = _p.z;
    if (i) { const dx = sp[i * 3] - sp[i * 3 - 3], dy = sp[i * 3 + 1] - sp[i * 3 - 2], dz = sp[i * 3 + 2] - sp[i * 3 - 1]; L += Math.hypot(dx, dy, dz); }
    cum[i] = L;
  }
  let j = 1, n = 0;
  for (let k = 0; k < LONG_N; k++) {
    const s = k * PITCH + PITCH * 0.5;
    if (s > L) break;
    while (j < SAMPLES - 1 && cum[j] < s) j++;
    const f = (s - cum[j - 1]) / Math.max(1e-6, cum[j] - cum[j - 1]);
    _a.set(sp[(j - 1) * 3], sp[(j - 1) * 3 + 1], sp[(j - 1) * 3 + 2]);
    _b.set(sp[j * 3], sp[j * 3 + 1], sp[j * 3 + 2]);
    _p.lerpVectors(_a, _b, f); _t.subVectors(_b, _a);
    setLink(longChain, k, _p, _t, _ref, Math.sin(k * 0.35 + time * 0.6) * 0.18);
    n++;
  }
  longChain.count = n; longChain.instanceMatrix.needsUpdate = true;
}

/* ---------- Núcleo: esfera de cubos + estrella de púas + anillo de cadena ---------- */
const core = new THREE.Group(); scene.add(core);
const CUBES = mobile ? 96 : 150;
const cubeGeo = new RoundedBoxGeometry(0.52, 0.52, 0.52, 3, 0.07);
const cubeMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.1, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, envMapIntensity: 0.6 });
const cubes = new THREE.InstancedMesh(cubeGeo, cubeMat, CUBES);
cubes.frustumCulled = false; core.add(cubes);
const cubeData = [];
{
  const palette = [0xff2a12, 0xff2a12, 0x0e0e10, 0x0e0e10, 0xf3f3f3];
  const col = new THREE.Color(); const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < CUBES; i++) {
    const y = 1 - (i / (CUBES - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i;
    const dir = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r);
    const end = dir.clone().multiplyScalar(2.3);
    const qEnd = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.random() * 1.2));
    const start = new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 14 - 2);
    const qStart = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
    cubeData.push({ dir, end, qEnd, start, qStart, delay: Math.random() * 1.1, dur: 1.5 + Math.random() * 0.8, k: 1.2 + Math.random() * 2.2, spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), spinA: 2 + Math.random() * 5, s: 0.85 + Math.random() * 0.4 });
    col.setHex(palette[Math.floor(Math.random() * palette.length)]); cubes.setColorAt(i, col);
  }
  cubes.instanceColor.needsUpdate = true;
}
function makeStar(scale = 1) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 2), darkChrome));
  const ga = Math.PI * (3 - Math.sqrt(5)); const N = 22;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i;
    const dir = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r);
    const len = 0.95 + ((i * 37) % 10) / 10 * 0.6;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, len, 10, 1), darkChrome);
    cone.geometry.translate(0, len / 2 + 0.3, 0);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    g.add(cone);
  }
  g.scale.setScalar(scale); return g;
}
const heroStar = makeStar(1.05); core.add(heroStar);
const ring = new THREE.Group(); core.add(ring);
{
  const radius = 3.25, n = Math.round((2 * Math.PI * radius) / PITCH);
  const m = new THREE.InstancedMesh(linkGeo, chromeMat, n); m.frustumCulled = false;
  const pos = new THREE.Vector3(), tan = new THREE.Vector3(), ref = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pos.set(Math.cos(a) * radius, Math.sin(a) * radius, 0); tan.set(-Math.sin(a), Math.cos(a), 0);
    setLink(m, i, pos, tan, ref, 0);
  }
  ring.add(m); ring.rotation.set(1.15, 0.35, 0.5);
}

/* ---------- Texturas generativas ---------- */
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function burstPath(g, cx, cy, R, r, n, rot = 0) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n; const rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath();
}
function artTexture(kind) {
  const [c, g] = cv(640, 400);
  if (kind === 'burst') {
    const bg = g.createRadialGradient(320, 200, 20, 320, 200, 420); bg.addColorStop(0, '#ff3b1f'); bg.addColorStop(0.45, '#6a0c05'); bg.addColorStop(1, '#050202');
    g.fillStyle = bg; g.fillRect(0, 0, 640, 400);
    g.fillStyle = '#0a0a0c'; burstPath(g, 320, 200, 170, 34, 12, 0.2); g.fill();
    g.fillStyle = '#e9e9ee'; burstPath(g, 320, 200, 120, 26, 12, 0.2); g.globalAlpha = 0.25; g.fill(); g.globalAlpha = 1;
  } else if (kind === 'chain') {
    const bg = g.createLinearGradient(0, 0, 640, 400); bg.addColorStop(0, '#05080d'); bg.addColorStop(1, '#15060a'); g.fillStyle = bg; g.fillRect(0, 0, 640, 400);
    for (let i = 0; i < 16; i++) {
      const x = 30 + i * 38, y = 200 + Math.sin(i * 0.5) * 70;
      g.save(); g.translate(x, y); g.rotate(Math.cos(i * 0.5) * 0.5);
      g.lineWidth = i % 2 ? 7 : 14; g.strokeStyle = i % 2 ? '#bfefff' : '#46e3ff'; g.shadowColor = '#46e3ff'; g.shadowBlur = 22;
      g.beginPath(); g.ellipse(0, 0, i % 2 ? 11 : 30, 18, 0, 0, Math.PI * 2); g.stroke(); g.restore();
    }
  } else if (kind === 'cubes') {
    g.fillStyle = '#e9e8e5'; g.fillRect(0, 0, 640, 400);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) {
      const v = (x * 7 + y * 13) % 5; g.fillStyle = v < 2 ? '#ff2a12' : v < 4 ? '#0e0e10' : '#ffffff';
      const px = 24 + x * 76, py = 20 + y * 74; g.beginPath(); g.roundRect(px, py, 60, 60, 10); g.fill();
    }
  } else {
    const bg = g.createRadialGradient(320, 200, 10, 320, 200, 340); bg.addColorStop(0, '#0f3a57'); bg.addColorStop(1, '#03070d'); g.fillStyle = bg; g.fillRect(0, 0, 640, 400);
    g.shadowColor = '#46e3ff'; g.shadowBlur = 40; g.strokeStyle = '#8defff'; g.lineWidth = 10;
    for (let r = 40; r < 170; r += 44) { g.beginPath(); g.arc(320, 200, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = '#e8fbff'; g.beginPath(); g.arc(320, 200, 16, 0, Math.PI * 2); g.fill();
  }
  return tex(c);
}
function burstTexture() {
  const [c, g] = cv(512, 512);
  g.fillStyle = '#0a0a0c'; burstPath(g, 256, 256, 200, 46, 14, 0.1); g.fill();
  g.beginPath(); g.arc(256, 256, 70, 0, Math.PI * 2); g.fill();
  return tex(c);
}

/* ---------- Objetos flotantes (decoración por estación) ---------- */
const decor = [];
function addDecor(obj, st, o) {
  obj.userData = Object.assign({ st, dx: 0, dy: 0, dz: 0, s: 1, my: 2.0, main: false, ph: Math.random() * 6, amp: 0.18, spin: 0, rx: 0, ry: 0, rz: 0 }, o);
  decor.push(obj); scene.add(obj); return obj;
}
function panel(kind, w, h) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(w + 0.1, h + 0.1, 0.07, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x0b0b0e, metalness: 0.8, roughness: 0.35 })));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: artTexture(kind), toneMapped: false }));
  p.position.z = 0.04; g.add(p); return g;
}
function iconCube(size = 1.3) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(size, size, size, 4, 0.12), redGloss));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.78, size * 0.78), new THREE.MeshBasicMaterial({ map: burstTexture(), transparent: true, toneMapped: false }));
  f.position.z = size / 2 + 0.004; g.add(f); return g;
}
function glowCube(size = 0.9) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(size, size, size, 4, 0.1), cyanGlow));
  return g;
}
// Estación 1 (ecosistema)
addDecor(iconCube(1.5), 1, { dx: -3.9, dy: 0.5, dz: 0.5, main: true, my: 2.2, spin: 0.25, rz: 0.12 });
addDecor(panel('chain', 2.6, 1.62), 1, { dx: -4.3, dy: -2.1, dz: -1.5, ry: 0.35, rz: -0.06 });
addDecor(panel('cubes', 1.7, 1.06), 1, { dx: -3.0, dy: 2.4, dz: -2.4, ry: -0.3, rz: 0.1 });
addDecor(glowCube(0.8), 1, { dx: -1.9, dy: -0.3, dz: 1.2, spin: 0.5, rx: 0.4, rz: 0.4 });
// Estación 2 (plataformas)
const star2 = addDecor(makeStar(1.25), 2, { dx: -4.0, dy: 0.5, dz: 0.2, main: true, my: 2.3, spin: 0.35 });
addDecor(panel('burst', 2.3, 1.44), 2, { dx: -3.5, dy: -2.3, dz: -1.4, ry: 0.3, rz: 0.05 });
addDecor(glowCube(0.7), 2, { dx: -1.0, dy: 2.2, dz: 0.4, spin: 0.6, rx: 0.6, rz: 0.2 });
// Estación 3 (nosotros)
addDecor(iconCube(2.1), 3, { dx: 3.8, dy: 0.3, dz: 0, main: true, my: 2.3, spin: -0.2, rz: -0.1 });
addDecor(panel('cyan', 2.3, 1.44), 3, { dx: 4.7, dy: -2.4, dz: -1.6, ry: -0.3, rz: 0.08 });
addDecor(glowCube(0.75), 3, { dx: 1.7, dy: 2.2, dz: 0.8, spin: 0.7, rx: 0.5, rz: 0.3 });
addDecor(makeStar(0.7), 3, { dx: 1.9, dy: -2.1, dz: 1.0, spin: 0.5 });
// Estación 4 (contacto)
addDecor(glowCube(0.6), 4, { dx: 1.2, dy: 2.4, dz: 0.5, spin: 0.7, rx: 0.5, rz: 0.4 });
addDecor(panel('chain', 1.9, 1.19), 4, { dx: 6.0, dy: 2.3, dz: -2.4, ry: -0.35, rz: 0.1 });

/* ---------- Credencial colgante ---------- */
const badgePivot = new THREE.Group(); scene.add(badgePivot);
const badge = { g: badgePivot, theta: 0, omega: 0 };
{
  const hang = new THREE.Group(); badgePivot.add(hang);
  const n = 12, m = new THREE.InstancedMesh(linkGeo, chromeMat, n);
  const pos = new THREE.Vector3(), tan = new THREE.Vector3(0, -1, 0), ref = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < n; i++) { pos.set(0, 2.4 - i * PITCH, 0); setLink(m, i, pos, tan, ref, 0); }
  m.frustumCulled = false; hang.add(m);
  const cardY = 2.4 - n * PITCH - 1.55;
  const card = new THREE.Group(); card.position.y = cardY; hang.add(card);
  card.add(new THREE.Mesh(new RoundedBoxGeometry(2.5, 3.5, 0.12, 4, 0.14), new THREE.MeshStandardMaterial({ color: 0x0b0b0d, metalness: 0.5, roughness: 0.35 })));
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.46, 3.46), faceMat); face.position.z = 0.062; card.add(face);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2.46, 3.46), new THREE.MeshBasicMaterial({ color: 0x0b0b0d })); back.position.z = -0.062; back.rotation.y = Math.PI; card.add(back);
  const clip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 12, 28), chromeMat); clip.position.y = 1.78; card.add(clip);
  badge.face = faceMat; badge.card = card;
}
function drawBadge(logoImg) {
  const [c, g] = cv(640, 900);
  g.fillStyle = '#0b0b0d'; g.beginPath(); g.roundRect(0, 0, 640, 900, 36); g.fill();
  g.fillStyle = '#000'; g.beginPath(); g.roundRect(232, 40, 176, 36, 18); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 3; g.beginPath(); g.roundRect(14, 14, 612, 872, 28); g.stroke();
  const rg = g.createRadialGradient(320, 380, 20, 320, 380, 230); rg.addColorStop(0, '#ff5a2a'); rg.addColorStop(1, '#e0300f');
  g.fillStyle = rg; g.beginPath(); g.arc(320, 390, 220, 0, Math.PI * 2); g.fill();
  if (logoImg) {
    const [t, tg] = cv(256, 256); tg.drawImage(logoImg, 0, 0, 256, 256);
    const d = tg.getImageData(0, 0, 256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; } tg.putImageData(d, 0, 0);
    g.drawImage(t, 320 - 190, 390 - 190, 380, 380);
  }
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = '800 84px Montserrat, system-ui, sans-serif'; g.fillText('e-Onyx', 320, 725);
  g.fillStyle = '#8d8d94'; g.font = '600 27px Montserrat, system-ui, sans-serif'; g.fillText('ECOSISTEMA TECNOLÓGICO', 320, 782);
  g.fillStyle = '#ff3b1f'; g.fillRect(250, 818, 140, 5);
  const t = tex(c); t.generateMipmaps = true; badge.face.map = t; badge.face.needsUpdate = true;
}

/* ---------- Layout (escritorio / móvil) ---------- */
function layout() {
  mobile = innerWidth < 820;
  const S = mobile ? 0.55 : 1;
  decor.forEach((o) => {
    const d = o.userData; const x0 = d.st * ST;
    o.visible = !mobile || d.main;
    d.base = mobile ? new THREE.Vector3(x0, d.my, d.dz) : new THREE.Vector3(x0 + d.dx, d.dy, d.dz);
    o.scale.setScalar(d.s * S);
  });
  badgePivot.scale.setScalar(S);
  badge.baseY = mobile ? 4.4 : 4.1;
  badgePivot.position.set(4 * ST + (mobile ? 0 : 3.5), badge.baseY, 0);
  core.userData.base = mobile ? new THREE.Vector3(0, 1.5, 0) : new THREE.Vector3(1.9, 0.15, 0);
  core.userData.S = mobile ? 0.5 : 1;
  camera.fov = mobile ? 46 : 38;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  buildKnots();
}

/* ---------- Scroll → estación ---------- */
let knots = [];
function buildKnots() {
  const ids = ['inicio', 'ecosistema', 'plataformas', 'nosotros', 'contacto'];
  const vh = innerHeight; knots = [];
  ids.forEach((id, i) => {
    const el = document.getElementById(id); if (!el) return;
    const top = el.offsetTop, hold = Math.max(0, el.offsetHeight - vh) * 0.85;
    const last = knots.length ? knots[knots.length - 1][0] : -1;
    knots.push([Math.max(top, last + 1), i]);
    if (hold > 1 && i < 4) knots.push([knots[knots.length - 1][0] + hold, i]);
  });
  const max = document.documentElement.scrollHeight - vh;
  knots.push([Math.max(max, knots[knots.length - 1][0] + 1), 4]);
  const ct = document.getElementById('contacto'); badge.sectionTop = ct ? ct.offsetTop : 0;
}
function scrollToU(y) {
  for (let i = 1; i < knots.length; i++) {
    if (y <= knots[i][0]) { const [y0, u0] = knots[i - 1], [y1, u1] = knots[i]; return lerp(u0, u1, clamp((y - y0) / (y1 - y0))); }
  }
  return 4;
}

/* ---------- Postproceso ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth * DPR, innerHeight * DPR, { type: THREE.HalfFloatType, samples: 4 }));
composer.setPixelRatio(DPR); composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.55, 1.0);
composer.addPass(bloom); composer.addPass(new OutputPass());

/* ---------- Puntero ---------- */
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
addEventListener('pointerdown', (e) => { if (uS > 3.4) { badge.omega += (e.clientX > innerWidth * 0.55 ? -1 : 1) * 2.2; } });
let boost = 0;
document.querySelectorAll('.row').forEach((r) => r.addEventListener('pointerenter', () => { boost = 1; }));

/* ---------- Bucle principal ---------- */
const clock = new THREE.Clock();
let uS = 0, introT = rm ? 9 : -1, running = false;
const camPts = [[0, 0.1, 10.5], [ST, 0.35, 9.2], [2 * ST, -0.15, 9.6], [3 * ST, 0.3, 9.2], [4 * ST, 0, 9.4]].map((a) => new THREE.Vector3(...a));
const lookPts = [[0.2, 0, 0], [ST, 0, 0], [2 * ST, 0, 0], [3 * ST, 0, 0], [4 * ST, 0, 0]].map((a) => new THREE.Vector3(...a));
const camCurve = new THREE.CatmullRomCurve3(camPts, false, 'catmullrom', 0.5);
const lookCurve = new THREE.CatmullRomCurve3(lookPts, false, 'catmullrom', 0.5);
const tint = new THREE.Color(), tmpA = new THREE.Color(), tmpB = new THREE.Color();
const white = new THREE.Color(0xffffff), cyanTint = new THREE.Color(0xa6ecff), redTint = new THREE.Color(0xffc7b8);
const q = new THREE.Quaternion(), qs = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), mat = new THREE.Matrix4(), eul = new THREE.Euler();
const heroCopy = document.querySelector('.hero-copy'), wordmark = document.getElementById('wordmark');
let darkOn = null;

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (introT >= 0) introT += dt;
  const targetU = scrollToU(scrollY);
  const prevU = uS;
  uS += (targetU - uS) * (rm ? 1 : 1 - Math.pow(0.002, dt));
  const vel = clamp((uS - prevU) / Math.max(dt, 0.001), -3, 3);
  boost = Math.max(0, boost - dt * 1.6);
  mouse.sx += (mouse.x - mouse.sx) * 0.06; mouse.sy += (mouse.y - mouse.sy) * 0.06;

  // Fondo y estilo de la interfaz
  trkColor(uS, BG_TOP, bgMat.uniforms.top.value); trkColor(uS, BG_BOT, bgMat.uniforms.bot.value);
  bgMat.uniforms.glowAmt.value = 0.55 * sstep(2.4, 3.4, uS) * (1 - sstep(3.6, 4, uS)) + 0.35 * sstep(3.6, 4, uS);
  const dark = uS > 0.42; if (dark !== darkOn) { darkOn = dark; root.classList.toggle('is-dark', dark); }
  const d = sstep(0.25, 1, uS), r = sstep(2.5, 3.4, uS);
  bloom.strength = lerp(0.07, 0.42, d);

  // Iluminación según estación
  scene.environmentIntensity = lerp(1, 0.55, d);
  scene.environmentIntensity = lerp(scene.environmentIntensity, 0.8, sstep(3.2, 4, uS));
  key.intensity = lerp(1.7, 0.9, d);
  cyanL.intensity = (260 + boost * 220) * d * (1 - sstep(2.6, 3.4, uS) * 0.6);
  redL.intensity = 70 * d + 320 * r;
  tint.copy(white).lerp(cyanTint, d * (1 - r)).lerp(redTint, r * 0.6);
  chromeMat.color.copy(tint);

  // Cámara
  const cp = camCurve.getPoint(clamp(uS / 4)), lp = lookCurve.getPoint(clamp(uS / 4));
  const roll = trk(uS, [[0, 0], [1, 0.05], [2, -0.035], [3, 0.055], [4, 0]]);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.position.set(cp.x + mouse.sx * 0.45, cp.y - mouse.sy * 0.3 + vel * 0.12, cp.z + (mobile ? 3.2 : 0) + Math.abs(vel) * 0.35);
  camera.lookAt(lp.x + mouse.sx * 0.2, lp.y - mouse.sy * 0.1, 0);
  cyanL.position.set(camera.position.x + 4.5, camera.position.y - 1.5, 4);
  redL.position.set(camera.position.x - 4.5, camera.position.y + 2.5, 4);

  // Núcleo (esfera de cubos)
  const e = sstep(0.04, 0.9, uS);
  core.visible = uS < 1.8;
  if (core.visible) {
    core.position.copy(core.userData.base); core.scale.setScalar(core.userData.S * lerp(1, 0.85, e));
    core.rotation.y = t * 0.14 + mouse.sx * 0.5; core.rotation.x = mouse.sy * 0.22;
    ring.rotation.z += dt * 0.22; heroStar.rotation.y += dt * (0.4 + boost * 2); heroStar.rotation.x += dt * 0.25;
    for (let i = 0; i < CUBES; i++) {
      const c = cubeData[i];
      const p = easeOut(clamp((introT - c.delay) / c.dur)); const intro = introT < 0 ? 0 : p;
      pos.copy(c.start).lerp(c.end, intro);
      if (e > 0.001) { pos.addScaledVector(c.dir, e * c.k * 3.2); pos.y -= e * e * c.k * 2; }
      q.copy(c.qStart).slerp(c.qEnd, intro);
      if (e > 0.001) { qs.setFromAxisAngle(c.spin, e * c.spinA); q.premultiply(qs); }
      const s = c.s * lerp(0.0001, 1, clamp(introT < 0 ? 0 : p * 3));
      scl.set(s, s, s); mat.compose(pos, q, scl); cubes.setMatrixAt(i, mat);
    }
    cubes.instanceMatrix.needsUpdate = true;
  }
  updateLongChain(t, 1 + Math.abs(vel) * 5);

  // Decoración
  decor.forEach((o) => {
    if (!o.visible) return; const u = o.userData;
    o.position.set(u.base.x, u.base.y + Math.sin(t * 0.8 + u.ph) * u.amp, u.base.z);
    if (u.spin) { u.ry += u.spin * dt; o.rotation.set(u.rx + Math.sin(t * 0.5 + u.ph) * 0.12, u.ry, u.rz); }
    else o.rotation.set(Math.sin(t * 0.4 + u.ph) * 0.05, u.ry + Math.sin(t * 0.6 + u.ph) * 0.08, u.rz);
  });

  // Credencial
  // En móvil la credencial se va con la página para no tapar el formulario
  badgePivot.position.y = badge.baseY + (mobile ? Math.max(0, scrollY - badge.sectionTop) * 0.0128 : 0);
  badge.omega += (-14 * Math.sin(badge.theta) - 1.6 * badge.omega + (-mouse.sx * 3.2 - badge.theta * 4) * 0.4) * dt;
  badge.theta += badge.omega * dt;
  badge.g.rotation.z = badge.theta + Math.sin(t * 1.1) * 0.015;
  badge.card.rotation.y = Math.sin(t * 0.7) * 0.18 + mouse.sx * 0.3;

  // Interfaz del hero
  if (heroCopy) { const f = 1 - sstep(0, 0.35, uS); heroCopy.style.opacity = f; heroCopy.style.transform = `translate3d(0,${(1 - f) * -40}px,0)`; heroCopy.style.pointerEvents = f < 0.3 ? 'none' : ''; }
  if (wordmark) { const f = 1 - sstep(0, 0.5, uS); wordmark.style.opacity = f; wordmark.style.transform = `translate3d(0,${scrollY * -0.25}px,0)`; }

  composer.render();
  if (!running) { running = true; window.__ready = true; }
  requestAnimationFrame(frame);
}

/* ---------- Arranque ---------- */
layout();
const logoImg = new Image();
logoImg.onload = () => drawBadge(logoImg);
logoImg.src = window.__LOGO__ || '';
drawBadge(null);
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => drawBadge(logoImg.complete ? logoImg : null));

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth, innerHeight); layout();
});
addEventListener('load', buildKnots);
new ResizeObserver(buildKnots).observe(document.body);

window.__start = () => { if (introT < 0) introT = 0; };
window.__skip = () => { introT = 99; uS = scrollToU(scrollY); };
requestAnimationFrame(frame);
