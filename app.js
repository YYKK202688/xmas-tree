import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ------------------------------------------------------------------ *
 * Best Xmas Tree
 * 纯前端：Three.js 粒子树 + MediaPipe 手势（按需加载）+ 本地照片上传
 * ------------------------------------------------------------------ */

const $ = (selector) => document.querySelector(selector);

const dom = {
  canvas: $('#scene'),
  photoInput: $('#photo-input'),
  gestureBtn: $('#gesture-btn'),
  menuBtn: $('#menu-btn'),
  menu: $('#menu'),
  toast: $('#toast'),
  viewer: $('#viewer'),
  viewerImg: $('#viewer-img'),
  viewerClose: $('#viewer-close'),
  gestureStatus: $('#gesture-status'),
  gestureText: $('#gesture-text'),
  video: $('#webcam'),
  snowState: $('#snow-state'),
  spiralState: $('#spiral-state'),
  rotateState: $('#rotate-state'),
};

const state = {
  snow: true,
  spiral: true,
  autoRotate: true,
  scatter: false,
  gesture: false,
  gestureName: 'none',
  handX: 0.5,
  photos: [],
};

let spinTimer = 0; // 成型后的旋转计时

let toastTimer = 0;
function toast(message, duration = 2600) {
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { dom.toast.hidden = true; }, duration);
}

/* ------------------------------------------------------------------ *
 * 渲染器 / 场景 / 相机
 * ------------------------------------------------------------------ */

const renderer = new THREE.WebGLRenderer({
  canvas: dom.canvas,
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020611);
scene.fog = new THREE.FogExp2(0x020611, 0.017);

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(0, 2.6, 17.5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 8;
controls.maxDistance = 30;
controls.minPolarAngle = 0.32;
controls.maxPolarAngle = Math.PI * 0.78;
controls.target.set(0, 1.1, 0);
controls.autoRotate = true;
controls.autoRotateSpeed = 0.42;

scene.add(new THREE.AmbientLight(0x8fc9ff, 0.65));
const keyLight = new THREE.PointLight(0xbfe9ff, 110, 60);
keyLight.position.set(-6, 8, 9);
scene.add(keyLight);
const fillLight = new THREE.PointLight(0x3f7dff, 80, 60);
fillLight.position.set(7, 2, -6);
scene.add(fillLight);

/* ------------------------------------------------------------------ *
 * 贴图工具
 * ------------------------------------------------------------------ */

function makeDotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.32, 'rgba(214,240,255,0.92)');
  g.addColorStop(0.7, 'rgba(120,200,255,0.28)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSnowflakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.translate(128, 128);
  ctx.strokeStyle = 'rgba(232,250,255,0.96)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(150,220,255,0.9)';
  ctx.shadowBlur = 18;
  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -104);
    ctx.stroke();
    for (const [at, len] of [[54, 24], [76, 18], [94, 12]]) {
      ctx.beginPath();
      ctx.moveTo(0, -at);
      ctx.lineTo(len, -at - len * 0.75);
      ctx.moveTo(0, -at);
      ctx.lineTo(-len, -at - len * 0.75);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(160,225,255,0.55)');
  g.addColorStop(0.35, 'rgba(80,160,255,0.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const dotTexture = makeDotTexture();

/* ------------------------------------------------------------------ *
 * 星空
 * ------------------------------------------------------------------ */

(function createStars() {
  const count = 1900;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const r = 42 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) + 8;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xbfe6ff,
    size: 0.32,
    map: dotTexture,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  scene.add(new THREE.Points(geo, mat));
})();

/* ------------------------------------------------------------------ *
 * 飘雪
 * ------------------------------------------------------------------ */

const SNOW_COUNT = 1500;
const snowPositions = new Float32Array(SNOW_COUNT * 3);
const snowSpeeds = new Float32Array(SNOW_COUNT);
for (let i = 0; i < SNOW_COUNT; i += 1) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 46;
  snowPositions[i * 3 + 1] = Math.random() * 26 - 6;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 46;
  snowSpeeds[i] = 0.35 + Math.random() * 0.9;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
  color: 0xeaf9ff,
  size: 0.2,
  map: dotTexture,
  transparent: true,
  opacity: 0.82,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
}));
scene.add(snow);

