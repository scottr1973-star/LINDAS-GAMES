import { sound } from './sound.js';
import { saveGameState, loadGameState } from './storage.js';

const SYMBOLS = [
  { id: 'rose',   icon: '🌹', label: 'ROSE',   color: '#be123c' },
  { id: 'sun',    icon: '🌻', label: 'SUN',    color: '#b45309' },
  { id: 'bird',   icon: '🐦', label: 'BIRD',   color: '#0369a1' },
  { id: 'tea',    icon: '🫖', label: 'TEA',    color: '#6d28d9' },
  { id: 'leaf',   icon: '🍀', label: 'LEAF',   color: '#15803d' },
  { id: 'bfly',   icon: '🦋', label: 'BLUE',   color: '#1d4ed8' },
  { id: 'tulip',  icon: '🌷', label: 'TULIP',  color: '#db2777' },
  { id: 'shell',  icon: '🐚', label: 'SHELL',  color: '#0f766e' },
  { id: 'star',   icon: '⭐', label: 'STAR',   color: '#ca8a04' },
  { id: 'berry',  icon: '🍓', label: 'BERRY',  color: '#dc2626' },
  { id: 'moon',   icon: '🌙', label: 'MOON',   color: '#4338ca' },
  { id: 'bloss',  icon: '🌸', label: 'BLOOM',  color: '#be185d' },
  { id: 'bamboo', icon: '🎋', label: 'BAMBOO', color: '#166534' },
  { id: 'lantern',icon: '🏮', label: 'LANTERN',color: '#b91c1c' }
];

const BOARDS = [
  { id: 'turtle',    label: '🐢 Turtle',    theme: 'theme-emerald' },
  { id: 'bridges',   label: '🌉 Bridges',   theme: 'theme-sapphire' },
  { id: 'diamond',   label: '💎 Diamond',   theme: 'theme-burgundy' },
  { id: 'butterfly', label: '🦋 Butterfly', theme: 'theme-teal' },
  { id: 'fortress',  label: '🏰 Fortress',  theme: 'theme-walnut' }
];

