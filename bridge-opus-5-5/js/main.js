// App shell: renderer, cameras, UI, timeline, tour and the detail lab.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildWorld, heightAt } from './world.js';
import { buildDetail } from './detail.js';
import { PARTS, LABELS, STAGES, TOUR, DETAILS } from './data.js';

{
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
if (Q.get('hud') === '0') document.body.classList.add('hud0');

// ---------- renderer ----------
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1), 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.62;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;
stage.prepend(renderer.domElement);
const mkLabels = el => { const r = new CSS2DRenderer({ element: el }); r.setSize(innerWidth, innerHeight); return r; };
const labelMain = mkLabels($('labelsMain')), labelLab = mkLabels($('labelsLab'));

// ---------- the bridge world ----------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.5, 14000);
const world = buildWorld(scene, renderer);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxDistance = 2200; controls.minDistance = 2;
controls.zoomSpeed = 1.1; controls.screenSpacePanning = true;

const VIEWS = {
  hero: { name: 'Hero', pos: [-395, 38, 185], tgt: [-60, 34, 0] },
  ocean: { name: 'Ocean side', pos: [160, 45, -360], tgt: [-30, 35, 0] },
  roadway: { name: 'On the roadway', pos: [-40, 25.0, -1.6], tgt: [210, 48, 0] },
  below: { name: 'Under the deck', pos: [-150, 3, 26], tgt: [-205, 22, 0] },
  marin: { name: 'Marin hills', pos: [300, 70, 90], tgt: [-120, 30, -10] },
  tower: { name: 'Tower top', pos: [-216, 81, 16], tgt: [-60, 38, -6] },
};
function setView(v) { camera.position.set(...v.pos); controls.target.set(...v.tgt); controls.update(); }
setView(VIEWS[Q.get('cam')] || VIEWS.hero);

// ---------- detail lab scene ----------
const lab = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 500), model: null, kind: null, cut: false, explode: 0, target: 0 };
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#dfe6ea'); gr.addColorStop(0.62, '#f3eee6'); gr.addColorStop(1, '#d9d1c4');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace; lab.scene.background = bg;
  lab.scene.environment = scene.environment; lab.scene.environmentIntensity = 0.6;
  lab.scene.add(new THREE.HemisphereLight('#ffffff', '#b8a892', 0.9));
  const d = new THREE.DirectionalLight('#fff1e0', 2.4); d.position.set(18, 30, 22); d.castShadow = true;
  d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 }); d.shadow.bias = -0.0005;
  lab.scene.add(d);
  const fl = new THREE.DirectionalLight('#cfe0ff', 0.6); fl.position.set(-20, 10, -15); lab.scene.add(fl);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(46, 64), new THREE.MeshStandardMaterial({ color: '#e6dfd4', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; lab.scene.add(ground);
  const ring = new THREE.Mesh(new THREE.RingGeometry(45.6, 46, 96), new THREE.MeshBasicMaterial({ color: '#c0362c' })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; lab.scene.add(ring);
}
const labControls = new OrbitControls(lab.camera, renderer.domElement);
labControls.enableDamping = true; labControls.maxDistance = 120; labControls.minDistance = 4; labControls.maxPolarAngle = Math.PI * 0.495; labControls.enabled = false;

// ---------- labels on the bridge ----------
const LABEL_MIN_STAGE = { towers: 4, cables: 5, suspenders: 5.3, deck: 6, piers: 3, anchorages: 1, arch: 6 };
const tags = LABELS.map(([part, text, x, y, z]) => {
  const el = document.createElement('button'); el.className = 'tag'; el.innerHTML = '<i></i><span></span>'; el.querySelector('span').textContent = text;
  el.addEventListener('click', e => { e.stopPropagation(); selectPart(part, true); });
  const o = new CSS2DObject(el); o.position.set(x, y, z); scene.add(o);
  return { part, el, o };
});
let labelsOn = true;
function refreshTags() { tags.forEach(t => { t.o.visible = labelsOn && world.stage >= LABEL_MIN_STAGE[t.part] - 0.01; t.el.classList.toggle('on', t.part === selected); }); }

// ---------- parts list + info card ----------
let selected = null;
$('partList').innerHTML = Object.entries(PARTS).map(([k, p]) => `<button class="part" data-k="${k}" style="--c:${p.color}"><i></i><span><b>${p.name}</b><small>${p.tag}</small></span></button>`).join('');
$('partList').addEventListener('click', e => { const b = e.target.closest('.part'); if (b) selectPart(b.dataset.k === selected ? null : b.dataset.k, true); });
const PART_VIEWS = {
  towers: { pos: [-140, 52, 105], tgt: [-210, 42, 0] },
  cables: { pos: [-150, 70, 40], tgt: [-185, 62, 0] },
  suspenders: { pos: [-70, 30, 36], tgt: [-115, 31, 0] },
  deck: { pos: [-168, 17, 28], tgt: [-195, 21, 0] },
  piers: { pos: [-170, 14, 60], tgt: [-210, 1, 0] },
  anchorages: { pos: [-285, 38, 62], tgt: [-326, 18, 0] },
  arch: { pos: [-326, 10, 44], tgt: [-347, 11, 0] },
};
function selectPart(k, fly) {
  selected = k; world.highlight(k);
  document.querySelectorAll('.part').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  refreshTags();
  if (!k) { $('info').hidden = true; return; }
  const p = PARTS[k];
  $('iName').textContent = p.name; $('iTag').textContent = p.tag;
  $('iFacts').innerHTML = p.facts.map(([a, b]) => `<div class="fact"><b>${a}</b><span>${b}</span></div>`).join('');
  $('iBody').innerHTML = p.body;
  $('iLab').hidden = !p.detail; $('info').hidden = false; $('info').scrollTop = 0;
  if (fly) flyTo(PART_VIEWS[k]);
}
$('infoClose').onclick = () => selectPart(null);
$('iFly').onclick = () => selected && flyTo(PART_VIEWS[selected]);
$('iLab').onclick = () => selected && PARTS[selected].detail && openLab(PARTS[selected].detail);

// click the bridge itself to select a part
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), objPart = new Map();
Object.entries(world.parts).forEach(([k, list]) => list.forEach(o => o.traverse(c => { if (c.isMesh) objPart.set(c, k); })));
const pickables = [...objPart.keys()];
let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || lab.kind) return;
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(pickables.filter(o => o.visible), false)[0];
  if (hit) selectPart(objPart.get(hit.object), false);
});