/* ------------------------------------------------------------------ *
 * 圣诞树：粒子 + 螺旋光带 + 雪花顶饰
 * ------------------------------------------------------------------ */

const treeGroup = new THREE.Group();
scene.add(treeGroup);

const TREE_COUNT = 14000;
const TREE_HEIGHT = 8.8;
const TREE_BOTTOM = -4.25;
const TREE_RADIUS = 3.45;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const SWIRL_TURNS = 1.8; // 开场粒子沿螺旋上升的圈数

const treePositions = new Float32Array(TREE_COUNT * 3);
const scatterPositions = new Float32Array(TREE_COUNT * 3);
const introStart = new Float32Array(TREE_COUNT * 3);
const currentPositions = new Float32Array(TREE_COUNT * 3);
const treeColors = new Float32Array(TREE_COUNT * 3);
const treeAngles = new Float32Array(TREE_COUNT);
const introJitter = new Float32Array(TREE_COUNT);

const white = new THREE.Color(0xffffff);
const festivePalette = [
  0x4dff9e, // 绿（底部）
  0x36d9ff, // 冰蓝
  0xffd24a, // 金
  0xff4d6d, // 红
  0xff6fc7, // 粉
  0xa06bff, // 紫（顶部）
].map((hex) => new THREE.Color(hex));

for (let i = 0; i < TREE_COUNT; i += 1) {
  const t = i / (TREE_COUNT - 1);
  const y = TREE_BOTTOM + t * TREE_HEIGHT;
  const radius = TREE_RADIUS * Math.pow(1 - t, 0.72) * (0.9 + 0.1 * Math.sin(t * 46));
  const angle = i * GOLDEN_ANGLE;
  const jitter = (Math.random() - 0.5) * 0.42;
  const idx = i * 3;

  treePositions[idx] = Math.cos(angle) * (radius + jitter);
  treePositions[idx + 1] = y + (Math.random() - 0.5) * 0.16;
  treePositions[idx + 2] = Math.sin(angle) * (radius + jitter);

  const sr = 8 + Math.random() * 13;
  const st = Math.random() * Math.PI * 2;
  const sp = Math.acos(2 * Math.random() - 1);
  scatterPositions[idx] = sr * Math.sin(sp) * Math.cos(st);
  scatterPositions[idx + 1] = sr * Math.cos(sp) * 0.72;
  scatterPositions[idx + 2] = sr * Math.sin(sp) * Math.sin(st);

  treeAngles[i] = angle;
  introJitter[i] = jitter;

  // 开场：粒子从树底下方沿螺旋轨迹旋转上升，起点与目标角度对齐
  const startY = TREE_BOTTOM - 4 - Math.random() * 6;
  const startAngle = angle - SWIRL_TURNS * Math.PI * 2;
  const startRadius = TREE_RADIUS + jitter;
  introStart[idx] = Math.cos(startAngle) * startRadius;
  introStart[idx + 1] = startY;
  introStart[idx + 2] = Math.sin(startAngle) * startRadius;

  currentPositions[idx] = introStart[idx];
  currentPositions[idx + 1] = introStart[idx + 1];
  currentPositions[idx + 2] = introStart[idx + 2];

  // 彩色粒子：自下而上按红/金/绿/冰蓝/紫/粉分带，少量跳色与白色高光
  const paletteIndex =
    (Math.floor(t * festivePalette.length) + (Math.random() < 0.28 ? 1 : 0)) % festivePalette.length;
  const color = festivePalette[paletteIndex].clone();
  if (Math.random() < 0.06) color.lerp(white, 0.4);
  const shimmer = 0.85 + Math.random() * 0.35;
  treeColors[idx] = Math.min(1, color.r * shimmer);
  treeColors[idx + 1] = Math.min(1, color.g * shimmer);
  treeColors[idx + 2] = Math.min(1, color.b * shimmer);
}

