import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const world = $('#world'), stage = $('#stage'), labelsEl = $('#labels'), info = $('#info');

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.prepend(renderer.domElement);
} catch (e) { renderer = null; }

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
const controls = renderer ? new OrbitControls(camera, renderer.domElement) : null;
if (controls) {
  controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true;
  controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.35;
  controls.minAzimuthAngle = -1.1; controls.maxAzimuthAngle = 1.1;
}

const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 });
function mesh(geo, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, color.isMaterial ? color : M(color));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
const rbox = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 4, r);

function baseScene(bg, top, soil) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(bg);
  s.add(new THREE.HemisphereLight(0xffffff, 0xc9a77c, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(6, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 });
  sun.shadow.bias = -0.0005; s.add(sun);
  s.add(mesh(new THREE.CylinderGeometry(9, 9, 0.5, 64), top, 0, -0.25, 0));
  s.add(mesh(new THREE.CylinderGeometry(9, 8.2, 1.4, 64), soil, 0, -1.2, 0));
  return s;
}

function toy({ shirt = '#ff6b6b', pants = '#3d5a80', skin = '#f1c19c', hair = '#2b1d14', long = false, hijab = null, scale = 1 } = {}) {
  const g = new THREE.Group();
  const leg = new THREE.CapsuleGeometry(0.12, 0.32, 6, 12);
  for (const x of [-0.13, 0.13]) {
    g.add(mesh(leg, pants, x, 0.3, 0));
    g.add(mesh(new THREE.SphereGeometry(0.14, 16, 12), '#333333', x, 0.1, 0.05));
  }
  g.add(mesh(new THREE.CapsuleGeometry(0.3, 0.3, 8, 16), shirt, 0, 0.92, 0));
  const arms = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(0.34 * s, 1.14, 0);
    p.add(mesh(new THREE.CapsuleGeometry(0.09, 0.34, 6, 12), shirt, 0.04 * s, -0.24, 0));
    p.add(mesh(new THREE.SphereGeometry(0.1, 16, 12), skin, 0.06 * s, -0.5, 0));
    p.rotation.z = 0.22 * s; g.add(p); arms.push(p);
  }
  const head = new THREE.Group(); head.position.y = 1.62; g.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.34, 32, 24), skin));
  for (const x of [-0.11, 0.11]) {
    head.add(mesh(new THREE.SphereGeometry(0.045, 12, 8), '#1b1b1b', x, 0.0, 0.31));
    head.add(mesh(new THREE.SphereGeometry(0.06, 12, 8), '#ff9aa2', x * 1.7, -0.1, 0.26));
  }
  const smile = mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 16, Math.PI), '#7a2e2e', 0, -0.09, 0.315);
  smile.rotation.z = Math.PI; head.add(smile);
  if (hijab) {
    const hj = mesh(new THREE.SphereGeometry(0.41, 32, 24), hijab, 0, 0.05, -0.17); hj.scale.set(1, 1.06, 1); head.add(hj);
    head.add(mesh(new THREE.CylinderGeometry(0.28, 0.46, 0.5, 28), hijab, 0, -0.42, -0.03));
  } else {
    const cap = mesh(new THREE.SphereGeometry(0.37, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 0.08, -0.03);
    cap.rotation.x = -0.35; head.add(cap);
  }
  if (long && !hijab) head.add(mesh(rbox(0.66, 0.75, 0.2, 0.09), hair, 0, -0.28, -0.24));
  g.scale.setScalar(scale);
  g.userData = { arms, head, phase: Math.random() * 6 };
  return g;
}
const bob = (t, p) => { p.position.y = (p.userData.baseY || 0) + Math.abs(Math.sin(t * 2 + p.userData.phase)) * 0.04; p.userData.head.rotation.z = Math.sin(t * 1.3 + p.userData.phase) * 0.08; };

function plant(s, x, z) {
  s.add(mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.5, 20), '#e07a5f', x, 0.25, z));
  for (const [dx, dy, dz, r] of [[0, 0.85, 0, 0.42], [0.25, 1.15, 0.1, 0.3], [-0.2, 1.2, -0.1, 0.3]])
    s.add(mesh(new THREE.SphereGeometry(r, 20, 16), '#52b788', x + dx, dy, z + dz));
}

function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { c, ctx: c.getContext('2d'), tex };
}

