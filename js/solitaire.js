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

export function mountSolitaire(container) {
  let drawCount = 1; // 1-card (relaxing) or 3-card (classic)
  let stock = [];
  let waste = [];
  let foundations = [[], [], [], []];
  let tableau = [[], [], [], [], [], [], []];
  let selected = null; // { zone: 'waste'|'tab'|'fnd', col, idx }
  let undoStack = [];
  let moves = 0;
  let alive = true;
  function persistSolitaire() {
    saveGameState('solitaire_state', { drawCount, stock, waste, foundations, tableau, moves });
  }

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">Large-Print Solitaire</h2>
        <button id="solDrawMode" class="big-btn secondary" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">Draw 1</button>
      </div>
      <p class="game-tip">Tap any face-up card to <strong>auto-move</strong> it to the best spot (or tap a second spot to place it yourself).</p>

      <div id="solStatus" class="status-bar"></div>
      <div id="solWin" class="win-banner hidden">
        <h3>🎉 Solitaire Victory!</h3>
        <p>All four foundations complete! Tap New Deal for another game.</p>
      </div>

      <div class="card-table-felt">
        <div class="sol-top-row">
        <div class="sol-stock-group">
          <button id="solStock" class="sol-slot sol-back"></button>
          <div id="solWaste" class="sol-slot"></div>
        </div>
        <div id="solFoundations" class="sol-fnd-group"></div>
      </div>

      <div id="solTableau" class="sol-tableau"></div>
      </div>

      <div class="btn-row" style="margin-top:12px;">
        <button id="solUndo" class="big-btn secondary">↩️ Undo</button>
        <button id="solAuto" class="big-btn gold hidden">✨ Auto-Finish</button>
        <button id="solNew" class="big-btn primary">New Deal</button>
      </div>
    </div>
  `;

  const statusEl = container.querySelector('#solStatus');
  const winEl = container.querySelector('#solWin');
  const stockEl = container.querySelector('#solStock');
  const wasteEl = container.querySelector('#solWaste');
  const fndEl = container.querySelector('#solFoundations');
  const tabEl = container.querySelector('#solTableau');
  const drawBtn = container.querySelector('#solDrawMode');
  const autoBtn = container.querySelector('#solAuto');

  function cloneState() {
    return JSON.parse(JSON.stringify({ stock, waste, foundations, tableau, moves }));
  }
  function pushUndo() {
    undoStack.push(cloneState());
    if (undoStack.length > 40) undoStack.shift();
  }

  function newDeal() {
    const deck = [];
    for (const s of SUITS) {
      for (let r = 1; r <= 13; r++) {
        deck.push({ suit: s.id, sym: s.sym, color: s.color, rank: r, up: false });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    tableau = [[], [], [], [], [], [], []];
    for (let c = 0; c < 7; c++) {
      for (let r = 0; r <= c; r++) {
        const card = deck.pop();
        card.up = (r === c);
        tableau[c].push(card);
      }
    }
    stock = deck;
    waste = [];
    foundations = [[], [], [], []];
    selected = null;
    undoStack = [];
    moves = 0;
    winEl.classList.add('hidden');
    render();
  }

  function canMoveToFoundation(card, fIdx) {
    const pile = foundations[fIdx];
    if (pile.length === 0) return card.rank === 1;
    const top = pile[pile.length - 1];
    return top.suit === card.suit && card.rank === top.rank + 1;
  }

  function canMoveToTableau(card, col) {
    const pile = tableau[col];
    if (pile.length === 0) return card.rank === 13;
    const top = pile[pile.length - 1];
    return top.up && top.color !== card.color && card.rank === top.rank - 1;
  }

  function flipTops() {
    for (let c = 0; c < 7; c++) {
      const p = tableau[c];
      if (p.length > 0 && !p[p.length - 1].up) p[p.length - 1].up = true;
    }
  }

  function tryAutoMove(zone, col, idx) {
    let cards = [];
    if (zone === 'waste') {
      if (waste.length === 0) return false;
      cards = [waste[waste.length - 1]];
    } else if (zone === 'tab') {
      cards = tableau[col].slice(idx);
      if (cards.length === 0 || !cards[0].up) return false;
    } else {
      return false;
    }

    // 1. Try foundation first if single card
    if (cards.length === 1) {
      for (let f = 0; f < 4; f++) {
        if (canMoveToFoundation(cards[0], f)) {
          pushUndo();
          if (zone === 'waste') waste.pop();
          else tableau[col].splice(idx);
          foundations[f].push(cards[0]);
          flipTops();
          moves++;
          sound.match();
          return true;
        }
      }
    }

    // 2. Try non-empty tableau column first, then empty column for Kings
    for (let pass = 0; pass < 2; pass++) {
      for (let tc = 0; tc < 7; tc++) {
        if (zone === 'tab' && tc === col) continue;
        if (pass === 0 && tableau[tc].length === 0) continue;
        if (pass === 1 && tableau[tc].length > 0) continue;
        // Avoid pointless King shuffle from empty-bottom column to another empty column
        if (zone === 'tab' && idx === 0 && tableau[tc].length === 0) continue;
        if (canMoveToTableau(cards[0], tc)) {
          pushUndo();
          if (zone === 'waste') waste.pop();
          else tableau[col].splice(idx);
          tableau[tc].push(...cards);
          flipTops();
          moves++;
          sound.tap();
          return true;
        }
      }
    }
    return false;
  }

  function drawFromStock() {
    pushUndo();
    if (stock.length > 0) {
      const n = Math.min(drawCount, stock.length);
      for (let i = 0; i < n; i++) {
        const c = stock.pop();
        c.up = true;
        waste.push(c);
      }
      moves++;
      sound.tap();
    } else if (waste.length > 0) {
      stock = waste.reverse().map((c) => ({ ...c, up: false }));
      waste = [];
      moves++;
      sound.tap();
    }
    selected = null;
    render();
  }

  function cardEl(card, isSel) {
    const el = document.createElement('div');
    el.className = `sol-card ${card.color}${isSel ? ' sel' : ''}`;
    el.innerHTML = realCardHTML(RANKS[card.rank], card.sym);
    return el;
  }

  function allFaceUp() {
    return stock.length === 0 && waste.length === 0 && tableau.every((p) => p.every((c) => c.up));
  }

  function autoCompleteStep() {
    let movedAny = false;
    for (let c = 0; c < 7; c++) {
      const p = tableau[c];
      if (p.length === 0) continue;
      const top = p[p.length - 1];
      for (let f = 0; f < 4; f++) {
        if (canMoveToFoundation(top, f)) {
          p.pop();
          foundations[f].push(top);
          moves++;
          movedAny = true;
          sound.match();
          break;
        }
      }
      if (movedAny) break;
    }
    render();
    if (movedAny && foundations.reduce((a, b) => a + b.length, 0) < 52) {
      setTimeout(autoCompleteStep, 90);
    }
  }

  function render() {
    persistSolitaire();
    const fTotal = foundations.reduce((a, b) => a + b.length, 0);
    statusEl.innerHTML = `<span>Foundations: ${fTotal} / 52</span><span>Moves: ${moves}</span>`;
    if (fTotal === 52) {
      winEl.classList.remove('hidden');
      sound.win();
    }
    autoBtn.classList.toggle('hidden', !allFaceUp() || fTotal === 52);

    // Stock
    stockEl.className = 'sol-slot ' + (stock.length > 0 ? 'sol-back' : 'sol-empty');
    stockEl.textContent = stock.length > 0 ? `${stock.length}` : '↺';

    // Waste
    wasteEl.innerHTML = '';
    if (waste.length > 0) {
      const top = waste[waste.length - 1];
      const isSel = selected && selected.zone === 'waste';
      const el = cardEl(top, isSel);
      el.addEventListener('click', () => {
        if (!tryAutoMove('waste', 0, 0)) {
          selected = isSel ? null : { zone: 'waste' };
          sound.tap();
        } else {
          selected = null;
        }
        render();
      });
      wasteEl.appendChild(el);
    }

    // Foundations
    fndEl.innerHTML = '';
    const fHints = ['♥', '♦', '♠', '♣'];
    foundations.forEach((pile, fIdx) => {
      const slot = document.createElement('div');
      slot.className = 'sol-slot sol-fnd';
      if (pile.length === 0) {
        slot.textContent = fHints[fIdx];
      } else {
        slot.appendChild(cardEl(pile[pile.length - 1], false));
      }
      slot.addEventListener('click', () => {
        if (!selected) return;
        let card = null;
        if (selected.zone === 'waste' && waste.length > 0) card = waste[waste.length - 1];
        if (selected.zone === 'tab' && selected.idx === tableau[selected.col].length - 1) card = tableau[selected.col][selected.idx];
        if (card && canMoveToFoundation(card, fIdx)) {
          pushUndo();
          if (selected.zone === 'waste') waste.pop();
          else tableau[selected.col].pop();
          foundations[fIdx].push(card);
          flipTops();
          moves++;
          selected = null;
          sound.match();
          render();
        }
      });
      fndEl.appendChild(slot);
    });

    // Tableau
    tabEl.innerHTML = '';
    tableau.forEach((pile, col) => {
      const colEl = document.createElement('div');
      colEl.className = 'sol-col';
      if (pile.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'sol-slot sol-empty';
        empty.textContent = 'K';
        empty.addEventListener('click', () => {
          if (!selected) return;
          const cards = selected.zone === 'waste' ? [waste[waste.length - 1]] : tableau[selected.col].slice(selected.idx);
          if (cards[0] && canMoveToTableau(cards[0], col)) {
            pushUndo();
            if (selected.zone === 'waste') waste.pop();
            else tableau[selected.col].splice(selected.idx);
            tableau[col].push(...cards);
            flipTops();
            moves++;
            selected = null;
            sound.tap();
            render();
          }
        });
        colEl.appendChild(empty);
      } else {
        pile.forEach((card, idx) => {
          const wrap = document.createElement('div');
          wrap.className = 'sol-stack-item';
          wrap.style.top = `${idx * (card.up ? 28 : 12)}px`;
          if (!card.up) {
            const back = document.createElement('div');
            back.className = 'sol-card sol-back-card';
            wrap.appendChild(back);
          } else {
            const isSel = selected && selected.zone === 'tab' && selected.col === col && idx >= selected.idx;
            const el = cardEl(card, isSel);
            el.addEventListener('click', (e) => {
              e.stopPropagation();
              if (selected && !(selected.zone === 'tab' && selected.col === col)) {
                const cards = selected.zone === 'waste' ? [waste[waste.length - 1]] : tableau[selected.col].slice(selected.idx);
                if (cards[0] && canMoveToTableau(cards[0], col)) {
                  pushUndo();
                  if (selected.zone === 'waste') waste.pop();
                  else tableau[selected.col].splice(selected.idx);
                  tableau[col].push(...cards);
                  flipTops();
                  moves++;
                  selected = null;
                  sound.tap();
                  render();
                  return;
                }
              }
              if (tryAutoMove('tab', col, idx)) {
                selected = null;
              } else {
                selected = (selected && selected.zone === 'tab' && selected.col === col && selected.idx === idx)
                  ? null
                  : { zone: 'tab', col, idx };
                sound.tap();
              }
              render();
            });
            wrap.appendChild(el);
          }
          colEl.appendChild(wrap);
        });
        colEl.style.minHeight = `${120 + pile.length * 28}px`;
      }
      tabEl.appendChild(colEl);
    });
  }

  stockEl.addEventListener('click', drawFromStock);
  drawBtn.addEventListener('click', () => {
    drawCount = drawCount === 1 ? 3 : 1;
    drawBtn.textContent = `Draw ${drawCount}`;
    sound.tap();
    newDeal();
  });
  container.querySelector('#solUndo').addEventListener('click', () => {
    if (undoStack.length === 0) return;
    const prev = undoStack.pop();
    stock = prev.stock; waste = prev.waste; foundations = prev.foundations; tableau = prev.tableau; moves = prev.moves;
    selected = null;
    sound.tap();
    render();
  });
  autoBtn.addEventListener('click', autoCompleteStep);
  container.querySelector('#solNew').addEventListener('click', () => {
    sound.tap();
    newDeal();
  });

  (async () => {
    const saved = await loadGameState('solitaire_state');
    if (!alive) return;
    if (saved && Array.isArray(saved.tableau) && saved.tableau.length === 7) {
      drawCount = saved.drawCount === 3 ? 3 : 1;
      drawBtn.textContent = drawCount === 1 ? 'Draw 1' : 'Draw 3';
      stock = saved.stock || [];
      waste = saved.waste || [];
      foundations = saved.foundations || [[], [], [], []];
      tableau = saved.tableau;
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
