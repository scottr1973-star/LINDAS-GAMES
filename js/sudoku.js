import { sound } from './sound.js';
import { saveGameState, loadGameState } from './storage.js';

const LEVELS = [
  { id: 'gentle',  label: 'Gentle',  clues: 42 },
  { id: 'classic', label: 'Classic', clues: 34 },
  { id: 'clever',  label: 'Clever',  clues: 28 },
  { id: 'expert',  label: 'Expert',  clues: 23 }
];

// Fast shuffled valid 9x9 Sudoku generator
function generateSudoku(clues) {
  const base = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const nums = shuffle(base);
  const rBands = shuffle([0, 1, 2]);
  const cBands = shuffle([0, 1, 2]);
  const rows = [];
  for (const rb of rBands) for (const r of shuffle([0, 1, 2])) rows.push(rb * 3 + r);
  const cols = [];
  for (const cb of cBands) for (const c of shuffle([0, 1, 2])) cols.push(cb * 3 + c);

  const solution = Array.from({ length: 81 }, (_, i) => {
    const r = rows[Math.floor(i / 9)];
    const c = cols[i % 9];
    return nums[(r * 3 + Math.floor(r / 3) + c) % 9];
  });

  const given = solution.slice();
  const idxs = shuffle(Array.from({ length: 81 }, (_, i) => i));
  const toRemove = 81 - clues;
  for (let i = 0; i < toRemove; i++) given[idxs[i]] = 0;
  return { solution, given };
}