function label(container, html, cls) {
  const el = document.createElement(cls === 'point' ? 'button' : 'div');
  el.className = cls; el.innerHTML = html; container.appendChild(el); return el;
}

/* ---------- Scene 1: pressure mat ---------- */
const MAT_INFO = [
  ['What is this project?', 'A 15 x 15 grid of 225 pressure sensors that shows clinicians how a patient stands and shifts their weight. Built at Crofting Technologies.'],
  ['What does it do?', 'Multiplexers read the grid, an ESP32 sends each frame over UART, and the dashboard shows a live heatmap, centre of pressure for each foot and 6+ gait and balance metrics in a session report.'],
  ['How did I do it?', 'I interviewed 7 clinicians, turned what they needed into features, coordinated the intern team and tested with 34 patients in hospital trials. My Python checks on the incoming sensor data cut manual checking by about 70%.'],
  ['Is it still in use?', 'Yes. Physiotherapists and doctors at SDM Medical College use it every month, and version 2 is being built with junior interns.'],
];
function buildMat(box) {
  const s = baseScene('#cfe8ff', '#fbf3e4', '#c48a5a');
  s.add(mesh(rbox(6.6, 0.25, 5, 0.12), '#24324f', 0, 0.12, 0));
  const N = 15, tiles = new THREE.InstancedMesh(rbox(0.34, 0.08, 0.26, 0.03), new THREE.MeshStandardMaterial({ roughness: 0.45 }), N * N);
  tiles.castShadow = true; tiles.receiveShadow = true; s.add(tiles);
  const ramp = ['#2c3e66', '#3a86ff', '#2ec4b6', '#ffd166', '#ff8c42', '#ef476f'].map((c) => new THREE.Color(c));
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const points = [[-1.7, -1.3], [1.7, -1.3], [-1.7, 1.3], [1.7, 1.3]].map(([x, z], i) => {
    const sp = mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffd60a', emissiveIntensity: 1.6 }), x, 1.0, z);
    s.add(sp);
    const el = label(box, String(i + 1), 'point');
    el.setAttribute('aria-label', MAT_INFO[i][0]);
    el.onclick = () => showInfo(MAT_INFO[i][0], MAT_INFO[i][1], i);
    return { obj: sp, el, center: true };
  });
  const me = toy({ shirt: '#f3e3cf', pants: '#4d3b8f', hijab: '#5a2e22' });
  me.position.set(-4.3, 0, 1.6); me.rotation.y = 0.5; s.add(me);
  const doc = toy({ shirt: '#ffffff', pants: '#6c757d', hair: '#4a3728' });
  doc.position.set(4.4, 0, -0.6); doc.rotation.y = -0.7; s.add(doc);
  s.add(mesh(rbox(1.2, 0.8, 0.9), '#adb5bd', 4.4, 0.4, 0.6));
  s.add(mesh(rbox(0.9, 0.05, 0.6, 0.02), '#343a40', 4.4, 0.83, 0.6));
  plant(s, -5.6, -2.6); plant(s, 5.8, 2.8);
  const bubble = label(box, '<img src="img/face-idea.png" alt="" class="bface"><span>Click on the points to know more about the project.</span>', 'bubble');
  return {
    scene: s, cam: new THREE.Vector3(0, 6.8, 9.6), target: new THREE.Vector3(0, 0.6, 0),
    labels: [...points, { obj: me, el: bubble, up: 2.25 }],
    intro: ['Associate product manager: pressure mat', 'My role: associate product manager, Crofting Technologies. Drag to look around and pick a glowing point.'],
    update(t) {
      const wl = 0.5 + 0.32 * Math.sin(t * 0.9);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = (i - 7) * 0.4, z = (j - 7) * 0.31;
        const b = (cx) => Math.exp(-(((x - cx) / 0.55) ** 2 + ((z - 0.1) / 1.15) ** 2));
        const v = Math.min(1, 1.5 * (wl * b(-1.1) + (1 - wl) * b(1.1)));
        dummy.position.set(x, 0.29 + v * 0.18, z); dummy.scale.set(1, 1 + v * 4.5, 1); dummy.updateMatrix();
        const k = i * N + j; tiles.setMatrixAt(k, dummy.matrix);
        const f = v * (ramp.length - 1), a = Math.floor(f);
        col.copy(ramp[a]).lerp(ramp[Math.min(a + 1, ramp.length - 1)], f - a); tiles.setColorAt(k, col);
      }
      tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
      points.forEach((p, i) => p.obj.scale.setScalar(1 + 0.18 * Math.sin(t * 3 + i)));
      bob(t, me); bob(t, doc); me.userData.arms[1].rotation.z = 2.4 + Math.sin(t * 4) * 0.35;
    },
  };
}