const treeGeo = new THREE.BufferGeometry();
treeGeo.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
treeGeo.setAttribute('color', new THREE.BufferAttribute(treeColors, 3));
const treePoints = new THREE.Points(treeGeo, new THREE.PointsMaterial({
  size: 0.09,
  map: dotTexture,
  vertexColors: true,
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  sizeAttenuation: true,
}));
// 粒子初始在画面下方，首帧包围球会导致升上来后被误剔除
treePoints.frustumCulled = false;
treeGroup.add(treePoints);

const spiralGroup = new THREE.Group();
for (let s = 0; s < 3; s += 1) {
  const points = [];
  for (let i = 0; i <= 320; i += 1) {
    const t = i / 320;
    const y = TREE_BOTTOM + t * (TREE_HEIGHT + 0.15);
    const r = TREE_RADIUS * 1.04 * Math.pow(1 - t, 0.72) + 0.06;
    const a = t * Math.PI * 2 * 4.4 + (s * Math.PI * 2) / 3;
    points.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tube = new THREE.TubeGeometry(curve, 320, 0.013, 6, false);
  tube.setDrawRange(0, 0); // 开场时从底部逐段生长
  const ribbon = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({
    color: 0xe4f8ff,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  spiralGroup.add(ribbon);
}
treeGroup.add(spiralGroup);

const topper = new THREE.Sprite(new THREE.SpriteMaterial({
  map: makeSnowflakeTexture(),
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
}));
topper.scale.set(2.0, 2.0, 1);
topper.position.set(0, 5.05, 0);
treeGroup.add(topper);

const groundGlow = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshBasicMaterial({
    map: makeGlowTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }),
);
groundGlow.rotation.x = -Math.PI / 2;
groundGlow.position.y = TREE_BOTTOM - 0.12;
scene.add(groundGlow);

/* ------------------------------------------------------------------ *
 * 照片：本地上传，只存在浏览器内存里
 * ------------------------------------------------------------------ */

function makePhotoTexture(image) {
  const c = document.createElement('canvas');
  c.width = 480;
  c.height = 600;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f7fbff';
  ctx.fillRect(0, 0, c.width, c.height);

  const pad = 20;
  const iw = c.width - pad * 2;
  const ih = c.height - pad * 2 - 34;
  const ratio = Math.max(iw / image.width, ih / image.height);
  const dw = image.width * ratio;
  const dh = image.height * ratio;
  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, iw, ih);
  ctx.clip();
  ctx.drawImage(image, pad + (iw - dw) / 2, pad + (ih - dh) / 2, dw, dh);
  ctx.restore();

  ctx.fillStyle = 'rgba(10,30,55,0.72)';
  ctx.font = '22px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Merry Christmas', c.width / 2, c.height - 22);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function addPhotos(fileList) {
  const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
  if (!files.length) {
    toast('请选择图片文件');
    return;
  }
  let loaded = 0;
  files.forEach((file) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const index = state.photos.length;
      const t = 0.12 + ((index % 18) / 18) * 0.74;
      const y = TREE_BOTTOM + t * TREE_HEIGHT * 0.92;
      const r = TREE_RADIUS * Math.pow(1 - t, 0.72) + 0.34;
      const a = index * GOLDEN_ANGLE;

      const base = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const scatter = new THREE.Vector3(
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 12 + 1,
        (Math.random() - 0.5) * 20,
      );

      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 1.19),
        new THREE.MeshBasicMaterial({
          map: makePhotoTexture(img),
          transparent: true,
          side: THREE.DoubleSide,
        }),
      );
      mesh.position.copy(base);
      mesh.rotation.y = Math.PI / 2 - a;
      mesh.userData = { base, scatter, url, name: file.name };
      treeGroup.add(mesh);
      state.photos.push(mesh);

      loaded += 1;
      if (loaded === files.length) toast(`已把 ${loaded} 张照片挂上圣诞树`);
    };
    img.onerror = () => toast(`无法读取：${file.name}`);
    img.src = url;
  });
}

