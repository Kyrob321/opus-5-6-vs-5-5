// The Golden Gate world: terrain, water, sky, the bridge itself, construction props and life.
// Scale: 1 unit = 10 ft. x > 0 is north (Marin), x < 0 is south (San Francisco),
// z > 0 is east (the bay), z < 0 is west (the Pacific). y is up, water at y = 0.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

export const TX = 210;        // tower x (main span 4,200 ft)
export const AX = 322.5;      // anchorage x (side spans 1,125 ft)
export const CZ = 4.8;        // cable / truss z offset (about 90 ft apart, rounded)
export const SADDLE = 73.4;   // cable height at tower tops
export const TOP = 74.6;      // tower top (746 ft)
export const PIER_TOP = 4.4;

const IO = new THREE.Color('#c0362c');       // International Orange
const PRIMER = new THREE.Color('#6e2e25');   // red-lead primer the steel arrived in

// ---------- shape of the place ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 5; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s / 0.97; }

export const coastN = z => 215 + (z > 0 ? 0.22 * z : 0.07 * -z) + 9 * Math.sin(z * 0.017) + 5 * Math.sin(z * 0.043 + 2);
export const coastS = z => -320 - 14 * Math.sin(z * 0.011) - (z < 0 ? 0.00035 * z * z : 0) + 4 * Math.sin(z * 0.05);

export function heightAt(x, z) {
  const n = fbm(x * 0.004 + 11, z * 0.004 - 7);
  const dN = x - coastN(z);
  const hN = dN < 0 ? dN * 0.35
    : 7 * (1 - Math.exp(-dN / 3)) + 95 * (1 - Math.exp(-dN / 90)) * (0.55 + 0.9 * n) + 5 * fbm(x * 0.02, z * 0.02);
  const dS = coastS(z) - x;
  let hS;
  if (dS < 0) hS = dS * 0.1;
  else hS = 1.2 + dS * 0.015 + 22 * smooth(40, 68, dS) + (dS > 68 ? 42 * (1 - Math.exp(-(dS - 68) / 170)) * (0.25 + n) : 0)
    + 2.5 * fbm(x * 0.03, z * 0.03) * smooth(40, 70, dS);
  let h = Math.max(-33 - 5 * n, hN, hS);
  // road cut through the hills on both approaches
  const az = Math.abs(z);
  if (az < 45) { const lim = 22.3 + Math.max(0, az - 8) * 1.3; if (h > lim) h = lim; }
  return h;
}

export function deckY(x) { const ax = Math.abs(x); return ax <= TX ? 23 + 0.9 * (1 - (x / TX) ** 2) : 23; }
export function cableY(x) {
  const ax = Math.abs(x);
  if (ax <= TX) return 25.9 + (SADDLE - 25.9) * (x / TX) ** 2;
  const t = clamp((ax - TX) / (AX - TX));
  return SADDLE + (26 - SADDLE) * t - 14 * t * (1 - t);
}

