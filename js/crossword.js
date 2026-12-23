import { sound } from './sound.js';
import { saveGameState, loadGameState } from './storage.js';

// 6 Mathematically Verified 7x7 Classic 180°-Symmetric Newspaper Crosswords
// '#' represents a solid black square. Every white square is double-checked (both Across & Down).
const CROSSWORDS = [
  {
    title: 'Wildflowers',
    edition: 'No. 1 • Garden Edition',
    grid: [
      'SERF###',
      'OVAL###',
      'DECOR##',
      '##EWE##',
      '##REBAR',
      '###REPO',
      '###SLED'
    ],
    across: {
      1: 'Medieval farmworker of old',
      5: 'Egg-shaped frame or racetrack',
      6: 'Curtains, cushions, and parlor style',
      8: 'Mother sheep in a sunny pasture',
      9: 'Steel rod reinforcing concrete',
      12: 'Short for a reclaimed vehicle',
      13: 'Winter runner for snowy hills'
    },
    down: {
      1: 'Fresh rolls of green lawn turf',
      2: 'Night before a holiday',
      3: 'Fast runner on a track',
      4: 'Garden blooms in bright colors',
      7: 'Independent spirit who breaks the mold',
      10: 'Gorilla or chimpanzee',
      11: 'Fishing pole or curtain bar'
    }
  },
  {
    title: 'Seaside Breeze',
    edition: 'No. 2 • Coastal Edition',
    grid: [
      'OOPS###',
      'FIRE###',
      'FLOAT##',
      '##USE##',
      '##DIRGE',
      '###DRAW',
      '###EASE'
    ],
    across: {
      1: '"Whoops, my mistake!"',
      5: 'Cozy blaze in the hearth',
      6: 'Drift gently on calm water',
      8: 'Put a kitchen tool to work',
      9: 'Slow, solemn piece of music',
      12: 'Sketch with pencil or charcoal',
      13: 'Relaxed comfort and grace'
    },
    down: {
      1: 'Switched away from "on"',
      2: 'Olive or canola in the pantry',
      3: 'Beaming with joy over a grandchild',
      4: 'Breezy oceanfront getaway',
      7: 'Latin word for "earth" (as in ___ cotta)',
      10: 'Fuel for a stove or road trip',
      11: 'Woolly female sheep'
    }
  },
  {
    title: 'Country Orchard',
    edition: 'No. 3 • Harvest Edition',
    grid: [
      'POLO###',
      'ODOR###',
      'PEACE##',
      '##THE##',
      '##HAREM',
      '###RILE',
      '###DEFT'
    ],
    across: {
      1: 'Collared knit shirt or horseback sport',
      5: 'Distinctive scent in the air',
      6: 'Quiet calm and harmony',
      8: 'Most common word in English',
      9: 'Historic palace women\'s quarters',
      12: 'Stir up or annoy a little',
      13: 'Skillful and nimble with the hands'
    },
    down: {
      1: 'Crisp sound of a soap bubble bursting',
      2: 'Poem written in praise of something',
      3: 'Reluctant or unwilling',
      4: 'Sunny grove of apple and peach trees',
      7: 'Spooky or mysterious in the mist',
      10: 'Tiny helper in Santa\'s workshop',
      11: 'Greeted a friend at the café'
    }
  },
  {
    title: 'Afternoon Tea',
    edition: 'No. 4 • Parlor Edition',
    grid: [
      'WATT###',
      'ACRE###',
      'STEAD##',
      '##ATE##',
      '##TILDE',
      '###MAIN',
      '###EYED'
    ],
    across: {
      1: 'Unit of brightness on a light bulb',
      5: 'Measure of rolling farmland',
      6: 'Serve in good ___ (be very helpful)',
      8: 'Enjoyed a warm slice of pie',
      9: 'Wavy accent mark over an "n"',
      12: 'Town\'s central shopping street',
      13: 'Looked closely at a display'
    },
    down: {
      1: 'Past tense of "is"',
      2: 'Play a part on stage',
      3: 'Special sweet or afternoon cookie',
      4: 'Cozy four-o\'clock cup and scone hour',
      7: 'Brief pause or late arrival',
      10: 'Single cube rolled in a board game',
      11: 'Final page of a good novel'
    }
  },
  {
    title: 'Sunlit Meadows',
    edition: 'No. 5 • Countryside Edition',
    grid: [
      'WARM###',
      'ALOE###',
      'REBAR##',
      '##ODE##',
      '##TONAL',
      '###WAGE',
      '###SLED'
    ],
    across: {
      1: 'Toasty and snug, like a fresh quilt',
      5: 'Soothing green windowsill succulent',
      6: 'Iron bar set inside concrete',
      8: 'Lyrical tribute poem',
      9: 'Relating to musical key and pitch',
      12: 'Hourly pay for a day\'s work',
      13: 'Wooden coaster for snowy slopes'
    },
    down: {
      1: 'Classic two-player card game',
      2: 'Amber brew at a country pub',
      3: 'Friendly mechanical helper',
      4: 'Open grassy fields full of clover',
      7: 'Medical word relating to the kidneys',
      10: 'Number of candles on a birthday cake',
      11: 'Guided the way down the trail'
    }
  },
  {
    title: 'Classic Sonnets',
    edition: 'No. 6 • Library Edition',
    grid: [
      'POTS###',
      'EURO###',
      'WRONG##',
      '##ONE##',
      '##PENAL',
      '###TILE',
      '###SEED'
    ],
    across: {
      1: 'Clay planters on a sunny patio',
      5: 'Currency spent in Paris and Rome',
      6: 'Not right; incorrect',
      8: 'First number on a clock face',
      9: 'Relating to legal codes and courts',
      12: 'Glazed ceramic square or Mahjong piece',
      13: 'Tiny kernel planted in spring soil'
    },
    down: {
      1: 'Wooden bench in a country chapel',
      2: 'Belonging to you and me',
      3: 'Group of scouts or actors',
      4: 'Fourteen-line Shakespearean poems',
      7: 'Wish-granting spirit from a magic lamp',
      10: 'Ginger ___ (bubbly soda)',
      11: 'Showed the way forward'
    }
  }
];

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// Compute standard newspaper crossword numbering & word spans for any grid with '#' blocks
function analyzeGrid(grid) {
  const R = grid.length;
  const C = grid[0].length;
  const nums = Array.from({ length: R }, () => Array(C).fill(0));
  const acrossWords = {}; // num -> { num, cells: [[r,c], ...] }
  const downWords = {};
  const cellToAcross = Array.from({ length: R }, () => Array(C).fill(0));
  const cellToDown = Array.from({ length: R }, () => Array(C).fill(0));

  let nextNum = 1;
  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      if (grid[r][c] === '#') continue;
      const startsAcross = (c === 0 || grid[r][c - 1] === '#') && (c + 1 < C && grid[r][c + 1] !== '#');
      const startsDown = (r === 0 || grid[r - 1][c] === '#') && (r + 1 < R && grid[r + 1][c] !== '#');
      if (startsAcross || startsDown) {
        const num = nextNum++;
        nums[r][c] = num;
        if (startsAcross) {
          const cells = [];
          for (let cc = c; cc < C && grid[r][cc] !== '#'; cc++) {
            cells.push([r, cc]);
            cellToAcross[r][cc] = num;
          }
          acrossWords[num] = { num, cells };
        }
        if (startsDown) {
          const cells = [];
          for (let rr = r; rr < R && grid[rr][c] !== '#'; rr++) {
            cells.push([rr, c]);
            cellToDown[rr][c] = num;
          }
          downWords[num] = { num, cells };
        }
      }
    }
  }
  return { R, C, nums, acrossWords, downWords, cellToAcross, cellToDown };
}

