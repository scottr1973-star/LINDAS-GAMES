import { sound } from './sound.js';
import { saveGameState, loadGameState } from './storage.js';

const QUOTES = [
  { text: 'KEEP YOUR FACE ALWAYS TOWARD THE SUNSHINE AND SHADOWS WILL FALL BEHIND YOU', author: 'Walt Whitman' },
  { text: 'THE EARTH LAUGHS IN FLOWERS', author: 'Ralph Waldo Emerson' },
  { text: 'TO PLANT A GARDEN IS TO BELIEVE IN TOMORROW', author: 'Audrey Hepburn' },
  { text: 'IN EVERY WALK WITH NATURE ONE RECEIVES FAR MORE THAN HE SEEKS', author: 'John Muir' },
  { text: 'HAPPINESS IS A WARM CUP OF TEA AND A GOOD BOOK', author: 'Old Proverb' },
  { text: 'WHERE FLOWERS BLOOM SO DOES HOPE', author: 'Lady Bird Johnson' },
  { text: 'KINDNESS IS THE SUNSHINE IN WHICH VIRTUE GROWS', author: 'Robert Green Ingersoll' },
  { text: 'A FRIEND IS ONE OF THE NICEST THINGS YOU CAN HAVE', author: 'Winnie the Pooh' },
  { text: 'THE BEST TIME TO PLANT A TREE WAS TWENTY YEARS AGO THE SECOND BEST TIME IS NOW', author: 'Chinese Proverb' },
  { text: 'LOOK DEEP INTO NATURE AND THEN YOU WILL UNDERSTAND EVERYTHING BETTER', author: 'Albert Einstein' },
  { text: 'EVERY DAY MAY NOT BE GOOD BUT THERE IS SOMETHING GOOD IN EVERY DAY', author: 'Alice Morse Earle' },
  { text: 'BLOOM WHERE YOU ARE PLANTED', author: 'Classic Saying' },
  { text: 'A LITTLE SUNSHINE GOES A LONG WAY ON A CLOUDY MORNING', author: 'Parlor Proverb' },
  { text: 'THERE ARE ALWAYS FLOWERS FOR THOSE WHO WANT TO SEE THEM', author: 'Henri Matisse' },
  { text: 'GRATITUDE TURNS WHAT WE HAVE INTO ENOUGH', author: 'Aesop' },
  { text: 'PEACE COMES FROM WITHIN DO NOT SEEK IT WITHOUT', author: 'Classic Wisdom' },
  { text: 'THE ROBIN SINGS BRIGHTEST RIGHT AFTER THE RAIN', author: 'Garden Lore' },
  { text: 'STITCH BY STITCH THE QUILT OF A GOOD LIFE IS MADE', author: 'Folk Proverb' }
];

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function makeCipher() {
  // Derangement so no letter maps to itself
  let shuffled = ALPHA.slice();
  let ok = false;
  while (!ok) {
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    ok = shuffled.every((ch, i) => ch !== ALPHA[i]);
  }
  const enc = {};
  ALPHA.forEach((ch, i) => { enc[ch] = shuffled[i]; });
  return enc;
}

