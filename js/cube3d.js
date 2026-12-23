import * as THREE from '../lib/three.module.js';
import { sound, PAINTINGS } from './sound.js';

// 6 faces of the 3D cube, each holding its own 3x3 jigsaw puzzle!
const FACE_CONFIGS = [
  { name: 'Cottage',     rotX: 0,            rotY: 0,            normal: [0, 0, 1],  right: [1, 0, 0],  up: [0, 1, 0] },
  { name: 'Songbirds',   rotX: 0,            rotY: -Math.PI / 2, normal: [1, 0, 0],  right: [0, 0, -1], up: [0, 1, 0] },
  { name: 'Lighthouse',  rotX: 0,            rotY: Math.PI,      normal: [0, 0, -1], right: [-1, 0, 0], up: [0, 1, 0] },
  { name: 'Tabby Cat',   rotX: 0,            rotY: Math.PI / 2,  normal: [-1, 0, 0], right: [0, 0, 1],  up: [0, 1, 0] },
  { name: 'Butterflies', rotX: Math.PI / 2,  rotY: 0,            normal: [0, 1, 0],  right: [1, 0, 0],  up: [0, 0, -1] },
  { name: 'Sunflowers',  rotX: -Math.PI / 2, rotY: 0,            normal: [0, -1, 0], right: [1, 0, 0],  up: [0, 0, 1] }
];