// 5 distinct, visually varied classic Mahjong layouts (every layout has an exact even tile count!)
function buildCoords(boardId) {
  const coords = [];
  if (boardId === 'turtle') {
    // Classic stepped Turtle Pyramid (48 tiles)
    // Layer 0: 5 rows with wing tips (26 tiles)
    for (let c = 1; c <= 6; c++) coords.push({ c, r: 0, z: 0 });
    for (let c = 1; c <= 6; c++) coords.push({ c, r: 1, z: 0 });
    for (let c = 0; c <= 7; c++) coords.push({ c, r: 2, z: 0 }); // wing tips!
    for (let c = 1; c <= 6; c++) coords.push({ c, r: 3, z: 0 });
    // Layer 1: 4x3 = 12 tiles
    for (let r = 0.5; r <= 2.5; r += 1) {
      for (let c = 2; c <= 5; c++) coords.push({ c, r, z: 1 });
    }
    // Layer 2: 4x2 = 8 tiles
    for (let r = 1; r <= 2; r++) {
      for (let c = 2; c <= 5; c++) coords.push({ c, r, z: 2 });
    }
    // Layer 3: 2 crown cap tiles
    coords.push({ c: 3, r: 1.5, z: 3 }, { c: 4, r: 1.5, z: 3 });
  } else if (boardId === 'bridges') {
    // Twin Towers & Garden Bridge (44 tiles)
    // Left tower (cols 0..2, rows 0..3 = 12) + Right tower (cols 5..7, rows 0..3 = 12) + Bridge (cols 3..4, rows 1..2 = 4) = 28
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) coords.push({ c, r, z: 0 });
      for (let c = 5; c < 8; c++) coords.push({ c, r, z: 0 });
    }
    for (let r = 1; r <= 2; r++) {
      coords.push({ c: 3, r, z: 0 }, { c: 4, r, z: 0 });
    }
    // Layer 1: 2x2 on each tower (8) + 2 bridge arches (2) = 10
    for (let r = 1; r <= 2; r++) {
      coords.push({ c: 0.5, r, z: 1 }, { c: 1.5, r, z: 1 });
      coords.push({ c: 5.5, r, z: 1 }, { c: 6.5, r, z: 1 });
    }
    coords.push({ c: 3, r: 1.5, z: 1 }, { c: 4, r: 1.5, z: 1 });
    // Layer 2: 2 twin peaks (4) + 2 center spire (2) = 6
    coords.push({ c: 1, r: 1, z: 2 }, { c: 1, r: 2, z: 2 });
    coords.push({ c: 6, r: 1, z: 2 }, { c: 6, r: 2, z: 2 });
    coords.push({ c: 3, r: 1.5, z: 2 }, { c: 4, r: 1.5, z: 2 });
  } else if (boardId === 'diamond') {
    // Tiered Sunlit Diamond Mandala (40 tiles)
    // Layer 0 diamond (24 tiles)
    const rows0 = [
      [3, 4],
      [2, 3, 4, 5],
      [1, 2, 3, 4, 5, 6],
      [1, 2, 3, 4, 5, 6],
      [2, 3, 4, 5],
      [3, 4]
    ];
    rows0.forEach((cols, r) => cols.forEach((c) => coords.push({ c, r, z: 0 })));
    // Layer 1 inner diamond (12 tiles)
    const rows1 = [
      [3, 4],
      [2, 3, 4, 5],
      [2, 3, 4, 5],
      [3, 4]
    ];
    rows1.forEach((cols, i) => cols.forEach((c) => coords.push({ c, r: i + 1, z: 1 })));
    // Layer 2 crown (4 tiles)
    coords.push({ c: 3, r: 2, z: 2 }, { c: 4, r: 2, z: 2 }, { c: 3, r: 3, z: 2 }, { c: 4, r: 3, z: 2 });
  } else if (boardId === 'butterfly') {
    // Symmetrical Butterfly Wings (48 tiles)
    // Layer 0: two 3x5 wings with notched waist (26) + center body (4) = 30
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 0) continue;
        coords.push({ c, r, z: 0 });
      }
      for (let c = 5; c < 8; c++) {
        if (r === 2 && c === 7) continue;
        coords.push({ c, r, z: 0 });
      }
    }
    coords.push({ c: 3, r: 1, z: 0 }, { c: 4, r: 1, z: 0 }, { c: 3, r: 3, z: 0 }, { c: 4, r: 3, z: 0 });
    // Layer 1: wing spots (16)
    for (const c of [1, 2, 5, 6]) {
      for (const r of [0.5, 1.5, 2.5, 3.5]) coords.push({ c, r, z: 1 });
    }
    // Layer 2: upper wing jewels (2)
    coords.push({ c: 1.5, r: 2, z: 2 }, { c: 5.5, r: 2, z: 2 });
  } else {
    // Royal Courtyard Fortress (52 tiles)
    // Layer 0: outer perimeter 8x5 with open garden courtyard in center (28 tiles)
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 8; c++) {
        if (r >= 1 && r <= 3 && c >= 2 && c <= 5) continue;
        coords.push({ c, r, z: 0 });
      }
    }
    // Layer 1: 4 corner bastions (4 x 4 = 16)
    for (const [bc, br] of [[0, 0], [6, 0], [0, 3], [6, 3]]) {
      coords.push({ c: bc, r: br, z: 1 }, { c: bc + 1, r: br, z: 1 }, { c: bc, r: br + 1, z: 1 }, { c: bc + 1, r: br + 1, z: 1 });
    }
    // Layer 2: 4 corner tower caps (4 x 2 = 8)
    for (const [bc, br] of [[0.5, 0.5], [6.5, 0.5], [0.5, 3.5], [6.5, 3.5]]) {
      coords.push({ c: bc, r: br, z: 2 }, { c: bc, r: br, z: 3 });
    }
  }
  return coords;
}