export function mountCryptogram(container) {
  let qIdx = 0;
  let enc = {};
  let guesses = {}; // cipherLetter -> guessedPlainLetter
  let selectedCipher = null;
  let solvedCount = 0;
  let alive = true;
  function persistCrypto() {
    saveGameState('cryptogram_state', { qIdx, enc, guesses, solvedCount });
  }

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">Quote Cryptogram</h2>
        <button id="crNext" class="big-btn gold" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">Next Quote ▶</button>
      </div>
      <p class="game-tip">Each code letter stands for one real letter. Tap a blank tile, then tap the letter you think belongs there!</p>

      <div id="crStatus" class="status-bar"></div>
      <div id="crWin" class="win-banner hidden">
        <h3>🎉 Quote Decoded!</h3>
        <p id="crAuthor"></p>
      </div>

      <div id="crBoard" class="crypto-board"></div>
      <div id="crKeys" class="crypto-keys"></div>

      <div class="btn-row" style="margin-top:10px;">
        <button id="crHint" class="big-btn primary">💡 Reveal One Letter</button>
        <button id="crClear" class="big-btn secondary">Clear Guesses</button>
      </div>
    </div>
  `;

  const statusEl = container.querySelector('#crStatus');
  const winEl = container.querySelector('#crWin');
  const authorEl = container.querySelector('#crAuthor');
  const boardEl = container.querySelector('#crBoard');
  const keysEl = container.querySelector('#crKeys');

  function startQuote() {
    enc = makeCipher();
    guesses = {};
    winEl.classList.add('hidden');

    // Pre-reveal 2 helpful letters so every quote has a pleasant foothold!
    const text = QUOTES[qIdx].text;
    const uniq = [...new Set(text.replace(/[^A-Z]/g, '').split(''))];
    for (let k = 0; k < Math.min(2, uniq.length); k++) {
      const ch = uniq[Math.floor(Math.random() * uniq.length)];
      guesses[enc[ch]] = ch;
    }

    // Select first unsolved cipher letter
    selectedCipher = null;
    for (const ch of text) {
      if (ch >= 'A' && ch <= 'Z' && !guesses[enc[ch]]) {
        selectedCipher = enc[ch];
        break;
      }
    }
    render();
  }

  function isSolved() {
    const text = QUOTES[qIdx].text;
    for (const ch of text) {
      if (ch >= 'A' && ch <= 'Z') {
        if (guesses[enc[ch]] !== ch) return false;
      }
    }
    return true;
  }

  function render() {
    const q = QUOTES[qIdx];
    const usedPlain = new Set(Object.values(guesses));
    statusEl.innerHTML = `<span>Quote ${qIdx + 1} of ${QUOTES.length}</span><span>Solved: ${solvedCount}</span>`;

    persistCrypto();
    boardEl.innerHTML = '';
    const words = q.text.split(' ');
    words.forEach((word) => {
      const wEl = document.createElement('div');
      wEl.className = 'crypto-word';
      for (const ch of word) {
        const cChar = enc[ch];
        const tile = document.createElement('button');
        tile.className = 'crypto-tile' + (cChar === selectedCipher ? ' active' : '') + (guesses[cChar] ? ' filled' : '');
        tile.innerHTML = `<span class="cr-guess">${guesses[cChar] || ''}</span><span class="cr-code">${cChar}</span>`;
        tile.addEventListener('click', () => {
          selectedCipher = cChar;
          sound.tap();
          render();
        });
        wEl.appendChild(tile);
      }
      boardEl.appendChild(wEl);
    });

    keysEl.innerHTML = '';
    ALPHA.forEach((letter) => {
      const b = document.createElement('button');
      b.className = 'cr-key' + (usedPlain.has(letter) ? ' used' : '');
      b.textContent = letter;
      b.addEventListener('click', () => {
        if (!selectedCipher) return;
        // If another cipher already used this letter, clear that assignment cleanly
        for (const k of Object.keys(guesses)) {
          if (guesses[k] === letter) delete guesses[k];
        }
        guesses[selectedCipher] = letter;
        sound.tap();
        if (isSolved()) {
          solvedCount++;
          authorEl.textContent = `— ${q.author}`;
          winEl.classList.remove('hidden');
          sound.win();
        } else {
          // Jump to next blank cipher letter
          for (const ch of q.text) {
            if (ch >= 'A' && ch <= 'Z' && !guesses[enc[ch]]) {
              selectedCipher = enc[ch];
              break;
            }
          }
        }
        render();
      });
      keysEl.appendChild(b);
    });

    const del = document.createElement('button');
    del.className = 'cr-key erase';
    del.textContent = '⌫';
    del.addEventListener('click', () => {
      if (selectedCipher && guesses[selectedCipher]) {
        delete guesses[selectedCipher];
        sound.tap();
        render();
      }
    });
    keysEl.appendChild(del);
  }

  container.querySelector('#crHint').addEventListener('click', () => {
    const q = QUOTES[qIdx];
    const targetCipher = (selectedCipher && Object.keys(enc).find((k) => enc[k] === selectedCipher && guesses[selectedCipher] !== k))
      ? selectedCipher
      : null;

    let plainToReveal = null;
    if (targetCipher) {
      plainToReveal = Object.keys(enc).find((k) => enc[k] === targetCipher);
    } else {
      for (const ch of q.text) {
        if (ch >= 'A' && ch <= 'Z' && guesses[enc[ch]] !== ch) {
          plainToReveal = ch;
          break;
        }
      }
    }
    if (!plainToReveal) return;
    for (const k of Object.keys(guesses)) {
      if (guesses[k] === plainToReveal) delete guesses[k];
    }
    guesses[enc[plainToReveal]] = plainToReveal;
    selectedCipher = enc[plainToReveal];
    sound.match();
    if (isSolved()) {
      solvedCount++;
      authorEl.textContent = `— ${q.author}`;
      winEl.classList.remove('hidden');
      sound.win();
    }
    render();
  });

  container.querySelector('#crClear').addEventListener('click', () => {
    guesses = {};
    winEl.classList.add('hidden');
    sound.tap();
    render();
  });

  container.querySelector('#crNext').addEventListener('click', () => {
    qIdx = (qIdx + 1) % QUOTES.length;
    sound.tap();
    startQuote();
  });

  (async () => {
    const saved = await loadGameState('cryptogram_state');
    if (!alive) return;
    if (saved && saved.enc && typeof saved.qIdx === 'number' && saved.qIdx < QUOTES.length) {
      qIdx = saved.qIdx;
      enc = saved.enc;
      guesses = saved.guesses || {};
      solvedCount = saved.solvedCount || 0;
      selectedCipher = null;
      for (const ch of QUOTES[qIdx].text) {
        if (ch >= 'A' && ch <= 'Z' && !guesses[enc[ch]]) { selectedCipher = enc[ch]; break; }
      }
      if (isSolved()) {
        authorEl.textContent = `— ${QUOTES[qIdx].author}`;
        winEl.classList.remove('hidden');
      }
      render();
    } else {
      startQuote();
    }
  })();
  return () => { alive = false; };
}
