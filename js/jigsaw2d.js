import { sound, PAINTINGS } from './sound.js';
import { saveGameState, loadGameState, deleteGameState } from './storage.js';

// Real tabletop puzzle sizes all the way up to 500 pieces!
const SIZES = [
  { label: '24 pcs',  cols: 6,  rows: 4 },
  { label: '48 pcs',  cols: 8,  rows: 6 },
  { label: '100 pcs', cols: 10, rows: 10 },
  { label: '200 pcs', cols: 20, rows: 10 },
  { label: '300 pcs', cols: 20, rows: 15 },
  { label: '500 pcs', cols: 25, rows: 20 }
];

const SHAPES = [
  { id: 'classic', label: '🧩 Classic Jigsaw' },
  { id: 'odd',     label: '✨ Whimsical Odd' },
  { id: 'diamond', label: '💎 Chevron Cut' },
  { id: 'square',  label: '⬜ Square Tiles' }
];

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Trace one edge from (x0,y0) to (x1,y1) with tab sign (-1, 0, +1) and chosen cut style
function traceEdge(ctx, x0, y0, x1, y1, sign, style, variant) {
  if (sign === 0 || style === 'square') {
    ctx.lineTo(x1, y1);
    return;
  }
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  // Normal pointing outward/left of direction
  const nx = -uy * sign, ny = ux * sign;
  const pt = (t, n) => [x0 + dx * t + nx * len * n, y0 + dy * t + ny * len * n];

  if (style === 'classic') {
    // Authentic Ravensburger-style curved interlocking tab
    const off = (variant - 0.5) * 0.06;
    const neck = 0.09;
    const head = 0.24;
    const p1 = pt(0.36 + off, 0.0);
    const c1 = pt(0.41 + off, -0.05);
    const c2 = pt(0.32 + off, head * 0.85);
    const p2 = pt(0.50 + off, head);
    const c3 = pt(0.68 + off, head * 0.85);
    const c4 = pt(0.59 + off, -0.05);
    const p3 = pt(0.64 + off, 0.0);
    ctx.lineTo(p1[0], p1[1]);
    ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p2[0], p2[1]);
    ctx.bezierCurveTo(c3[0], c3[1], c4[0], c4[1], p3[0], p3[1]);
    ctx.lineTo(x1, y1);
  } else if (style === 'odd') {
    // Whimsical irregular odd-cut: curved S-wave + offset tulip/leaf or double-lobe tab
    const wave = (variant - 0.5) * 0.14;
    const mid = 0.44 + (variant - 0.5) * 0.16;
    if (variant > 0.5) {
      // Tulipped / heart-like eccentric tab
      const a = pt(mid - 0.16, wave * 0.4);
      const b = pt(mid - 0.06, 0.25);
      const c = pt(mid + 0.02, 0.17);
      const d = pt(mid + 0.10, 0.26);
      const e = pt(mid + 0.18, -wave * 0.35);
      ctx.quadraticCurveTo(...pt(0.18, wave * 0.6), a[0], a[1]);
      ctx.quadraticCurveTo(...pt(mid - 0.18, 0.22), b[0], b[1]);
      ctx.quadraticCurveTo(c[0], c[1], d[0], d[1]);
      ctx.quadraticCurveTo(...pt(mid + 0.20, 0.20), e[0], e[1]);
      ctx.quadraticCurveTo(...pt(0.84, -wave * 0.5), x1, y1);
    } else {
      // Sweeping S-curve with pointed star-petal interlock
      const p1 = pt(0.28, -0.06);
      const p2 = pt(0.45, 0.24);
      const p3 = pt(0.55, 0.24);
      const p4 = pt(0.72, -0.06);
      ctx.quadraticCurveTo(...pt(0.14, 0.07), p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.quadraticCurveTo(...pt(0.50, 0.31), p3[0], p3[1]);
      ctx.lineTo(p4[0], p4[1]);
      ctx.quadraticCurveTo(...pt(0.86, 0.07), x1, y1);
    }
  } else if (style === 'diamond') {
    // Stained-glass chevron / hexagonal interlocking tongue
    const p1 = pt(0.34, 0.0);
    const p2 = pt(0.42, 0.21);
    const p3 = pt(0.58, 0.21);
    const p4 = pt(0.66, 0.0);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]);
    ctx.lineTo(p4[0], p4[1]);
    ctx.lineTo(x1, y1);
  }
}