/* ---------- Scene 2: Toastmasters ---------- */
const BOARD = [
  { t: 'What did I do?', b: true },
  { t: 'Interviewed 25+ members on why they skipped.' },
  { t: 'Built a 6-month learning roadmap from it.' },
  { t: 'How did I do it?', b: true },
  { t: 'Speech marathons, peer feedback, open houses.' },
  { t: 'Renewal: about 50% to 90%.', b: true, c: '#e63946' },
];
function buildToast(box) {
  const s = baseScene('#ffe5ec', '#fff4e0', '#b07d62');
  s.add(mesh(rbox(7.4, 0.7, 3.2, 0.14), '#8e5cff', 0, 0.35, -3));
  s.add(mesh(rbox(8.4, 5, 0.3, 0.1), '#5b3cc4', 0, 2.5, -4.75));
  s.add(mesh(rbox(5.6, 2.8, 0.16, 0.06), '#6d4c41', 0, 3.3, -4.5));
  const board = canvasTex(1024, 480);
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.44), new THREE.MeshBasicMaterial({ map: board.tex }));
  bp.position.set(0, 3.3, -4.41); s.add(bp);
  const speaker = toy({ shirt: '#ff9f1c', pants: '#1d3557', hijab: '#5a2e22' });
  speaker.position.set(0, 0.7, -2.4); speaker.userData.baseY = 0.7; s.add(speaker);
  s.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), '#333333', 0.7, 1.35, -2.2));
  s.add(mesh(new THREE.SphereGeometry(0.09, 12, 8), '#222222', 0.7, 2.05, -2.2));
  const pal = ['#4cc9f0', '#f72585', '#80ed99', '#ffbe0b', '#ff7f51', '#9b5de5', '#00bbf9', '#f15bb5', '#06d6a0', '#ef476f'];
  const hairs = ['#2b1d14', '#3b2a20', '#111111', '#5a3825', '#1f1f1f'];
  const crowd = [];
  [[1.0, 0.85], [2.5, 0.85]].forEach(([z, sc], r) => {
    for (let i = 0; i < 5; i++) {
      const x = -3.2 + i * 1.6 + (r ? 0.8 : 0);
      if (x > 3.6) continue;
      s.add(mesh(rbox(0.8, 0.45, 0.7, 0.06), '#ffd6a5', x, 0.22, z + 0.35));
      const p = toy({ shirt: pal[(i + r * 5) % pal.length], pants: '#3d405b', hair: hairs[(i + r) % hairs.length], long: (i + r) % 2 === 0, scale: sc });
      p.position.set(x, 0, z); p.rotation.y = Math.PI; s.add(p); crowd.push(p);
    }
  });
  const spot = new THREE.SpotLight('#fff1c1', 30, 14, 0.35, 0.5);
  spot.position.set(0, 8, 1); spot.target = speaker; s.add(spot);
  const bubble = label(box, '<img src="img/face-yay.png" alt="" class="bface"><span>This is Ziya&#39;s second experience.</span>', 'bubble');
  let shown = -1, start = 0;
  const total = BOARD.reduce((n, l) => n + l.t.length, 0);
  function draw(n) {
    const { ctx, c } = board;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
    let left = n, y = 64;
    for (const l of BOARD) {
      if (left <= 0) break;
      ctx.font = (l.b ? 'bold 50px ' : '40px ') + 'Arial, sans-serif';
      ctx.fillStyle = l.c || '#111111';
      ctx.fillText(l.t.slice(0, left), 36, y); left -= l.t.length; y += 74;
    }
    board.tex.needsUpdate = true;
  }
  draw(0);
  return {
    scene: s, cam: new THREE.Vector3(0, 4.6, 10.5), target: new THREE.Vector3(0, 2, -2),
    labels: [{ obj: speaker, el: bubble, up: 1.0, side: true }],
    intro: ['Growth manager', 'Toastmasters is an international non-profit where people practise communication and leadership in local clubs all over the world. As Vice President Education of my college chapter, I treated it like a product: find out why members leave, fix it, measure it.'],
    onEnter(t) { start = t; shown = -1; draw(0); },
    update(t) {
      const n = Math.min(total, Math.floor((t - start - 1.2) * 22));
      if (n !== shown && n >= 0) { shown = n; draw(n); }
      bob(t, speaker); speaker.userData.arms[1].rotation.z = 2.2 + Math.sin(t * 3) * 0.4;
      speaker.userData.arms[0].rotation.z = -0.5 - Math.sin(t * 2.2) * 0.3;
      crowd.forEach((p) => bob(t, p));
    },
  };
}

