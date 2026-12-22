// Detail lab: close-up models of single components, each with a cut-away and an exploded view.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const _Y = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3();

function stripes(color, line, n = 32, vertical = false) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 128, 128); g.strokeStyle = line; g.lineWidth = 1.2;
  for (let i = 0; i < 128; i += 128 / n) { g.beginPath(); if (vertical) { g.moveTo(i, 0); g.lineTo(i, 128); } else { g.moveTo(0, i); g.lineTo(128, i); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function netTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = 'rgba(210,192,150,1)'; g.lineWidth = 2.5;
  for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildDetail(kind) {
  const root = new THREE.Group();
  const parts = {};      // id -> { group, mats: [] }
  const movers = [];     // { obj, base, ex }
  const fronts = [];     // hidden in cut-away mode
  const clipMats = [];   // get the clip plane in cut-away mode
  const anchors = {};    // id -> local position for the label
  let clipPlane = null, customExplode = null, view = null;

  const anchorMover = {}; // id -> 'last' to attach the label to the part's last piece
  const part = id => { if (!parts[id]) { const g = new THREE.Group(); root.add(g); parts[id] = { group: g, mats: [] }; } return parts[id]; };
  const mat = (id, opts) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0.15 }, opts)); part(id).mats.push(m); return m; };
  const steelOpts = { color: '#c0362c', roughness: 0.5, metalness: 0.25 };
  function add(id, obj, { ex = [0, 0, 0], front = false } = {}) {
    const g = new THREE.Group(); g.add(obj); part(id).group.add(g);
    movers.push({ obj: g, base: g.position.clone(), ex: new THREE.Vector3(...ex) });
    if (front) fronts.push(g);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }
  function boxM(m, w, h, d, x, y, z) { const o = new THREE.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); return o; }
  // box spanning min..max corners
  function span(m, x0, x1, y0, y1, z0, z1) { return boxM(m, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); }
  function beam(m, a, b, w, h) {
    const o = new THREE.Mesh(BOX, m);
    _p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = _d.length(); _d.normalize(); o.quaternion.setFromUnitVectors(_Y, _d); o.position.copy(_p); o.scale.set(w, L, h); return o;
  }
  function rod(m, a, b, r) { const o = beam(m, a, b, r * 2, r * 2); o.geometry = CYL; return o; }
  const grp = (...objs) => { const g = new THREE.Group(); objs.forEach(o => g.add(o)); return g; };

  if (kind === 'cable') {
    // ---- one main cable: 61 strands of parallel wires, wrapped, with a cable band and suspenders ----
    const R = 3, strandSp = 0.62, wireSp = 0.124;
    const hex = rings => { const out = [[0, 0, 0]]; const dirs = [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]];
      for (let r = 1; r <= rings; r++) { let x = dirs[4][0] * r, y = dirs[4][1] * r; for (let s = 0; s < 6; s++) for (let i = 0; i < r; i++) { out.push([x, y, r]); x += dirs[s][0]; y += dirs[s][1]; } } return out; };
    const strands = hex(4), wires = hex(2);
    const wireMat = mat('strand', { color: '#c9ccd0', metalness: 0.85, roughness: 0.32 });
    const wireMesh = new THREE.InstancedMesh(CYL, wireMat, strands.length * wires.length);
    const len = 26, x0 = -13;
    function placeWires(e) {
      let i = 0;
      strands.forEach(([sx, sy, ring], si) => {
        const k = 1 + e * (0.45 + ring * 0.12); const cy = sx * strandSp * k, cz = sy * strandSp * k;
        wires.forEach(([wx, wy]) => {
          _q.setFromUnitVectors(_Y, new THREE.Vector3(1, 0, 0));
          const stagger = (si % 3) * 0.6 + (ring * 0.2);
          _m.compose(_p.set(x0 + (len + stagger) / 2, cy + wx * wireSp, cz + wy * wireSp), _q, _s.set(0.115, len + stagger, 0.115));
          wireMesh.setMatrixAt(i++, _m);
        });
      });
      wireMesh.instanceMatrix.needsUpdate = true;
    }
    placeWires(0);
    add('strand', wireMesh);
    // one hero wire sticking out
    const hw = new THREE.Mesh(CYL, mat('wire', { color: '#eef0f2', metalness: 0.95, roughness: 0.18, emissive: '#222' }));
    hw.rotation.z = -Math.PI / 2; hw.scale.set(0.12, 6, 0.12); hw.position.set(14.5, strands[37][0] * strandSp + 0.124, strands[37][1] * strandSp);
    const hwg = add('wire', hw);
    anchors.wire = new THREE.Vector3(17.2, hw.position.y + 0.3, hw.position.z);
    anchors.strand = new THREE.Vector3(13.5, 2.2, 1.5);
    // wrapping
    const wrapMat = mat('wrap', { color: '#c0362c', roughness: 0.55, metalness: 0.2, map: stripes('#ffffff', '#b9b2aa', 48, true) });
    wrapMat.map.repeat.set(12, 1);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 22, 64, 1, true), wrapMat); wrap.rotation.z = Math.PI / 2; wrap.position.x = -2;
    wrapMat.side = THREE.DoubleSide;
    add('wrap', wrap, { ex: [0, 7, 0] }); clipMats.push(wrapMat); anchors.wrap = new THREE.Vector3(-1, R + 0.4, 1.5);
    clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), -1);
    // cable band: two half shells with bolted flanges
    const bandMat = mat('band', { color: '#b8382c', roughness: 0.45, metalness: 0.35 });
    const prof = [new THREE.Vector2(R + 0.06, -1.7), new THREE.Vector2(R + 0.5, -1.7), new THREE.Vector2(R + 0.5, 1.7), new THREE.Vector2(R + 0.06, 1.7), new THREE.Vector2(R + 0.06, -1.7)];
    for (const [half, ph] of [[1, 0], [-1, Math.PI]]) {
      const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 32, ph, Math.PI), bandMat);
      shell.rotation.z = Math.PI / 2; shell.position.x = -7;
      const g2 = grp(shell);
      for (const zs of [-1, 1]) {
        g2.add(boxM(bandMat, 3.2, 0.25, 0.9, -7, half * 0.13, zs * (R + 0.85)));
        for (const bx of [-8.1, -7, -5.9]) g2.add(rod(mat('band', { color: '#3b3b3b', metalness: 0.7 }), [bx, -0.6, zs * (R + 0.95)], [bx, 0.6, zs * (R + 0.95)], 0.12));
      }
      add('band', g2, { ex: [0, half * 3.5, 0] });
    }
    anchors.band = new THREE.Vector3(-7, R + 1.2, -2);
    // suspender ropes looping over the band
    const ropeMat = mat('susp', { color: '#a9352b', roughness: 0.7, metalness: 0.2, map: stripes('#ffffff', '#8c8c8c', 40, false) });
    for (const rx of [-7.55, -6.45]) {
      const pts = [new THREE.Vector3(rx, -16, -(R + 0.62)), new THREE.Vector3(rx, 0, -(R + 0.62))];
      for (let a = 0; a <= 20; a++) { const t = Math.PI * a / 20; pts.push(new THREE.Vector3(rx, Math.sin(t) * (R + 0.62), -Math.cos(t) * (R + 0.62))); }
      pts.push(new THREE.Vector3(rx, 0, R + 0.62), new THREE.Vector3(rx, -16, R + 0.62));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 120, 0.3, 10), ropeMat);
      add('susp', tube, { ex: [0, -2.5, 0] });
    }
    anchors.susp = new THREE.Vector3(-7, -11, R + 0.8);
    customExplode = e => placeWires(e);
    root.position.y = 17;
    view = { pos: [15, 12, 50], tgt: [1, 12, 0], ground: 0 };
  }

  if (kind === 'tower') {
    // ---- a section of one tower leg: a honeycomb of riveted steel cells ----
    const NX = 5, NZ = 4, S = 1.6, T = 0.08, TIER = 4, WX = NX * S, WZ = NZ * S;
    const cellMat = mat('cell', { color: '#d8a48f', roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide });
    const tierGroups = [];
    for (let t = 0; t < 3; t++) {
      const inst = new THREE.InstancedMesh(BOX, cellMat, NX * NZ * 4); let n = 0;
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
        const cx = -WX / 2 + S * (i + 0.5), cz = -WZ / 2 + S * (j + 0.5), y = t * TIER + TIER / 2;
        for (const sx of [-1, 1]) { _m.compose(_p.set(cx + sx * S / 2, y, cz), _q.identity(), _s.set(T, TIER - 0.06, S)); inst.setMatrixAt(n++, _m); }
        for (const sz of [-1, 1]) { _m.compose(_p.set(cx, y, cz + sz * S / 2), _q.identity(), _s.set(S, TIER - 0.06, T)); inst.setMatrixAt(n++, _m); }
      }
      const g = add('cell', inst, { ex: [0, t * 4.2, 0] }); tierGroups.push(g);
      // splice plates where tiers meet
      if (t > 0) {
        const spm = mat('splice', { color: '#8f3024', roughness: 0.5, metalness: 0.3 }); clipMats.push(spm);
        const sp = boxM(spm, WX + 0.05, 0.35, WZ + 0.05, 0, t * TIER, 0);
        add('splice', sp, { ex: [0, t * 4.2 - 2.1, 0] });
      }
    }
    clipMats.push(cellMat);
    // elevator car in one cell
    add('shaft', boxM(mat('shaft', { color: '#e0b43a', roughness: 0.5 }), S * 0.7, 1.4, S * 0.7, -WX / 2 + S * 2.5, 5.2, -WZ / 2 + S * 1.5), { ex: [0, 4.2, 0] });
    for (let y = 0.4; y < 12; y += 0.5) add('shaft', boxM(mat('shaft', { color: '#555' }), 0.04, 0.04, S * 0.5, -WX / 2 + S * 2.5 + S * 0.42, y, -WZ / 2 + S * 1.5), { ex: [0, Math.floor(y / TIER) * 4.2, 0] });
    anchors.shaft = new THREE.Vector3(-WX / 2 + S * 2.5, 13.5, -WZ / 2 + S * 1.5);
    anchors.cell = new THREE.Vector3(WX / 2 - S, 12.6, WZ / 2 - S * 0.5);
    anchors.splice = new THREE.Vector3(-WX / 2 - 0.4, TIER * 2, WZ / 2);
    anchorMover.cell = 2; anchorMover.splice = 1; anchorMover.shaft = 'last';
    // outer cover plates with Art Deco ribs and rivets
    const plateMat = mat('plate', steelOpts); clipMats.push(plateMat);
    const rivMat = mat('rivet', { color: '#a8382a', roughness: 0.4, metalness: 0.4 }); clipMats.push(rivMat);
    const sph = new THREE.SphereGeometry(0.07, 6, 4);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const g = new THREE.Group();
      const w = nx ? WZ : WX, px = nx * (WX / 2 + 0.1), pz = nz * (WZ / 2 + 0.1);
      g.add(boxM(plateMat, nx ? 0.16 : w + 0.36, 12, nz ? 0.16 : w + 0.36, px, 6, pz));
      for (const k of [-0.3, 0, 0.3]) g.add(boxM(plateMat, nx ? 0.18 : 0.3, 12, nz ? 0.18 : 0.3, px + nx * 0.12 + (nz ? k * w : 0), 6, pz + nz * 0.12 + (nx ? k * w : 0)));
      const rv = new THREE.InstancedMesh(sph, rivMat, 400); let n = 0;
      for (let y = 0.3; y < 12; y += 0.32) for (const k of [-0.46, -0.38, -0.15, 0.15, 0.38, 0.46]) {
        if (n >= 400) break;
        _m.compose(_p.set(px + nx * 0.1 + (nz ? k * w : 0), y, pz + nz * 0.1 + (nx ? k * w : 0)), _q.identity(), _s.setScalar(1)); rv.setMatrixAt(n++, _m);
      }
      rv.count = n; g.add(rv);
      add('plate', g, { ex: [nx * 5, 0, nz * 5] });
    }
    anchors.plate = new THREE.Vector3(WX / 2 + 0.4, 9, 0);
    anchors.rivet = new THREE.Vector3(WX * 0.3, 3, WZ / 2 + 0.4);
    clipPlane = new THREE.Plane(new THREE.Vector3(-0.7071, 0, -0.7071), 1.2);
    root.position.y = 0.5;
    view = { pos: [19, 15, 25], tgt: [0, 8, 0], ground: 0 };
  }

  if (kind === 'deck') {
    // ---- one 50-ft deck panel (1 unit = 5 ft) ----
    const steel = id => mat(id, steelOpts);
    const sides = [-1, 1];
    const slabM = mat('slab', { color: '#8a8780', roughness: 0.9, map: stripes('#ffffff', '#d8d4cc', 6, false) });
    const asphalt = mat('slab', { color: '#3c3d40', roughness: 0.9 });
    for (const s of sides) {
      const g = grp(span(slabM, -5, 5, 5.3, 5.9, s < 0 ? -6.4 : 0, s < 0 ? 0 : 6.4), span(asphalt, -5, 5, 5.9, 6.05, s < 0 ? -6.4 : 0, s < 0 ? 0 : 6.4));
      for (const lz of [2.13, 4.26]) g.add(span(mat('slab', { color: '#ece6d6' }), -3, 1, 6.06, 6.08, s * lz - 0.08, s * lz + 0.08));
      add('slab', g, { ex: [0, 5.5, 0], front: s > 0 });
    }
    anchors.slab = new THREE.Vector3(0, 6.6, 3);
    const strM = steel('stringer');
    for (const z of [-5.6, -3.4, -1.2, 1.2, 3.4, 5.6]) {
      const g = grp(span(strM, -5, 5, 4.6, 4.75, z - 0.35, z + 0.35), span(strM, -5, 5, 5.15, 5.3, z - 0.35, z + 0.35), span(strM, -5, 5, 4.75, 5.15, z - 0.06, z + 0.06));
      add('stringer', g, { ex: [0, 3.5, 0], front: z > 0 });
    }
    anchors.stringer = new THREE.Vector3(5.2, 5, -3.4);
    const fbM = steel('floorbeam');
    for (const x of [-5, 0, 5]) for (const s of sides) {
      const z0 = 0, z1 = s * 9; const g = new THREE.Group();
      g.add(beam(fbM, [x, 4.4, z0], [x, 4.4, z1], 0.35, 0.35), beam(fbM, [x, 1.4, z0], [x, 1.4, s * 8.5], 0.35, 0.35));
      for (let k = 0; k < 4; k++) { const za = s * k * 2.2, zb = s * (k + 1) * 2.2; g.add(beam(fbM, [x, 1.4, za], [x, 4.4, zb], 0.2, 0.2)); g.add(beam(fbM, [x, 1.4, zb], [x, 4.4, zb], 0.2, 0.2)); }
      add('floorbeam', g, { ex: [0, 2.5, 0], front: s > 0 });
    }
    anchors.floorbeam = new THREE.Vector3(5, 3, -5.5);
    for (const s of sides) {
      const tm = steel('truss'), z = s * 9, g = new THREE.Group();
      g.add(beam(tm, [-5, 5, z], [5, 5, z], 0.6, 0.6), beam(tm, [-5, 0, z], [5, 0, z], 0.6, 0.6));
      for (const x of [-5, 0, 5]) g.add(beam(tm, [x, 0, z], [x, 5, z], 0.4, 0.4));
      g.add(beam(tm, [-5, 0, z], [0, 5, z], 0.35, 0.35), beam(tm, [0, 5, z], [5, 0, z], 0.35, 0.35));
      for (const x of [-5, 0, 5]) g.add(boxM(tm, 1.1, 1.1, 0.7, x, 0, z), boxM(tm, 1.1, 1.1, 0.7, x, 5, z)); // gusset plates
      add('truss', g, { ex: [0, 0, s * 4], front: s > 0 });
    }
    anchors.truss = new THREE.Vector3(-2.5, 2.5, -9.6);
    const brM = steel('bracing');
    for (const s of sides) {
      const g = grp(beam(brM, [-5, 0, -9 * s], [0, 0, 0], 0.22, 0.22), beam(brM, [5, 0, -9 * s], [0, 0, 0], 0.22, 0.22));
      add('bracing', g, { ex: [0, -3.5, 0], front: s < 0 });
    }
    for (const s of sides) {
      const g = grp(beam(brM, [-5, 0, 9 * s], [0, 0, 0], 0.22, 0.22), beam(brM, [5, 0, 9 * s], [0, 0, 0], 0.22, 0.22));
      add('bracing', g, { ex: [0, -3.5, 0], front: s > 0 });
    }
    anchors.bracing = new THREE.Vector3(-3, -0.4, -4);
    const wkM = mat('walk', { color: '#9a958d', roughness: 0.9 }), rlM = mat('walk', steelOpts);
    for (const s of sides) {
      const g = grp(span(wkM, -5, 5, 5.0, 5.4, s * 9.4, s * 11.6));
      g.add(span(rlM, -5, 5, 7.6, 7.85, s * 11.5, s * 11.7));
      for (let x = -5; x <= 5; x += 0.5) g.add(span(rlM, x - 0.04, x + 0.04, 5.4, 7.6, s * 11.56, s * 11.64));
      g.add(span(rlM, -5, 5, 5.9, 6.6, s * 6.4, s * 6.9));
      add('walk', g, { ex: [0, 5.5, s * 4], front: s > 0 });
    }
    anchors.walk = new THREE.Vector3(-3, 8.3, -11.6);
    const spM = mat('susp', Object.assign({}, steelOpts, { color: '#a9352b' }));
    for (const s of sides) {
      const g = grp(rod(spM, [-0.3, 5, s * 9], [-0.3, 15, s * 9], 0.22), rod(spM, [0.3, 5, s * 9], [0.3, 15, s * 9], 0.22));
      add('susp', g, { ex: [0, 3.5, 0], front: s > 0 });
    }
    anchors.susp = new THREE.Vector3(0, 13.5, -9);
    const nm = mat('net', { map: netTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }); nm.map.repeat.set(10, 12);
    for (const s of sides) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(14, 13), nm); pl.rotation.x = -Math.PI / 2; pl.position.set(0, -3.2, s * 6.5);
      add('net', pl, { ex: [0, -5, 0], front: s > 0 });
    }
    anchors.net = new THREE.Vector3(5.5, -3.2, 8);
    root.position.y = 10;
    view = { pos: [26, 24, 36], tgt: [0, 11, 0], ground: 0 };
  }

  if (kind === 'pier') {
    // ---- slice through the south pier (1 unit = 10 ft) ----
    const halves = (id, x0, x1, y0, y1, zr, m, ex = s => [0, 0, 0]) => {
      for (const s of [-1, 1]) add(id, span(m, x0, x1, y0, y1, s < 0 ? -zr : 0, s < 0 ? 0 : zr), { ex: ex(s), front: s > 0 });
    };
    halves('rock', -22, 22, -24, -13, 13, mat('rock', { color: '#56605a', roughness: 1, flatShading: true }));
    halves('silt', -22, 22, -13, -11, 13, mat('silt', { color: '#9c8c6c', roughness: 1 }));
    const wm = mat('water', { color: '#2f7891', transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false });
    halves('water', -22, 22, -11, 0, 13, wm);
    // fender: oval ring wall, in two halves
    const fm = mat('fender', { color: '#b2aca3', roughness: 0.9 });
    for (const s of [-1, 1]) {
      const sh = new THREE.Shape(), rx = 10, rz = 12, t = 1.7;
      const a0 = s < 0 ? 0 : Math.PI, a1 = s < 0 ? Math.PI : Math.PI * 2;
      sh.absellipse(0, 0, rx, rz, a0, a1, false); sh.absellipse(0, 0, rx - t, rz - t, a1, a0, true);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 14.8, bevelEnabled: false, curveSegments: 40 }); g.rotateX(-Math.PI / 2); g.translate(0, -13, 0);
      add('fender', new THREE.Mesh(g, fm), { ex: [0, 0, s * 6], front: s > 0 });
    }
    const pm = mat('pier', { color: '#c4beb4', roughness: 0.92 });
    halves('pier', -4.3, 4.3, -15, 4.4, 7, pm, () => [0, 2.5, 0]);
    const lm = mat('base', steelOpts), bm = mat('base', { color: '#3a3a3a', metalness: 0.6, roughness: 0.5 });
    for (const s of [-1, 1]) {
      const g = grp(span(bm, -3.2, 3.2, 4.4, 4.9, s * 4.8 - 2, s * 4.8 + 2), span(lm, -2.7, 2.7, 4.9, 12, s * 4.8 - 1.65, s * 4.8 + 1.65));
      for (const bx of [-2.6, 2.6]) for (const bz of [-1.6, 1.6]) g.add(rod(bm, [bx, 4.4, s * 4.8 + bz], [bx, 5.4, s * 4.8 + bz], 0.12));
      add('base', g, { ex: [0, 5.5, 0], front: s > 0 });
    }
    anchors.water = new THREE.Vector3(-17, -3, 6); anchors.rock = new THREE.Vector3(14, -19, 6); anchors.silt = new THREE.Vector3(-15, -12, 6);
    anchors.fender = new THREE.Vector3(-9, 2.4, -2); anchors.pier = new THREE.Vector3(0, -8, 1); anchors.base = new THREE.Vector3(0, 12.6, 4.8);
    root.position.y = 24;
    view = { pos: [27, 32, 56], tgt: [0, 21, 0], ground: 0 };
  }

  if (kind === 'anchorage') {
    // ---- inside an anchorage (1 unit = 10 ft) ----
    const cm = mat('block', { color: '#bdb6ab', roughness: 0.92, map: stripes('#ffffff', '#d9d3ca', 10, false) });
    for (const s of [-1, 1]) add('block', span(cm, 0, 15, 0, 12, s < 0 ? -5 : 0, s < 0 ? 0 : 5), { ex: s > 0 ? [0, 13, 2] : [0, 0, -3], front: s > 0 });
    anchors.block = new THREE.Vector3(12, 12.4, -3);
    const cab = mat('cable', steelOpts);
    add('cable', grp(rod(cab, [-11, 16.5, 0], [2.3, 9.6, 0], 0.55)));
    anchors.cable = new THREE.Vector3(-8, 15.8, 0.8);
    const sm = mat('splay', { color: '#3c3c3e', metalness: 0.6, roughness: 0.45 });
    const sad = boxM(sm, 1.6, 1.3, 1.6, 2.6, 9.4, 0); sad.rotation.z = -0.48; add('splay', sad);
    anchors.splay = new THREE.Vector3(2.6, 10.6, 1.2);
    const stM = mat('strands', { color: '#c9ccd0', metalness: 0.85, roughness: 0.3 });
    const ebM = mat('eyebar', { color: '#6d6f73', metalness: 0.7, roughness: 0.45 });
    const pinM = mat('eyebar', { color: '#2e2e30', metalness: 0.7 });
    const shoes = [];
    for (const yy of [6.5, 8, 9.5, 11]) for (const zz of [-2.4, -0.8, 0.8, 2.4]) shoes.push([7.4, yy - 0.3, zz]);
    shoes.forEach(([x, y, z]) => {
      add('strands', grp(rod(stM, [3.1, 9.1, z * 0.12], [x, y, z], 0.14)));
      add('strands', grp(rod(stM, [x, y, z], [x + 0.6, y, z], 0.32)));
      // two links of eyebars running down into the concrete to the anchor girder
      const mid = [x + 3.2, y - (y - 2) * 0.48, z], end = [13.2, 2.2, z];
      add('eyebar', grp(beam(ebM, [x + 0.5, y, z], mid, 0.6, 0.16), beam(ebM, mid, end, 0.6, 0.16), rod(pinM, [mid[0], mid[1], z - 0.2], [mid[0], mid[1], z + 0.2], 0.16)));
    });
    add('eyebar', span(ebM, 12.7, 13.8, 1.5, 2.9, -3.4, 3.4));
    anchors.strands = new THREE.Vector3(5.5, 11.2, 2); anchors.eyebar = new THREE.Vector3(11, 4, 2.6);
    root.position.set(-2, 0.2, 0);
    view = { pos: [5, 15, 31], tgt: [3, 8, 0], ground: 0 };
  }

  // ---- labels ----
  const labelObjs = [];
  Object.entries(anchors).forEach(([id, v]) => {
    const el = document.createElement('button'); el.className = 'd-label'; el.dataset.id = id;
    const o = new CSS2DObject(el); o.position.copy(v);
    // attach to the first mover of that part so the label travels with the explode
    const kids = parts[id] ? parts[id].group.children : [];
    const pg = anchorMover[id] === 'last' ? kids[kids.length - 1] : typeof anchorMover[id] === 'number' ? kids[anchorMover[id]] : kids[0]; (pg || root).add(o); labelObjs.push({ id, el, o });
  });

  function setExplode(e) {
    movers.forEach(m => m.obj.position.copy(m.base).addScaledVector(m.ex, e));
    if (customExplode) customExplode(e);
  }
  function setCut(on) {
    fronts.forEach(f => f.visible = !on);
    clipMats.forEach(m => { m.clippingPlanes = on && clipPlane ? [clipPlane] : []; m.needsUpdate = true; });
  }
  let hi = null;
  function highlight(id) {
    Object.values(parts).forEach(p => p.mats.forEach(m => m.emissive && m.emissive.set(0)));
    hi = id && parts[id] ? parts[id].mats : null;
  }
  function update(t) {
    if (hi) { const k = 0.18 + 0.14 * Math.sin(t * 4); hi.forEach(m => m.emissive && m.emissive.setRGB(k, k * 0.8, k * 0.25)); }
  }
  function dispose() { root.traverse(o => { if (o.isMesh || o.isInstancedMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.dispose && m.dispose()); } }); labelObjs.forEach(l => l.el.remove()); }
  return { root, labelObjs, setExplode, setCut, highlight, update, dispose, view, hasCut: true };
}