export function mountSudoku(container) {
  let levelIdx = 1; // Classic default
  let solution = [];
  let given = [];
  let values = [];
  let notes = [];
  let selected = -1;
  let noteMode = false;
  let undoStack = [];
  let alive = true;
  function persistSudoku() {
    if (values.length !== 81) return;
    saveGameState('sudoku_state', {
      levelIdx, solution, given, values,
      notes: notes.map((s) => [...s])
    });
  }

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">Large-Print Sudoku</h2>
        <button id="sdNotes" class="big-btn secondary" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">✏️ Notes: OFF</button>
      </div>
      <p class="game-tip">Tap a square, then tap a number below. Matching numbers highlight in warm gold!</p>

      <div id="sdLevels" class="chip-row"></div>
      <div id="sdStatus" class="status-bar"></div>
      <div id="sdWin" class="win-banner hidden">
        <h3>🎉 Sudoku Solved!</h3>
        <p>Every row, column, and 3×3 box is spotless. Ready for another?</p>
      </div>

      <div id="sdBoard" class="sudoku-board"></div>
      <div id="sdPad" class="sudoku-pad"></div>

      <div class="btn-row" style="margin-top:10px;">
        <button id="sdHint" class="big-btn primary">💡 Reveal Square</button>
        <button id="sdUndo" class="big-btn secondary">↩️ Undo</button>
        <button id="sdNew" class="big-btn secondary">New Puzzle</button>
      </div>
    </div>
  `;

  const levelsEl = container.querySelector('#sdLevels');
  const statusEl = container.querySelector('#sdStatus');
  const winEl = container.querySelector('#sdWin');
  const boardEl = container.querySelector('#sdBoard');
  const padEl = container.querySelector('#sdPad');
  const notesBtn = container.querySelector('#sdNotes');

  function renderLevels() {
    levelsEl.innerHTML = '';
    LEVELS.forEach((lv, i) => {
      const b = document.createElement('button');
      b.className = 'chip' + (i === levelIdx ? ' active' : '');
      b.textContent = lv.label;
      b.addEventListener('click', () => {
        sound.tap();
        levelIdx = i;
        renderLevels();
        startNew();
      });
      levelsEl.appendChild(b);
    });
  }

  function startNew() {
    const gen = generateSudoku(LEVELS[levelIdx].clues);
    solution = gen.solution;
    given = gen.given;
    values = given.slice();
    notes = Array.from({ length: 81 }, () => new Set());
    selected = values.findIndex((v) => v === 0);
    undoStack = [];
    winEl.classList.add('hidden');
    persistSudoku();
    render();
  }

  function hasConflict(idx) {
    const v = values[idx];
    if (!v) return false;
    const r = Math.floor(idx / 9), c = idx % 9;
    const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
    for (let k = 0; k < 9; k++) {
      if (k !== c && values[r * 9 + k] === v) return true;
      if (k !== r && values[k * 9 + c] === v) return true;
      const bi = (br + Math.floor(k / 3)) * 9 + (bc + (k % 3));
      if (bi !== idx && values[bi] === v) return true;
    }
    return false;
  }

  function render() {
    const filled = values.filter((v) => v > 0).length;
    const selVal = selected >= 0 ? values[selected] : 0;
    const selR = selected >= 0 ? Math.floor(selected / 9) : -1;
    const selC = selected >= 0 ? selected % 9 : -1;

    statusEl.innerHTML = `<span>${LEVELS[levelIdx].label} Sudoku</span><span>${filled} / 81 filled</span>`;

    persistSudoku();
    boardEl.innerHTML = '';
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9), c = i % 9;
      const cell = document.createElement('button');
      let cls = 'sd-cell';
      if (c === 2 || c === 5) cls += ' b-right';
      if (r === 2 || r === 5) cls += ' b-bottom';
      if (given[i] > 0) cls += ' given';
      if (i === selected) cls += ' selected';
      else if (selVal > 0 && values[i] === selVal) cls += ' same-num';
      else if (r === selR || c === selC) cls += ' peer';
      if (values[i] > 0 && hasConflict(i)) cls += ' conflict';
      cell.className = cls;

      if (values[i] > 0) {
        cell.textContent = String(values[i]);
      } else if (notes[i].size > 0) {
        cell.innerHTML = `<span class="sd-notes">${[...notes[i]].sort().join(' ')}</span>`;
      }

      cell.addEventListener('click', () => {
        selected = i;
        sound.tap();
        render();
      });
      boardEl.appendChild(cell);
    }

    padEl.innerHTML = '';
    for (let n = 1; n <= 9; n++) {
      const count = values.filter((v) => v === n).length;
      const b = document.createElement('button');
      b.className = 'sd-key' + (count >= 9 ? ' done' : '');
      b.textContent = String(n);
      b.addEventListener('click', () => enterNumber(n));
      padEl.appendChild(b);
    }
    const erase = document.createElement('button');
    erase.className = 'sd-key erase';
    erase.textContent = '⌫';
    erase.addEventListener('click', () => enterNumber(0));
    padEl.appendChild(erase);
  }

  function enterNumber(n) {
    if (selected < 0 || given[selected] > 0) return;
    undoStack.push({ idx: selected, prevVal: values[selected], prevNotes: new Set(notes[selected]) });
    if (n === 0) {
      values[selected] = 0;
      notes[selected].clear();
      sound.tap();
    } else if (noteMode) {
      values[selected] = 0;
      if (notes[selected].has(n)) notes[selected].delete(n);
      else notes[selected].add(n);
      sound.tap();
    } else {
      values[selected] = n;
      notes[selected].clear();
      if (hasConflict(selected)) sound.tap();
      else sound.match();
    }

    if (values.every((v, i) => v === solution[i])) {
      winEl.classList.remove('hidden');
      sound.win();
    }
    render();
  }

  notesBtn.addEventListener('click', () => {
    noteMode = !noteMode;
    notesBtn.textContent = noteMode ? '✏️ Notes: ON' : '✏️ Notes: OFF';
    notesBtn.classList.toggle('primary', noteMode);
    notesBtn.classList.toggle('secondary', !noteMode);
    sound.tap();
  });

  container.querySelector('#sdHint').addEventListener('click', () => {
    let target = (selected >= 0 && values[selected] !== solution[selected])
      ? selected
      : values.findIndex((v, i) => v !== solution[i]);
    if (target < 0) return;
    selected = target;
    values[target] = solution[target];
    notes[target].clear();
    sound.match();
    if (values.every((v, i) => v === solution[i])) {
      winEl.classList.remove('hidden');
      sound.win();
    }
    render();
  });

  container.querySelector('#sdUndo').addEventListener('click', () => {
    const u = undoStack.pop();
    if (!u) return;
    values[u.idx] = u.prevVal;
    notes[u.idx] = u.prevNotes;
    selected = u.idx;
    sound.tap();
    render();
  });

  container.querySelector('#sdNew').addEventListener('click', () => {
    sound.tap();
    startNew();
  });

  (async () => {
    const saved = await loadGameState('sudoku_state');
    if (!alive) return;
    if (saved && Array.isArray(saved.values) && saved.values.length === 81) {
      levelIdx = typeof saved.levelIdx === 'number' ? saved.levelIdx : 0;
      solution = saved.solution;
      given = saved.given;
      values = saved.values;
      notes = Array.isArray(saved.notes) ? saved.notes.map((arr) => new Set(arr)) : Array.from({ length: 81 }, () => new Set());
      selected = values.findIndex((v) => v === 0);
      if (selected < 0) selected = 0;
      undoStack = [];
      winEl.classList.toggle('hidden', !values.every((v, i) => v === solution[i]));
      renderLevels();
      render();
    } else {
      renderLevels();
      startNew();
    }
  })();
  return () => { alive = false; };
}