/* ---------- Scene 3: Amazon teardown ---------- */
function buildAmazon(box) {
  const s = baseScene('#fff3d6', '#eaf4dc', '#b5835a');
  s.add(mesh(rbox(2.5, 4.7, 0.3, 0.28), '#1f1f1f', 0, 2.5, -1.2));
  const scr = canvasTex(512, 960), x = scr.ctx;
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 960);
  x.fillStyle = '#232f3e'; x.fillRect(0, 0, 512, 80);
  x.fillStyle = '#ffffff'; x.fillRect(24, 22, 464, 36);
  x.fillStyle = '#ffe8f0'; x.fillRect(40, 110, 432, 360);
  x.save(); x.translate(256, 290); x.rotate(-0.6);
  x.fillStyle = '#d6336c'; x.fillRect(-14, 10, 28, 150);
  x.fillStyle = '#c0c0c0'; x.fillRect(-18, -40, 36, 52);
  x.fillStyle = '#f4c7a1'; x.beginPath(); x.moveTo(-18, -40); x.quadraticCurveTo(-34, -110, 0, -140); x.quadraticCurveTo(34, -110, 18, -40); x.fill();
  x.restore();
  x.fillStyle = '#ced4da'; [500, 540, 580].forEach((y, i) => x.fillRect(40, y, 432 - i * 90, 22));
  x.fillStyle = '#ffb703'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(56 + i * 40, 640, 14, 0, 7); x.fill(); }
  x.fillStyle = '#ced4da'; x.fillRect(40, 690, 160, 34);
  x.fillStyle = '#ffd814'; x.fillRect(40, 760, 432, 64); x.fillStyle = '#ffa41c'; x.fillRect(40, 846, 432, 64);
  x.lineWidth = 8; x.strokeStyle = '#ef476f';
  x.strokeRect(30, 490, 452, 120); x.strokeRect(30, 680, 190, 54);
  scr.tex.needsUpdate = true;
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.22, 4.18), new THREE.MeshBasicMaterial({ map: scr.tex }));
  sp.position.set(0, 2.5, -1.04); s.add(sp);
  const crate = (w, h, d, px, py, pz, ry) => {
    const b = mesh(rbox(w, h, d, 0.05), '#c8955c', px, py, pz); b.rotation.y = ry; s.add(b);
    const tape = mesh(new THREE.BoxGeometry(w + 0.02, 0.02, 0.22), '#e9c46a', 0, h / 2, 0); b.add(tape);
  };
  crate(1.3, 1, 1.1, -2.8, 0.5, 0.2, 0.3); crate(1, 0.8, 0.9, -2.6, 1.4, 0.2, -0.2); crate(1.2, 0.9, 1, 3, 0.45, -0.4, -0.4);
  const me = toy({ shirt: '#00b4d8', pants: '#4d3b8f', hijab: '#5a2e22' });
  me.position.set(2.1, 0, 1.6); me.rotation.y = -0.6; s.add(me);
  const lens = new THREE.Group();
  lens.add(mesh(new THREE.TorusGeometry(0.2, 0.04, 10, 24), '#343a40', 0, 0, 0));
  lens.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), '#6c4f3d', 0, -0.36, 0));
  lens.position.set(0.12, -0.75, 0.1); me.userData.arms[1].add(lens);
  plant(s, -5.5, -2.4); plant(s, 5.6, 2.6);
  const bubble = label(box, '<img src="img/sk-research.png" alt="" class="bface"><span>I read the page like a shopper, then fixed what was missing.</span>', 'bubble');
  return {
    scene: s, cam: new THREE.Vector3(0.6, 4.2, 9.5), target: new THREE.Vector3(0, 2, -0.6),
    labels: [{ obj: me, el: bubble, up: 2.25 }],
    intro: ['Amazon product listing audit', 'A $23.99 set of 70 makeup brushes whose page never said what the 70 pieces were. I compared it with 3 rivals, scored 6 parts of the page, had an AI agent draft a rewrite, caught its 6 mistakes and wrote a 7-step runbook. Scroll down for the slides.'],
    update(t) { bob(t, me); me.userData.arms[1].rotation.z = 1.6 + Math.sin(t * 1.5) * 0.15; },
  };
}