// ---------- views ----------
$('views').insertAdjacentHTML('beforeend', Object.entries(VIEWS).map(([k, v]) => `<button class="btn" data-v="${k}">${v.name}</button>`).join(''));
$('views').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) flyTo(VIEWS[b.dataset.v]); });

// ---------- camera flight ----------
let flight = null;
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
function flyTo(v, dur = 1.8) {
  if (!v) return;
  flight = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...v.pos), t1: new THREE.Vector3(...v.tgt), k: 0, dur };
}

// ---------- timeline ----------
const SHORT = [['1932', 'Strait'], ['1933', 'Anchorages'], ['1933', 'North pier'], ['1934', 'South pier'], ['1935', 'Towers'], ['1936', 'Cables'], ['1936', 'Deck'], ['1937', 'Paint'], ['1937', 'Opening']];
$('ticks').innerHTML = SHORT.map(([y, t], i) => `<button class="tick" data-i="${i}"><span class="yr">${y}<br></span>${t}</button>`).join('');
let stageS = 8, playing = false, stageTarget = null;
function setStage(s, fromSlider) {
  stageS = Math.min(8, Math.max(0, s)); world.setStage(stageS);
  if (!fromSlider) $('scrub').value = stageS;
  $('scrub').style.setProperty('--p', (stageS / 8 * 100) + '%');
  const i = Math.min(8, Math.max(0, Math.ceil(stageS - 0.001)));
  const st = STAGES[i]; $('sTitle').textContent = st.title; $('sWhen').textContent = st.when; $('sText').textContent = st.text;
  document.querySelectorAll('.tick').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
  refreshTags();
}
$('scrub').addEventListener('input', e => { playing = false; stageTarget = null; setPlayIcon(); setStage(+e.target.value, true); });
$('ticks').addEventListener('click', e => { const b = e.target.closest('.tick'); if (b) { playing = false; setPlayIcon(); stageTarget = +b.dataset.i; } });
function setPlayIcon() { $('play').innerHTML = playing ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>'; $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play construction'); }
$('play').onclick = () => { playing = !playing; stageTarget = null; if (playing && stageS >= 7.99) setStage(0); if (playing && !tourOn) flyTo({ pos: [-420, 110, 330], tgt: [-30, 25, 0] }); setPlayIcon(); };

// ---------- section cut ----------
let sectionOn = false;
function setSection(on) { sectionOn = on; world.setSection(on); $('bSection').classList.toggle('on', on); $('bSection').setAttribute('aria-pressed', on); }
$('bSection').onclick = () => { setSection(!sectionOn); if (sectionOn && !tourOn) flyTo({ pos: [-170, 6, 230], tgt: [-120, -6, 0] }); };
$('bLabels').onclick = () => { labelsOn = !labelsOn; $('bLabels').classList.toggle('on', labelsOn); $('bLabels').setAttribute('aria-pressed', labelsOn); refreshTags(); };