dom.photoInput.addEventListener('change', (event) => {
  addPhotos(event.target.files);
  event.target.value = '';
});

/* 点击照片放大 */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPoint = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPoint = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPoint) return;
  const moved = Math.hypot(e.clientX - downPoint.x, e.clientY - downPoint.y);
  downPoint = null;
  if (moved > 6 || !state.photos.length) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(state.photos, false);
  if (hits.length) openViewer(hits[0].object.userData.url);
});

function openViewer(url) {
  dom.viewerImg.src = url;
  dom.viewer.hidden = false;
}

dom.viewerClose.addEventListener('click', () => {
  dom.viewer.hidden = true;
  dom.viewerImg.removeAttribute('src');
});
dom.viewer.addEventListener('click', (e) => {
  if (e.target === dom.viewer) dom.viewerClose.click();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dom.viewer.hidden) dom.viewerClose.click();
});

/* ------------------------------------------------------------------ *
 * 功能菜单
 * ------------------------------------------------------------------ */

function setMenuState(el, on) {
  if (el) el.textContent = on ? '开' : '关';
}

dom.menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = dom.menu.hidden;
  dom.menu.hidden = !open;
  dom.menuBtn.setAttribute('aria-expanded', String(open));
});

document.addEventListener('click', (e) => {
  if (!dom.menu.hidden && !dom.menu.contains(e.target) && e.target !== dom.menuBtn) {
    dom.menu.hidden = true;
    dom.menuBtn.setAttribute('aria-expanded', 'false');
  }
});

dom.menu.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'toggle-snow') {
    state.snow = !state.snow;
    snow.visible = state.snow;
    setMenuState(dom.snowState, state.snow);
  } else if (action === 'toggle-spiral') {
    state.spiral = !state.spiral;
    spiralGroup.visible = state.spiral;
    setMenuState(dom.spiralState, state.spiral);
  } else if (action === 'toggle-rotate') {
    state.autoRotate = !state.autoRotate;
    controls.autoRotate = state.autoRotate;
    document.body.classList.toggle('no-spin', !state.autoRotate); // 同步暂停 CSS 星轨
    if (state.autoRotate) spinTimer = 0; // 重新开启时再来一次成型旋转
    setMenuState(dom.rotateState, state.autoRotate);
  } else if (action === 'screenshot') {
    renderer.render(scene, camera);
    const link = document.createElement('a');
    link.download = `best-xmas-tree-${Date.now()}.png`;
    link.href = renderer.domElement.toDataURL('image/png');
    link.click();
    toast('截图已保存');
  } else if (action === 'fullscreen') {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  } else if (action === 'reset-view') {
    camera.position.set(0, 2.6, 17.5);
    controls.target.set(0, 1.1, 0);
    treeGroup.rotation.y = 0;
    toast('视角已重置');
  } else if (action === 'about') {
    toast('纯前端圣诞树：Three.js 粒子 + MediaPipe 手势 + 本地照片，代码可上传 GitHub。');
  }
});

/* ------------------------------------------------------------------ *
 * 手势控制（点击后才加载 MediaPipe）
 * ------------------------------------------------------------------ */

let handLandmarker = null;
let lastVideoTime = -1;
let previousGesture = 'none';
let gestureLoading = false;