/* ---------- engine ---------- */
const builders = { mat: buildMat, toast: buildToast, amazon: buildAmazon };
const scenes = {};
let current = null, fly = null, opener = null;
const v = new THREE.Vector3();

function showInfo(title, body, active) {
  info.innerHTML = `<h3></h3><p></p>`;
  info.querySelector('h3').textContent = title; info.querySelector('p').textContent = body;
  if (active !== undefined) $$('#labels .point').forEach((b, i) => b.classList.toggle('on', i === active));
}

function resize() {
  if (!renderer) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

function updateLabels() {
  const w = stage.clientWidth, h = stage.clientHeight;
  for (const l of current.labels) {
    l.obj.getWorldPosition(v); if (l.up) v.y += l.up * l.obj.scale.y;
    v.project(camera);
    const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
    l.el.style.transform = l.side ? `translate(${x + 40}px, ${y}px) translate(0, -50%)` : `translate(${x}px, ${y}px) translate(-50%, ${l.center ? '-50%' : '-100%'})`;
    l.el.style.visibility = v.z > 1 ? 'hidden' : 'visible';
  }
}

function loop(ms) {
  requestAnimationFrame(loop);
  if (!current || !renderer) return;
  const t = ms / 1000;
  if (fly) {
    const k = Math.min(1, (ms - fly.start) / 1500), e = 1 - Math.pow(1 - k, 3);
    camera.position.lerpVectors(fly.from, current.cam, e);
    if (k >= 1) fly = null;
  }
  controls.update(); current.update(t); renderer.render(current.scene, camera); updateLabels();
}
requestAnimationFrame(loop);

function open(name) {
  world.hidden = false; document.body.style.overflow = 'hidden'; world.scrollTop = 0;
  $$('.below').forEach((d) => (d.hidden = d.dataset.s !== name));
  $$('#labels > div').forEach((d) => (d.hidden = d.dataset.s !== name));
  if (!renderer) { $('#worldTitle').textContent = 'This device cannot show 3D'; return; }
  if (!scenes[name]) {
    const box = document.createElement('div'); box.dataset.s = name; labelsEl.appendChild(box);
    scenes[name] = builders[name](box);
  }
  current = scenes[name];
  $('#worldTitle').textContent = current.intro[0];
  showInfo(current.intro[0], current.intro[1]);
  resize();
  controls.target.copy(current.target);
  fly = reduce ? null : { start: performance.now(), from: current.cam.clone().multiplyScalar(2.3).add(new THREE.Vector3(0, 6, 0)) };
  camera.position.copy(reduce ? current.cam : fly.from);
  current.onEnter && current.onEnter(performance.now() / 1000);
  $('#back').focus();
}

function enter(name) {
  const fx = $('#sparkle');
  if (reduce) return open(name);
  fx.hidden = false; fx.classList.remove('go'); void fx.offsetWidth; fx.classList.add('go');
  setTimeout(() => open(name), 480);
  setTimeout(() => { fx.hidden = true; }, 1150);
}

$$('[data-open]').forEach((b) => b.addEventListener('click', () => { opener = b; enter(b.dataset.open); }));
$('#back').addEventListener('click', () => {
  world.hidden = true; document.body.style.overflow = ''; current = null;
  if (opener) { opener.scrollIntoView({ block: 'center' }); opener.focus({ preventScroll: true }); } else $('#work').scrollIntoView();
});

const sp = $('#sparkle'), colors = ['#ff6fae', '#ffd60a', '#4cc9f0', '#80ed99', '#9b5de5', '#ff8c42'];
for (let i = 0; i < 26; i++) {
  const d = document.createElement('i');
  const size = 16 + (i % 5) * 12;
  d.style.cssText = `left:${(i * 37) % 100}%;top:${(i * 53 + 11) % 100}%;width:${size}px;height:${size}px;background:${colors[i % colors.length]};animation-delay:${(i % 6) * 0.04}s`;
  sp.appendChild(d);
}