function buildPiecePath(ctx, x, y, w, h, edges, style) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  // Top: left -> right
  traceEdge(ctx, x, y, x + w, y, edges.top.s, style, edges.top.v);
  // Right: top -> bottom
  traceEdge(ctx, x + w, y, x + w, y + h, edges.right.s, style, edges.right.v);
  // Bottom: right -> left
  traceEdge(ctx, x + w, y + h, x, y + h, edges.bottom.s, style, edges.bottom.v);
  // Left: bottom -> top
  traceEdge(ctx, x, y + h, x, y, edges.left.s, style, edges.left.v);
  ctx.closePath();
}

export function mountJigsaw2D(container, { openPeek }) {
  let paintingIdx = 0;
  let sizeIdx = 0; // default 24 pcs; she can expand up to 500 pcs anytime!
  let shapeId = 'classic';
  let showGhost = true;
  let edgesOnly = false;
  let imgObj = null;
  let pieces = [];
  let selectedId = null;
  let hintId = null;
  let trayPage = 0;
  const TRAY_PER_PAGE = 12;

  // Pan & Zoom state for the tabletop canvas (up to 6x magnification for 500-piece low-vision play!)
  let zoom = 1;
  let panX = 0;
  let panY = 0;

  const BOARD_PX = 1000; // crisp internal resolution

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">Jigsaw Puzzles</h2>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
          <button id="jgToggleOpts" class="big-btn secondary" style="flex:0 0 auto;min-height:42px;padding:6px 12px;">🖼️ Choose Picture</button>
          <button id="jgPeek" class="big-btn gold" style="flex:0 0 auto;min-height:42px;padding:6px 14px;">👁️ Peek</button>
        </div>
      </div>

      <div id="jgOptionsDrawer" class="puzzle-options-drawer collapsed">
        <p class="game-tip" style="margin-bottom:8px;"><strong>Choose piece count &amp; cut style, then tap any picture to start playing right away:</strong></p>
        <div id="jgSizes" class="chip-row"></div>
        <div id="jgShapes" class="chip-row"></div>
        <div id="jgPaintings" class="thumb-strip"></div>
      </div>

      <div id="jgPlayArea">
      <div id="jgStatus" class="status-bar"></div>
      <div id="jgWin" class="win-banner hidden">
        <h3>🎉 Masterpiece Complete!</h3>
        <p>Every piece locked right into place. Pick another painting or try a larger piece count!</p>
      </div>

      <div class="btn-row" style="margin-bottom:8px;">
        <button id="jgZoomIn" class="big-btn secondary" style="min-height:44px;">🔍+ Zoom In</button>
        <button id="jgZoomOut" class="big-btn secondary" style="min-height:44px;">🔍− Out</button>
        <button id="jgFit" class="big-btn secondary" style="min-height:44px;">⟲ Fit Board</button>
        <button id="jgEdges" class="big-btn secondary" style="min-height:44px;">🔲 Edges Only</button>
      </div>

      <div id="jgStage" class="jigsaw-stage">
        <canvas id="jgCanvas" width="${BOARD_PX}" height="${BOARD_PX}"></canvas>
      </div>

      <div class="tray-header">
        <strong id="jgTrayLabel">Piece Tray</strong>
        <div class="tray-pager">
          <button id="jgPrevPage" class="chip">◀ Prev</button>
          <span id="jgPageInfo" style="font-weight:700;padding:0 6px;">1/1</span>
          <button id="jgNextPage" class="chip">Next ▶</button>
        </div>
      </div>
      <div id="jgTray" class="piece-tray"></div>

      <div class="btn-row" style="margin-top:10px;">
        <button id="jgHint" class="big-btn primary">💡 Smart Hint</button>
        <button id="jgGhost" class="big-btn secondary">Guide: ON</button>
        <button id="jgReset" class="big-btn secondary">New Shuffle</button>
      </div>
      </div>
    </div>
  `;

  const paintingsEl = container.querySelector('#jgPaintings');
  const sizesEl = container.querySelector('#jgSizes');
  const shapesEl = container.querySelector('#jgShapes');
  const statusEl = container.querySelector('#jgStatus');
  const winEl = container.querySelector('#jgWin');
  const stageEl = container.querySelector('#jgStage');
  const canvas = container.querySelector('#jgCanvas');
  const ctx = canvas.getContext('2d');
  const trayEl = container.querySelector('#jgTray');
  const trayLabel = container.querySelector('#jgTrayLabel');
  const pageInfo = container.querySelector('#jgPageInfo');
  const ghostBtn = container.querySelector('#jgGhost');
  const edgesBtn = container.querySelector('#jgEdges');
  const optsDrawer = container.querySelector('#jgOptionsDrawer');
  const playArea = container.querySelector('#jgPlayArea');
  const toggleOptsBtn = container.querySelector('#jgToggleOpts');
  let pickerOpen = false;

  function fitStageToViewport() {
    if (!stageEl) return;
    const vw = window.innerWidth || 400;
    const vh = window.innerHeight || 700;
    const side = Math.max(210, Math.min(vw - 44, vh - 230, 440));
    stageEl.style.width = `${side}px`;
    stageEl.style.height = `${side}px`;
  }

  function setPickerOpen(open) {
    pickerOpen = !!open;
    optsDrawer.classList.toggle('collapsed', !pickerOpen);
    if (playArea) playArea.classList.toggle('hidden', pickerOpen);
    toggleOptsBtn.textContent = pickerOpen ? '▶ Back to Puzzle' : '🖼️ Choose Picture';
    if (!pickerOpen) {
      fitStageToViewport();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  toggleOptsBtn.addEventListener('click', () => {
    sound.tap();
    setPickerOpen(!pickerOpen);
  });
  window.addEventListener('resize', fitStageToViewport);
  fitStageToViewport();

  function saveKey() {
    const p = PAINTINGS[paintingIdx];
    const sz = SIZES[sizeIdx];
    return `sp_jigsaw_v2_${p.id}_${sz.cols}x${sz.rows}_${shapeId}`;
  }

  let alive = true;
  let buildSeq = 0;

  function saveConfig() {
    saveGameState('jigsaw_config', { paintingIdx, sizeIdx, shapeId, showGhost, edgesOnly });
  }

  function saveProgress() {
    const placedIds = pieces.filter((p) => p.placed).map((p) => p.id);
    saveGameState(saveKey(), { placedIds, trayPage });
    saveConfig();
  }

  async function loadProgress() {
    const rec = await loadGameState(saveKey());
    if (rec && Array.isArray(rec.placedIds)) {
      return { placedSet: new Set(rec.placedIds), savedPage: rec.trayPage || 0 };
    }
    if (Array.isArray(rec)) {
      return { placedSet: new Set(rec), savedPage: 0 };
    }
    // Migrate legacy localStorage save if present
    try {
      const raw = localStorage.getItem(saveKey());
      if (raw) {
        const ids = JSON.parse(raw);
        if (Array.isArray(ids)) {
          saveGameState(saveKey(), { placedIds: ids, trayPage: 0 });
          return { placedSet: new Set(ids), savedPage: 0 };
        }
      }
    } catch {}
    return { placedSet: new Set(), savedPage: 0 };
  }

  function renderPickers() {
    paintingsEl.innerHTML = '';
    PAINTINGS.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = 'thumb-btn' + (idx === paintingIdx ? ' active' : '');
      btn.innerHTML = `<img src="${p.src}" alt="${p.title}" loading="lazy" style="width:100%;aspect-ratio:1/1;object-fit:contain;display:block;border-radius:10px;background:#f4ece0;"><span>${p.name}</span>`;
      btn.addEventListener('click', () => {
        sound.tap();
        paintingIdx = idx;
        renderPickers();
        loadImageAndBuild();
        setPickerOpen(false);
      });
      paintingsEl.appendChild(btn);
    });

    sizesEl.innerHTML = '';
    SIZES.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.className = 'chip' + (idx === sizeIdx ? ' active' : '');
      btn.textContent = s.label;
      btn.addEventListener('click', () => {
        sound.tap();
        sizeIdx = idx;
        renderPickers();
        buildPuzzle();
      });
      sizesEl.appendChild(btn);
    });

    shapesEl.innerHTML = '';
    SHAPES.forEach((sh) => {
      const btn = document.createElement('button');
      btn.className = 'chip' + (sh.id === shapeId ? ' active' : '');
      btn.textContent = sh.label;
      btn.addEventListener('click', () => {
        sound.tap();
        shapeId = sh.id;
        renderPickers();
        buildPuzzle();
      });
      shapesEl.appendChild(btn);
    });
  }

  async function buildPuzzle(forceReset = false) {
    const seq = ++buildSeq;
    const { cols, rows } = SIZES[sizeIdx];
    const rand = seededRand(cols * 997 + rows * 313 + paintingIdx * 71 + shapeId.length * 19);
    saveConfig();
    let saved = new Set();
    let savedPage = 0;
    if (forceReset) {
      await deleteGameState(saveKey());
      try { localStorage.removeItem(saveKey()); } catch {}
    } else {
      const loaded = await loadProgress();
      if (!alive || seq !== buildSeq) return;
      saved = loaded.placedSet;
      savedPage = loaded.savedPage;
    }

    // Build shared interlocking edge grids so neighboring pieces fit together with 100% precision!
    const hEdges = Array.from({ length: rows + 1 }, (_, r) =>
      Array.from({ length: cols }, () => ({
        s: (r === 0 || r === rows) ? 0 : (rand() < 0.5 ? 1 : -1),
        v: rand()
      }))
    );
    const vEdges = Array.from({ length: rows }, () =>
      Array.from({ length: cols + 1 }, (_, c) => ({
        s: (c === 0 || c === cols) ? 0 : (rand() < 0.5 ? 1 : -1),
        v: rand()
      }))
    );

    pieces = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const id = r * cols + c;
        const isEdge = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        pieces.push({
          id, r, c, isEdge,
          placed: saved.has(id),
          edges: {
            top:    { s: hEdges[r][c].s,       v: hEdges[r][c].v },
            right:  { s: vEdges[r][c + 1].s,   v: vEdges[r][c + 1].v },
            bottom: { s: -hEdges[r + 1][c].s,  v: 1 - hEdges[r + 1][c].v },
            left:   { s: -vEdges[r][c].s,      v: 1 - vEdges[r][c].v }
          }
        });
      }
    }

    // Deterministic shuffle order for unplaced tray pieces
    const orderRand = seededRand(Date.now() & 0xffff);
    pieces.forEach((p) => { p.trayOrder = orderRand(); });

    selectedId = null;
    hintId = null;
    trayPage = savedPage;
    zoom = 1;
    panX = 0;
    panY = 0;
    winEl.classList.add('hidden');
    updateBoard();
    renderTray();
  }

  function loadImageAndBuild() {
    const p = PAINTINGS[paintingIdx];
    const im = new Image();
    im.onload = () => {
      imgObj = im;
      buildPuzzle();
    };
    im.src = p.src;
  }

  function syncCanvasTouchAction() {
    const mode = zoom > 1.02 ? 'none' : 'pan-y';
    if (stageEl) stageEl.style.touchAction = mode;
    if (canvas) canvas.style.touchAction = mode;
  }

  function clampPan() {
    syncCanvasTouchAction();
    const maxPan = (zoom - 1) * BOARD_PX * 0.52;
    panX = Math.max(-maxPan, Math.min(maxPan, panX));
    panY = Math.max(-maxPan, Math.min(maxPan, panY));
  }

  function updateBoard() {
    if (!imgObj) return;
    const { cols, rows } = SIZES[sizeIdx];
    const cellW = BOARD_PX / cols;
    const cellH = BOARD_PX / rows;

    ctx.save();
    ctx.clearRect(0, 0, BOARD_PX, BOARD_PX);
    ctx.fillStyle = '#efe5d2';
    ctx.fillRect(0, 0, BOARD_PX, BOARD_PX);

    // Apply zoom & pan around center
    ctx.translate(BOARD_PX / 2 + panX, BOARD_PX / 2 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-BOARD_PX / 2, -BOARD_PX / 2);

    // Soft ghost picture guide
    if (showGhost) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.drawImage(imgObj, 0, 0, BOARD_PX, BOARD_PX);
      ctx.restore();
    }

    // Draw subtle interlocking cut outlines for empty slots
    ctx.strokeStyle = 'rgba(72, 54, 34, 0.28)';
    ctx.lineWidth = Math.max(0.8, 1.8 / zoom);
    for (const p of pieces) {
      if (p.placed) continue;
      buildPiecePath(ctx, p.c * cellW, p.r * cellH, cellW, cellH, p.edges, shapeId);
      ctx.stroke();
    }

    // Draw all placed interlocking pieces crisp and seamless!
    for (const p of pieces) {
      if (!p.placed) continue;
      ctx.save();
      buildPiecePath(ctx, p.c * cellW, p.r * cellH, cellW, cellH, p.edges, shapeId);
      ctx.clip();
      ctx.drawImage(imgObj, 0, 0, BOARD_PX, BOARD_PX);
      ctx.restore();
      ctx.save();
      buildPiecePath(ctx, p.c * cellW, p.r * cellH, cellW, cellH, p.edges, shapeId);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = Math.max(0.5, 1.1 / zoom);
      ctx.stroke();
      ctx.restore();
    }

    // Highlight hinted slot in bright warm gold!
    if (hintId !== null) {
      const hp = pieces[hintId];
      if (hp && !hp.placed) {
        ctx.save();
        buildPiecePath(ctx, hp.c * cellW, hp.r * cellH, cellW, cellH, hp.edges, shapeId);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.42)';
        ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = Math.max(2.5, 5 / zoom);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();

    const placedCount = pieces.filter((p) => p.placed).length;
    const total = pieces.length;
    statusEl.innerHTML = `<span>${PAINTINGS[paintingIdx].title} • ${zoom.toFixed(1)}× Zoom</span><span>${placedCount} / ${total} placed</span>`;
    if (placedCount === total && total > 0) {
      winEl.classList.remove('hidden');
    }
  }

  function drawSinglePieceThumbnail(thumbCanvas, p) {
    if (!imgObj) return;
    const { cols, rows } = SIZES[sizeIdx];
    const tctx = thumbCanvas.getContext('2d');
    const S = thumbCanvas.width;
    tctx.clearRect(0, 0, S, S);

    const pad = S * 0.22;
    const w = S - pad * 2;
    const h = w * (rows / cols) > (S - pad * 2) ? (S - pad * 2) : w * (cols / rows);
    const pw = Math.min(S - pad * 2, (S - pad * 2) * (rows >= cols ? 1 : cols / rows));
    const ph = pw * (cols / rows); // keep aspect ratio matching board cell!
    const drawW = S * 0.56;
    const drawH = drawW * (cols / rows);
    const cellAspect = (BOARD_PX / cols) / (BOARD_PX / rows);
    let bw = S * 0.56, bh = bw / cellAspect;
    if (bh > S * 0.58) { bh = S * 0.58; bw = bh * cellAspect; }
    const ox = (S - bw) / 2;
    const oy = (S - bh) / 2;

    tctx.save();
    tctx.shadowColor = 'rgba(0,0,0,0.22)';
    tctx.shadowBlur = 5;
    tctx.shadowOffsetY = 2;
    buildPiecePath(tctx, ox, oy, bw, bh, p.edges, shapeId);
    tctx.fillStyle = '#d9ccb8';
    tctx.fill();
    tctx.restore();

    tctx.save();
    buildPiecePath(tctx, ox, oy, bw, bh, p.edges, shapeId);
    tctx.clip();
    // Map full painting so (p.c, p.r) lands cleanly inside (ox, oy, bw, bh)
    const fullW = bw * cols;
    const fullH = bh * rows;
    tctx.drawImage(imgObj, ox - p.c * bw, oy - p.r * bh, fullW, fullH);
    tctx.restore();

    tctx.save();
    buildPiecePath(tctx, ox, oy, bw, bh, p.edges, shapeId);
    tctx.strokeStyle = (p.id === selectedId) ? '#c97b2b' : '#4a3d2d';
    tctx.lineWidth = (p.id === selectedId) ? 3.5 : 1.8;
    tctx.stroke();
    tctx.restore();
  }

  function getTrayList() {
    let list = pieces.filter((p) => !p.placed);
    if (edgesOnly) list = list.filter((p) => p.isEdge);
    list.sort((a, b) => a.trayOrder - b.trayOrder);
    return list;
  }

  function renderTray() {
    const list = getTrayList();
    const totalPages = Math.max(1, Math.ceil(list.length / TRAY_PER_PAGE));
    if (trayPage >= totalPages) trayPage = totalPages - 1;
    if (trayPage < 0) trayPage = 0;

    trayLabel.textContent = edgesOnly
      ? `Edge Pieces (${list.length} left)`
      : `Piece Tray (${list.length} left)`;
    pageInfo.textContent = `${trayPage + 1} / ${totalPages}`;

    trayEl.innerHTML = '';
    const slice = list.slice(trayPage * TRAY_PER_PAGE, (trayPage + 1) * TRAY_PER_PAGE);
    if (slice.length === 0) {
      trayEl.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:14px;color:#4b5550;">${edgesOnly ? 'All edge pieces placed! Turn off Edges Only to place the interior.' : 'All pieces placed!'}</div>`;
      return;
    }

    slice.forEach((p) => {
      const btn = document.createElement('button');
      btn.className = 'tray-piece' + (p.id === selectedId ? ' selected' : '') + (p.id === hintId ? ' hinted' : '');
      const cv = document.createElement('canvas');
      cv.width = 110;
      cv.height = 110;
      btn.appendChild(cv);
      drawSinglePieceThumbnail(cv, p);
      btn.addEventListener('click', () => {
        sound.tap();
        selectedId = (selectedId === p.id) ? null : p.id;
        renderTray();
      });
      trayEl.appendChild(btn);
    });
  }

  // Board pointer interaction: 1-finger drag to pan when zoomed, tap to place selected piece, 2-finger pinch to zoom!
  let pointers = new Map();
  let dragStart = null;
  let moved = false;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;

  function clientToBoard(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const cx = ((clientX - rect.left) / rect.width) * BOARD_PX;
    const cy = ((clientY - rect.top) / rect.height) * BOARD_PX;
    const bx = (cx - BOARD_PX / 2 - panX) / zoom + BOARD_PX / 2;
    const by = (cy - BOARD_PX / 2 - panY) / zoom + BOARD_PX / 2;
    return [bx, by];
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      dragStart = { x: e.clientX, y: e.clientY, panX, panY };
      moved = false;
    } else if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartZoom = zoom;
      moved = true;
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinchStartDist > 10) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      zoom = Math.max(1, Math.min(6, pinchStartZoom * (d / pinchStartDist)));
      clampPan();
      updateBoard();
    } else if (pointers.size === 1 && dragStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      if (moved && zoom > 1) {
        const rect = canvas.getBoundingClientRect();
        panX = dragStart.panX + (dx / rect.width) * BOARD_PX;
        panY = dragStart.panY + (dy / rect.height) * BOARD_PX;
        clampPan();
        updateBoard();
      }
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    pointers.delete(e.pointerId);
    if (!moved && selectedId !== null && pointers.size === 0) {
      const [bx, by] = clientToBoard(e.clientX, e.clientY);
      const { cols, rows } = SIZES[sizeIdx];
      const cellW = BOARD_PX / cols;
      const cellH = BOARD_PX / rows;
      const target = pieces[selectedId];
      if (target && !target.placed) {
        const tx = (target.c + 0.5) * cellW;
        const ty = (target.r + 0.5) * cellH;
        // Generous magnetic snap tolerance (scales with cell size and zoom)
        const tol = Math.max(cellW, cellH) * 0.95;
        if (Math.hypot(bx - tx, by - ty) <= tol) {
          target.placed = true;
          selectedId = null;
          hintId = null;
          saveProgress();
          const done = pieces.every((p) => p.placed);
          done ? sound.win() : sound.match();
          updateBoard();
          renderTray();
        } else {
          sound.tap();
        }
      }
    }
    if (pointers.size === 0) dragStart = null;
  });

  canvas.addEventListener('pointercancel', (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) dragStart = null;
  });

  // Zoom, Edges, Pager, Hint, Ghost, Reset, Peek controls
  container.querySelector('#jgZoomIn').addEventListener('click', () => {
    sound.tap();
    zoom = Math.min(6, +(zoom * 1.45).toFixed(2));
    clampPan();
    updateBoard();
  });
  container.querySelector('#jgZoomOut').addEventListener('click', () => {
    sound.tap();
    zoom = Math.max(1, +(zoom / 1.45).toFixed(2));
    if (zoom <= 1.05) { zoom = 1; panX = 0; panY = 0; }
    clampPan();
    updateBoard();
  });
  container.querySelector('#jgFit').addEventListener('click', () => {
    sound.tap();
    zoom = 1; panX = 0; panY = 0;
    updateBoard();
  });
  edgesBtn.addEventListener('click', () => {
    sound.tap();
    edgesOnly = !edgesOnly;
    edgesBtn.classList.toggle('primary', edgesOnly);
    edgesBtn.classList.toggle('secondary', !edgesOnly);
    trayPage = 0;
    renderTray();
  });

  container.querySelector('#jgPrevPage').addEventListener('click', () => {
    sound.tap();
    trayPage--;
    renderTray();
  });
  container.querySelector('#jgNextPage').addEventListener('click', () => {
    sound.tap();
    trayPage++;
    renderTray();
  });

  container.querySelector('#jgHint').addEventListener('click', () => {
    const list = getTrayList();
    if (list.length === 0) return;
    const pick = (selectedId !== null && !pieces[selectedId].placed) ? pieces[selectedId] : list[0];
    selectedId = pick.id;
    hintId = pick.id;
    const idxInTray = list.findIndex((p) => p.id === pick.id);
    if (idxInTray >= 0) trayPage = Math.floor(idxInTray / TRAY_PER_PAGE);

    // Smoothly zoom & center right onto the hinted spot so she can see it clearly!
    const { cols, rows } = SIZES[sizeIdx];
    const cellW = BOARD_PX / cols;
    const cellH = BOARD_PX / rows;
    const targetZoom = cols >= 15 ? 3.2 : (cols >= 10 ? 2.2 : 1.4);
    zoom = Math.max(zoom, targetZoom);
    const tx = (pick.c + 0.5) * cellW;
    const ty = (pick.r + 0.5) * cellH;
    panX = (BOARD_PX / 2 - tx) * zoom;
    panY = (BOARD_PX / 2 - ty) * zoom;
    clampPan();
    sound.match();
    updateBoard();
    renderTray();
  });

  ghostBtn.addEventListener('click', () => {
    showGhost = !showGhost;
    ghostBtn.textContent = showGhost ? 'Guide: ON' : 'Guide: OFF';
    sound.tap();
    updateBoard();
  });

  container.querySelector('#jgReset').addEventListener('click', () => {
    sound.tap();
    buildPuzzle(true);
  });

  container.querySelector('#jgPeek').addEventListener('click', () => {
    sound.tap();
    openPeek(PAINTINGS[paintingIdx].src);
  });

  (async () => {
    const cfg = await loadGameState('jigsaw_config');
    if (!alive) return;
    if (cfg) {
      if (typeof cfg.paintingIdx === 'number' && cfg.paintingIdx >= 0 && cfg.paintingIdx < PAINTINGS.length) paintingIdx = cfg.paintingIdx;
      if (typeof cfg.sizeIdx === 'number' && cfg.sizeIdx >= 0 && cfg.sizeIdx < SIZES.length) sizeIdx = cfg.sizeIdx;
      if (typeof cfg.shapeId === 'string' && SHAPES.some((s) => s.id === cfg.shapeId)) shapeId = cfg.shapeId;
      if (typeof cfg.showGhost === 'boolean') { showGhost = cfg.showGhost; ghostBtn.textContent = showGhost ? 'Guide: ON' : 'Guide: OFF'; }
      if (typeof cfg.edgesOnly === 'boolean') { edgesOnly = cfg.edgesOnly; edgesBtn.classList.toggle('active', edgesOnly); }
    }
    renderPickers();
    loadImageAndBuild();
  })();

  return () => { alive = false; window.removeEventListener("resize", fitStageToViewport); };
}
