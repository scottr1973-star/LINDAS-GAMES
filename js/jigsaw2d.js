import { sound, PAINTINGS } from './sound.js';

export function mountJigsaw2D(container, { openPeek }) {
  let picIdx = 0;
  let size = 3; // 3x3, 4x4, 5x5
  let order = [];
  let selected = null;
  let hintPair = [];
  let moves = 0;
  let showGhost = true;

  function shuffleTiles() {
    const n = size * size;
    order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.every((v, i) => v === i)) {
      [order[0], order[1]] = [order[1], order[0]];
    }
    selected = null;
    hintPair = [];
    moves = 0;
  }

  function isSolved() {
    return order.every((v, i) => v === i);
  }

  function countCorrect() {
    return order.filter((v, i) => v === i).length;
  }

  function render() {
    const pic = PAINTINGS[picIdx];
    const solved = isSolved();
    const total = size * size;

    container.innerHTML = `
      <div class="game-panel">
        <div class="game-header">
          <h2 class="game-title">Jigsaw Puzzles</h2>
          <button id="jgPeek" class="big-btn secondary" style="flex:0 0 auto;min-height:44px;padding:6px 12px;">👁️ Peek</button>
        </div>
        <p class="game-tip">Tap one piece, then tap another piece to swap them into place!</p>

        <div class="pic-strip">
          ${PAINTINGS.map((p, i) => `
            <button class="pic-thumb-btn ${i === picIdx ? 'selected' : ''}" data-pic="${i}">
              <img src="${p.src}" alt="${p.name}">
              <span>${p.name}</span>
            </button>
          `).join('')}
        </div>

        <div class="btn-row">
          <button class="big-btn ${size === 3 ? 'active' : 'secondary'}" data-sz="3">Easy (9)</button>
          <button class="big-btn ${size === 4 ? 'active' : 'secondary'}" data-sz="4">Medium (16)</button>
          <button class="big-btn ${size === 5 ? 'active' : 'secondary'}" data-sz="5">Cozy (25)</button>
        </div>

        <div class="status-bar">
          <span>${pic.title}</span>
          <span>Placed: ${countCorrect()} / ${total}</span>
        </div>

        ${solved ? `
          <div class="win-banner">
            <h3>Wonderful Job!</h3>
            <p>You completed <strong>${pic.title}</strong> in ${moves} swaps!</p>
            <button id="jgNext" class="big-btn gold">Next Painting ▶</button>
          </div>
        ` : ''}

        <div class="jigsaw-board-wrap">
          ${showGhost && !solved ? `<img class="jigsaw-ghost" src="${pic.src}" alt="">` : ''}
          <div class="jigsaw-grid" style="grid-template-columns:repeat(${size},1fr);grid-template-rows:repeat(${size},1fr);${solved ? 'gap:0;padding:0;' : ''}">
            ${order.map((pieceId, slotIdx) => {
              const r = Math.floor(pieceId / size);
              const c = pieceId % size;
              const bgX = size === 1 ? 0 : (c / (size - 1)) * 100;
              const bgY = size === 1 ? 0 : (r / (size - 1)) * 100;
              const cls = [
                'jigsaw-tile',
                selected === slotIdx ? 'selected' : '',
                !solved && pieceId === slotIdx ? 'correct' : '',
                hintPair.includes(slotIdx) ? 'hint-glow' : ''
              ].filter(Boolean).join(' ');
              return `<div class="${cls}" data-slot="${slotIdx}" style="background-image:url('${pic.src}');background-size:${size * 100}% ${size * 100}%;background-position:${bgX}% ${bgY}%;${solved ? 'border:none;border-radius:0;' : ''}"></div>`;
            }).join('')}
          </div>
        </div>

        <div class="btn-row">
          <button id="jgHint" class="big-btn gold">💡 Hint</button>
          <button id="jgGhost" class="big-btn secondary">${showGhost ? 'Hide Guide' : 'Show Guide'}</button>
          <button id="jgShuffle" class="big-btn secondary">🔀 New Mix</button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-pic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        picIdx = Number(btn.dataset.pic);
        sound.tap();
        shuffleTiles();
        render();
      });
    });

    container.querySelectorAll('[data-sz]').forEach((btn) => {
      btn.addEventListener('click', () => {
        size = Number(btn.dataset.sz);
        sound.tap();
        shuffleTiles();
        render();
      });
    });

    container.querySelector('#jgPeek').addEventListener('click', () => {
      sound.tap();
      openPeek(pic.src);
    });

    container.querySelector('#jgGhost').addEventListener('click', () => {
      showGhost = !showGhost;
      sound.tap();
      render();
    });

    container.querySelector('#jgShuffle').addEventListener('click', () => {
      sound.tap();
      shuffleTiles();
      render();
    });

    container.querySelector('#jgHint').addEventListener('click', () => {
      if (isSolved()) return;
      const wrongSlot = order.findIndex((pieceId, slot) => pieceId !== slot);
      if (wrongSlot >= 0) {
        const homeOfCorrect = order.indexOf(wrongSlot);
        hintPair = [wrongSlot, homeOfCorrect];
        sound.tap();
        render();
      }
    });

    const nextBtn = container.querySelector('#jgNext');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        picIdx = (picIdx + 1) % PAINTINGS.length;
        sound.tap();
        shuffleTiles();
        render();
      });
    }

    container.querySelectorAll('.jigsaw-tile').forEach((tile) => {
      tile.addEventListener('click', () => {
        if (isSolved()) return;
        const idx = Number(tile.dataset.slot);
        hintPair = [];
        if (selected === null) {
          selected = idx;
          sound.tap();
          render();
        } else if (selected === idx) {
          selected = null;
          sound.tap();
          render();
        } else {
          [order[selected], order[idx]] = [order[idx], order[selected]];
          moves++;
          const snapped = order[selected] === selected || order[idx] === idx;
          selected = null;
          if (isSolved()) sound.win();
          else if (snapped) sound.match();
          else sound.tap();
          render();
        }
      });
    });
  }

  shuffleTiles();
  render();
  return () => {};
}
