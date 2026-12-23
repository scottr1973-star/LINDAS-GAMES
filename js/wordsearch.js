import { sound } from './sound.js';
import { saveGameState, loadGameState } from './storage.js';

const THEMES = [
  { name: 'Flowers',  words: ['ROSE', 'LILY', 'DAISY', 'TULIP', 'IRIS', 'POPPY'] },
  { name: 'Birds',    words: ['ROBIN', 'WREN', 'DOVE', 'FINCH', 'SWAN', 'JAY'] },
  { name: 'Tea Time', words: ['TEACUP', 'HONEY', 'SCONE', 'SUGAR', 'CREAM', 'MINT'] },
  { name: 'Seaside',  words: ['SHELL', 'OCEAN', 'COVE', 'SAIL', 'WAVE', 'SAND'] },
  { name: 'Autumn',   words: ['MAPLE', 'ACORN', 'CIDER', 'CRISP', 'AMBER', 'LEAF'] },
  { name: 'Quilting', words: ['STITCH', 'PATCH', 'THREAD', 'LOOM', 'QUILT', 'HEM'] },
  { name: 'Baking',   words: ['FLOUR', 'YEAST', 'PEACH', 'CRUST', 'BERRY', 'PIE'] },
  { name: 'Herbs',    words: ['BASIL', 'THYME', 'SAGE', 'DILL', 'CLOVE', 'BAY'] },
  { name: 'Winter',   words: ['SNOW', 'PINE', 'SCARF', 'FROST', 'HEARTH', 'SLEIGH'] },
  { name: 'Garden',   words: ['BENCH', 'PETAL', 'ARBOR', 'BLOOM', 'VINE', 'SOIL'] },
  { name: 'Music',    words: ['WALTZ', 'PIANO', 'CHORD', 'FLUTE', 'HYMN', 'HARP'] },
  { name: 'Travel',   words: ['VENICE', 'BRIDGE', 'TRAIN', 'HARBOR', 'ISLE', 'MAP'] }
];

const SIZE = 8;

