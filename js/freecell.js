import { sound } from './sound.js';
import { saveGameState, loadGameState } from './storage.js';
import { realCardHTML } from './cardui.js';

const SUITS = [
  { id: 'H', sym: '♥', color: 'red' },
  { id: 'D', sym: '♦', color: 'red' },
  { id: 'S', sym: '♠', color: 'black' },
  { id: 'C', sym: '♣', color: 'black' }
];
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function mountFreeCell(container) {
  let cells = [null, null, null, null];
  let foundations = [[], [], [], []];
  let cols = [[], [], [], [], [], [], [], []];
  let selected = null; // { zone: 'cell'|'col', idx }
  let undoStack = [];
  let moves = 0;
  let alive = true;
  function persistFreeCell() {
    saveGameState('freecell_state', { cells, foundations, cols, moves });
  }

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">FreeCell</h2>
        <button id="fcNew" class="big-btn gold" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">New Deal</button>
      </div>
      <p class="game-tip">Every card is face-up! Tap a card to <strong>auto-move</strong> it to a foundation, matching column, or open Free Cell.</p>

      <div id="fcStatus" class="status-bar"></div>
      <div id="fcWin" class="win-banner hidden">
        <h3>🎉 FreeCell Mastered!</h3>
        <p>All 52 cards stacked cleanly on the foundations!</p>
      </div>

      <div class="card-table-felt">
        <div class="fc-top-row">
        <div id="fcCells" class="fc-group"></div>
        <div id="fcFnds" class="fc-group"></div>
      </div>

      <div id="fcCols" class="fc-cols"></div>
      </div>

      <div class="btn-row" style="margin-top:12px;">
        <button id="fcUndo" class="big-btn secondary">↩️ Undo</button>
        <button id="fcAuto" class="big-btn primary">✨ Auto-Send Aces/Safe</button>
      </div>
    </div>
  `;

  const statusEl = container.querySelector('#fcStatus');
  const winEl = container.querySelector('#fcWin');
  const cellsEl = container.querySelector('#fcCells');
  const fndsEl = container.querySelector('#fcFnds');
  const colsEl = container.querySelector('#fcCols');

  function pushUndo() {
    undoStack.push(JSON.parse(JSON.stringify({ cells, foundations, cols, moves })));
    if (undoStack.length > 40) undoStack.shift();
  }

  function newDeal() {
    const deck = [];
    for (const s of SUITS) {
      for (let r = 1; r <= 13; r++) {
        deck.push({ suit: s.id, sym: s.sym, color: s.color, rank: r });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    cells = [null, null, null, null];
    foundations = [[], [], [], []];
    cols = [[], [], [], [], [], [], [], []];
    deck.forEach((c, i) => cols[i % 8].push(c));
    selected = null;
    undoStack = [];
    moves = 0;
    winEl.classList.add('hidden');
    render();
  }

  function canFnd(card, fIdx) {
    const p = foundations[fIdx];
    if (p.length === 0) return card.rank === 1;
    const top = p[p.length - 1];
    return top.suit === card.suit && card.rank === top.rank + 1;
  }

  function canCol(card, cIdx) {
    const p = cols[cIdx];
    if (p.length === 0) return true;
    const top = p[p.length - 1];
    return top.color !== card.color && card.rank === top.rank - 1;
  }

  function autoMove(zone, idx) {
    const card = zone === 'cell' ? cells[idx] : cols[idx][cols[idx].length - 1];
    if (!card) return false;

    // 1. Foundation
    for (let f = 0; f < 4; f++) {
      if (canFnd(card, f)) {
        pushUndo();
        if (zone === 'cell') cells[idx] = null; else cols[idx].pop();
        foundations[f].push(card);
        moves++;
        sound.match();
        return true;
      }
    }
    // 2. Non-empty matching column
    for (let c = 0; c < 8; c++) {
      if (zone === 'col' && c === idx) continue;
      if (cols[c].length > 0 && canCol(card, c)) {
        pushUndo();
        if (zone === 'cell') cells[idx] = null; else cols[idx].pop();
        cols[c].push(card);
        moves++;
        sound.tap();
        return true;
      }
    }
    // 3. Empty column
    for (let c = 0; c < 8; c++) {
      if (zone === 'col' && c === idx) continue;
      if (cols[c].length === 0) {
        pushUndo();
        if (zone === 'cell') cells[idx] = null; else cols[idx].pop();
        cols[c].push(card);
        moves++;
        sound.tap();
        return true;
      }
    }
    // 4. Open Free Cell (if coming from column)
    if (zone === 'col') {
      const openCell = cells.findIndex((x) => x === null);
      if (openCell >= 0) {
        pushUndo();
        cells[openCell] = cols[idx].pop();
        moves++;
        sound.tap();
        return true;
      }
    }
    return false;
  }

  function autoSendFoundations() {
    let moved = true;
    let any = false;
    while (moved) {
      moved = false;
      for (let i = 0; i < 4; i++) {
        if (cells[i]) {
          for (let f = 0; f < 4; f++) {
            if (canFnd(cells[i], f)) {
              if (!any) pushUndo();
              foundations[f].push(cells[i]);
              cells[i] = null;
              moves++;
              moved = true;
              any = true;
              break;
            }
          }
        }
      }
      for (let c = 0; c < 8; c++) {
        const p = cols[c];
        if (p.length === 0) continue;
        const top = p[p.length - 1];
        for (let f = 0; f < 4; f++) {
          if (canFnd(top, f)) {
            if (!any) pushUndo();
            foundations[f].push(p.pop());
            moves++;
            moved = true;
            any = true;
            break;
          }
        }
      }
    }
    if (any) {
      sound.match();
      render();
    }
  }

  function makeCard(card, isSel) {
    const el = document.createElement('div');
    el.className = `sol-card fc-card ${card.color}${isSel ? ' sel' : ''}`;
    el.innerHTML = realCardHTML(RANKS[card.rank], card.sym);
    return el;
  }

  function render() {
    persistFreeCell();
    const fTotal = foundations.reduce((a, b) => a + b.length, 0);
    statusEl.innerHTML = `<span>Foundations: ${fTotal} / 52</span><span>Moves: ${moves}</span>`;
    if (fTotal === 52) {
      winEl.classList.remove('hidden');
      sound.win();
    }

    // Free cells
    cellsEl.innerHTML = '';
    cells.forEach((c, i) => {
      const slot = document.createElement('div');
      slot.className = 'fc-slot';
      if (c) {
        const isSel = selected && selected.zone === 'cell' && selected.idx === i;
        const el = makeCard(c, isSel);
        el.addEventListener('click', () => {
          if (autoMove('cell', i)) selected = null;
          else { selected = isSel ? null : { zone: 'cell', idx: i }; sound.tap(); }
          render();
        });
        slot.appendChild(el);
      } else {
        slot.textContent = 'FREE';
        slot.addEventListener('click', () => {
          if (selected && selected.zone === 'col' && cols[selected.idx].length > 0) {
            pushUndo();
            cells[i] = cols[selected.idx].pop();
            moves++;
            selected = null;
            sound.tap();
            render();
          }
        });
      }
      cellsEl.appendChild(slot);
    });

    // Foundations
    fndsEl.innerHTML = '';
    const fSyms = ['♥', '♦', '♠', '♣'];
    foundations.forEach((p, f) => {
      const slot = document.createElement('div');
      slot.className = 'fc-slot fc-fnd';
      if (p.length === 0) slot.textContent = fSyms[f];
      else slot.appendChild(makeCard(p[p.length - 1], false));
      fndsEl.appendChild(slot);
    });

    // 8 Columns
    colsEl.innerHTML = '';
    cols.forEach((pile, cIdx) => {
      const colEl = document.createElement('div');
      colEl.className = 'sol-col';
      if (pile.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'fc-slot';
        empty.addEventListener('click', () => {
          if (!selected) return;
          pushUndo();
          const card = selected.zone === 'cell' ? cells[selected.idx] : cols[selected.idx].pop();
          if (selected.zone === 'cell') cells[selected.idx] = null;
          if (card) cols[cIdx].push(card);
          moves++;
          selected = null;
          sound.tap();
          render();
        });
        colEl.appendChild(empty);
      } else {
        pile.forEach((card, rIdx) => {
          const wrap = document.createElement('div');
          wrap.className = 'sol-stack-item';
          wrap.style.top = `${rIdx * 24}px`;
          const isTop = rIdx === pile.length - 1;
          const isSel = isTop && selected && selected.zone === 'col' && selected.idx === cIdx;
          const el = makeCard(card, isSel);
          if (isTop) {
            el.addEventListener('click', () => {
              if (selected && !(selected.zone === 'col' && selected.idx === cIdx)) {
                const srcCard = selected.zone === 'cell' ? cells[selected.idx] : cols[selected.idx][cols[selected.idx].length - 1];
                if (srcCard && canCol(srcCard, cIdx)) {
                  pushUndo();
                  if (selected.zone === 'cell') cells[selected.idx] = null; else cols[selected.idx].pop();
                  cols[cIdx].push(srcCard);
                  moves++;
                  selected = null;
                  sound.tap();
                  render();
                  return;
                }
              }
              if (autoMove('col', cIdx)) selected = null;
              else { selected = isSel ? null : { zone: 'col', idx: cIdx }; sound.tap(); }
              render();
            });
          }
          wrap.appendChild(el);
          colEl.appendChild(wrap);
        });
        colEl.style.minHeight = `${110 + pile.length * 24}px`;
      }
      colsEl.appendChild(colEl);
    });
  }

  container.querySelector('#fcUndo').addEventListener('click', () => {
    const prev = undoStack.pop();
    if (!prev) return;
    cells = prev.cells; foundations = prev.foundations; cols = prev.cols; moves = prev.moves;
    selected = null;
    sound.tap();
    render();
  });
  container.querySelector('#fcAuto').addEventListener('click', autoSendFoundations);
  container.querySelector('#fcNew').addEventListener('click', () => {
    sound.tap();
    newDeal();
  });

  (async () => {
    const saved = await loadGameState('freecell_state');
    if (!alive) return;
    if (saved && Array.isArray(saved.cols) && saved.cols.length === 8) {
      cells = saved.cells || [null, null, null, null];
      foundations = saved.foundations || [[], [], [], []];
      cols = saved.cols;
      moves = saved.moves || 0;
      selected = null;
      undoStack = [];
      render();
    } else {
      newDeal();
    }
  })();
  return () => { alive = false; };
}
