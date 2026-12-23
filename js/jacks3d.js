import * as THREE from '../lib/three.module.js';
import { sound } from './sound.js';

const ROUND_NAMES = ['Onesies (Pick 1)', 'Twosies (Pick 2)', 'Threesies (Pick 3)', 'Foursies (Pick 4)', 'Fivesies (Pick 5)'];

export function mountJacks3D(container) {
  let round = 1; // 1..5
  let slowMo = true;
  let phase = 'ready'; // ready | air | bounce | round_won
  let ballY = 0.45;
  let ballVy = 0;
  let pickedThisToss = 0;
  let totalPicked = 0;
  let rafId = null;
  let destroyed = false;

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">3D Jacks</h2>
        <button id="jkSpeed" class="big-btn secondary" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">🐢 Slow Ball: ON</button>
      </div>
      <p class="game-tip">Tap <strong>Toss Ball</strong>, then <strong>swipe across the golden jacks</strong> while the red ball bounces!</p>

      <div id="jkStatus" class="status-bar"></div>
      <div id="jkMsg" class="win-banner hidden">
        <h3 id="jkMsgTitle"></h3>
        <p id="jkMsgSub"></p>
      </div>

      <div id="jkCanvasWrap" class="canvas-3d-wrap"></div>

      <div class="btn-row">
        <button id="jkToss" class="big-btn gold" style="font-size:20px;">🔴 Toss Ball!</button>
        <button id="jkReset" class="big-btn secondary">New Round</button>
      </div>
    </div>
  `;

  const wrap = container.querySelector('#jkCanvasWrap');
  const statusEl = container.querySelector('#jkStatus');
  const msgEl = container.querySelector('#jkMsg');
  const msgTitleEl = container.querySelector('#jkMsgTitle');
  const msgSubEl = container.querySelector('#jkMsgSub');
  const tossBtn = container.querySelector('#jkToss');
  const speedBtn = container.querySelector('#jkSpeed');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, wrap.clientWidth / wrap.clientHeight, 0.1, 60);
  camera.position.set(0, 6.2, 6.4);
  camera.lookAt(0, 0.4, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(wrap.clientWidth, wrap.clientHeight);
  wrap.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.88));
  const sun = new THREE.DirectionalLight(0xfff5dc, 0.85);
  sun.position.set(4, 9, 5);
  scene.add(sun);

  // Warm sunlit oak parlor tabletop
  const tableGeo = new THREE.CylinderGeometry(4.4, 4.5, 0.3, 48);
  const tableMat = new THREE.MeshStandardMaterial({ color: 0xdcb889, roughness: 0.65, metalness: 0.05 });
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.position.y = -0.15;
  scene.add(table);

  // Decorative wooden rim
  const rimGeo = new THREE.TorusGeometry(4.35, 0.14, 14, 48);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.5 });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.02;
  scene.add(rim);

  // Soft shadow under the bouncing red ball
  const shadowGeo = new THREE.CircleGeometry(0.45, 24);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x3b2614, transparent: true, opacity: 0.35 });
  const ballShadow = new THREE.Mesh(shadowGeo, shadowMat);
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.set(0, 0.02, -1.6);
  scene.add(ballShadow);

  // Bouncy bright red rubber ball
  const ballGeo = new THREE.SphereGeometry(0.42, 28, 24);
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.08 });
  const ball = new THREE.Mesh(ballGeo, ballMat);
  ball.position.set(0, 0.45, -1.6);
  scene.add(ball);

  // Build 3D 6-prong golden metal jack factory
  const jackMat = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.25, metalness: 0.72 });
  const jackHighlightMat = new THREE.MeshStandardMaterial({ color: 0xffe58f, emissive: 0x885500, roughness: 0.2, metalness: 0.8 });

  function createJackMesh() {
    const g = new THREE.Group();
    const cylGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.68, 10);
    const tipGeo = new THREE.SphereGeometry(0.095, 10, 10);

    const a1 = new THREE.Mesh(cylGeo, jackMat);
    const a2 = new THREE.Mesh(cylGeo, jackMat);
    a2.rotation.z = Math.PI / 2;
    const a3 = new THREE.Mesh(cylGeo, jackMat);
    a3.rotation.x = Math.PI / 2;
    g.add(a1, a2, a3);

    [[0, 0.34, 0], [0, -0.34, 0], [0.34, 0, 0], [-0.34, 0, 0], [0, 0, 0.34], [0, 0, -0.34]].forEach(([x, y, z]) => {
      const tip = new THREE.Mesh(tipGeo, jackHighlightMat);
      tip.position.set(x, y, z);
      g.add(tip);
    });
    return g;
  }

  let jacks = [];

  function scatterJacks() {
    jacks.forEach((j) => scene.remove(j.mesh));
    jacks = [];
    const total = 10;
    for (let i = 0; i < total; i++) {
      let x = 0, z = 0, ok = false;
      for (let tries = 0; tries < 40 && !ok; tries++) {
        const angle = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        const rad = 1.05 + Math.random() * 1.75;
        x = Math.cos(angle) * rad;
        z = Math.sin(angle) * rad + 0.55;
        if (Math.hypot(x, z + 1.6) < 0.95) continue; // keep clear of ball spot
        ok = jacks.every((other) => Math.hypot(other.mesh.position.x - x, other.mesh.position.z - z) > 0.82);
      }
      const mesh = createJackMesh();
      mesh.position.set(x, 0.28, z);
      mesh.rotation.set(Math.random() * 0.6, Math.random() * Math.PI, Math.random() * 0.6);
      scene.add(mesh);
      jacks.push({ id: i, mesh, picked: false, lift: 0 });
    }
    totalPicked = 0;
    pickedThisToss = 0;
    phase = 'ready';
    ballY = 0.45;
    ballVy = 0;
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
    const label = ROUND_NAMES[Math.min(round - 1, ROUND_NAMES.length - 1)];
    statusEl.innerHTML = `<span>Round ${round}: ${label}</span><span>Picked: ${totalPicked} / 10</span>`;
    tossBtn.textContent = phase === 'ready' ? '🔴 Toss Ball!' : '✨ Swipe the Jacks!';
  }

  function tossBall() {
    if (phase !== 'ready') return;
    hideNotice();
    pickedThisToss = 0;
    phase = 'air';
    ballY = 0.45;
    ballVy = slowMo ? 4.3 : 5.7;
    sound.bounce();
    updateUI();
  }

  // Swipe / tap raycasting onto table plane to scoop jacks generously
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);
  const hitPt = new THREE.Vector3();
  let swiping = false;

  function checkSwipe(clientX, clientY) {
    if (phase !== 'air' && phase !== 'bounce') return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.ray.intersectPlane(tablePlane, hitPt)) return;

    const neededNow = Math.min(round, 10 - totalPicked);
    if (pickedThisToss >= neededNow) return;

    for (const j of jacks) {
      if (j.picked) continue;
      const dist = Math.hypot(j.mesh.position.x - hitPt.x, j.mesh.position.z - hitPt.z);
      if (dist < 0.88) { // generous senior-friendly scoop radius!
        j.picked = true;
        pickedThisToss++;
        totalPicked++;
        sound.jack();
        updateUI();
        if (pickedThisToss >= neededNow) break;
      }
    }
  }

  function onDown(e) {
    swiping = true;
    if (phase === 'ready') {
      tossBall();
    } else {
      checkSwipe(e.clientX, e.clientY);
    }
  }
  function onMove(e) {
    if (swiping) checkSwipe(e.clientX, e.clientY);
  }
  function onUp() { swiping = false; }

  renderer.domElement.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  tossBtn.addEventListener('click', tossBall);
  container.querySelector('#jkReset').addEventListener('click', () => {
    sound.tap();
    hideNotice();
    scatterJacks();
  });
  speedBtn.addEventListener('click', () => {
    slowMo = !slowMo;
    speedBtn.textContent = slowMo ? '🐢 Slow Ball: ON' : '⚡ Classic Speed';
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
    const g = slowMo ? 4.4 : 8.5;

    if (phase === 'air' || phase === 'bounce') {
      ballVy -= g * dt;
      ballY += ballVy * dt;

      if (ballY <= 0.42) {
        ballY = 0.42;
        if (phase === 'air') {
          phase = 'bounce';
          ballVy = slowMo ? 3.5 : 4.7;
          sound.bounce();
        } else {
          // Ball landed cleanly after bounce — evaluate toss!
          phase = 'ready';
          ballVy = 0;
          if (totalPicked >= 10) {
            sound.win();
            const finished = round;
            round = round >= 5 ? 1 : round + 1;
            showNotice(`Round ${finished} Complete!`, `Wonderful scoop! Ready for ${ROUND_NAMES[round - 1]}!`);
            setTimeout(() => { if (!destroyed) scatterJacks(); }, 1800);
          } else if (pickedThisToss > 0) {
            sound.match();
            showNotice(`Nice Catch! (+${pickedThisToss})`, `Tap Toss Ball again to scoop the remaining ${10 - totalPicked} jacks.`);
          } else {
            showNotice('Try Swiping Earlier!', 'Tap Toss Ball, then drag your finger right across the golden jacks.');
          }
          updateUI();
        }
      }
    }

    ball.position.y = ballY;
    const sc = Math.max(0.45, 1 - (ballY - 0.42) * 0.14);
    ballShadow.scale.set(sc, sc, 1);

    // Animate picked jacks lifting up smoothly
    jacks.forEach((j) => {
      if (j.picked && j.mesh.visible) {
        j.lift += dt * 4.5;
        j.mesh.position.y = 0.28 + j.lift * 1.4;
        j.mesh.rotation.y += dt * 8;
        j.mesh.scale.setScalar(Math.max(0.01, 1 - j.lift * 0.9));
        if (j.lift >= 1.1) j.mesh.visible = false;
      }
    });

    renderer.render(scene, camera);
  }

  scatterJacks();
  animate();

  return () => {
    destroyed = true;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  };
}
