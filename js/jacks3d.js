import * as THREE from '../lib/three.module.js';
import { sound } from './sound.js';

const MODES = [
  { id: 'free', label: 'Free Sweep (Any #)', target: 0 },
  { id: '1',    label: 'Onesies (1)',  target: 1 },
  { id: '2',    label: 'Twosies (2)',  target: 2 },
  { id: '3',    label: 'Threesies (3)', target: 3 },
  { id: '4',    label: 'Foursies (4)', target: 4 },
  { id: '5',    label: 'Fivesies (5)', target: 5 },
  { id: '6',    label: 'Sixesies (6)', target: 6 }
];

export function mountJacks3D(container) {
  let modeIdx = 0; // default to Free Sweep so she can swipe through as many jacks as she wants right away!
  let highBounce = true; // higher, loftier bounce with generous hang time
  let phase = 'ready'; // ready | air | bounce | round_won
  let ballY = 0.45;
  let ballVy = 0;
  let pickedThisToss = 0;
  let totalPicked = 0;
  let bestSweep = 0;
  let rafId = null;
  let destroyed = false;

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">3D Jacks</h2>
        <button id="jkSpeed" class="big-btn secondary" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">🎈 High Bounce: ON</button>
      </div>
      <p class="game-tip">Tap <strong>Toss Ball</strong>, then <strong>swipe smoothly across multiple golden jacks</strong> while the red ball arcs high overhead!</p>

      <div id="jkModes" class="chip-row"></div>
      <div id="jkStatus" class="status-bar"></div>
      <div id="jkMsg" class="win-banner hidden">
        <h3 id="jkMsgTitle"></h3>
        <p id="jkMsgSub"></p>
      </div>

      <div id="jkCanvasWrap" class="canvas-3d-wrap" style="height:min(410px, 60vh);"></div>

      <div class="btn-row">
        <button id="jkToss" class="big-btn gold" style="font-size:20px;">🔴 Toss Ball High!</button>
        <button id="jkReset" class="big-btn secondary">Re-Scatter Jacks</button>
      </div>
    </div>
  `;

  const wrap = container.querySelector('#jkCanvasWrap');
  const modesEl = container.querySelector('#jkModes');
  const statusEl = container.querySelector('#jkStatus');
  const msgEl = container.querySelector('#jkMsg');
  const msgTitleEl = container.querySelector('#jkMsgTitle');
  const msgSubEl = container.querySelector('#jkMsgSub');
  const tossBtn = container.querySelector('#jkToss');
  const speedBtn = container.querySelector('#jkSpeed');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, wrap.clientWidth / wrap.clientHeight, 0.1, 80);
  // Framed wider & slightly higher so the loftier red ball arc stays in view!
  camera.position.set(0, 7.6, 8.2);
  camera.lookAt(0, 1.35, 0.1);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  renderer.domElement.style.touchAction = 'none';
  wrap.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const sun = new THREE.DirectionalLight(0xfff5dc, 0.9);
  sun.position.set(4, 11, 5);
  scene.add(sun);

  // Warm sunlit oak parlor tabletop
  const tableGeo = new THREE.CylinderGeometry(4.6, 4.7, 0.32, 48);
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xdcb889, roughness: 0.65, metalness: 0.05 });
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.position.y = -0.16;
  scene.add(table);

  const rimGeo = new THREE.TorusGeometry(4.55, 0.15, 14, 48);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.5 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.02;
  scene.add(rim);

  // Soft shadow under bouncing red ball
  const shadowGeo = new THREE.CircleGeometry(0.48, 24);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x3b2614, transparent: true, opacity: 0.35 });
  const ballShadow = new THREE.Mesh(shadowGeo, shadowMat);
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.set(0, 0.02, -2.0);
  scene.add(ballShadow);

  // Bouncy bright red rubber ball
  const ballGeo = new THREE.SphereGeometry(0.45, 28, 24);
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.08 });
  const ball = new THREE.Mesh(ballGeo, ballMat);
  ball.position.set(0, 0.45, -2.0);
  scene.add(ball);

  // Glowing golden swipe-trail cursor ring on the table so she sees her exact swipe path!
  const trailRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.78, 24),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  trailRing.rotation.x = -Math.PI / 2;
  trailRing.position.y = 0.06;
  scene.add(trailRing);

  // Build 3D 6-prong golden metal jack
  const jackMat = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.25, metalness: 0.72 });
  const jackHighlightMat = new THREE.MeshStandardMaterial({ color: 0xffe58f, emissive: 0x885500, roughness: 0.2, metalness: 0.8 });

  function createJackMesh() {
    const g = new THREE.Group();
    const cylGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.74, 10);
    const tipGeo = new THREE.SphereGeometry(0.105, 10, 10);

    const a1 = new THREE.Mesh(cylGeo, jackMat);
    const a2 = new THREE.Mesh(cylGeo, jackMat);
    a2.rotation.z = Math.PI / 2;
    const a3 = new THREE.Mesh(cylGeo, jackMat);
    a3.rotation.x = Math.PI / 2;
    g.add(a1, a2, a3);

    [[0, 0.37, 0], [0, -0.37, 0], [0.37, 0, 0], [-0.37, 0, 0], [0, 0, 0.37], [0, 0, -0.37]].forEach(([x, y, z]) => {
      const tip = new THREE.Mesh(tipGeo, jackHighlightMat);
      tip.position.set(x, y, z);
      g.add(tip);
    });
    return g;
  }

  let jacks = [];

  function renderModes() {
    modesEl.innerHTML = '';
    MODES.forEach((m, idx) => {
      const b = document.createElement('button');
      b.className = 'chip' + (idx === modeIdx ? ' active' : '');
      b.textContent = m.label;
      b.addEventListener('click', () => {
        sound.tap();
        modeIdx = idx;
        renderModes();
        scatterJacks();
      });
      modesEl.appendChild(b);
    });
  }

  function scatterJacks() {
    jacks.forEach((j) => scene.remove(j.mesh));
    jacks = [];
    const total = 10;
    for (let i = 0; i < total; i++) {
      let x = 0, z = 0, ok = false;
      for (let tries = 0; tries < 50 && !ok; tries++) {
        const angle = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const rad = 0.85 + Math.random() * 2.0;
        x = Math.cos(angle) * rad;
        z = Math.sin(angle) * rad + 0.7;
        if (Math.hypot(x, z + 2.0) < 1.1) continue;
        ok = jacks.every((other) => Math.hypot(other.mesh.position.x - x, other.mesh.position.z - z) > 0.84);
      }
      const mesh = createJackMesh();
      mesh.position.set(x, 0.3, z);
      mesh.rotation.set(Math.random() * 0.6, Math.random() * Math.PI, Math.random() * 0.6);
      scene.add(mesh);
      jacks.push({ id: i, mesh, picked: false, lift: 0 });
    }
    totalPicked = 0;
    pickedThisToss = 0;
    phase = 'ready';
    ballY = 0.45;
    ballVy = 0;
    hideNotice();
    updateUI();
  }

  function showNotice(title, sub) {
    msgEl.classList.remove('hidden');
    msgTitleEl.textContent = title;
    msgSubEl.textContent = sub;
  }

  function hideNotice() {
    msgEl.classList.add('hidden');
  }

  function updateUI() {
    const mode = MODES[modeIdx];
    const extra = mode.target === 0 ? `Best Sweep: ${bestSweep}` : `This Toss: ${pickedThisToss} / ${Math.min(mode.target, 10 - (totalPicked - pickedThisToss))}`;
    statusEl.innerHTML = `<span>${mode.label} • ${extra}</span><span>Cleared: ${totalPicked} / 10</span>`;
    tossBtn.textContent = phase === 'ready' ? '🔴 Toss Ball High!' : '✨ Swipe Across the Jacks!';
  }

  function tossBall() {
    if (phase !== 'ready') return;
    hideNotice();
    pickedThisToss = 0;
    phase = 'air';
    ballY = 0.45;
    // Much higher bounce apex (~4.6–5.2 units high!) with smooth hang-time
    ballVy = highBounce ? 6.6 : 8.4;
    sound.bounce();
    updateUI();
  }

  // Segment-interpolated swipe detection so fast finger sweeps catch EVERY jack along the path!
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);
  const hitPt = new THREE.Vector3();
  let lastHitPt = null;
  let swiping = false;

  function distToSegment(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz;
    if (len2 < 0.0001) return Math.hypot(px - ax, pz - az);
    let t = ((px - ax) * dx + (pz - az) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
  }

  function checkSwipe(clientX, clientY) {
    if (phase !== 'air' && phase !== 'bounce') return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.ray.intersectPlane(tablePlane, hitPt)) return;

    trailRing.position.set(hitPt.x, 0.06, hitPt.z);
    trailRing.material.opacity = 0.65;

    const mode = MODES[modeIdx];
    const remaining = 10 - totalPicked;
    const cap = mode.target === 0 ? 10 : Math.min(mode.target, remaining + pickedThisToss);

    const ax = lastHitPt ? lastHitPt.x : hitPt.x;
    const az = lastHitPt ? lastHitPt.z : hitPt.z;

    for (const j of jacks) {
      if (j.picked) continue;
      if (pickedThisToss >= cap) break;
      const d = distToSegment(j.mesh.position.x, j.mesh.position.z, ax, az, hitPt.x, hitPt.z);
      if (d < 1.05) { // generous multi-jack sweep radius!
        j.picked = true;
        pickedThisToss++;
        totalPicked++;
        if (pickedThisToss > bestSweep) bestSweep = pickedThisToss;
        sound.jack();
        updateUI();
      }
    }
    lastHitPt = hitPt.clone();
  }

  function onDown(e) {
    e.preventDefault();
    swiping = true;
    lastHitPt = null;
    if (phase === 'ready') {
      tossBall();
      // Immediately allow sweeping in the same continuous gesture!
      checkSwipe(e.clientX, e.clientY);
    } else {
      checkSwipe(e.clientX, e.clientY);
    }
  }

  function onMove(e) {
    if (!swiping) return;
    e.preventDefault();
    checkSwipe(e.clientX, e.clientY);
  }

  function onUp() {
    swiping = false;
    lastHitPt = null;
    trailRing.material.opacity = 0;
  }

  renderer.domElement.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);

  tossBtn.addEventListener('click', tossBall);
  container.querySelector('#jkReset').addEventListener('click', () => {
    sound.tap();
    scatterJacks();
  });
  speedBtn.addEventListener('click', () => {
    highBounce = !highBounce;
    speedBtn.textContent = highBounce ? '🎈 High Bounce: ON' : '⚡ Classic Bounce';
    sound.tap();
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
    const dt = Math.min(clock.getDelta(), 0.05);
    const g = highBounce ? 4.2 : 7.8;

    if (phase === 'air' || phase === 'bounce') {
      ballVy -= g * dt;
      ballY += ballVy * dt;
      if (ballY <= 0.45) {
        ballY = 0.45;
        if (phase === 'air') {
          // First bounce! Rebound high again so she gets a long, graceful second arc
          phase = 'bounce';
          ballVy = highBounce ? 5.6 : 7.0;
          sound.bounce();
        } else {
          // Catch the ball! Evaluate toss
          phase = 'ready';
          ballVy = 0;
          const mode = MODES[modeIdx];
          if (totalPicked >= 10) {
            sound.win();
            if (mode.target > 0 && modeIdx < MODES.length - 1) {
              const nextMode = MODES[modeIdx + 1];
              showNotice(`🎉 ${mode.label} Complete!`, `Moving up to ${nextMode.label}!`);
              modeIdx++;
              renderModes();
            } else {
              showNotice('🌟 All 10 Jacks Cleared!', `Best single-toss sweep: ${bestSweep} jacks! Tap Re-Scatter to play again.`);
            }
            setTimeout(() => { if (!destroyed) scatterJacks(); }, 2100);
          } else if (mode.target > 0 && pickedThisToss < Math.min(mode.target, 10 - (totalPicked - pickedThisToss))) {
            showNotice(`Scooped ${pickedThisToss} — Nice Try!`, 'Tap Toss Ball High to scoop the remaining jacks.');
          } else if (pickedThisToss > 0) {
            showNotice(`✨ Great Sweep! Grabbed ${pickedThisToss}!`, `${10 - totalPicked} left — tap Toss Ball High for the next scoop.`);
          }
          updateUI();
        }
      }
    }

    ball.position.y = ballY;
    const sScale = Math.max(0.32, 1.0 - (ballY - 0.45) * 0.10);
    ballShadow.scale.setScalar(sScale);

    // Smoothly lift & sparkle scooped jacks
    for (const j of jacks) {
      if (j.picked && j.lift < 1) {
        j.lift = Math.min(1, j.lift + dt * 3.4);
        j.mesh.position.y = 0.3 + j.lift * 3.4;
        j.mesh.rotation.y += dt * 9;
        j.mesh.scale.setScalar(Math.max(0.01, 1 - j.lift));
        if (j.lift >= 1) j.mesh.visible = false;
      }
    }

    renderer.render(scene, camera);
  }

  renderModes();
  scatterJacks();
  animate();

  return () => {
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    renderer.dispose();
  };
}
