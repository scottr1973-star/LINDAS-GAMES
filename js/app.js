import { sound } from './sound.js';
import { mountJigsaw2D } from './jigsaw2d.js';
import { mountCube3D } from './cube3d.js';
import { mountMahjong } from './mahjong.js';
import { mountJacks3D } from './jacks3d.js';
import { mountMemory } from './memory.js';
import { mountWordSearch } from './wordsearch.js';
import { mountSolitaire } from './solitaire.js';
import { mountFreeCell } from './freecell.js';
import { mountSpider } from './spider.js';
import { mountCrossword } from './crossword.js';
import { mountSudoku } from './sudoku.js';
import { mountCryptogram } from './cryptogram.js';

const viewHome = document.getElementById('viewHome');
const viewGame = document.getElementById('viewGame');
const btnHome = document.getElementById('btnHome');
const brandTitle = document.getElementById('brandTitle');
const btnTextSize = document.getElementById('btnTextSize');
const btnSound = document.getElementById('btnSound');
const installBanner = document.getElementById('installBanner');
const btnCloseInstall = document.getElementById('btnCloseInstall');
const peekModal = document.getElementById('peekModal');
const peekImg = document.getElementById('peekImg');
const btnClosePeek = document.getElementById('btnClosePeek');

let activeCleanup = null;

function openPeek(src) {
  peekImg.src = src;
  peekModal.classList.remove('hidden');
}

btnClosePeek.addEventListener('click', () => {
  sound.tap();
  peekModal.classList.add('hidden');
});
peekModal.addEventListener('click', (e) => {
  if (e.target === peekModal) peekModal.classList.add('hidden');
});

btnTextSize.addEventListener('click', () => {
  document.body.classList.toggle('large-text');
  const isBig = document.body.classList.contains('large-text');
  btnTextSize.textContent = isBig ? 'A−' : 'A+';
  sound.tap();
});

btnSound.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  btnSound.textContent = sound.enabled ? '🔊' : '🔇';
  if (sound.enabled) sound.tap();
});

const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
if (!isStandalone && !sessionStorage.getItem('sp_hide_install')) {
  installBanner.classList.remove('hidden');
}
btnCloseInstall.addEventListener('click', () => {
  installBanner.classList.add('hidden');
  sessionStorage.setItem('sp_hide_install', '1');
});

const GAMES = {
  jigsaw:     { title: 'Jigsaw Puzzles',   mount: mountJigsaw2D },
  cube3d:     { title: '3D Puzzle Cube',   mount: mountCube3D },
  mahjong:    { title: 'Cozy Mahjong',     mount: mountMahjong },
  jacks3d:    { title: '3D Jacks',         mount: mountJacks3D },
  solitaire:  { title: 'Solitaire',        mount: mountSolitaire },
  freecell:   { title: 'FreeCell',         mount: mountFreeCell },
  spider:     { title: 'Spider Solitaire', mount: mountSpider },
  crossword:  { title: 'Mini Crosswords',  mount: mountCrossword },
  sudoku:     { title: 'Sudoku',           mount: mountSudoku },
  cryptogram: { title: 'Quote Cryptogram', mount: mountCryptogram },
  memory:     { title: 'Garden Memory',    mount: mountMemory },
  wordsearch: { title: 'Word Search',      mount: mountWordSearch }
};

function goHome() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  viewGame.innerHTML = '';
  viewGame.classList.add('hidden');
  viewHome.classList.remove('hidden');
  btnHome.classList.add('hidden');
  brandTitle.textContent = '🌻 Sunlit Parlor';
  window.scrollTo(0, 0);
}

function openGame(key) {
  const g = GAMES[key];
  if (!g) return;
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  sound.tap();
  viewHome.classList.add('hidden');
  viewGame.classList.remove('hidden');
  btnHome.classList.remove('hidden');
  brandTitle.textContent = g.title;
  window.scrollTo(0, 0);
  activeCleanup = g.mount(viewGame, { openPeek });
}

btnHome.addEventListener('click', () => {
  sound.tap();
  goHome();
});

document.querySelectorAll('.game-card[data-game]').forEach((card) => {
  card.addEventListener('click', () => openGame(card.dataset.game));
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