export function mountMahjong(container) {
  let boardId = 'turtle';
  let tiles = [];
  let selectedId = null;
  let hintIds = [];
  let history = [];
  let alive = true;
  function persistMahjong() {
    if (tiles.length) saveGameState('mahjong_state', { boardId, tiles });
  }

  function deal() {
    const coords = buildCoords(boardId);
    const pairCount = Math.floor(coords.length / 2);
    const deck = [];
    for (let i = 0; i < pairCount; i++) {
      const sym = SYMBOLS[i % SYMBOLS.length];
      deck.push(sym, sym);
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    tiles = coords.slice(0, pairCount * 2).map((pos, idx) => ({
      id: idx,
      c: pos.c,
      r: pos.r,
      z: pos.z,
      sym: deck[idx],
      removed: false
    }));
    selectedId = null;
    hintIds = [];
    history = [];
  }

  function isFree(tile) {
    if (tile.removed) return false;
    const active = tiles.filter((t) => !t.removed && t.id !== tile.id);
    const covered = active.some((t) =>
      t.z === tile.z + 1 && Math.abs(t.c - tile.c) < 0.85 && Math.abs(t.r - tile.r) < 0.85
    );
    if (covered) return false;
    const leftBlocked = active.some((t) =>
      t.z === tile.z && Math.abs(t.r - tile.r) < 0.75 && (tile.c - t.c) > 0.2 && (tile.c - t.c) <= 1.05
    );
    const rightBlocked = active.some((t) =>
      t.z === tile.z && Math.abs(t.r - tile.r) < 0.75 && (t.c - tile.c) > 0.2 && (t.c - tile.c) <= 1.05
    );
    return !(leftBlocked && rightBlocked);
  }

  function findValidPair() {
    const free = tiles.filter((t) => isFree(t));
    for (let i = 0; i < free.length; i++) {
      for (let j = i + 1; j < free.length; j++) {
        if (free[i].sym.id === free[j].sym.id) return [free[i].id, free[j].id];
      }
    }
    return null;
  }

  function shuffleRemaining() {
    const rem = tiles.filter((t) => !t.removed);
    const syms = rem.map((t) => t.sym);
    for (let i = syms.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [syms[i], syms[j]] = [syms[j], syms[i]];
    }
    rem.forEach((t, i) => { t.sym = syms[i]; });
    selectedId = null;
    hintIds = [];
  }

  function render() {
    persistMahjong();
    const remaining = tiles.filter((t) => !t.removed);
    const won = remaining.length === 0;
    const validPair = won ? null : findValidPair();
    const curBoard = BOARDS.find((b) => b.id === boardId) || BOARDS[0];

    const maxC = Math.max(...tiles.map((t) => t.c)) + 1;
    const maxR = Math.max(...tiles.map((t) => t.r)) + 1;
    const boardW = Math.min((container.clientWidth || 380) - 34, 520);
    const tileW = Math.min(58, Math.floor((boardW - 28) / maxC));
    const tileH = Math.floor(tileW * 1.18);
    const boardH = Math.ceil(maxR * tileH + 54);
    const offsetX = Math.floor((boardW - maxC * tileW) / 2);

    container.innerHTML = `
      <div class="game-panel">
        <div class="game-header">
          <h2 class="game-title">Cozy Mahjong</h2>
        </div>
        <p class="game-tip">Choose from 5 classic boards! Tap two matching bright tiles to clear them.</p>

        <div class="chip-row">
          ${BOARDS.map((b) => `
            <button class="chip ${b.id === boardId ? 'active' : ''}" data-board="${b.id}">${b.label}</button>
          `).join('')}
        </div>

        <div class="status-bar">
          <span>${curBoard.label} • Tiles Left: ${remaining.length}</span>
          <span>${validPair ? 'Matches Ready' : won ? 'Cleared!' : 'Tap Shuffle'}</span>
        </div>

        ${won ? `
          <div class="win-banner">
            <h3>Beautifully Cleared!</h3>
            <p>You cleared the ${curBoard.label} board!</p>
            <button id="mjNewWin" class="big-btn gold">Play Again</button>
          </div>
        ` : !validPair ? `
          <div class="win-banner" style="background:#fef3c7;border-color:#d97706;">
            <h3>No More Moves</h3>
            <p>Tap Shuffle Tiles to rearrange the remaining pieces.</p>
            <button id="mjShuffleTop" class="big-btn gold">🔀 Shuffle Tiles</button>
          </div>
        ` : ''}

        <div id="mjBoard" class="mahjong-board ${curBoard.theme}" style="height:${boardH}px;"></div>

        <div class="btn-row">
          <button id="mjHint" class="big-btn gold">💡 Hint</button>
          <button id="mjUndo" class="big-btn secondary" ${history.length === 0 ? 'disabled' : ''}>↩ Undo</button>
          <button id="mjShuffle" class="big-btn secondary">🔀 Shuffle</button>
          <button id="mjNew" class="big-btn secondary">New Deal</button>
        </div>
      </div>
    `;

    const boardEl = container.querySelector('#mjBoard');
    const sorted = [...remaining].sort((a, b) => (a.z - b.z) || (a.r - b.r) || (a.c - b.c));

    sorted.forEach((tile) => {
      const free = isFree(tile);
      const isSel = selectedId === tile.id;
      const isHint = hintIds.includes(tile.id);
      const btn = document.createElement('button');
      btn.className = `mj-tile${free ? '' : ' blocked'}${isSel ? ' selected' : ''}${isHint ? ' hint-glow' : ''}`;
      btn.style.width = `${tileW - 3}px`;
      btn.style.height = `${tileH - 3}px`;
      btn.style.left = `${offsetX + tile.c * tileW - tile.z * 4}px`;
      btn.style.top = `${24 + tile.r * tileH - tile.z * 5}px`;
      btn.style.zIndex = `${tile.z * 20 + Math.round(tile.r * 2) + 2}`;
      btn.innerHTML = `
        <span class="mj-icon" style="font-size:${Math.max(19, Math.floor(tileW * 0.48))}px;">${tile.sym.icon}</span>
        <span class="mj-label" style="color:${tile.sym.color};font-size:${Math.max(8, Math.floor(tileW * 0.17))}px;">${tile.sym.label}</span>
      `;
      btn.addEventListener('click', () => {
        if (!free) {
          sound.gentle();
          return;
        }
        hintIds = [];
        if (selectedId === null) {
          selectedId = tile.id;
          sound.tap();
          render();
        } else if (selectedId === tile.id) {
          selectedId = null;
          sound.tap();
          render();
        } else {
          const prev = tiles.find((t) => t.id === selectedId);
          if (prev && prev.sym.id === tile.sym.id) {
            prev.removed = true;
            tile.removed = true;
            history.push([prev.id, tile.id]);
            selectedId = null;
            if (tiles.every((t) => t.removed)) sound.win();
            else sound.match();
            render();
          } else {
            selectedId = tile.id;
            sound.tap();
            render();
          }
        }
      });
      boardEl.appendChild(btn);
    });

    container.querySelectorAll('[data-board]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.tap();
        boardId = btn.dataset.board;
        deal();
        render();
      });
    });

    container.querySelector('#mjHint').addEventListener('click', () => {
      const pair = findValidPair();
      if (pair) {
        hintIds = pair;
        sound.tap();
        render();
      } else {
        sound.gentle();
      }
    });

    container.querySelector('#mjUndo').addEventListener('click', () => {
      if (history.length === 0) return;
      const [idA, idB] = history.pop();
      const a = tiles.find((t) => t.id === idA);
      const b = tiles.find((t) => t.id === idB);
      if (a) a.removed = false;
      if (b) b.removed = false;
      selectedId = null;
      hintIds = [];
      sound.tap();
      render();
    });

    const doShuffle = () => {
      sound.tap();
      shuffleRemaining();
      render();
    };
    container.querySelector('#mjShuffle').addEventListener('click', doShuffle);
    const topShuf = container.querySelector('#mjShuffleTop');
    if (topShuf) topShuf.addEventListener('click', doShuffle);

    const doNew = () => {
      sound.tap();
      deal();
      render();
    };
    container.querySelector('#mjNew').addEventListener('click', doNew);
    const winNew = container.querySelector('#mjNewWin');
    if (winNew) winNew.addEventListener('click', doNew);
  }

  (async () => {
    const saved = await loadGameState('mahjong_state');
    if (!alive) return;
    if (saved && Array.isArray(saved.tiles) && saved.tiles.length > 0) {
      boardId = saved.boardId || 'turtle';
      tiles = saved.tiles;
      selectedId = null;
      hintIds = [];
      history = [];
      render();
    } else {
      deal();
      render();
    }
  })();
  return () => { alive = false; };
}