export function mountCrossword(container) {
  let pIdx = 0;
  let meta = null;
  let values = [];
  let checkMarks = []; // '' | 'ok' | 'bad'
  let selR = 0;
  let selC = 0;
  let dir = 'A'; // 'A' across, 'D' down
  let alive = true;
  let allProgress = {}; // pIdx -> { values, checkMarks }

  container.innerHTML = `
    <div class="game-panel cw-panel">
      <div class="game-header">
        <h2 class="game-title">Classic Crossword</h2>
        <button id="cwNext" class="big-btn gold" style="flex:0 0 auto;min-height:44px;padding:6px 14px;">Next Puzzle ▶</button>
      </div>

      <div id="cwWin" class="win-banner hidden">
        <h3>🎉 Crossword Solved!</h3>
        <p>Every word across and down is complete. Tap Next Puzzle for the next edition!</p>
      </div>

      <div class="cw-paper-card">
        <div class="cw-paper-head">
          <div class="cw-paper-masthead">THE SUNLIT PARLOR CROSSWORD</div>
          <div id="cwPaperMeta" class="cw-paper-sub"></div>
        </div>

        <div id="cwClueBanner" class="cw-clue-banner"></div>
        <div id="cwBoard" class="cw-board" role="grid" aria-label="Crossword puzzle grid"></div>
      </div>

      <div id="cwKeys" class="crypto-keys cw-keys"></div>

      <div class="btn-row" style="margin-top:10px;">
        <button id="cwDir" class="big-btn secondary">Across →</button>
        <button id="cwCheck" class="big-btn secondary">✓ Check Word</button>
        <button id="cwHint" class="big-btn primary">💡 Reveal</button>
        <button id="cwClear" class="big-btn secondary">Clear</button>
      </div>

      <div id="cwCluesList" class="cw-clues-list"></div>
    </div>
  `;

  const paperMetaEl = container.querySelector('#cwPaperMeta');
  const winEl = container.querySelector('#cwWin');
  const clueBanner = container.querySelector('#cwClueBanner');
  const boardEl = container.querySelector('#cwBoard');
  const cluesList = container.querySelector('#cwCluesList');
  const keysEl = container.querySelector('#cwKeys');
  const dirBtn = container.querySelector('#cwDir');

  function findFirstWhite(grid) {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[0].length; c++) {
        if (grid[r][c] !== '#') return [r, c];
      }
    }
    return [0, 0];
  }

  function persistCrossword() {
    allProgress[pIdx] = { values, checkMarks };
    saveGameState('crossword_state', { pIdx, allProgress });
  }

  function startPuzzle(forceClear = false) {
    const p = CROSSWORDS[pIdx];
    meta = analyzeGrid(p.grid);
    const saved = !forceClear && allProgress[pIdx];
    if (saved && Array.isArray(saved.values) && saved.values.length === meta.R) {
      values = saved.values.map((row) => row.slice());
      checkMarks = (saved.checkMarks && saved.checkMarks.length === meta.R)
        ? saved.checkMarks.map((row) => row.slice())
        : Array.from({ length: meta.R }, () => Array(meta.C).fill(''));
    } else {
      values = Array.from({ length: meta.R }, () => Array(meta.C).fill(''));
      checkMarks = Array.from({ length: meta.R }, () => Array(meta.C).fill(''));
    }
    const [fr, fc] = findFirstWhite(p.grid);
    selR = fr;
    selC = fc;
    dir = meta.cellToAcross[selR][selC] ? 'A' : 'D';
    winEl.classList.toggle('hidden', !checkSolved());
    persistCrossword();
    render();
  }

  function getActiveWordObj() {
    const num = dir === 'A' ? meta.cellToAcross[selR][selC] : meta.cellToDown[selR][selC];
    if (dir === 'A' && num) return meta.acrossWords[num];
    if (dir === 'D' && num) return meta.downWords[num];
    // Fallback to other direction if cell only belongs to one
    const alt = dir === 'A' ? meta.cellToDown[selR][selC] : meta.cellToAcross[selR][selC];
    if (alt) {
      dir = dir === 'A' ? 'D' : 'A';
      return dir === 'A' ? meta.acrossWords[alt] : meta.downWords[alt];
    }
    return null;
  }

  function checkSolved() {
    const p = CROSSWORDS[pIdx];
    for (let r = 0; r < meta.R; r++) {
      for (let c = 0; c < meta.C; c++) {
        if (p.grid[r][c] === '#') continue;
        if (values[r][c] !== p.grid[r][c]) return false;
      }
    }
    return true;
  }

  function inputLetter(ch) {
    const p = CROSSWORDS[pIdx];
    if (p.grid[selR][selC] === '#') return;
    values[selR][selC] = ch;
    checkMarks[selR][selC] = '';
    sound.tap();
    if (checkSolved()) {
      for (let r = 0; r < meta.R; r++) {
        for (let c = 0; c < meta.C; c++) {
          if (p.grid[r][c] !== '#') checkMarks[r][c] = 'ok';
        }
      }
      winEl.classList.remove('hidden');
      sound.win();
    } else {
      const word = getActiveWordObj();
      if (word) {
        const idx = word.cells.findIndex(([r, c]) => r === selR && c === selC);
        if (idx >= 0 && idx + 1 < word.cells.length) {
          [selR, selC] = word.cells[idx + 1];
        }
      }
    }
    persistCrossword();
    render();
  }

  function handleBackspace() {
    const p = CROSSWORDS[pIdx];
    if (p.grid[selR][selC] === '#') return;
    if (values[selR][selC]) {
      values[selR][selC] = '';
      checkMarks[selR][selC] = '';
    } else {
      const word = getActiveWordObj();
      if (word) {
        const idx = word.cells.findIndex(([r, c]) => r === selR && c === selC);
        if (idx > 0) {
          [selR, selC] = word.cells[idx - 1];
          values[selR][selC] = '';
          checkMarks[selR][selC] = '';
        }
      }
    }
    persistCrossword();
    sound.tap();
    render();
  }

  function jumpToClue(targetDir, num) {
    const word = targetDir === 'A' ? meta.acrossWords[num] : meta.downWords[num];
    if (!word) return;
    dir = targetDir;
    // Jump to first empty cell in that word, or start of word if all filled
    const empty = word.cells.find(([r, c]) => !values[r][c]);
    [selR, selC] = empty || word.cells[0];
    sound.tap();
    render();
  }

  function render() {
    const p = CROSSWORDS[pIdx];
    const activeWord = getActiveWordObj();
    const activeNum = activeWord ? activeWord.num : 0;
    const activeCells = new Set(activeWord ? activeWord.cells.map(([r, c]) => `${r},${c}`) : []);

    paperMetaEl.innerHTML = `<span><strong>${p.title}</strong></span><span>${p.edition}</span>`;

    const clueText = dir === 'A' ? (p.across[activeNum] || '') : (p.down[activeNum] || '');
    const wordLen = activeWord ? activeWord.cells.length : 0;
    clueBanner.innerHTML = `<span class="cw-banner-tag">${activeNum} ${dir === 'A' ? 'ACROSS' : 'DOWN'}</span> <span class="cw-banner-text">${clueText} <em>(${wordLen})</em></span>`;
    dirBtn.textContent = dir === 'A' ? 'Across →' : 'Down ↓';

    // Render authentic crisp black-and-white newspaper grid
    boardEl.style.gridTemplateColumns = `repeat(${meta.C}, 1fr)`;
    boardEl.innerHTML = '';
    for (let r = 0; r < meta.R; r++) {
      for (let c = 0; c < meta.C; c++) {
        if (p.grid[r][c] === '#') {
          const blk = document.createElement('div');
          blk.className = 'cw-cell black';
          blk.setAttribute('aria-hidden', 'true');
          boardEl.appendChild(blk);
          continue;
        }
        const cell = document.createElement('button');
        cell.type = 'button';
        const isSel = r === selR && c === selC;
        const inWord = activeCells.has(`${r},${c}`);
        const mark = checkMarks[r][c];
        let cls = 'cw-cell';
        if (isSel) cls += ' sel';
        else if (inWord) cls += ' word';
        if (mark === 'ok') cls += ' ok';
        else if (mark === 'bad') cls += ' bad';
        cell.className = cls;

        const num = meta.nums[r][c];
        cell.innerHTML = `${num ? `<span class="cw-num">${num}</span>` : ''}<span class="cw-ch">${values[r][c]}</span>`;
        cell.addEventListener('click', () => {
          if (r === selR && c === selC) {
            const hasOther = dir === 'A' ? !!meta.cellToDown[r][c] : !!meta.cellToAcross[r][c];
            if (hasOther) dir = dir === 'A' ? 'D' : 'A';
          } else {
            selR = r;
            selC = c;
            if (dir === 'A' && !meta.cellToAcross[r][c]) dir = 'D';
            if (dir === 'D' && !meta.cellToDown[r][c]) dir = 'A';
          }
          sound.tap();
          render();
        });
        boardEl.appendChild(cell);
      }
    }

    // Tappable newspaper-style Across & Down clue columns
    const acrossNums = Object.keys(meta.acrossWords).map(Number).sort((a, b) => a - b);
    const downNums = Object.keys(meta.downWords).map(Number).sort((a, b) => a - b);

    cluesList.innerHTML = '';
    const buildCol = (heading, targetDir, numsList, clueMap) => {
      const col = document.createElement('div');
      col.className = 'cw-col';
      const h = document.createElement('div');
      h.className = 'cw-col-head';
      h.textContent = heading;
      col.appendChild(h);

      numsList.forEach((n) => {
        const word = targetDir === 'A' ? meta.acrossWords[n] : meta.downWords[n];
        const filled = word.cells.every(([rr, cc]) => !!values[rr][cc]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cw-clue-item' +
          (dir === targetDir && activeNum === n ? ' active' : '') +
          (filled ? ' filled' : '');
        btn.innerHTML = `<span class="cw-clue-num">${n}.</span> <span>${clueMap[n] || ''}</span>`;
        btn.addEventListener('click', () => jumpToClue(targetDir, n));
        col.appendChild(btn);
      });
      return col;
    };

    cluesList.appendChild(buildCol('ACROSS', 'A', acrossNums, p.across));
    cluesList.appendChild(buildCol('DOWN', 'D', downNums, p.down));

    // Big on-screen A-Z tap keyboard
    keysEl.innerHTML = '';
    ALPHA.forEach((ch) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cr-key';
      b.textContent = ch;
      b.addEventListener('click', () => inputLetter(ch));
      keysEl.appendChild(b);
    });
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'cr-key erase';
    del.textContent = '⌫';
    del.setAttribute('aria-label', 'Erase letter');
    del.addEventListener('click', handleBackspace);
    keysEl.appendChild(del);
  }

  // Physical keyboard support (for iPad keyboards / desktop)
  function onKeyDown(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[a-zA-Z]$/.test(e.key)) {
      e.preventDefault();
      inputLetter(e.key.toUpperCase());
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      handleBackspace();
    } else if (e.key === ' ') {
      e.preventDefault();
      dir = dir === 'A' ? 'D' : 'A';
      sound.tap();
      render();
    }
  }
  window.addEventListener('keydown', onKeyDown);

  dirBtn.addEventListener('click', () => {
    const hasOther = dir === 'A' ? !!meta.cellToDown[selR][selC] : !!meta.cellToAcross[selR][selC];
    if (hasOther) dir = dir === 'A' ? 'D' : 'A';
    sound.tap();
    render();
  });

  container.querySelector('#cwCheck').addEventListener('click', () => {
    const p = CROSSWORDS[pIdx];
    const word = getActiveWordObj();
    if (!word) return;
    let allGood = true;
    word.cells.forEach(([r, c]) => {
      if (!values[r][c]) {
        checkMarks[r][c] = '';
        allGood = false;
      } else if (values[r][c] === p.grid[r][c]) {
        checkMarks[r][c] = 'ok';
      } else {
        checkMarks[r][c] = 'bad';
        allGood = false;
      }
    });
    if (allGood) sound.match(); else sound.tap();
    persistCrossword();
    render();
  });

  container.querySelector('#cwHint').addEventListener('click', () => {
    const p = CROSSWORDS[pIdx];
    if (p.grid[selR][selC] === '#') return;
    values[selR][selC] = p.grid[selR][selC];
    checkMarks[selR][selC] = 'ok';
    sound.match();
    if (checkSolved()) {
      winEl.classList.remove('hidden');
      sound.win();
    } else {
      const word = getActiveWordObj();
      if (word) {
        const idx = word.cells.findIndex(([r, c]) => r === selR && c === selC);
        if (idx >= 0 && idx + 1 < word.cells.length) {
          [selR, selC] = word.cells[idx + 1];
        }
      }
    }
    persistCrossword();
    render();
  });

  container.querySelector('#cwClear').addEventListener('click', () => {
    sound.tap();
    startPuzzle(true);
  });

  container.querySelector('#cwNext').addEventListener('click', () => {
    pIdx = (pIdx + 1) % CROSSWORDS.length;
    sound.tap();
    startPuzzle();
  });

  (async () => {
    const saved = await loadGameState('crossword_state');
    if (!alive) return;
    if (saved) {
      if (typeof saved.pIdx === 'number' && saved.pIdx >= 0 && saved.pIdx < CROSSWORDS.length) pIdx = saved.pIdx;
      if (saved.allProgress && typeof saved.allProgress === 'object') allProgress = saved.allProgress;
    }
    startPuzzle(false);
  })();
  return () => {
    alive = false;
    window.removeEventListener('keydown', onKeyDown);
  };
}
