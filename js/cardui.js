// Shared luxury realistic playing-card face renderer for Solitaire, FreeCell & Spider
const COURT_EMBLEM = { K: '♔', Q: '♕', J: '♘' };

export function realCardHTML(rankStr, sym) {
  const isCourt = rankStr === 'K' || rankStr === 'Q' || rankStr === 'J';
  const isAce = rankStr === 'A';
  let center = `<span class="sol-big-sym">${sym}</span>`;
  if (isCourt) {
    center = `<div class="court-frame"><span class="court-emblem">${COURT_EMBLEM[rankStr]}</span><span class="court-suit">${sym}</span></div>`;
  } else if (isAce) {
    center = `<div class="ace-frame"><span class="ace-pip">${sym}</span></div>`;
  }
  return `
    <div class="card-corner">
      <span class="cr-r">${rankStr}</span>
      <span class="cr-s">${sym}</span>
    </div>
    <div class="card-center">${center}</div>
    <div class="card-corner card-corner-br" aria-hidden="true">
      <span class="cr-r">${rankStr}</span>
      <span class="cr-s">${sym}</span>
    </div>
  `;
}