// ---------- detail lab ----------
const KINDS = ['cable', 'tower', 'deck', 'pier', 'anchorage'];
$('labTabs').innerHTML = KINDS.map(k => `<button class="btn" data-k="${k}">${DETAILS[k].name}</button>`).join('');
$('labTabs').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) openLab(b.dataset.k); });
function openLab(kind) {
  if (tourOn) endTour();
  if (lab.model) { lab.scene.remove(lab.model.root); lab.model.dispose(); }
  const d = DETAILS[kind], m = buildDetail(kind);
  lab.model = m; lab.kind = kind; lab.scene.add(m.root);
  m.labelObjs.forEach(l => { l.el.textContent = d.labels[l.id] ? d.labels[l.id][0] : l.id; l.el.onclick = ev => { ev.stopPropagation(); pickSub(l.id); }; });
  lab.camera.position.set(...m.view.pos); labControls.target.set(...m.view.tgt);
  if (innerWidth / innerHeight < 1) lab.camera.position.sub(labControls.target).multiplyScalar(1.8).add(labControls.target);
  labControls.update(); labOffset();
  $('lName').textContent = d.name; $('lIntro').textContent = d.intro;
  $('subList').innerHTML = Object.entries(d.labels).map(([id, [n, t]]) => `<button class="sub" data-id="${id}"><b>${n}</b><span>${t}</span></button>`).join('');
  document.querySelectorAll('#labTabs .btn').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
  lab.explode = 0; lab.target = 0; $('explode').value = 0; m.setExplode(0); setCut(false);
  ['parts', 'info', 'timeline', 'views', 'labelsMain'].forEach(id => $(id).hidden = true);
  $('lab').hidden = false; $('labelsLab').hidden = false; $('bLab').classList.add('on');
  controls.enabled = false; labControls.enabled = true; $('bSection').disabled = true; $('bLabels').disabled = true;
}
function labOffset() {
  // keep the model clear of the lab panel on wide screens
  const w = innerWidth, h = innerHeight;
  if (w > 820) lab.camera.setViewOffset(w, h, -Math.min(150, w * 0.11), 0, w, h); else lab.camera.setViewOffset(w, h, 0, h * 0.15, w, h);
}
function closeLab() {
  if (!lab.kind) return;
  lab.kind = null; $('lab').hidden = true; $('labelsLab').hidden = true; $('bLab').classList.remove('on');
  ['parts', 'timeline', 'views', 'labelsMain'].forEach(id => $(id).hidden = false);
  if (selected) $('info').hidden = false;
  controls.enabled = true; labControls.enabled = false; $('bSection').disabled = false; $('bLabels').disabled = false;
}
function setCut(on) { lab.cut = on; lab.model && lab.model.setCut(on); $('bCut').classList.toggle('on', on); $('bCut').setAttribute('aria-pressed', on); }
function pickSub(id) {
  const same = lab.sub === id; lab.sub = same ? null : id; lab.model.highlight(lab.sub);
  document.querySelectorAll('.sub').forEach(b => b.classList.toggle('on', b.dataset.id === lab.sub));
  lab.model.labelObjs.forEach(l => l.el.classList.toggle('on', l.id === lab.sub));
  const b = document.querySelector(`.sub[data-id="${id}"]`); if (b && !same) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('subList').addEventListener('click', e => { const b = e.target.closest('.sub'); if (b) pickSub(b.dataset.id); });
$('bCut').onclick = () => setCut(!lab.cut);
$('explode').addEventListener('input', e => { lab.target = +e.target.value; });
$('bLab').onclick = () => lab.kind ? closeLab() : openLab(selected && PARTS[selected].detail ? PARTS[selected].detail : 'cable');
$('labClose').onclick = closeLab; $('labBack').onclick = closeLab;

// ---------- guided tour ----------
let tourOn = false, tourI = 0;
function showTour(i) {
  tourI = Math.max(0, Math.min(TOUR.length - 1, i)); const t = TOUR[tourI];
  $('tStep').textContent = `Step ${tourI + 1} of ${TOUR.length}`; $('tTitle').textContent = t.title; $('tText').textContent = t.text;
  $('tPrev').disabled = tourI === 0; $('tNext').textContent = tourI === TOUR.length - 1 ? 'Finish' : 'Next';
  flyTo({ pos: t.pos, tgt: t.tgt }, 2.4);
  playing = false; setPlayIcon();
  stageTarget = t.s; setSection(!!t.section);
  selected = t.part; world.highlight(t.part); document.querySelectorAll('.part').forEach(b => b.classList.toggle('on', b.dataset.k === t.part)); $('info').hidden = true; refreshTags();
}
function startTour() { closeLab(); $('help').hidden = true; tourOn = true; $('tour').hidden = false; showTour(0); }
function endTour() { tourOn = false; $('tour').hidden = true; setSection(false); world.highlight(null); selected = null; refreshTags(); document.querySelectorAll('.part').forEach(b => b.classList.remove('on')); }
$('bTour').onclick = () => tourOn ? endTour() : startTour();
$('tNext').onclick = () => tourI === TOUR.length - 1 ? endTour() : showTour(tourI + 1);
$('tPrev').onclick = () => showTour(tourI - 1);
$('tExit').onclick = endTour;
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea')) return;
  if (tourOn && e.key === 'ArrowRight') $('tNext').click();
  if (tourOn && e.key === 'ArrowLeft') $('tPrev').click();
  if (e.key === 'Escape') { if (!$('help').hidden) $('help').hidden = true; else if (tourOn) endTour(); else if (lab.kind) closeLab(); else selectPart(null); }
});