export function mountCube3D(container, { openPeek }) {
  const GRID = 3;
  let activeFace = 0;
  let selectedSlot = null;
  let hintSlots = [];
  let rafId = null;
  let destroyed = false;

  // Per-face 3x3 puzzle orders
  const faceOrders = FACE_CONFIGS.map(() => {
    const arr = Array.from({ length: 9 }, (_, i) => i);
    for (let i = 8; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (arr.every((v, i) => v === i)) [arr[0], arr[1]] = [arr[1], arr[0]];
    return arr;
  });

  function isFaceSolved(f) {
    return faceOrders[f].every((v, i) => v === i);
  }

  function countSolvedFaces() {
    return FACE_CONFIGS.filter((_, f) => isFaceSolved(f)).length;
  }

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">3D Puzzle Cube</h2>
        <button id="c3Peek" class="big-btn secondary" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">👁️ Peek</button>
      </div>
      <p class="game-tip">Drag to spin the 3D cube! Tap two pieces on any side to swap them.</p>

      <div id="c3Status" class="status-bar"></div>
      <div id="c3Win" class="win-banner hidden">
        <h3>Side Complete!</h3>
        <p id="c3WinText"></p>
      </div>

      <div id="c3CanvasWrap" class="canvas-3d-wrap"></div>

      <div class="face-pills" id="c3FacePills"></div>

      <div class="btn-row">
        <button id="c3Prev" class="big-btn secondary">◀ Turn Side</button>
        <button id="c3Hint" class="big-btn gold">💡 Hint</button>
        <button id="c3Next" class="big-btn secondary">Turn Side ▶</button>
      </div>
    </div>
  `;

  const wrap = container.querySelector('#c3CanvasWrap');
  const statusEl = container.querySelector('#c3Status');
  const pillsEl = container.querySelector('#c3FacePills');
  const winEl = container.querySelector('#c3Win');
  const winTextEl = container.querySelector('#c3WinText');

  // Three.js scene setup
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, wrap.clientWidth / wrap.clientHeight, 0.1, 50);
  camera.position.set(0, 0, 5.4);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  wrap.appendChild(renderer.domElement);

  const amb = new THREE.AmbientLight(0xffffff, 0.95);
  scene.add(amb);
  const dir = new THREE.DirectionalLight(0xfff7e6, 0.55);
  dir.position.set(4, 6, 7);
  scene.add(dir);

  const cubeGroup = new THREE.Group();
  scene.add(cubeGroup);

  // Warm wooden inner cube core
  const coreGeo = new THREE.BoxGeometry(2.38, 2.38, 2.38);
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.72, metalness: 0.08 });
  cubeGroup.add(new THREE.Mesh(coreGeo, coreMat));

  // Load 6 painting textures
  const loader = new THREE.TextureLoader();
  const faceImages = [];
  const tileMeshes = []; // all 54 tiles (6 faces x 9 tiles)

  // Build 9 tile meshes per face
  const tileSize = 0.73;
  const tileGap = 0.78;
  const faceDist = 1.21;

  function makeTileTexture(img, pieceId) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const r = Math.floor(pieceId / GRID);
    const c = pieceId % GRID;
    const sw = img.width / GRID;
    const sh = img.height / GRID;
    ctx.drawImage(img, c * sw, r * sh, sw, sh, 0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 250);
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  FACE_CONFIGS.forEach((cfg, fIdx) => {
    const nVec = new THREE.Vector3(...cfg.normal);
    const rVec = new THREE.Vector3(...cfg.right);
    const uVec = new THREE.Vector3(...cfg.up);
    const faceGroup = new THREE.Group();
    cubeGroup.add(faceGroup);

    const tiles = [];
    for (let slot = 0; slot < 9; slot++) {
      const r = Math.floor(slot / GRID);
      const c = slot % GRID;
      const dx = (c - 1) * tileGap;
      const dy = (1 - r) * tileGap;

      const geo = new THREE.BoxGeometry(tileSize, tileSize, 0.08);
      const mat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.45, metalness: 0.04 });
      const mesh = new THREE.Mesh(geo, mat);

      const pos = new THREE.Vector3()
        .addScaledVector(nVec, faceDist)
        .addScaledVector(rVec, dx)
        .addScaledVector(uVec, dy);
      mesh.position.copy(pos);

      const basis = new THREE.Matrix4().makeBasis(rVec, uVec, nVec);
      mesh.quaternion.setFromRotationMatrix(basis);
      mesh.userData = { face: fIdx, slot, basePos: pos.clone(), normal: nVec.clone() };
      faceGroup.add(mesh);
      tiles.push(mesh);
      tileMeshes.push(mesh);
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      faceImages[fIdx] = img;
      refreshFaceTextures(fIdx);
    };
    img.src = PAINTINGS[fIdx].src;
    cfg.tiles = tiles;
  });

  function refreshFaceTextures(fIdx) {
    const img = faceImages[fIdx];
    if (!img) return;
    const tiles = FACE_CONFIGS[fIdx].tiles;
    faceOrders[fIdx].forEach((pieceId, slot) => {
      const mesh = tiles[slot];
      const oldTex = mesh.material.map;
      mesh.material.map = makeTileTexture(img, pieceId);
      mesh.material.color.setHex(0xffffff);
      mesh.material.needsUpdate = true;
      if (oldTex) oldTex.dispose();
    });
  }

  let targetRotX = FACE_CONFIGS[0].rotX;
  let targetRotY = FACE_CONFIGS[0].rotY;
  let curRotX = targetRotX;
  let curRotY = targetRotY;

  function focusFace(fIdx) {
    activeFace = (fIdx + 6) % 6;
    targetRotX = FACE_CONFIGS[activeFace].rotX;
    targetRotY = FACE_CONFIGS[activeFace].rotY;
    selectedSlot = null;
    hintSlots = [];
    updateUI();
  }

  function updateUI() {
    const solvedCount = countSolvedFaces();
    const placed = faceOrders[activeFace].filter((v, i) => v === i).length;
    statusEl.innerHTML = `<span>Side: ${PAINTINGS[activeFace].title}</span><span>${placed}/9 • ${solvedCount}/6 Sides</span>`;

    if (isFaceSolved(activeFace)) {
      winEl.classList.remove('hidden');
      winTextEl.textContent = solvedCount === 6
        ? 'Amazing! You solved ALL 6 sides of the 3D Cube!'
        : `You solved ${PAINTINGS[activeFace].title}! Tap another side below to keep playing.`;
    } else {
      winEl.classList.add('hidden');
    }

    pillsEl.innerHTML = FACE_CONFIGS.map((cfg, i) => `
      <button class="face-pill ${i === activeFace ? 'active' : ''} ${isFaceSolved(i) ? 'solved' : ''}" data-face="${i}">
        ${isFaceSolved(i) ? '✓ ' : ''}${cfg.name}
      </button>
    `).join('');

    pillsEl.querySelectorAll('.face-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.tap();
        focusFace(Number(btn.dataset.face));
      });
    });
  }

  // Pointer drag to rotate OR tap to swap tiles
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let dragging = false;
  let movedDist = 0;
  let lastX = 0;
  let lastY = 0;

  function onPointerDown(e) {
    dragging = true;
    movedDist = 0;
    lastX = e.clientX;
    lastY = e.clientY;
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedDist += Math.hypot(dx, dy);
    targetRotY += dx * 0.0085;
    targetRotX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotX + dy * 0.0085));
    lastX = e.clientX;
    lastY = e.clientY;
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    if (movedDist < 12) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(tileMeshes, false);
      if (hits.length > 0) {
        const hit = hits[0].object;
        const { face, slot } = hit.userData;
        if (face !== activeFace) {
          focusFace(face);
          sound.tap();
          return;
        }
        if (isFaceSolved(face)) return;
        hintSlots = [];
        if (selectedSlot === null) {
          selectedSlot = slot;
          sound.tap();
        } else if (selectedSlot === slot) {
          selectedSlot = null;
          sound.tap();
        } else {
          const arr = faceOrders[face];
          [arr[selectedSlot], arr[slot]] = [arr[slot], arr[selectedSlot]];
          const good = arr[selectedSlot] === selectedSlot || arr[slot] === slot;
          selectedSlot = null;
          refreshFaceTextures(face);
          if (isFaceSolved(face)) sound.win();
          else if (good) sound.match();
          else sound.tap();
          updateUI();
        }
      }
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  container.querySelector('#c3Prev').addEventListener('click', () => {
    sound.tap();
    focusFace(activeFace - 1);
  });
  container.querySelector('#c3Next').addEventListener('click', () => {
    sound.tap();
    focusFace(activeFace + 1);
  });
  container.querySelector('#c3Peek').addEventListener('click', () => {
    sound.tap();
    openPeek(PAINTINGS[activeFace].src);
  });
  container.querySelector('#c3Hint').addEventListener('click', () => {
    if (isFaceSolved(activeFace)) return;
    const arr = faceOrders[activeFace];
    const wrong = arr.findIndex((p, s) => p !== s);
    if (wrong >= 0) {
      hintSlots = [wrong, arr.indexOf(wrong)];
      sound.tap();
    }
  });

  function onResize() {
    if (destroyed || !wrap.clientWidth) return;
    camera.aspect = wrap.clientWidth / wrap.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  }
  window.addEventListener('resize', onResize);

  const clock = new THREE.Clock();
  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    curRotX += (targetRotX - curRotX) * 0.14;
    curRotY += (targetRotY - curRotY) * 0.14;
    cubeGroup.rotation.x = curRotX;
    cubeGroup.rotation.y = curRotY;

    // Gentle pop-out for selected or hinted tiles
    tileMeshes.forEach((m) => {
      const { face, slot, basePos, normal } = m.userData;
      let pop = 0;
      if (face === activeFace && selectedSlot === slot) {
        pop = 0.16;
        m.material.emissive.setHex(0x664400);
      } else if (face === activeFace && hintSlots.includes(slot)) {
        pop = 0.08 + Math.sin(t * 7) * 0.05;
        m.material.emissive.setHex(0x553300);
      } else {
        m.material.emissive.setHex(0x000000);
      }
      m.position.copy(basePos).addScaledVector(normal, pop);
    });

    renderer.render(scene, camera);
  }

  updateUI();
  animate();

  return () => {
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  };
}