export function mountWordSearch(container) {
  let themeIdx = 0;
  let grid = [];
  let placements = []; // { word, cells: [[r,c], ...] }
  let foundWords = new Set();
  let foundCells = new Set();
  let startCell = null;
  let hintCell = null;

  function buildPuzzle() {
    grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
    placements = [];
    foundWords = new Set();
    foundCells = new Set();
    startCell = null;
    hintCell = null;

    const words = THEMES[themeIdx].words;
    const dirs = [[0, 1], [1, 0], [1, 1]]; // horizontal, vertical, diagonal-down (easy to read!)

    for (const w of words) {
      let placed = false;
      for (let attempt = 0; attempt < 120 && !placed; attempt++) {
        const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
        const maxR = dr === 0 ? SIZE - 1 : SIZE - w.length;
        const maxC = dc === 0 ? SIZE - 1 : SIZE - w.length;
        const r0 = Math.floor(Math.random() * (maxR + 1));
        const c0 = Math.floor(Math.random() * (maxC + 1));
        let ok = true;
        const cells = [];
        for (let k = 0; k < w.length; k++) {
          const r = r0 + dr * k;
          const c = c0 + dc * k;
          if (grid[r][c] && grid[r][c] !== w[k]) { ok = false; break; }
          cells.push([r, c]);
        }
        if (ok) {
          cells.forEach(([r, c], k) => { grid[r][c] = w[k]; });
          placements.push({ word: w, cells });
          placed = true;
        }
      }
    }

    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!grid[r][c]) grid[r][c] = letters[Math.floor(Math.random() * letters.length)];
      }
    }
  }

  function cellsBetween(a, b) {
    const dr = Math.sign(b[0] - a[0]);
    const dc = Math.sign(b[1] - a[1]);
    const distR = Math.abs(b[0] - a[0]);
    const distC = Math.abs(b[1] - a[1]);
    if (distR !== 0 && distC !== 0 && distR !== distC) return null;
    const len = Math.max(distR, distC);
    const out = [];
    for (let i = 0; i <= len; i++) out.push([a[0] + dr * i, a[1] + dc * i]);
    return out;
  }

  let alive = true;
  function persistWS() {
    if (!grid.length) return;
    saveGameState('wordsearch_state', {
      themeIdx, grid, placements,
      foundWords: [...foundWords],
      foundCells: [...foundCells]
    });
  }

  function render() {
    persistWS();
    const theme = THEMES[themeIdx];
    const total = placements.length;
    const won = foundWords.size === total;

    container.innerHTML = `
      <div class="game-panel">
        <div class="game-header">
          <h2 class="game-title">Word Search</h2>
        </div>
        <p class="game-tip">Tap the <strong>first letter</strong> of a word, then tap its <strong>last letter</strong> to circle it!</p>

        <div class="btn-row">
          ${THEMES.map((t, i) => `
            <button class="big-btn ${i === themeIdx ? 'active' : 'secondary'}" data-theme="${i}">${t.name}</button>
          `).join('')}
        </div>

        <div class="status-bar">
          <span>Theme: ${theme.name}</span>
          <span>Found: ${foundWords.size} / ${total}</span>
        </div>

        ${won ? `
          <div class="win-banner">
            <h3>Every Word Found!</h3>
            <p>Wonderful job completing the ${theme.name} puzzle!</p>
            <button id="wsNext" class="big-btn gold">Next Theme ▶</button>
          </div>
        ` : ''}

        <div class="ws-grid">
          ${grid.map((row, r) => row.map((ch, c) => {
            const key = `${r},${c}`;
            const cls = [
              'ws-cell',
              foundCells.has(key) ? 'found' : '',
              startCell && startCell[0] === r && startCell[1] === c ? 'selecting' : '',
              hintCell === key ? 'hint-glow' : ''
            ].filter(Boolean).join(' ');
            return `<button class="${cls}" data-r="${r}" data-c="${c}">${ch}</button>`;
          }).join('')).join('')}
        </div>

        <div class="ws-word-bank" style="margin-bottom:14px;">
          ${placements.map((p) => `
            <span class="ws-word-pill ${foundWords.has(p.word) ? 'found' : ''}">${p.word}</span>
          `).join('')}
        </div>

        <div class="btn-row">
          <button id="wsHint" class="big-btn gold">💡 Hint</button>
          <button id="wsNew" class="big-btn secondary">🔀 New Grid</button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        themeIdx = Number(btn.dataset.theme);
        sound.tap();
        buildPuzzle();
        render();
      });
    });

    const nextBtn = container.querySelector('#wsNext');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        themeIdx = (themeIdx + 1) % THEMES.length;
        sound.tap();
        buildPuzzle();
        render();
      });
    }

    container.querySelector('#wsNew').addEventListener('click', () => {
      sound.tap();
      buildPuzzle();
      render();
    });

    container.querySelector('#wsHint').addEventListener('click', () => {
      const rem = placements.find((p) => !foundWords.has(p.word));
      if (rem) {
        hintCell = `${rem.cells[0][0]},${rem.cells[0][1]}`;
        sound.tap();
        render();
      }
    });

    container.querySelectorAll('.ws-cell').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = Number(btn.dataset.r);
        const c = Number(btn.dataset.c);
        hintCell = null;
        if (!startCell) {
          startCell = [r, c];
          sound.tap();
          render();
          return;
        }
        if (startCell[0] === r && startCell[1] === c) {
          startCell = null;
          sound.tap();
          render();
          return;
        }
        const line = cellsBetween(startCell, [r, c]);
        startCell = null;
        if (line) {
          const str = line.map(([rr, cc]) => grid[rr][cc]).join('');
          const rev = str.split('').reverse().join('');
          const hit = placements.find((p) => !foundWords.has(p.word) && (p.word === str || p.word === rev));
          if (hit) {
            foundWords.add(hit.word);
            hit.cells.forEach(([rr, cc]) => foundCells.add(`${rr},${cc}`));
            if (foundWords.size === placements.length) sound.win();
            else sound.match();
            render();
            return;
          }
        }
        sound.tap();
        render();
      });
    });
  }

  (async () => {
    const saved = await loadGameState('wordsearch_state');
    if (!alive) return;
    if (saved && Array.isArray(saved.grid) && saved.grid.length === SIZE && Array.isArray(saved.placements)) {
      themeIdx = typeof saved.themeIdx === 'number' ? saved.themeIdx : 0;
      grid = saved.grid;
      placements = saved.placements;
      foundWords = new Set(saved.foundWords || []);
      foundCells = new Set(saved.foundCells || []);
      startCell = null;
      hintCell = null;
      render();
    } else {
      buildPuzzle();
      render();
    }
  })();
  return () => { alive = false; };
}
