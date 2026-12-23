import { sound } from './sound.js';
import { saveGameState, loadGameState } from './storage.js';

const GARDEN_CARDS = [
  { id: 'rose',   emoji: '🌹', word: 'Rose' },
  { id: 'sun',    emoji: '🌻', word: 'Sunflower' },
  { id: 'bird',   emoji: '🐦', word: 'Bluebird' },
  { id: 'bfly',   emoji: '🦋', word: 'Butterfly' },
  { id: 'cat',    emoji: '🐱', word: 'Tabby' },
  { id: 'tea',    emoji: '🫖', word: 'Teapot' },
  { id: 'tulip',  emoji: '🌷', word: 'Tulip' },
  { id: 'house',  emoji: '🏡', word: 'Cottage' }
];

export function mountMemory(container) {
  let pairs = 6; // 6 (3x4) or 8 (4x4)
  let deck = [];
  let flipped = [];
  let matched = new Set();
  let busy = false;
  let tries = 0;
  let alive = true;
  function persistMemory() {
    if (deck.length) saveGameState('memory_state', { pairs, deck, matched: [...matched], tries });
  }

  function setup() {
    const chosen = GARDEN_CARDS.slice(0, pairs);
    deck = [...chosen, ...chosen].map((item, idx) => ({ ...item, uid: idx }));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    flipped = [];
    matched = new Set();
    busy = false;
    tries = 0;
  }

  function render() {
    persistMemory();
    const won = matched.size === pairs;
    const cols = pairs === 6 ? 3 : 4;

    container.innerHTML = `
      <div class="game-panel">
        <div class="game-header">
          <h2 class="game-title">Garden Memory</h2>
        </div>
        <p class="game-tip">Tap two cards to flip them over and find matching garden pairs!</p>

        <div class="btn-row">
          <button class="big-btn ${pairs === 6 ? 'active' : 'secondary'}" data-pairs="6">Easy (6 Pairs)</button>
          <button class="big-btn ${pairs === 8 ? 'active' : 'secondary'}" data-pairs="8">Classic (8 Pairs)</button>
        </div>

        <div class="status-bar">
          <span>Pairs Found: ${matched.size} / ${pairs}</span>
          <span>Turns: ${tries}</span>
        </div>

        ${won ? `
          <div class="win-banner">
            <h3>Marvelous Memory!</h3>
            <p>You found all ${pairs} garden pairs in ${tries} turns!</p>
            <button id="memAgain" class="big-btn gold">Play Again</button>
          </div>
        ` : ''}

        <div class="memory-grid" style="grid-template-columns:repeat(${cols},1fr);">
          ${deck.map((card, idx) => {
            const isUp = flipped.includes(idx) || matched.has(card.id);
            const cls = `mem-card ${isUp ? 'flipped' : ''} ${matched.has(card.id) ? 'matched' : ''}`;
            return `
              <button class="${cls}" data-idx="${idx}">
                ${isUp
                  ? `<span class="mem-emoji">${card.emoji}</span><span class="mem-word">${card.word}</span>`
                  : '🌿'}
              </button>
            `;
          }).join('')}
        </div>

        <div class="btn-row">
          <button id="memReset" class="big-btn secondary">🔀 New Deal</button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-pairs]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pairs = Number(btn.dataset.pairs);
        sound.tap();
        setup();
        render();
      });
    });

    const again = container.querySelector('#memAgain');
    if (again) again.addEventListener('click', () => { sound.tap(); setup(); render(); });
    container.querySelector('#memReset').addEventListener('click', () => { sound.tap(); setup(); render(); });

    container.querySelectorAll('.mem-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (busy) return;
        const idx = Number(btn.dataset.idx);
        const card = deck[idx];
        if (matched.has(card.id) || flipped.includes(idx)) return;

        flipped.push(idx);
        sound.tap();
        render();

        if (flipped.length === 2) {
          tries++;
          const [a, b] = flipped;
          if (deck[a].id === deck[b].id) {
            matched.add(deck[a].id);
            flipped = [];
            if (matched.size === pairs) sound.win();
            else sound.match();
            render();
          } else {
            busy = true;
            setTimeout(() => {
              flipped = [];
              busy = false;
              render();
            }, 900);
          }
        }
      });
    });
  }

  (async () => {
    const saved = await loadGameState('memory_state');
    if (!alive) return;
    if (saved && Array.isArray(saved.deck) && saved.deck.length > 0) {
      pairs = saved.pairs === 8 ? 8 : 6;
      deck = saved.deck;
      matched = new Set(saved.matched || []);
      tries = saved.tries || 0;
      flipped = [];
      busy = false;
      render();
    } else {
      setup();
      render();
    }
  })();
  return () => { alive = false; };
}