// ---------- textures made in code (the page may not load remote images) ----------
function waterNormalTexture() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), img = g.createImageData(S, S);
  const waves = [];
  for (let i = 0; i < 40; i++) { const f = 2 + i * 0.6, a = Math.random() * 6.28; waves.push([Math.round(Math.cos(a) * f) || 1, Math.round(Math.sin(a) * f), Math.random() * 6.28, 1 / (1 + i * 0.25)]); }
  const h = (u, v) => waves.reduce((s, [kx, ky, p, a]) => s + a * Math.sin(6.2832 * (kx * u + ky * v) + p), 0);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, e = 1 / S;
    const dx = (h(u + e, v) - h(u - e, v)) * 0.35, dy = (h(u, v + e) - h(u, v - e)) * 0.35;
    const l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function fogTexture() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = S / 2 + (Math.random() - 0.5) * S * 0.5, y = S / 2 + (Math.random() - 0.5) * S * 0.3, r = S * (0.12 + Math.random() * 0.2);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function netTexture() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.strokeStyle = 'rgba(205,190,160,0.95)'; g.lineWidth = 3;
  for (let i = 0; i <= S; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(S, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- instanced beams: thousands of members drawn in one call ----------
const _Y = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
class Beams {
  constructor(geo, mat) { this.geo = geo; this.mat = mat; this.items = []; }
  // a member from a to b; w and h are the cross-section; key decides when it appears during construction
  add(a, b, w, h, key = 0) { this.items.push({ a, b, w, h, key }); }
  build(shadow = true) {
    const m = new THREE.InstancedMesh(this.geo, this.mat, Math.max(1, this.items.length));
    m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
    this.mats = this.items.map(({ a, b, w, h }) => {
      _p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length(); _d.normalize();
      _q.setFromUnitVectors(_Y, _d); _s.set(w, L, h);
      return new THREE.Matrix4().compose(_p, _q, _s);
    });
    this.mesh = m; this.shown = null; this.reveal(() => true); return m;
  }
  reveal(fn) {
    const m = this.mesh; let changed = false;
    this.items.forEach((it, i) => { const v = fn(it.key); if (!this.shown || this.shown[i] !== v) { m.setMatrixAt(i, v ? this.mats[i] : ZERO); changed = true; } });
    if (!this.shown) this.shown = [];
    this.items.forEach((it, i) => this.shown[i] = fn(it.key));
    if (changed) m.instanceMatrix.needsUpdate = true;
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);

// A tube whose thickness can grow in the shader (for spinning the cables).
function growTube(points, radius, radial, mat) {
  const pos = [], nor = [], cen = [], idx = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    T.subVectors(b, a).normalize(); N.crossVectors(up, T).normalize(); B.crossVectors(T, N).normalize();
    for (let j = 0; j <= radial; j++) {
      const ang = j / radial * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
      const nx = N.x * c + B.x * s, ny = N.y * c + B.y * s, nz = N.z * c + B.z * s;
      pos.push(p.x + nx * radius, p.y + ny * radius, p.z + nz * radius); nor.push(nx, ny, nz); cen.push(p.x, p.y, p.z);
    }
  });
  for (let i = 0; i < points.length - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(cen, 3)); g.setIndex(idx);
  return new THREE.Mesh(g, mat);
}

// ---------- the world ----------
export function buildWorld(scene, renderer) {
  const sunDir = new THREE.Vector3(-0.42, 0.24, 0.87).normalize(); // early morning sun from the east-southeast
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.02); // section cut: keeps z <= 0
  const clipMats = [];
  const clip = m => (clipMats.push(m), m);

  // Sky and environment light
  const sky = new Sky(); sky.scale.setScalar(20000);
  const su = sky.material.uniforms;
  su.turbidity.value = 4.5; su.rayleigh.value = 1.35; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.86;
  su.sunPosition.value.copy(sunDir);
  scene.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  const skyScene = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(1000);
  Object.keys(su).forEach(k => sky2.material.uniforms[k].value = su[k].value); skyScene.add(sky2);
  const envRT = pm.fromScene(skyScene, 0.02);
  scene.environment = envRT.texture; scene.environmentIntensity = 0.75;

  const fogColor = new THREE.Color('#c9cfd2');
  scene.fog = new THREE.FogExp2(fogColor, 0.00052);

  const sun = new THREE.DirectionalLight('#ffd6a8', 3.4);
  sun.position.copy(sunDir).multiplyScalar(700); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera; sc.left = -380; sc.right = 380; sc.top = 160; sc.bottom = -160; sc.near = 100; sc.far = 1500;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 1.2;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#b7cbe0', '#6b5a45', 0.55));

  // Materials
  const steel = () => new THREE.MeshStandardMaterial({ color: IO.clone(), roughness: 0.55, metalness: 0.2 });
  const M = {
    tower: steel(), deck: steel(), cable: steel(), susp: steel(), arch: steel(), rail: steel(),
    pier: clip(new THREE.MeshStandardMaterial({ color: '#9c968c', roughness: 0.92 })),
    anch: clip(new THREE.MeshStandardMaterial({ color: '#a8a196', roughness: 0.9 })),
    concrete: clip(new THREE.MeshStandardMaterial({ color: '#aaa49b', roughness: 0.9 })),
    road: new THREE.MeshStandardMaterial({ color: '#3d3e40', roughness: 0.88 }),
    walk: new THREE.MeshStandardMaterial({ color: '#8f8a82', roughness: 0.9 }),
    line: new THREE.MeshStandardMaterial({ color: '#e9e4d8', roughness: 0.7 }),
    wood: clip(new THREE.MeshStandardMaterial({ color: '#7a6450', roughness: 0.95 })),
    catwalk: new THREE.MeshStandardMaterial({ color: '#6d5c4a', roughness: 0.95, side: THREE.DoubleSide }),
    brick: clip(new THREE.MeshStandardMaterial({ color: '#8c4f3b', roughness: 0.95 })),
    dark: new THREE.MeshStandardMaterial({ color: '#2b2a2a', roughness: 0.7, metalness: 0.4 }),
  };
  const paintMats = [M.tower, M.deck, M.cable, M.susp, M.arch, M.rail];
  M.cable.roughness = 0.45;

  // ---- terrain ----
  const TS = 2400, TSEG = 480;
  const tg = new THREE.PlaneGeometry(TS, TS, TSEG, TSEG); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, heightAt(tp.getX(i), tp.getZ(i)));
  tg.computeVertexNormals();
  const cols = new Float32Array(tp.count * 3), tn = tg.attributes.normal, C = new THREE.Color(), C2 = new THREE.Color();
  const pal = {
    seabed: new THREE.Color('#5d5b50'), deep: new THREE.Color('#3e4a4a'), beach: new THREE.Color('#9a8f7a'),
    gold: new THREE.Color('#b49a5e'), scrub: new THREE.Color('#5f6a3c'), sfGreen: new THREE.Color('#566c3c'),
    terrace: new THREE.Color('#7f8650'), rock: new THREE.Color('#7b6c5c'), cut: new THREE.Color('#8a8172'),
  };
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), ny = tn.getY(i);
    const n2 = fbm(x * 0.012 + 3, z * 0.012 + 9), n3 = fbm(x * 0.05, z * 0.05);
    if (y < -1.2) C.copy(pal.seabed).lerp(pal.deep, clamp(-y / 30));
    else if (y < 1.4 && Math.abs(z) > 10) C.copy(pal.beach);
    else if (x > 0) { C.copy(pal.gold).lerp(pal.scrub, smooth(0.45, 0.7, n2)); }
    else { const dS = coastS(z) - x; C.copy(dS < 40 ? pal.terrace : pal.sfGreen).lerp(pal.scrub, n2 * 0.5); }
    if (y > -1 && ny < 0.8) C.lerp(pal.rock, smooth(0.8, 0.55, ny));
    if (Math.abs(z) < 9 && y > 21.5) C.copy(pal.cut);
    C.multiplyScalar(0.86 + n3 * 0.28);
    cols[i * 3] = C.r; cols[i * 3 + 1] = C.g; cols[i * 3 + 2] = C.b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const terrainMat = clip(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  const terrain = new THREE.Mesh(tg, terrainMat); terrain.receiveShadow = true; terrain.castShadow = true;
  scene.add(terrain);

  // ---- water ----
  const wn = waterNormalTexture(); wn.repeat.set(420, 420); wn.anisotropy = 8;
  const waterMat = clip(new THREE.MeshStandardMaterial({ color: '#143c47', roughness: 0.1, metalness: 0.0, normalMap: wn, normalScale: new THREE.Vector2(0.3, 0.3), transparent: true, opacity: 0.93 }));
  const water = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true;
  water.renderOrder = 1;
  scene.add(water);

  const bridge = new THREE.Group(); scene.add(bridge);
  const parts = { towers: [], cables: [], suspenders: [], deck: [], piers: [], anchorages: [], arch: [] };
  const partMats = { towers: [M.tower], cables: [M.cable], suspenders: [M.susp], deck: [M.deck, M.road], piers: [M.pier], anchorages: [M.anch], arch: [M.arch] };

  function box(w, h, d, mat, x, y, z, parent = bridge) {
    const m = new THREE.Mesh(BOX, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  function beamMesh(a, b, w, h, mat, parent) {
    const m = new THREE.Mesh(BOX, mat);
    _p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = _d.length(); _d.normalize(); m.quaternion.setFromUnitVectors(_Y, _d); m.position.copy(_p); m.scale.set(w, L, h);
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  function roundedPrism(w, d, y0, y1, r, mat) {
    const s = new THREE.Shape(), hw = w / 2 - r, hd = d / 2 - r;
    s.moveTo(-hw, -d / 2); s.lineTo(hw, -d / 2); s.absarc(hw, -hd, r, -Math.PI / 2, 0); s.lineTo(w / 2, hd); s.absarc(hw, hd, r, 0, Math.PI / 2);
    s.lineTo(-hw, d / 2); s.absarc(-hw, hd, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -hd); s.absarc(-hw, -hd, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
  function ringPrism(rx, rz, t, y0, y1, mat) {
    const s = new THREE.Shape(); s.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false);
    const h = new THREE.Path(); h.absellipse(0, 0, rx - t, rz - t, 0, Math.PI * 2, true); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 48 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }

  // ---- piers ----
  const southPier = roundedPrism(8.5, 19, -14, PIER_TOP, 2.5, M.pier); southPier.position.x = -TX; bridge.add(southPier);
  const fender = ringPrism(11.5, 19.5, 1.6, -12, 1.8, M.pier); fender.position.x = -TX; bridge.add(fender);
  const northPier = roundedPrism(9, 19, -5, PIER_TOP, 2.5, M.pier); northPier.position.x = TX; bridge.add(northPier);
  parts.piers.push(southPier, fender, northPier);
  // rocks around the north pier
  const rockG = new THREE.IcosahedronGeometry(1, 0), rockM = clip(new THREE.MeshStandardMaterial({ color: '#6e6356', roughness: 1, flatShading: true }));
  const rocks = new THREE.InstancedMesh(rockG, rockM, 40);
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * 6.28, r = 7 + Math.random() * 6;
    _m.compose(_p.set(TX + Math.cos(a) * r * 0.7, -0.5 + Math.random() * 0.8, Math.sin(a) * r), _q.setFromAxisAngle(_Y, a), _s.setScalar(1 + Math.random() * 1.8));
    rocks.setMatrixAt(i, _m);
  }
  rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);

  // ---- towers ----
  const SECTS = [[PIER_TOP, 20, 5.4, 3.3], [20, 33, 5.0, 3.1], [33, 47, 4.5, 2.85], [47, 60, 4.0, 2.6], [60, TOP, 3.5, 2.4]];
  const PORTALS = [[30.6, 33], [44.6, 47], [57.6, 60], [71, TOP]];
  function buildTower(x0) {
    const g = new THREE.Group(); g.position.x = x0; bridge.add(g);
    const pieces = [];
    const legGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    for (const side of [-1, 1]) {
      for (const [y0, y1, xd, zw] of SECTS) {
        const sec = new THREE.Group(); sec.position.set(0, y0, side * CZ); g.add(sec);
        const L = y1 - y0;
        const leg = new THREE.Mesh(legGeo, M.tower); leg.scale.set(xd, L, zw); leg.castShadow = leg.receiveShadow = true; sec.add(leg);
        // Art Deco fluting: raised vertical ribs on each face
        for (const fx of [-1, 1]) for (const k of [-0.3, 0, 0.3]) {
          const r = new THREE.Mesh(legGeo, M.tower); r.scale.set(0.16, L, zw * 0.12); r.position.set(fx * (xd / 2 + 0.06), 0, k * zw); r.castShadow = true; sec.add(r);
        }
        for (const k of [-0.25, 0.25]) {
          const r = new THREE.Mesh(legGeo, M.tower); r.scale.set(xd * 0.14, L, 0.16); r.position.set(k * xd, 0, side * (zw / 2 + 0.06)); r.castShadow = true; sec.add(r);
        }
        pieces.push({ obj: sec, y0, y1, grow: true });
      }
      // stepped cap and warning light
      const cap = new THREE.Group(); cap.position.set(0, TOP, side * CZ); g.add(cap);
      const c1 = new THREE.Mesh(legGeo, M.tower); c1.scale.set(3.0, 0.7, 2.0); cap.add(c1);
      const c2 = new THREE.Mesh(legGeo, M.tower); c2.scale.set(2.2, 0.5, 1.4); c2.position.y = 0.7; cap.add(c2);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff3b2f', emissive: '#ff2a1a', emissiveIntensity: 2 }));
      lamp.position.y = 1.45; cap.add(lamp);
      pieces.push({ obj: cap, y0: TOP, y1: TOP + 1.2 });
    }
    // portal struts with Art Deco panels
    for (const [y0, y1] of PORTALS) {
      const s = SECTS.find(q => y0 >= q[0] && y0 < q[1]) || SECTS[4];
      const inner = CZ - s[3] / 2, xd = s[2] * 0.72;
      const grp = new THREE.Group(); g.add(grp);
      box(xd, y1 - y0, inner * 2, M.tower, 0, (y0 + y1) / 2, 0, grp);
      const n = Math.round(inner * 2 / 0.55);
      for (let i = 0; i < n; i++) {
        const z = -inner + (i + 0.5) * (inner * 2 / n);
        for (const fx of [-1, 1]) box(0.14, (y1 - y0) * 0.78, 0.2, M.tower, fx * (xd / 2 + 0.07), (y0 + y1) / 2, z, grp);
      }
      pieces.push({ obj: grp, y0, y1 });
    }
    // below-deck strut and X-bracing
    { const s = SECTS[0], inner = CZ - SECTS[1][3] / 2; const grp = new THREE.Group(); g.add(grp);
      box(s[2] * 0.7, 2, inner * 2, M.tower, 0, 19.3, 0, grp); pieces.push({ obj: grp, y0: 18.3, y1: 20.3 });
      const xg = new THREE.Group(); g.add(xg); const zi = CZ - s[3] / 2;
      for (const fx of [-1.2, 1.2]) {
        beamMesh([fx, 6, -zi], [fx, 18.3, zi], 0.9, 0.7, M.tower, xg);
        beamMesh([fx, 6, zi], [fx, 18.3, -zi], 0.9, 0.7, M.tower, xg);
      }
      pieces.push({ obj: xg, y0: 6, y1: 18.3 });
    }
    // creeper derricks that climb the legs during construction
    const crane = new THREE.Group(); g.add(crane);
    for (const side of [-1, 1]) {
      const c = new THREE.Group(); c.position.z = side * CZ; crane.add(c);
      box(0.25, 7, 0.25, M.dark, 0.8, 3.5, 0, c);
      beamMesh([0.8, 1, 0], [-5.5, 6.8, side * 1.5], 0.18, 0.18, M.dark, c);
      box(1.2, 1, 1.2, M.dark, 0.6, 0.5, 0, c);
    }
    g.traverse(o => { if (o.isMesh) parts.towers.push(o); });
    return {
      group: g, crane,
      setProgress(p) {
        const h = PIER_TOP + p * (TOP + 1.2 - PIER_TOP);
        g.visible = p > 0;
        for (const pc of pieces) {
          if (pc.grow) { const f = clamp((h - pc.y0) / (pc.y1 - pc.y0)); pc.obj.visible = f > 0; pc.obj.scale.y = Math.max(f, 0.0001); }
          else pc.obj.visible = h >= pc.y1 - 0.01;
        }
        crane.visible = p > 0 && p < 1; crane.position.y = Math.min(h, TOP);
      },
    };
  }
  const towerS = buildTower(-TX), towerN = buildTower(TX);

  // ---- main cables ----
  const cablePts = [];
  for (let i = 0; i <= 420; i++) { const x = -AX + (2 * AX) * i / 420; cablePts.push(x); }
  const cableUniform = { value: 1 };
  M.cable.onBeforeCompile = sh => {
    sh.uniforms.uRad = cableUniform;
    sh.vertexShader = 'attribute vec3 aCenter;\nuniform float uRad;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = aCenter + (position - aCenter) * uRad;');
  };
  const cables = [];
  for (const side of [-1, 1]) {
    const pts = cablePts.map(x => new THREE.Vector3(x, cableY(x) + 0.05, side * CZ));
    // extend down into the anchorages
    pts.unshift(new THREE.Vector3(-AX - 4, 24.0, side * CZ)); pts.push(new THREE.Vector3(AX + 4, 24.0, side * CZ));
    const c = growTube(pts, 0.22, 10, M.cable); c.castShadow = true; c.frustumCulled = false; bridge.add(c); cables.push(c); parts.cables.push(c);
  }

  // ---- deck: stiffening trusses, floor beams, bracing, road ----
  const PANEL = 2.5;
  const keyOf = x => { const ax = Math.abs(x); return ax <= AX ? Math.abs(ax - TX) : 112.5 + (ax - AX) * 0.5; };
  const truss = new Beams(BOX, M.deck), floor = new Beams(BOX, M.deck), brace = new Beams(BOX, M.deck);
  const slab = new Beams(BOX, M.road), walks = new Beams(BOX, M.walk), rails = new Beams(BOX, M.rail), dashes = new Beams(BOX, M.line);
  const susp = new Beams(CYL, M.susp);
  const netMat = new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 });
  netMat.map.repeat.set(24, 4);
  const netB = new Beams(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2), netMat);
  const DEPTH = 2.5;
  for (let x = -AX; x < AX - 0.01; x += PANEL) {
    const x2 = x + PANEL, xm = x + PANEL / 2, k = keyOf(xm);
    const t1 = deckY(x) - 0.15, t2 = deckY(x2) - 0.15, b1 = t1 - DEPTH, b2 = t2 - DEPTH;
    const nearTower = Math.abs(Math.abs(xm) - TX) < 3;
    for (const side of [-1, 1]) {
      const z = side * CZ;
      truss.add([x, t1, z], [x2, t2, z], 0.4, 0.4, k);
      truss.add([x, b1, z], [x2, b2, z], 0.4, 0.4, k);
      truss.add([x, b1, z], [x, t1, z], 0.22, 0.22, k);
      const flip = Math.round((x + AX) / PANEL) % 2;
      truss.add(flip ? [x, b1, z] : [x, t1, z], flip ? [x2, t2, z] : [x2, b2, z], 0.18, 0.18, k);
      // sidewalk outside the truss + railing
      if (!nearTower) {
        walks.add([x, t1 + 0.15, side * 5.45], [x2, t2 + 0.15, side * 5.45], 0.18, 1.1, k);
        rails.add([x, t1 + 1.0, side * 6.0], [x2, t2 + 1.0, side * 6.0], 0.12, 0.12, k);
        rails.add([x, t1 + 0.2, side * 6.0], [x, t1 + 1.0, side * 6.0], 0.08, 0.08, k);
        rails.add([x, t1 + 0.2, side * 3.35], [x2, t2 + 0.2, side * 3.35], 0.35, 0.25, k); // curb barrier
      }
      // suspenders every 50 ft (every other panel point)
      if (Math.round((x + AX) / PANEL) % 2 === 0 && Math.abs(Math.abs(x) - TX) > 2) {
        const cy = cableY(x), top = t1 + 0.2;
        if (cy - top > 0.8) for (const dz of [-0.12, 0.12]) susp.add([x, top, z + dz], [x, cy, z + dz], 0.07, 0.07, k);
      }
    }
    floor.add([x, b1 + 0.9, -CZ], [x, b1 + 0.9, CZ], 0.35, 1.5, k);
    brace.add([x, b1 + 0.05, -CZ], [x2, b2 + 0.05, CZ], 0.16, 0.16, k);
    brace.add([x, b1 + 0.05, CZ], [x2, b2 + 0.05, -CZ], 0.16, 0.16, k);
    slab.add([x, (t1 + t2) / 2 + 0.05, -3.3], [x, (t1 + t2) / 2 + 0.05, 3.3], PANEL + 0.02, 0.32, k);
    for (const lz of [-2.13, -1.07, 1.07, 2.13]) dashes.add([x + 0.3, t1 + 0.23, lz], [x + 1.2, deckY(x + 1.2) - 0.15 + 0.23, lz], 0.02, 0.1, k);
    dashes.add([x, t1 + 0.23, -0.06], [x2, t2 + 0.23, -0.06], 0.02, 0.06, k); dashes.add([x, t1 + 0.23, 0.06], [x2, t2 + 0.23, 0.06], 0.02, 0.06, k);
    if (Math.abs(xm) < AX) netB.add([x, b1 - 1.4, 0], [x2, b2 - 1.4, 0], 1, 15, k);
  }
  // approach roads beyond the anchorages
  const appro = new THREE.Group(); bridge.add(appro);
  box(1210 - AX, 0.5, 6.8, M.road, -(AX + 1210) / 2, 22.85, 0, appro);       // San Francisco side
  box(1210 - AX, 0.5, 6.8, M.road, (AX + 1210) / 2, 22.85, 0, appro);        // Marin side
  for (const s of [-1, 1]) for (const sd of [-1, 1]) box(1210 - AX, 0.7, 0.35, M.walk, s * (AX + 1210) / 2, 23.3, sd * 3.5, appro);
  for (let x = AX; x < 700; x += 2.5) for (const s of [-1, 1]) for (const lz of [-2.13, -1.07, 1.07, 2.13]) dashes.add([s * x, 23.12, lz], [s * (x + 0.9), 23.12, lz], 0.02, 0.1, keyOf(x));
  parts.deck.push(appro);
  // San Francisco viaduct girders and columns
  for (const sd of [-1, 1]) box(140, 1.8, 0.35, M.arch, -AX - 70, 21.8, sd * 3.3, appro);
  for (let x = -366; x > -470; x -= 9) {
    const g0 = Math.min(heightAt(x, -3), heightAt(x, 3));
    if (g0 < 20.5) for (const sd of [-1, 1]) box(1.1, 21 - g0 + 1, 1.1, M.concrete, x, (21 + g0 - 1) / 2, sd * 3, appro);
  }

  [truss, floor, brace, slab, walks, rails, dashes, susp].forEach(b => bridge.add(b.build(b !== dashes)));
  const netMesh = netB.build(false); bridge.add(netMesh);
  parts.deck.push(truss.mesh, floor.mesh, brace.mesh, slab.mesh, walks.mesh, rails.mesh);
  parts.suspenders.push(susp.mesh);

  // ---- anchorages and Art Deco pylons ----
  function buildAnchorage(sign) {
    const g = new THREE.Group(); g.position.x = sign * AX; bridge.add(g);
    const blk = box(16, 26, 22, M.anch, sign * 8, 8, 0, g);
    for (const sd of [-1, 1]) {
      const h = box(11, 9, 3.8, M.anch, sign * 5.5, 25, sd * 4.9, g);
      // sloped nose where the cable enters
      const nose = box(5, 6, 3.7, M.anch, sign * 0.6, 23.2, sd * 4.9, g); nose.rotation.z = sign * 0.55;
    }
    for (const sd of [-1, 1]) {
      const px = sign * 13, pz = sd * 8.2, base = 21;
      const steps = [[base, 33, 3.6], [33, 37.5, 3.0], [37.5, 41, 2.3]];
      for (const [y0, y1, w] of steps) {
        box(w, y1 - y0, w, M.anch, px, (y0 + y1) / 2, pz, g);
        for (const fx of [-1, 1]) for (const k of [-0.25, 0.25]) box(0.14, y1 - y0, 0.18, M.anch, px + fx * (w / 2 + 0.05), (y0 + y1) / 2, pz + k * w, g);
      }
    }
    g.traverse(o => { if (o.isMesh) parts.anchorages.push(o); });
    return g;
  }
  const anchS = buildAnchorage(-1), anchN = buildAnchorage(1);

  // ---- Fort Point and its arch ----
  const archG = new THREE.Group(); bridge.add(archG);
  { const x0 = -331, x1 = -363, xc = (x0 + x1) / 2, half = (x0 - x1) / 2, y0 = 2.6, crown = 19.6;
    const ay = x => y0 + (crown - y0) * (1 - ((x - xc) / half) ** 2);
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 24; i++) {
        const xa = x1 + (x0 - x1) * i / 24, xb = x1 + (x0 - x1) * (i + 1) / 24;
        beamMesh([xa, ay(xa), sd * 3.2], [xb, ay(xb), sd * 3.2], 1.2, 0.9, M.arch, archG);
      }
      for (let x = x1 + 2; x < x0 - 1; x += 2) beamMesh([x, ay(x), sd * 3.2], [x, 21, sd * 3.2], 0.3, 0.3, M.arch, archG);
    }
    for (let x = x1 + 2; x < x0 - 1; x += 4) beamMesh([x, ay(x), -3.2], [x, ay(x), 3.2], 0.4, 0.4, M.arch, archG);
    archG.traverse(o => { if (o.isMesh) parts.arch.push(o); });
    // the brick fort
    const fort = box(15, 5.5, 11, M.brick, -347, 3.6, -1.5, scene);
    box(15.4, 0.5, 11.4, M.brick, -347, 6.4, -1.5, scene);
    const winMat = new THREE.MeshStandardMaterial({ color: '#3a2a22' });
    for (let i = 0; i < 9; i++) for (const yy of [2.6, 4.6]) box(0.6, 0.9, 0.05, winMat, -353.5 + i * 1.6, yy, 4.05, scene);
  }

  // ---- construction props ----
  // access trestle out to the south pier
  const trestle = new THREE.Group(); scene.add(trestle);
  const trestleBeams = new Beams(BOX, M.wood);
  for (let x = -319; x < -222; x += 4) {
    trestleBeams.add([x, 2.8, 15], [x + 4, 2.8, 15], 0.4, 3.2, -x);
    for (const dz of [-1.2, 1.2]) trestleBeams.add([x, heightAt(x, 15 + dz) - 1, 15 + dz], [x, 2.8, 15 + dz], 0.35, 0.35, -x);
  }
  trestleBeams.add([-222, 2.8, 15], [-222, 2.8, 9], 0.4, 3, 222);
  trestle.add(trestleBeams.build());
  // catwalks under each cable during spinning
  const catwalks = new THREE.Group(); bridge.add(catwalks);
  for (const side of [-1, 1]) {
    const pos = [], idx = []; const N = 300;
    for (let i = 0; i <= N; i++) {
      const x = -AX + 2 * AX * i / N, y = cableY(x) - 1.1;
      pos.push(x, y, side * CZ - 1.0, x, y, side * CZ + 1.0);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const cw = new THREE.Mesh(g, M.catwalk); cw.castShadow = true; catwalks.add(cw);
    const railPts = []; for (let i = 0; i <= N; i++) { const x = -AX + 2 * AX * i / N; railPts.push(new THREE.Vector3(x, cableY(x) - 0.2, side * CZ + 1.0)); }
    catwalks.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(railPts), new THREE.LineBasicMaterial({ color: '#3a3430' })));
  }
  for (let x = -180; x <= 180; x += 45) box(0.6, 0.15, CZ * 2, M.catwalk, x, cableY(x) - 1.1, 0, catwalks);
  // spinning wheels
  const wheels = [];
  for (const side of [-1, 1]) for (let k = 0; k < 2; k++) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.18, 18), M.dark); w.rotation.x = Math.PI / 2;
    const holder = new THREE.Group(); holder.add(w); bridge.add(holder); wheels.push({ holder, wheel: w, side, phase: k * 0.5 });
  }
  // safety net is netMesh

  // ---- life: trees, city, ships, fog, traffic, people ----
  const treeG = new THREE.IcosahedronGeometry(1, 1);
  const treeM = clip(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }));
  const trees = new THREE.InstancedMesh(treeG, treeM, 2600); let nt = 0;
  const tc = new THREE.Color();
  for (let i = 0; i < 9000 && nt < 2600; i++) {
    const x = (Math.random() - 0.5) * 1800, z = (Math.random() - 0.5) * 1400;
    const h = heightAt(x, z); if (h < 3 || Math.abs(z) < 16) continue;
    if (Math.abs(x + 347) < 30 && Math.abs(z) < 25) continue;
    const sfForest = x < -370 && x > -620 && fbm(x * 0.01, z * 0.01) > 0.42;
    const marinScrub = x > 230 && fbm(x * 0.012 + 3, z * 0.012 + 9) > 0.58;
    if (!sfForest && !marinScrub) continue;
    const s = sfForest ? 2.2 + Math.random() * 2.5 : 1 + Math.random() * 1.4;
    _m.compose(_p.set(x, h + s * 0.6, z), _q.identity(), _s.set(s, s * (sfForest ? 1.25 : 0.7), s));
    trees.setMatrixAt(nt, _m); trees.setColorAt(nt, tc.set(sfForest ? (Math.random() < 0.5 ? '#4a6236' : '#3f5a3a') : '#6b7040').multiplyScalar(0.85 + Math.random() * 0.3)); nt++;
  }
  trees.count = nt; trees.castShadow = true; trees.receiveShadow = true; scene.add(trees);

  const cityM = clip(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }));
  const city = new THREE.InstancedMesh(BOX, cityM, 2600); let nc = 0;
  const cityCols = ['#e8e1d3', '#d9cfbf', '#cbbfae', '#efe9df', '#bfb5a6', '#d6c4a8'];
  for (let i = 0; i < 12000 && nc < 2600; i++) {
    const x = -560 - Math.random() * 640, z = -380 + Math.random() * 1150;
    if (Math.abs(z) < 26) continue; const h = heightAt(x, z); if (h < 2) continue;
    const w = 1.6 + Math.random() * 3, d = 1.6 + Math.random() * 3, ht = 1.5 + Math.random() * 3.5 + (Math.random() < 0.03 ? 10 : 0);
    _m.compose(_p.set(Math.round(x / 6) * 6 + Math.random(), h + ht / 2 - 0.5, Math.round(z / 6) * 6 + Math.random()), _q.identity(), _s.set(w, ht, d));
    city.setMatrixAt(nc, _m); city.setColorAt(nc, tc.set(cityCols[nc % cityCols.length])); nc++;
  }
  city.count = nc; city.castShadow = true; city.receiveShadow = true; scene.add(city);

  // container ship
  const ship = new THREE.Group(); scene.add(ship);
  const hullM = clip(new THREE.MeshStandardMaterial({ color: '#2a2f36', roughness: 0.6 }));
  const hullR = clip(new THREE.MeshStandardMaterial({ color: '#7d2a22', roughness: 0.7 }));
  const whiteM = clip(new THREE.MeshStandardMaterial({ color: '#e6e3dc', roughness: 0.6 }));
  box(7, 2.2, 52, hullM, 0, 1.6, 0, ship); box(6.8, 1, 51, hullR, 0, 0.2, 0, ship);
  const bowShape = box(4.9, 2.2, 4.9, hullM, 0, 1.6, 26, ship); bowShape.rotation.y = Math.PI / 4;
  box(6, 5, 4, whiteM, 0, 5, -21, ship); box(6.4, 0.6, 4.4, whiteM, 0, 7.8, -21, ship);
  const contMats = ['#9b3b2e', '#2f5f7a', '#c99a3c', '#5b6e4c', '#8a8f96', '#b5562f'].map(c => clip(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })));
  for (let zz = -16; zz < 22; zz += 2.6) for (let xx = -2.2; xx <= 2.2; xx += 1.45) {
    const hgt = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < hgt; k++) box(1.35, 1.1, 2.45, contMats[(Math.random() * 6) | 0], xx, 3.25 + k * 1.15, zz, ship);
  }
  ship.position.set(-55, 0, -900);
  // sailboats on the bay
  const boats = [];
  const sailG = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.4, -0.9), new THREE.Vector3(0, 4.2, -0.4), new THREE.Vector3(0, 0.4, 1.0)]);
  sailG.computeVertexNormals();
  const sailM = clip(new THREE.MeshStandardMaterial({ color: '#f4f1ea', side: THREE.DoubleSide, roughness: 0.8 }));
  for (let i = 0; i < 10; i++) {
    const b = new THREE.Group();
    box(0.9, 0.5, 2.6, whiteM, 0, 0.15, 0, b);
    const sail = new THREE.Mesh(sailG, sailM); b.add(sail);
    b.position.set(-200 + Math.random() * 380, 0, 60 + Math.random() * 320); b.rotation.y = Math.random() * 6.28;
    scene.add(b); boats.push({ b, sp: 0.6 + Math.random() * 0.8 });
  }

  // fog spilling over the Marin Headlands (west, ocean side)
  const fogTex = fogTexture(); const fogs = [];
  for (let i = 0; i < 46; i++) {
    const far = i >= 30;
    const x = far ? -900 + Math.random() * 1800 : 240 + Math.random() * 520;
    const z = far ? -1500 + Math.random() * 400 : -460 + Math.random() * 380;
    const s = far ? 380 + Math.random() * 300 : 110 + Math.random() * 140;
    const m = new THREE.SpriteMaterial({ map: fogTex, color: '#fff6ec', transparent: true, opacity: far ? 0.6 : 0.5, depthWrite: false, fog: true });
    const sp = new THREE.Sprite(m); sp.scale.set(s, s * 0.42, 1);
    sp.position.set(x, (far ? 18 : Math.max(0, heightAt(x, z)) + 10 + Math.random() * 14), z);
    scene.add(sp); fogs.push({ sp, base: sp.position.clone(), sp0: Math.random() * 6.28 });
  }

  // traffic
  const carCount = 160;
  const cars = new THREE.InstancedMesh(BOX, new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5 }), carCount);
  const carData = [];
  const carCols = ['#d9d9d6', '#202326', '#8b1e1e', '#2b4a75', '#9aa0a6', '#ffffff', '#3d5a40', '#c7a248'];
  const lanes = [-2.65, -1.6, -0.53, 0.53, 1.6, 2.65];
  for (let i = 0; i < carCount; i++) {
    const lane = lanes[i % 6], dir = lane > 0 ? 1 : -1;
    carData.push({ x: -700 + Math.random() * 1400, lane, dir, sp: 9 + Math.random() * 4, len: Math.random() < 0.08 ? 3.2 : 1.6 });
    cars.setColorAt(i, tc.set(carCols[(Math.random() * carCols.length) | 0]));
  }
  cars.castShadow = true; cars.frustumCulled = false; scene.add(cars);
  // pedestrians for opening day
  const pedN = 700;
  const peds = new THREE.InstancedMesh(BOX, new THREE.MeshStandardMaterial({ roughness: 0.9 }), pedN); const pedData = [];
  const pedCols = ['#2c2a33', '#5a4632', '#8e8a7e', '#3a4a5e', '#6e2b2b', '#c9c1ae'];
  for (let i = 0; i < pedN; i++) { pedData.push({ x: -420 + Math.random() * 840, z: (Math.random() - 0.5) * 11, sp: (Math.random() - 0.5) * 2.4 }); peds.setColorAt(i, tc.set(pedCols[i % 6])); }
  peds.frustumCulled = false; scene.add(peds);

  // ---- section-cut caps (what you see where the cut slices through) ----
  const caps = new THREE.Group(); caps.visible = false; scene.add(caps);
  {
    const pos = [], col = [], idx = []; const rockC = new THREE.Color('#5a5149'), sedC = new THREE.Color('#a08c6a'), soilC = new THREE.Color('#7a6a4c');
    let vi = 0;
    for (let x = -1150; x <= 1150; x += 2) {
      const h = heightAt(x, 0), top = h < 0 ? sedC : soilC;
      pos.push(x, -90, 0, x, h - 3, 0, x, h - 3, 0, x, h, 0);
      [rockC, rockC, top, top].forEach(c => col.push(c.r, c.g, c.b));
      if (x > -1150) { const a = vi - 4, b = vi; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 2, b + 2, a + 3, b + 2, b + 3, a + 3); }
      vi += 4;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    caps.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })));
    // water slice
    const wp = [], wi = []; let wv = 0;
    for (let x = -1150; x <= 1150; x += 2) { const h = Math.min(0, heightAt(x, 0)); wp.push(x, h, 0.05, x, 0, 0.05); if (x > -1150) { const a = wv - 2; wi.push(a, wv, a + 1, wv, wv + 1, a + 1); } wv += 2; }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi); wg.computeVertexNormals();
    caps.add(new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#2f7891', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })));
    const capM = new THREE.MeshStandardMaterial({ color: '#8f8a83', roughness: 0.95, side: THREE.DoubleSide });
    box(8.5, PIER_TOP + 14, 0.1, capM, -TX, (PIER_TOP - 14) / 2, 0.1, caps);
    for (const s of [-1, 1]) box(1.6, 13.8, 0.1, capM, -TX + s * (11.5 - 0.8), (1.8 - 12) / 2, 0.1, caps);
    box(9, PIER_TOP + 5, 0.1, capM, TX, (PIER_TOP - 5) / 2, 0.1, caps);
    for (const s of [-1, 1]) {
      box(16, 26, 0.1, capM, s * (AX + 8), 8, 0.1, caps);
      for (let k = 0; k < 4; k++) beamMesh([s * (AX + 1.5), 19 - k * 1.2, 0.18], [s * (AX + 13), 2 + k * 0.8, 0.18], 0.35, 0.05, M.dark, caps);
    }
  }
  const sectionLabels = new THREE.Group(); sectionLabels.visible = false; scene.add(sectionLabels);
  for (const [t, x, y] of [['Sea floor', -60, -36], ['South pier: 110 ft down to bedrock', -TX, -16], ['North pier on shoreline rock', TX, -7], ['Anchorage block', -AX - 8, -4], ['Bedrock', 40, -60], ['Water', -120, -8]]) {
    const el = document.createElement('div'); el.className = 'sec-label'; el.textContent = t;
    const o = new CSS2DObject(el); o.position.set(x, y, 0.5); sectionLabels.add(o);
  }

  // ---------- construction state ----------
  let stageS = 8;
  const sub = (s, a, b) => clamp((s - a) / (b - a));
  function setStage(s) {
    stageS = s;
    // anchorages rise out of the ground
    const pA = sub(s, 0.1, 1);
    for (const a of [anchS, anchN]) { a.visible = pA > 0; a.scale.y = Math.max(0.001, pA); }
    northPier.visible = s > 1.05; northPier.scale.y = Math.max(0.001, sub(s, 1.05, 2));
    trestle.visible = s > 2 && s < 4.3; trestleBeams.reveal(k => k >= 319 - sub(s, 2, 2.25) * 100);
    fender.visible = s > 2.15; fender.scale.y = Math.max(0.001, sub(s, 2.15, 2.6));
    southPier.visible = s > 2.6; southPier.scale.y = Math.max(0.001, sub(s, 2.6, 3));
    towerN.setProgress(sub(s, 3.0, 3.6)); towerS.setProgress(sub(s, 3.35, 4.0));
    catwalks.visible = s > 4.0 && s < 6.3;
    const pc = sub(s, 4.15, 5.0); cables.forEach(c => c.visible = s > 4.15); cableUniform.value = 0.12 + 0.88 * pc;
    wheels.forEach(w => w.holder.visible = s > 4.15 && s < 5.0);
    const pS = sub(s, 5.0, 5.3) * 215; susp.reveal(k => k <= pS && s > 5);
    const pD = sub(s, 5.3, 6.0) * 215; [truss, floor, brace].forEach(b => b.reveal(k => s > 5.3 && k <= pD));
    netMesh.visible = s > 5.3 && s < 6.9; netB.reveal(k => k <= pD);
    const pR = sub(s, 6.0, 6.5) * 215; [slab, walks, rails, dashes].forEach(b => b.reveal(k => s > 6 && k <= pR));
    appro.visible = s > 5.9; archG.visible = s > 5.6; archG.scale.y = Math.max(0.001, sub(s, 5.6, 6));
    const paint = sub(s, 6.5, 7.0); paintMats.forEach(m => m.color.copy(PRIMER).lerp(IO, paint));
    peds.visible = s >= 7.0 && s < 7.96; cars.visible = s >= 7.96;
  }

  function setSection(on) {
    for (const m of clipMats) { m.clippingPlanes = on ? [clipPlane] : []; m.needsUpdate = true; }
    caps.visible = on; sectionLabels.visible = on;
    waterMat.opacity = on ? 0.6 : 0.93;
  }

  let hiParts = null;
  function highlight(key) {
    Object.values(partMats).flat().forEach(m => { m.emissive && m.emissive.set(0); m.emissiveIntensity = 1; });
    hiParts = key ? partMats[key] : null;
  }

  // ---------- per-frame ----------
  function update(dt, t) {
    wn.offset.x = t * 0.004; wn.offset.y = t * 0.0025;
    // ship and boats
    ship.position.z += dt * 7; if (ship.position.z > 1100) ship.position.z = -1100;
    boats.forEach(({ b, sp }) => { b.position.x += Math.sin(b.rotation.y) * sp * dt; b.position.z += Math.cos(b.rotation.y) * sp * dt; b.rotation.z = Math.sin(t * 0.8 + sp * 10) * 0.05; });
    fogs.forEach(f => { f.sp.position.x = f.base.x + Math.sin(t * 0.03 + f.sp0) * 14; f.sp.position.z = f.base.z + ((t * 1.2 + f.sp0 * 40) % 120) - 60; });
    // spinning wheels shuttle anchorage to anchorage
    if (wheels[0].holder.visible) wheels.forEach(w => {
      const u = ((t * 0.07 + w.phase) % 2), f = u < 1 ? u : 2 - u, x = -AX + 2 * AX * f;
      w.holder.position.set(x, cableY(x) + 0.7, w.side * CZ); w.wheel.rotation.y = t * 6;
    });
    if (cars.visible) {
      carData.forEach((c, i) => {
        c.x += c.dir * c.sp * dt; if (c.x > 700) c.x = -700; if (c.x < -700) c.x = 700;
        _m.compose(_p.set(c.x, deckY(c.x) + 0.17 + 0.32, c.lane), _q.identity(), _s.set(c.len, 0.6, 0.75)); cars.setMatrixAt(i, _m);
      });
      cars.instanceMatrix.needsUpdate = true;
    }
    if (peds.visible) {
      pedData.forEach((p, i) => { p.x += p.sp * dt; _m.compose(_p.set(p.x, deckY(p.x) + 0.45, p.z), _q.identity(), _s.set(0.18, 0.55, 0.18)); peds.setMatrixAt(i, _m); });
      peds.instanceMatrix.needsUpdate = true;
    }
    if (hiParts) { const k = 0.1 + 0.1 * Math.sin(t * 4); hiParts.forEach(m => m.emissive && m.emissive.setRGB(k, k * 0.75, k * 0.2)); }
  }

  setStage(8);
  return { update, setStage, setSection, highlight, parts, sunDir, fogColor, clipMats, caps, sectionLabels, get stage() { return stageS; } };
}
