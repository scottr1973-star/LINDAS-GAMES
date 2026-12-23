import { sound } from './sound.js';
import { saveGameState, loadGameState } from './storage.js';
import { realCardHTML } from './cardui.js';

const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function mountSpider(container) {
  let suitMode = 1; // 1-Suit (Relaxed Spades) or 2-Suit (Spades & Hearts)
  let cols = [];
  let stock = [];
  let completedRuns = 0;
  let moves = 0;
  let undoStack = [];
  let alive = true;
  function persistSpider() {
    if (cols.length === 8) saveGameState('spider_state', { suitMode, cols, stock, completedRuns, moves });
  }

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">Spider Solitaire</h2>
        <button id="spSuit" class="big-btn secondary" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">1 Suit (♠)</button>
      </div>
      <p class="game-tip">Build runs from <strong>K down to A</strong> of the same suit. Tap any run to <strong>auto-move</strong> it to the best column!</p>

      <div id="spStatus" class="status-bar"></div>
      <div id="spWin" class="win-banner hidden">
        <h3>🎉 All 8 Spider Runs Complete!</h3>
        <p>Wonderful strategy! Ready for another deal?</p>
      </div>

      <div class="card-table-felt"><div id="spCols" class="sp-cols"></div></div>

      <div class="btn-row" style="margin-top:12px;">
        <button id="spDeal" class="big-btn gold">🃏 Deal Row</button>
        <button id="spUndo" class="big-btn secondary">↩️ Undo</button>
        <button id="spNew" class="big-btn primary">New Deal</button>
      </div>
    </div>
  `;

  const statusEl = container.querySelector('#spStatus');
  const winEl = container.querySelector('#spWin');
  const colsEl = container.querySelector('#spCols');
  const suitBtn = container.querySelector('#spSuit');
  const dealBtn = container.querySelector('#spDeal');

  function pushUndo() {
    undoStack.push(JSON.parse(JSON.stringify({ cols, stock, completedRuns, moves })));
    if (undoStack.length > 35) undoStack.shift();
  }

  function newDeal() {
    const deck = [];
    const suits = suitMode === 1
      ? Array(8).fill({ id: 'S', sym: '♠', color: 'black' })
      : [...Array(4).fill({ id: 'S', sym: '♠', color: 'black' }), ...Array(4).fill({ id: 'H', sym: '♥', color: 'red' })];

    for (const s of suits) {
      for (let r = 1; r <= 13; r++) {
        deck.push({ suit: s.id, sym: s.sym, color: s.color, rank: r, up: false });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    // 8 columns (wider cards for low-vision clarity!)
    cols = Array.from({ length: 8 }, () => []);
    for (let i = 0; i < 40; i++) {
      const c = deck.pop();
      c.up = (i >= 32);
      cols[i % 8].push(c);
    }
    stock = deck; // 64 cards = 8 deals of 8 cards
    completedRuns = 0;
    moves = 0;
    undoStack = [];
    winEl.classList.add('hidden');
    render();
  }

  function isMovableRun(pile, startIdx) {
    if (!pile[startIdx].up) return false;
    for (let i = startIdx; i < pile.length - 1; i++) {
      if (pile[i].suit !== pile[i + 1].suit || pile[i].rank !== pile[i + 1].rank + 1) return false;
    }
    return true;
  }

  function checkCompletedRuns() {
    for (let c = 0; c < 8; c++) {
      const p = cols[c];
      if (p.length >= 13) {
        const start = p.length - 13;
        if (p[start].rank === 13 && isMovableRun(p, start)) {
          p.splice(start, 13);
          completedRuns++;
          if (p.length > 0) p[p.length - 1].up = true;
          sound.win();
        }
      }
    }
  }

  function autoMoveRun(colIdx, startIdx) {
    const pile = cols[colIdx];
    if (!isMovableRun(pile, startIdx)) return false;
    const lead = pile[startIdx];

    // Priority 1: Same suit descending match
    // Priority 2: Any suit descending match
    // Priority 3: Empty column
    const passes = [
      (tc) => cols[tc].length > 0 && cols[tc][cols[tc].length - 1].suit === lead.suit && cols[tc][cols[tc].length - 1].rank === lead.rank + 1,
      (tc) => cols[tc].length > 0 && cols[tc][cols[tc].length - 1].rank === lead.rank + 1,
      (tc) => cols[tc].length === 0 && startIdx > 0
    ];

    for (const pred of passes) {
      for (let tc = 0; tc < 8; tc++) {
        if (tc === colIdx) continue;
        if (pred(tc)) {
          pushUndo();
          const moved = pile.splice(startIdx);
          cols[tc].push(...moved);
          if (pile.length > 0) pile[pile.length - 1].up = true;
          moves++;
          checkCompletedRuns();
          sound.tap();
          return true;
        }
      }
    }
    return false;
  }

  function render() {
    persistSpider();
    const dealsLeft = Math.floor(stock.length / 8);
    statusEl.innerHTML = `<span>Runs Cleared: ${completedRuns} / 8</span><span>Moves: ${moves}</span>`;
    dealBtn.textContent = dealsLeft > 0 ? `🃏 Deal Row (${dealsLeft} left)` : 'No Deals Left';
    dealBtn.disabled = dealsLeft === 0;
    if (completedRuns >= 8) winEl.classList.remove('hidden');

    colsEl.innerHTML = '';
    cols.forEach((pile, cIdx) => {
      const colEl = document.createElement('div');
      colEl.className = 'sol-col';
      if (pile.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'fc-slot';
        colEl.appendChild(empty);
      } else {
        pile.forEach((card, rIdx) => {
          const wrap = document.createElement('div');
          wrap.className = 'sol-stack-item';
          wrap.style.top = `${rIdx * (card.up ? 24 : 10)}px`;
          if (!card.up) {
            const back = document.createElement('div');
            back.className = 'sol-card fc-card sol-back-card';
            wrap.appendChild(back);
          } else {
            const el = document.createElement('div');
            el.className = `sol-card fc-card ${card.color}`;
            el.innerHTML = realCardHTML(RANKS[card.rank], card.sym);
            el.addEventListener('click', (e) => {
              e.stopPropagation();
              if (autoMoveRun(cIdx, rIdx)) render();
              else sound.tap();
            });
            wrap.appendChild(el);
          }
          colEl.appendChild(wrap);
        });
        colEl.style.minHeight = `${110 + pile.length * 24}px`;
      }
      colsEl.appendChild(colEl);
    });
  }

  dealBtn.addEventListener('click', () => {
    if (stock.length < 8) return;
    pushUndo();
    for (let c = 0; c < 8; c++) {
      const card = stock.pop();
      card.up = true;
      cols[c].push(card);
    }
    moves++;
    checkCompletedRuns();
    sound.tap();
    render();
  });

  suitBtn.addEventListener('click', () => {
    suitMode = suitMode === 1 ? 2 : 1;
    suitBtn.textContent = suitMode === 1 ? '1 Suit (♠)' : '2 Suits (♠♥)';
    sound.tap();
    newDeal();
  });

  container.querySelector('#spUndo').addEventListener('click', () => {
    const prev = undoStack.pop();
    if (!prev) return;
    cols = prev.cols; stock = prev.stock; completedRuns = prev.completedRuns; moves = prev.moves;
    sound.tap();
    render();
  });

  container.querySelector('#spNew').addEventListener('click', () => {
    sound.tap();
    newDeal();
  });

  (async () => {
    const saved = await loadGameState('spider_state');
    if (!alive) return;
    if (saved && Array.isArray(saved.cols) && saved.cols.length === 8) {
      suitMode = saved.suitMode === 2 ? 2 : 1;
      suitBtn.textContent = suitMode === 1 ? '1 Suit (♠)' : '2 Suits (♠♥)';
      cols = saved.cols;
      stock = saved.stock || [];
      completedRuns = saved.completedRuns || 0;
      moves = saved.moves || 0;
      undoStack = [];
      render();
    } else {
      newDeal();
    }
  })();
  return () => { alive = false; };
}