// ---------- help ----------
$('bHelp').onclick = () => $('help').hidden = false;
$('helpClose').onclick = $('helpGo').onclick = () => $('help').hidden = true;
$('helpTour').onclick = startTour;
$('help').addEventListener('click', e => { if (e.target.id === 'help') $('help').hidden = true; });

// ---------- resize ----------
addEventListener('resize', () => {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h); labelMain.setSize(w, h); labelLab.setSize(w, h);
  camera.aspect = lab.camera.aspect = w / h; camera.updateProjectionMatrix(); lab.camera.updateProjectionMatrix(); labOffset();
});

// ---------- loop ----------
let timeScale = 1, t = 0, last = performance.now(), frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000) * timeScale; last = now; t += dt;
  if (playing) { const sp = stageS < 4.15 || stageS > 6.5 ? 0.22 : 0.14; setStage(stageS + dt * sp); if (stageS >= 8) { playing = false; setPlayIcon(); } }
  else if (stageTarget !== null) { const d = stageTarget - stageS; if (Math.abs(d) < 0.01) { setStage(stageTarget); stageTarget = null; } else setStage(stageS + Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(1.2, Math.abs(d) * 1.5))); }
  if (flight) {
    flight.k = Math.min(1, flight.k + dt / flight.dur); const e = ease(flight.k);
    camera.position.lerpVectors(flight.p0, flight.p1, e); controls.target.lerpVectors(flight.t0, flight.t1, e);
    // arc upward a little on long flights
    camera.position.y += Math.sin(Math.PI * e) * Math.min(80, flight.p0.distanceTo(flight.p1) * 0.12);
    if (flight.k >= 1) flight = null;
  }
  if (lab.kind) {
    lab.explode += (lab.target - lab.explode) * Math.min(1, dt * 6); lab.model.setExplode(lab.explode); lab.model.update(t);
    labControls.update(); renderer.render(lab.scene, lab.camera); labelLab.render(lab.scene, lab.camera);
  } else {
    controls.update();
    const floor = sectionOn ? -70 : Math.max(0.6, heightAt(camera.position.x, camera.position.z) + 1.2);
    if (camera.position.y < floor) camera.position.y = floor;
    world.update(dt, t);
    renderer.render(scene, camera); labelMain.render(scene, camera);
  }
  if (++frames === 2) {
    $('loading').style.opacity = 0; setTimeout(() => $('loading').remove(), 700);
    window.__worldTaste.ready = true;
    let seen = false; try { seen = localStorage.getItem('gg-help-seen'); localStorage.setItem('gg-help-seen', '1'); } catch (e) { }
    if (!seen && Q.get('hud') !== '0' && !Q.get('cam') && !Q.get('lab')) $('help').hidden = false;
  }
  requestAnimationFrame(frame);
}

window.__worldTaste = {
  ready: false, cameras: Object.keys(VIEWS), world, renderer,
  setCamera(n) { closeLab(); flight = null; setView(VIEWS[n]); },
  setTimeScale(s) { timeScale = s; },
  setStage: s => { stageTarget = null; playing = false; setStage(s); },
  openLab, closeLab, setCut, setSection, selectPart, startTour, showTour,
  setExplode(e) { lab.target = lab.explode = e; $('explode').value = e; },
};

setStage(Q.has('stage') ? +Q.get('stage') : 8);
if (Q.get('section') === '1') setSection(true);
if (Q.get('lab')) openLab(Q.get('lab'));
setPlayIcon();
requestAnimationFrame(frame);
}
