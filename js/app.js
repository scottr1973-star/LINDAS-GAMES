import { sound } from './sound.js';
import { requestPersistentStorage, saveGameState, loadGameState, listSavedGameIds } from './storage.js';
import { mountJigsaw2D } from './jigsaw2d.js?v=2.7';
import { mountCube3D } from './cube3d.js?v=2.7';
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

function fitPeekImg() {
  if (!peekImg) return;
  const side = Math.max(200, Math.floor(Math.min(window.innerWidth - 56, window.innerHeight - 165, 440)));
  peekImg.style.width = side + 'px';
  peekImg.style.height = side + 'px';
  peekImg.style.maxWidth = '100%';
  peekImg.style.objectFit = 'contain';
}
window.addEventListener('resize', fitPeekImg);

function openPeek(src) {
  fitPeekImg();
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

function savePrefs() {
  saveGameState('app_prefs', {
    largeText: document.body.classList.contains('large-text'),
    soundEnabled: sound.enabled
  });
}

btnTextSize.addEventListener('click', () => {
  document.body.classList.toggle('large-text');
  const isBig = document.body.classList.contains('large-text');
  btnTextSize.textContent = isBig ? 'A−' : 'A+';
  savePrefs();
  sound.tap();
});

btnSound.addEventListener('click', () => {
  sound.enabled = !sound.enabled;
  btnSound.textContent = sound.enabled ? '🔊' : '🔇';
  savePrefs();
  if (sound.enabled) sound.tap();
});

requestPersistentStorage();
loadGameState('app_prefs').then((prefs) => {
  if (!prefs) return;
  if (prefs.largeText) {
    document.body.classList.add('large-text');
    btnTextSize.textContent = 'A−';
  }
  if (prefs.soundEnabled === false) {
    sound.enabled = false;
    btnSound.textContent = '🔇';
  }
});

const SAVE_PREFIXES = {
  jigsaw: 'sp_jigsaw_v2_',
  crossword: 'crossword_state',
  sudoku: 'sudoku_state',
  cryptogram: 'cryptogram_state',
  wordsearch: 'wordsearch_state',
  mahjong: 'mahjong_state',
  solitaire: 'solitaire_state',
  freecell: 'freecell_state',
  spider: 'spider_state',
  memory: 'memory_state'
};

async function refreshResumeBadges() {
  const keys = await listSavedGameIds();
  document.querySelectorAll('.game-card[data-game]').forEach((card) => {
    const g = card.dataset.game;
    const pref = SAVE_PREFIXES[g];
    if (!pref) return;
    const hasSave = [...keys].some((k) => k === pref || k.startsWith(pref));
    let pill = card.querySelector('.resume-pill');
    if (hasSave && !pill) {
      pill = document.createElement('span');
      pill.className = 'resume-pill';
      pill.textContent = '● Saved';
      card.querySelector('.game-card-body')?.prepend(pill);
    } else if (!hasSave && pill) {
      pill.remove();
    }
  });
}
refreshResumeBadges();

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
  crossword:  { title: 'Classic Crosswords', mount: mountCrossword },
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
  refreshResumeBadges();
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

if ('serviceWorker' in navigator) {
  let reloadedForSw = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadedForSw) return;
    reloadedForSw = true;
    window.location.reload();
  });
}
