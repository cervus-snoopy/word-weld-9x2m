// input.js — mouse and keyboard, nothing else. It wires the board, the bank
// and the buttons to the actions main.js owns, and translates keys into the
// same actions: arrows move the ghost, R rotates, Enter places, U undoes,
// H hints, Esc puts the word back.
export function bindInput(actions) {
  const on = (id, event, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, fn);
  };

  on('btn-start', 'click', actions.start);
  on('btn-again', 'click', actions.newGame);
  on('btn-rotate', 'click', actions.rotate);
  on('btn-undo', 'click', actions.undo);
  on('btn-hint', 'click', actions.hint);
  on('btn-new', 'click', actions.newGame);
  on('btn-end', 'click', actions.end);
  on('btn-mute', 'click', actions.toggleMute);
  on('btn-howto', 'click', actions.showHowto);

  document.addEventListener('keydown', (e) => {
    if (actions.screen() !== 'play') {
      if (e.key === 'Enter' && actions.screen() === 'howto') actions.start();
      return;
    }
    if (e.key === 'r' || e.key === 'R') actions.rotate();
    else if (e.key === 'u' || e.key === 'U') actions.undo();
    else if (e.key === 'h' || e.key === 'H') actions.hint();
    else if (e.key === 'Escape') actions.deselect();
    else if (e.key === 'Enter') actions.placeGhost();
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      actions.nudge(e.key.slice(5).toLowerCase());
    }
  });
}