async function enableGesture() {
  if (state.gesture) {
    disableGesture();
    return;
  }
  if (gestureLoading) return;
  gestureLoading = true;
  dom.gestureBtn.classList.add('loading');
  dom.gestureBtn.querySelector('span:last-child').textContent = '加载中';

  try {
    const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/+esm');
    const fileset = await vision.FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm',
    );
    handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 1,
    });

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 640, height: 480 },
      audio: false,
    });
    dom.video.srcObject = stream;
    await dom.video.play();

    state.gesture = true;
    previousGesture = 'none';
    dom.gestureBtn.classList.add('active');
    dom.gestureBtn.querySelector('span:last-child').textContent = '关闭手势';
    dom.gestureStatus.hidden = false;
    dom.gestureText.textContent = '手势已开启 · 握拳聚树 / 张手散开 / 捏合看照片';
    toast('手势已开启：✊ 聚树 · 🖐 散开 · 🤏 看照片');
  } catch (error) {
    console.error(error);
    toast(`手势开启失败：${error.message || '请检查摄像头权限与 HTTPS 环境'}`);
    dom.gestureBtn.querySelector('span:last-child').textContent = '手势';
  } finally {
    gestureLoading = false;
    dom.gestureBtn.classList.remove('loading');
  }
}

function disableGesture() {
  state.gesture = false;
  state.scatter = false;
  previousGesture = 'none';
  dom.gestureBtn.classList.remove('active');
  dom.gestureBtn.querySelector('span:last-child').textContent = '手势';
  dom.gestureStatus.hidden = true;
  const stream = dom.video.srcObject;
  if (stream) stream.getTracks().forEach((track) => track.stop());
  dom.video.srcObject = null;
  toast('手势已关闭');
}

dom.gestureBtn.addEventListener('click', enableGesture);

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function classifyGesture(lm) {
  const wrist = lm[0];
  const tips = [4, 8, 12, 16, 20];
  const pips = [2, 6, 10, 14, 18];
  let folded = 0;
  for (let i = 0; i < tips.length; i += 1) {
    if (distance(lm[tips[i]], wrist) < distance(lm[pips[i]], wrist) * 1.12) folded += 1;
  }
  if (folded >= 3) return 'fist';
  if (distance(lm[4], lm[8]) < 0.055) return 'pinch';
  if (folded <= 1) return 'open';
  return 'move';
}

function applyGesture(name) {
  if (name === previousGesture) return;
  previousGesture = name;
  state.gestureName = name;

  if (name === 'fist') {
    state.scatter = false;
    dom.gestureText.textContent = '✊ 握拳 · 粒子聚成圣诞树';
  } else if (name === 'open') {
    state.scatter = true;
    dom.gestureText.textContent = '🖐 张手 · 化作漫天星河';
  } else if (name === 'pinch') {
    dom.gestureText.textContent = '🤏 捏合 · 抓一张照片';
    if (state.photos.length) {
      const mesh = state.photos[Math.floor(Math.random() * state.photos.length)];
      openViewer(mesh.userData.url);
    } else {
      toast('先点「添加照片」，捏合才有照片可看');
    }
  } else if (name === 'none') {
    dom.gestureText.textContent = '手势已开启 · 未检测到手';
  } else {
    dom.gestureText.textContent = '✋ 移动手掌 · 旋转树体';
  }
}

function updateGesture() {
  if (!handLandmarker || dom.video.readyState < 2) return;
  if (dom.video.currentTime === lastVideoTime) return;
  lastVideoTime = dom.video.currentTime;

  try {
    const result = handLandmarker.detectForVideo(dom.video, performance.now());
    const lm = result.landmarks?.[0];
    if (!lm) {
      applyGesture('none');
      return;
    }
    state.handX = 1 - lm[8].x;
    applyGesture(classifyGesture(lm));
  } catch (error) {
    console.warn('手势识别异常', error);
  }
}

/* ------------------------------------------------------------------ *
 * 动画循环
 * ------------------------------------------------------------------ */

const clock = new THREE.Clock();

