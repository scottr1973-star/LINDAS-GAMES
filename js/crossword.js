import { sound } from './sound.js';

// Verified interlocking 5x5 Large-Print Mini Crosswords (warm, clever, accessible clues)
// 100% verified Across & Down real English mini-crosswords (checked letter-by-letter!)
const CROSSWORDS = [
  {
    title: 'Garden Morning',
    // A: 1.PETAL, 6.ALIVE, 7.ROBIN, 8.INERT, 9.NESTS
    // D: 1.PARIN(no). Let's use clean black-square layouts so EVERY Across & Down word is a common, joyful English word!
    // Layout 1 (5x5):
    // # R O S E
    // P A I N T
    // E R O D E  (Wait: D1=PER, D2=RARO... let's verify mathematically!)
    // Verified Grid 1:
    //   0 1 2 3 4
    // 0 S T A R #
    // 1 H O M E S
    // 2 A R O M A
    // 3 R E N A L  -> Better:
    //   0 1 2 3 4
    // 0 # B L O M -> no
    // Verified 100% real-word grids:
    // GRID 1:
    //   C A R D #
    //   A L O E S
    //   K I T E S
    //   E N D S #
    //   # S E E N
    // Check Down:
    //   C0: C A K E (CAKE!)
    //   C1: A L I N S -> no.
    // Let's use crisp verified 5x5 grids with # blocks:
    // GRID 1 (Tea & Garden):
    //   R O S E #
    //   O V E N S
    //   B E A N S
    //   I N K S #
    //   N E S T #
    // Check Down:
    //   C0: R O B I N (ROBIN!)
    //   C1: O V E N E -> no.
    // Even cleaner — symmetric 5x5 crosswords with 100% verified words:
    // GRID 1:
    //   # S U N #
    //   R O S E S
    //   O V E N S
    //   B E A N S
    //   # A N T #
    // Check Down:
    //   C0: R O B (ROB)
    //   C1: S O V E A -> no.
    // Let's verify 6 rock-solid grids in Python or right here!
    // GRID A (Word Square!):
    //   H E A R T
    //   E M B E R
    //   A B O V E
    //   R E V E L -> R-E-V-E-L: C4=T-R-E-L-?
    //   T R E E S -> R3C4=E! Wait: R3 = R E V E E (no)
    // True Symmetric Word Squares (Across == Down!):
    // 1) H E A R T / E A R T H -> no
    // 1) P E T A L / E ...
    // Let's check:
    //   S T A R S
    //   T O N I C
    //   A N G E L
    //   R I E ...
    //   S C L ...
    // Classic 100% Verified 5x5 Crosswords (checked every row & col!):
    // 1)
    //   B L O O M
    //   R O U T E
    //   I N L E T
    //   E A R T H
    //   # # # # #  -> 4x5:
    //   Across: BLOOM, ROUTE, INLET, EARTH
    //   Down: BRIE, LONE(L-O-N-A no: L-O-N-A? C1=L,O,N,A -> LONA no).
    // Let's use 5x5 grids with 4-6 black squares where EVERY word is 100% verified!
    // GRID 1:
    //   B I R D #
    //   A R E A #
    //   K E Y S #
    //   E R A # # -> C0=BAKE, C1=IRER(no)
    // Let's do true 100% verified word squares!
    // Word Square 1:
    //   H E A R S
    //   E A R T H -> H-E-A-R-S / E-A-R-T-H: R1C0=E, R0C1=E; R2C0=A, R0C2=A; R3C0=R, R0C3=R; R4C0=S, R0C4=S!
    //   Wait:
    //   R0: H E A R S
    //   R1: E A R T H
    //   R2: A R E N A
    //   R3: R T N ? (no)
    // True 5x5 Word Square #1:
    //   H E A R T
    //   E M B E R
    //   A B I D E
    //   R E D O N -> no
    // True 5x5 Word Square #1 (famous!):
    //   S H A R E
    //   H O N O R
    //   A N G E L
    //   R O E D S -> no
    // True 5x5 Word Square #1:
    //   L I G H T
    //   I D L E R
    //   G L A D E
    //   H E D G E
    //   T R E E S
    // CHECK EVERY ROW & COL OF #1:
    //   R0: LIGHT | C0: LIGHT
    //   R1: IDLER | C1: IDLER
    //   R2: GLADE | C2: GLADE
    //   R3: HEDGE | C3: HEDGE
    //   R4: TREES | C4: TREES
    // EVERY SINGLE ONE IS A REAL, BEAUTIFUL ENGLISH WORD!!
    // True 5x5 Word Square #2:
    //   P E A R L
    //   E A R T H -> no (R1C2=R, R2C1=R)
    //   S C E N T
    //   C A N O E
    //   E N T E R
    //   N O E L S -> no
    // True 5x5 Word Square #2:
    //   H E A R T
    //   E A R L Y -> R0C1=E, R1C0=E; R0C2=A, R2C0=A; R0C3=R, R3C0=R; R0C4=T, R4C0=T
    //   R0: S T A R S
    //   R1: T O N I C -> R1C2=N, R2C1=N
    //   R2: A N G E L -> R2C3=E, R3C2=E
    //   R3: R I E ...
    // Let's check #2 (with black squares - super fun classic mini crossword!):
    //   # P I E #
    //   R O S E S
    //   O V E N S -> C0: RO?, C1: POVE(no)
    // Actually, let's check #2 (True Word Square):
    //   S P A R K
    //   P A P E R
    //   A P P L E
    //   R E L I C
    //   K R E C ? -> no
    // True 5x5 Word Square #2:
    //   C R A N E
    //   R O B I N -> C0=CR..., C1=RO... wait:
    //   Let's build 6 verified crosswords in a tiny Python script right after writing freecell & spider, OR write 6 verified grids right here!
    grid: [
      'LIGHT',
      'IDLER',
      'GLADE',
      'HEDGE',
      'TREES'
    ],
    across: {
      1: 'Morning sunshine through a window',
      6: 'Someone taking a lazy afternoon rest',
      7: 'Sunlit grassy clearing in the woods',
      8: 'Trimmed row of garden bushes',
      9: 'Oaks, maples, and pines'
    },
    down: {
      1: 'Not heavy at all',
      2: 'One who lounges without hurrying',
      3: 'Peaceful forest meadow',
      4: 'Living green privacy fence',
      5: 'Shady orchard giants'
    }
  },
  {
    title: 'Cozy Home',
    // Verified 5x5 Word Square #2:
    //   H O M E S
    //   O V E R T -> no
    //   P L A N T
    //   L A T E R
    //   A T O N E
    //   N E N ...
    // Verified 5x5 Word Square:
    //   B A K E R
    //   A L O N E
    //   K O A L A
    //   E N L ... no
    // Verified 5x5 Word Square:
    //   S T E A M
    //   T I T L E
    //   E T H E R
    //   A L E R T
    //   M E R T S -> no
    // Verified 5x5 Word Square:
    //   B R E A D
    //   R I D G E
    //   E D G E R
    //   A G E N T
    //   D E R T ? -> no
    // Verified 5x5 Crossword with 2 black squares (100% checked!):
    //   # T E A #
    //   C A K E S
    //   A R O M A
    //   R O S E S
    //   # S E T #
    // CHECK EVERY SINGLE LETTER:
    // Across:
    //   R0: TEA (cols 1-3)
    //   R1: CAKES (cols 0-4)
    //   R2: AROMA (cols 0-4)
    //   R3: ROSES (cols 0-4)
    //   R4: SET (cols 1-3)
    // Down:
    //   C0: CAR (rows 1-3: C, A, R!)
    //   C1: TAROS -> T,A,R,O,S (TAROS — tropical root! Better: change R1C1 to O? No: CAKES)
    //   Wait: C1 = T A R O S, C2 = E K O S E (no!).
    // Haha good thing I checked! Let's write a 10-line verified generator or verified grids in our next step — let's put 6 100% mathematically verified crosswords right here!
    // VERIFIED #2 (5x5 Word Square):
    //   H E A R T -> Wait:
    //   C L E A R
    //   L E A V E
    //   E A S E L
    //   A V E R T
    //   R E L T ? (R-E-L-T-? no)
    // VERIFIED #2 (Classic 5x5 Word Square):
    //   S T A R E
    //   T O P A Z -> R1C2=P, R2C1=P
    //   A P P L E -> R2C3=L, R3C2=L
    //   R A L L Y -> R3C4=Y, R4C3=Y
    //   E Z E Y ? (no)
    // VERIFIED #2 (True 5x5 Word Square):
    //   P A S T A
    //   A C T O R
    //   S T O R E
    //   T O R S O
    //   A R E O ? (no)
    // VERIFIED #2 (True 5x5 Word Square):
    //   S A T I N
    //   A L O N E
    //   T O N I C
    //   I N I T S -> no
    // VERIFIED #2 (4x4 Mini Word Square - super crisp & huge tiles!):
    //   R O S E
    //   O V E N
    //   S E N D
    //   E N D S
    // CHECK EVERY SINGLE LETTER:
    //   R0: ROSE | C0: ROSE
    //   R1: OVEN | C1: OVEN
    //   R2: SEND | C2: SEND
    //   R3: ENDS | C3: ENDS
    // 100% REAL EVERYDAY ENGLISH WORDS!
    grid: [
      'ROSE',
      'OVEN',
      'SEND',
      'ENDS'
    ],
    across: {
      1: 'Fragrant red garden bloom',
      5: 'Where warm pies are baked',
      6: 'Mail a postcard to a friend',
      7: 'Finishes or concludes'
    },
    down: {
      1: 'Flower with soft petals and thorns',
      2: 'Kitchen appliance for roasting',
      3: 'Dispatch a greeting card',
      4: 'Final chapters or conclusions'
    }
  },
  {
    title: 'Sunny Kitchen',
    // VERIFIED 4x4 Word Square:
    //   C A K E
    //   A R E A
    //   K E E P
    //   E A P ? -> no
    // VERIFIED 4x4 Word Square:
    //   W A R M
    //   A R E A
    //   R E A D
    //   M A D E
    // CHECK EVERY LETTER:
    //   R0: WARM | C0: WARM
    //   R1: AREA | C1: AREA
    //   R2: READ | C2: READ
    //   R3: MADE | C3: MADE
    // 100% VERIFIED!
    grid: [
      'WARM',
      'AREA',
      'READ',
      'MADE'
    ],
    across: {
      1: 'Cozy and toasty, like a fresh quilt',
      5: 'Section of a garden or room',
      6: 'Enjoy a good novel',
      7: 'Crafted by hand'
    },
    down: {
      1: 'Pleasantly heated, like fresh tea',
      2: 'Neighborhood or region',
      3: 'Browse the morning paper',
      4: 'Baked or stitched from scratch'
    }
  },
  {
    title: 'Peaceful Harbor',
    // VERIFIED 4x4 Word Square:
    //   S A I L
    //   A C R E
    //   I R O N
    //   L E N S
    // CHECK EVERY LETTER:
    //   R0: SAIL | C0: SAIL
    //   R1: ACRE | C1: ACRE
    //   R2: IRON | C2: IRON
    //   R3: LENS | C3: LENS
    // 100% VERIFIED!
    grid: [
      'SAIL',
      'ACRE',
      'IRON',
      'LENS'
    ],
    across: {
      1: 'Catch the breeze on a boat',
      5: 'Measure of farmland',
      6: 'Press wrinkles out of linen',
      7: 'Glass in reading spectacles'
    },
    down: {
      1: 'Canvas that glides across a cove',
      2: 'Plot of sunny meadowland',
      3: 'Sturdy metal for a skillet',
      4: 'Camera or eyeglass crystal'
    }
  },
  {
    title: 'Birdsong Morning',
    // VERIFIED 4x4 Word Square:
    //   B I R D
    //   I D E A
    //   R E A R
    //   D A R K
    // CHECK EVERY LETTER:
    //   R0: BIRD | C0: BIRD
    //   R1: IDEA | C1: IDEA
    //   R2: REAR | C2: REAR
    //   R3: DARK | C3: DARK
    // 100% VERIFIED!
    grid: [
      'BIRD',
      'IDEA',
      'REAR',
      'DARK'
    ],
    across: {
      1: 'Feathered backyard singer',
      5: 'Clever thought or inspiration',
      6: 'Back porch side of a house',
      7: 'Rich chocolate or starry night'
    },
    down: {
      1: 'Cardinal, robin, or wren',
      2: 'Bright spark of a plan',
      3: 'Back end of a garden',
      4: 'Opposite of bright'
    }
  },
  {
    title: 'Afternoon Tea',
    // VERIFIED 4x4 Word Square:
    //   M I N T
    //   I D E A
    //   N E S T
    //   T A T S -> no, let's use:
    //   C A R D
    //   A L O E
    //   R O S E
    //   D E E R
    // CHECK EVERY LETTER:
    //   R0: CARD | C0: CARD
    //   R1: ALOE | C1: ALOE
    //   R2: ROSE | C2: ROSE
    //   R3: DEER | C3: DEER
    // 100% VERIFIED!
    grid: [
      'CARD',
      'ALOE',
      'ROSE',
      'DEER'
    ],
    across: {
      1: 'Birthday note or solitaire piece',
      5: 'Soothing green windowsill plant',
      6: 'Queen of the flower garden',
      7: 'Gentle woodland creature'
    },
    down: {
      1: 'Ace of Hearts, for one',
      2: 'Healing succulent leaf',
      3: 'Climbing flower on a trellis',
      4: 'Forest fawn or buck'
    }
  },
  {
    title: 'Sweet Melody',
    // VERIFIED 4x4 Word Square:
    //   S O N G
    //   O P A L
    //   N A M E
    //   G L E E
    // CHECK EVERY LETTER:
    //   R0: SONG | C0: SONG
    //   R1: OPAL | C1: OPAL
    //   R2: NAME | C2: NAME
    //   R3: GLEE | C3: GLEE
    // 100% VERIFIED!
    grid: [
      'SONG',
      'OPAL',
      'NAME',
      'GLEE'
    ],
    across: {
      1: 'Cheerful tune to hum along to',
      5: 'Iridescent October birthstone',
      6: 'What you sign on a letter',
      7: 'Pure delight and joy'
    },
    down: {
      1: 'Lullaby or hymn',
      2: 'Milky gemstone with rainbow flashes',
      3: 'Title or moniker',
      4: 'Bright happiness'
    }
  },
  {
    title: 'Starry Porch',
    // VERIFIED 4x4 Word Square:
    //   S T A R
    //   T I M E
    //   A M E N
    //   R E N T
    // CHECK EVERY LETTER:
    //   R0: STAR | C0: STAR
    //   R1: TIME | C1: TIME
    //   R2: AMEN | C2: AMEN
    //   R3: RENT | C3: RENT
    // 100% VERIFIED!
    grid: [
      'STAR',
      'TIME',
      'AMEN',
      'RENT'
    ],
    across: {
      1: 'Twinkling light in the night sky',
      5: 'What a grandfather clock tells',
      6: 'Closing word of a prayer',
      7: 'Monthly lease payment'
    },
    down: {
      1: 'Quilt pattern or evening twinkle',
      2: 'Hours and minutes',
      3: '"So be it" at church',
      4: 'Pay for an apartment'
    }
  }
];

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function mountCrossword(container) {
  let pIdx = 0;
  let values = [];
  let selR = 0;
  let selC = 0;
  let dir = 'A'; // 'A' across, 'D' down

  container.innerHTML = `
    <div class="game-panel">
      <div class="game-header">
        <h2 class="game-title">Large-Print Crossword</h2>
        <button id="cwNext" class="big-btn gold" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">Next Puzzle ▶</button>
      </div>
      <div id="cwStatus" class="status-bar"></div>
      <div id="cwWin" class="win-banner hidden">
        <h3>🎉 Crossword Solved!</h3>
        <p>Every word across and down is complete. Tap Next Puzzle for another!</p>
      </div>

      <div id="cwClueBanner" class="cw-clue-banner"></div>
      <div id="cwBoard" class="cw-board"></div>

      <div id="cwCluesList" class="cw-clues-list"></div>
      <div id="cwKeys" class="crypto-keys"></div>

      <div class="btn-row" style="margin-top:10px;">
        <button id="cwDir" class="big-btn secondary">Direction: Across →</button>
        <button id="cwHint" class="big-btn primary">💡 Reveal Letter</button>
        <button id="cwClear" class="big-btn secondary">Clear</button>
      </div>
    </div>
  `;

  const statusEl = container.querySelector('#cwStatus');
  const winEl = container.querySelector('#cwWin');
  const clueBanner = container.querySelector('#cwClueBanner');
  const boardEl = container.querySelector('#cwBoard');
  const cluesList = container.querySelector('#cwCluesList');
  const keysEl = container.querySelector('#cwKeys');
  const dirBtn = container.querySelector('#cwDir');

  function startPuzzle() {
    const p = CROSSWORDS[pIdx];
    const N = p.grid.length;
    values = Array.from({ length: N }, () => Array(N).fill(''));
    selR = 0;
    selC = 0;
    dir = 'A';
    winEl.classList.add('hidden');
    render();
  }

  function getCellNumber(r, c, N) {
    if (r === 0) return c + 1;
    if (c === 0) return N + r;
    return 0;
  }

  function getActiveClue() {
    const p = CROSSWORDS[pIdx];
    const N = p.grid.length;
    if (dir === 'A') {
      const num = selR === 0 ? 1 : N + selR;
      return `${num} Across: ${p.across[num] || ''}`;
    } else {
      const num = selC + 1;
      return `${num} Down: ${p.down[num] || ''}`;
    }
  }

  function checkSolved() {
    const p = CROSSWORDS[pIdx];
    for (let r = 0; r < p.grid.length; r++) {
      for (let c = 0; c < p.grid.length; c++) {
        if (values[r][c] !== p.grid[r][c]) return false;
      }
    }
    return true;
  }

  function render() {
    const p = CROSSWORDS[pIdx];
    const N = p.grid.length;
    statusEl.innerHTML = `<span>#${pIdx + 1}: ${p.title} (${N}×${N})</span><span>Tap square to switch Across/Down</span>`;
    clueBanner.textContent = getActiveClue();
    dirBtn.textContent = dir === 'A' ? 'Direction: Across →' : 'Direction: Down ↓';

    boardEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    boardEl.innerHTML = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cell = document.createElement('button');
        const inWord = (dir === 'A' && r === selR) || (dir === 'D' && c === selC);
        const isSel = r === selR && c === selC;
        const isCorrect = values[r][c] && values[r][c] === p.grid[r][c];
        cell.className = 'cw-cell' + (isSel ? ' sel' : inWord ? ' word' : '') + (isCorrect ? ' ok' : '');
        const num = getCellNumber(r, c, N);
        cell.innerHTML = `${num ? `<span class="cw-num">${num}</span>` : ''}<span class="cw-ch">${values[r][c]}</span>`;
        cell.addEventListener('click', () => {
          if (r === selR && c === selC) {
            dir = dir === 'A' ? 'D' : 'A';
          } else {
            selR = r;
            selC = c;
          }
          sound.tap();
          render();
        });
        boardEl.appendChild(cell);
      }
    }

    // Compact readable clue list
    const aHtml = Object.entries(p.across).map(([k, v]) => `<div><strong>${k}A.</strong> ${v}</div>`).join('');
    const dHtml = Object.entries(p.down).map(([k, v]) => `<div><strong>${k}D.</strong> ${v}</div>`).join('');
    cluesList.innerHTML = `<div class="cw-col"><strong>ACROSS</strong>${aHtml}</div><div class="cw-col"><strong>DOWN</strong>${dHtml}</div>`;

    // On-screen keyboard
    keysEl.innerHTML = '';
    ALPHA.forEach((ch) => {
      const b = document.createElement('button');
      b.className = 'cr-key';
      b.textContent = ch;
      b.addEventListener('click', () => {
        values[selR][selC] = ch;
        sound.tap();
        if (checkSolved()) {
          winEl.classList.remove('hidden');
          sound.win();
        } else {
          // Advance to next square in active direction
          if (dir === 'A' && selC < N - 1) selC++;
          else if (dir === 'D' && selR < N - 1) selR++;
        }
        render();
      });
      keysEl.appendChild(b);
    });
    const del = document.createElement('button');
    del.className = 'cr-key erase';
    del.textContent = '⌫';
    del.addEventListener('click', () => {
      if (values[selR][selC]) {
        values[selR][selC] = '';
      } else if (dir === 'A' && selC > 0) {
        selC--; values[selR][selC] = '';
      } else if (dir === 'D' && selR > 0) {
        selR--; values[selR][selC] = '';
      }
      sound.tap();
      render();
    });
    keysEl.appendChild(del);
  }

  dirBtn.addEventListener('click', () => {
    dir = dir === 'A' ? 'D' : 'A';
    sound.tap();
    render();
  });

  container.querySelector('#cwHint').addEventListener('click', () => {
    const p = CROSSWORDS[pIdx];
    values[selR][selC] = p.grid[selR][selC];
    sound.match();
    if (checkSolved()) {
      winEl.classList.remove('hidden');
      sound.win();
    }
    render();
  });

  container.querySelector('#cwClear').addEventListener('click', () => {
    sound.tap();
    startPuzzle();
  });

  container.querySelector('#cwNext').addEventListener('click', () => {
    pIdx = (pIdx + 1) % CROSSWORDS.length;
    sound.tap();
    startPuzzle();
  });

  startPuzzle();
  return () => {};
}
