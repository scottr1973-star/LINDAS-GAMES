import { sound } from './sound.js';

const SYMBOLS = [
  { id: 'rose',   icon: '🌹', label: 'ROSE',  color: '#be123c' },
  { id: 'sun',    icon: '🌻', label: 'SUN',   color: '#b45309' },
  { id: 'bird',   icon: '🐦', label: 'BIRD',  color: '#0369a1' },
  { id: 'tea',    icon: '🫖', label: 'TEA',   color: '#6d28d9' },
  { id: 'leaf',   icon: '🍀', label: 'LEAF',  color: '#15803d' },
  { id: 'bfly',   icon: '🦋', label: 'BLUE',  color: '#1d4ed8' },
  { id: 'tulip',  icon: '🌷', label: 'TULIP', color: '#db2777' },
  { id: 'shell',  icon: '🐚', label: 'SHELL', color: '#0f766e' },
  { id: 'star',   icon: '⭐', label: 'STAR',  color: '#ca8a04' },
  { id: 'berry',  icon: '🍓', label: 'BERRY', color: '#dc2626' },
  { id: 'moon',   icon: '🌙', label: 'MOON',  color: '#4338ca' },
  { id: 'bloss',  icon: '🌸', label: 'BLOOM', color: '#be185d' }
];

// Cozy layered layouts (col, row, layer) — guaranteed even count
function buildCoords(mode) {
  const coords = [];
  if (mode === 'easy') {
    // Layer 0: 6x4 = 24 tiles
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) coords.push({ c, r, z: 0 });
    }
    // Layer 1: 4x3 = 12 tiles centered
    for (let r = 0; r < 3; r++) {
      for (let c = 1; c < 5; c++) coords.push({ c, r: r + 0.5, z: 1 });
    }
  } else {
    // Classic: 60 tiles across 3 layers
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 7; c++) {
        if ((r === 0 || r === 4) && (c === 0 || c === 6)) continue;
        coords.push({ c, r, z: 0 });
      }
    }
    // 31 tiles on layer 0 -> add 1 center cap later; let's make layer 0 = 32
    coords.push({ c: 0, r: 0, z: 0 });
    // Layer 1: 5x4 = 20
    for (let r = 0; r < 4; r++) {
      for (let c = 1; c < 6; c++) coords.push({ c, r: r + 0.5, z: 1 });
    }
    // Layer 2: 2x4 = 8
    for (let r = 1; r < 3; r++) {
      for (let c = 2; c < 6; c++) coords.push({ c, r: r + 0.5, z: 2 });
    }
  }
  return coords;
}