/* 开场动画：粒子从树底下方升起，自下而上汇聚成型；光带同步向上生长 */
const INTRO_DURATION = 2.9;
let introElapsed = 0;
let introDone = false;
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (!introDone) {
    introElapsed += dt;
    const p = Math.min(1, introElapsed / INTRO_DURATION);

    for (let i = 0; i < TREE_COUNT; i += 1) {
      const t = i / (TREE_COUNT - 1);
      const delay = t * 0.45; // 越靠上的粒子越晚出发，形成自下而上的汇聚
      const local = THREE.MathUtils.clamp((p - delay) / (1 - delay), 0, 1);
      const e = easeOutCubic(local);
      const idx = i * 3;

      if (local >= 1) {
        currentPositions[idx] = treePositions[idx];
        currentPositions[idx + 1] = treePositions[idx + 1];
        currentPositions[idx + 2] = treePositions[idx + 2];
      } else {
        // 沿螺旋轨迹上升：半径跟随树锥，角度按圈数回旋到目标角
        const y = introStart[idx + 1] + (treePositions[idx + 1] - introStart[idx + 1]) * e;
        const ht = THREE.MathUtils.clamp((y - TREE_BOTTOM) / TREE_HEIGHT, 0, 1);
        const radius = TREE_RADIUS * Math.pow(1 - ht, 0.72) * (0.9 + 0.1 * Math.sin(t * 46)) + introJitter[i];
        const angle = treeAngles[i] - (1 - local) * SWIRL_TURNS * Math.PI * 2;
        currentPositions[idx] = Math.cos(angle) * radius;
        currentPositions[idx + 1] = y;
        currentPositions[idx + 2] = Math.sin(angle) * radius;
      }
    }
    treeGeo.attributes.position.needsUpdate = true;

    const ribbonIndexCount = spiralGroup.children[0].geometry.index.count;
    const ribbonCount = Math.floor(easeOutCubic(THREE.MathUtils.clamp((p - 0.16) / 0.74, 0, 1)) * ribbonIndexCount);
    for (const ribbon of spiralGroup.children) ribbon.geometry.setDrawRange(0, ribbonCount);

    topper.material.opacity = 0.95 * THREE.MathUtils.clamp((p - 0.82) / 0.18, 0, 1);
    groundGlow.material.opacity = 0.72 * THREE.MathUtils.clamp(p / 0.55, 0, 1);
    if (p >= 1) introDone = true;
  } else {
    const target = state.scatter ? scatterPositions : treePositions;
    const lerp = Math.min(1, dt * 3.6);
    for (let i = 0; i < currentPositions.length; i += 1) {
      currentPositions[i] += (target[i] - currentPositions[i]) * lerp;
    }
    treeGeo.attributes.position.needsUpdate = true;
  }

  // 成型后先加速旋转一圈左右，再回落到匀速慢转
  if (!introDone) {
    treeGroup.rotation.y += dt * 0.02;
  } else if (state.autoRotate) {
    spinTimer += dt;
    const flourish = Math.sin(Math.min(1, spinTimer / 2.2) * Math.PI) * 0.85;
    treeGroup.rotation.y += dt * (0.24 + flourish);
  }
  if (state.gesture && state.gestureName === 'open') {
    treeGroup.rotation.y += (state.handX - 0.5) * dt * 2.2;
  }
  topper.material.rotation += dt * 0.22;

  for (const mesh of state.photos) {
    const goal = state.scatter ? mesh.userData.scatter : mesh.userData.base;
    mesh.position.lerp(goal, Math.min(1, dt * 3.1));
    mesh.rotation.y += dt * 0.045;
  }

  const sp = snowGeo.attributes.position.array;
  for (let i = 0; i < SNOW_COUNT; i += 1) {
    sp[i * 3 + 1] -= snowSpeeds[i] * dt;
    sp[i * 3] += Math.sin(clock.elapsedTime * 0.6 + i) * dt * 0.06;
    if (sp[i * 3 + 1] < -6.5) {
      sp[i * 3 + 1] = 19;
      sp[i * 3] = (Math.random() - 0.5) * 46;
      sp[i * 3 + 2] = (Math.random() - 0.5) * 46;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;

  if (state.gesture) updateGesture();
  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
});