export function mountMahjong(container) {
  let mode = 'easy';
  let tiles = [];
  let selectedId = null;
  let hintIds = [];
  let history = [];

  function deal() {
    const coords = buildCoords(mode);
    const pairCount = coords.length / 2;
    const deck = [];
    for (let i = 0; i < pairCount; i++) {
      const sym = SYMBOLS[i % SYMBOLS.length];
      deck.push(sym, sym);
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    tiles = coords.map((pos, idx) => ({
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
    // Blocked from above?
    const covered = active.some((t) =>
      t.z === tile.z + 1 && Math.abs(t.c - tile.c) < 0.9 && Math.abs(t.r - tile.r) < 0.9
    );
    if (covered) return false;
    // Blocked on both left AND right on same layer?
    const leftBlocked = active.some((t) =>
      t.z === tile.z && Math.abs(t.r - tile.r) < 0.8 && (tile.c - t.c) > 0.2 && (tile.c - t.c) <= 1.05
    );
    const rightBlocked = active.some((t) =>
      t.z === tile.z && Math.abs(t.r - tile.r) < 0.8 && (t.c - tile.c) > 0.2 && (t.c - tile.c) <= 1.05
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
    const remaining = tiles.filter((t) => !t.removed);
    const won = remaining.length === 0;
    const validPair = won ? null : findValidPair();

    const cols = mode === 'easy' ? 6 : 7;
    const rows = mode === 'easy' ? 4 : 5;
    const boardW = Math.min(container.clientWidth - 36 || 340, 480);
    const tileW = Math.floor((boardW - 24) / cols);
    const tileH = Math.floor(tileW * 1.18);
    const boardH = rows * tileH + 46;
    const offsetX = Math.floor((boardW - cols * tileW) / 2);

    container.innerHTML = `
      <div class="game-panel">
        <div class="game-header">
          <h2 class="game-title">Cozy Mahjong</h2>
        </div>
        <p class="game-tip">Tap two matching bright tiles to clear them. Shaded tiles unlock once their neighbors move!</p>

        <div class="btn-row">
          <button class="big-btn ${mode === 'easy' ? 'active' : 'secondary'}" data-mode="easy">Cozy (36 Tiles)</button>
          <button class="big-btn ${mode === 'classic' ? 'active' : 'secondary'}" data-mode="classic">Classic (60 Tiles)</button>
        </div>

        <div class="status-bar">
          <span>Tiles Left: ${remaining.length}</span>
          <span>${validPair ? 'Matches Available' : won ? 'Cleared!' : 'Tap Shuffle'}</span>
        </div>

        ${won ? `
          <div class="win-banner">
            <h3>Beautifully Cleared!</h3>
            <p>You matched every single Mahjong tile!</p>
            <button id="mjNewWin" class="big-btn gold">Play Again</button>
          </div>
        ` : !validPair ? `
          <div class="win-banner" style="border-color:#d97706;">
            <h3>No More Open Pairs</h3>
            <p>Tap Shuffle to mix the remaining tiles cleanly!</p>
            <button id="mjShuffleTop" class="big-btn gold">🔀 Shuffle Tiles</button>
          </div>
        ` : ''}

        <div class="mahjong-board" style="height:${boardH}px;">
          ${tiles.filter((t) => !t.removed).map((t) => {
            const free = isFree(t);
            const left = offsetX + t.c * tileW - t.z * 4;
            const top = 16 + t.r * tileH - t.z * 6;
            const cls = [
              'mj-tile',
              !free ? 'blocked' : '',
              selectedId === t.id ? 'selected' : '',
              hintIds.includes(t.id) ? 'hint-glow' : ''
            ].filter(Boolean).join(' ');
            return `
              <button class="${cls}" data-id="${t.id}" style="left:${left}px;top:${top}px;width:${tileW - 4}px;height:${tileH - 5}px;z-index:${10 + t.z * 20 + Math.round(t.r)};">
                <span class="mj-icon" style="font-size:${Math.max(20, Math.floor(tileW * 0.44))}px;">${t.sym.icon}</span>
                <span class="mj-label" style="color:${t.sym.color};font-size:${Math.max(9, Math.floor(tileW * 0.19))}px;">${t.sym.label}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="btn-row">
          <button id="mjHint" class="big-btn gold">💡 Hint</button>
          <button id="mjUndo" class="big-btn secondary">↩ Undo</button>
          <button id="mjShuffle" class="big-btn secondary">🔀 Shuffle</button>
          <button id="mjRestart" class="big-btn secondary">New Game</button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        sound.tap();
        deal();
        render();
      });
    });

    const newWin = container.querySelector('#mjNewWin');
    if (newWin) newWin.addEventListener('click', () => { sound.tap(); deal(); render(); });
    const shufTop = container.querySelector('#mjShuffleTop');
    if (shufTop) shufTop.addEventListener('click', () => { sound.tap(); shuffleRemaining(); render(); });

    container.querySelector('#mjHint').addEventListener('click', () => {
      const pair = findValidPair();
      if (pair) {
        hintIds = pair;
        sound.tap();
        render();
      }
    });

    container.querySelector('#mjUndo').addEventListener('click', () => {
      if (!history.length) return;
      const [id1, id2] = history.pop();
      tiles.find((t) => t.id === id1).removed = false;
      tiles.find((t) => t.id === id2).removed = false;
      selectedId = null;
      hintIds = [];
      sound.tap();
      render();
    });

    container.querySelector('#mjShuffle').addEventListener('click', () => {
      sound.tap();
      shuffleRemaining();
      render();
    });

    container.querySelector('#mjRestart').addEventListener('click', () => {
      sound.tap();
      deal();
      render();
    });

    container.querySelectorAll('.mj-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const tile = tiles.find((t) => t.id === id);
        if (!tile || !isFree(tile)) return;
        hintIds = [];
        if (selectedId === null) {
          selectedId = id;
          sound.tap();
          render();
        } else if (selectedId === id) {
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
            selectedId = id;
            sound.tap();
            render();
          }
        }
      });
    });
  }

  deal();
  render();
  return () => {};
}
