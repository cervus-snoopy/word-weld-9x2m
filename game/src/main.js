// main.js — Word Weld: the game itself. It owns the state, the turns and the
// screens, and calls grid.js for the rules, render.js for the drawing,
// sound.js for the blips and score.js for the points.
//
// The game: eight words, one 10x10 board. The first word goes anywhere.
// Every word after it must WELD — cross a word already on the board, on a
// shared letter, at a right angle. Letters score 1, welds score 5, a double
// weld adds 10, finishing all eight adds 25. Par is 7 welds.
import { SIZE, emptyGrid, canPlace, placeWord, boardEmpty, findPlacement } from './grid.js';
import { WORDS, PAR_LAYOUT, PAR_WELDS, COMPLETION_BONUS } from './bank.js';
import { pointsForPlacement, starsFor, HINT_COST } from './score.js';
import { buildBoard, buildBank, renderAll, showOverlay, fillEndSheet } from './render.js';
import { bindInput } from './input.js';
import * as sound from './sound.js';

const REASONS = {
  fit: 'That word does not fit there.',
  clash: 'Letters clash — the crossing letter has to match.',
  merge: 'Words cannot run along each other — weld across, not along.',
  touch: 'Words cannot touch side by side — weld across, on a shared letter.',
  ends: 'That would glue two words into one — leave a gap at the ends.',
  'no-cross': 'After the first word, every word must weld across another word.',
};

function freshState() {
  return {
    grid: emptyGrid(),
    placed: [],
    selected: null,
    dir: 'H',
    ghost: null,
    score: 0,
    welds: 0,
    moves: 0,
    hintsUsed: 0,
    stars: 0,
    screen: 'howto',
    muted: sound.isMuted(),
    message: { text: 'Pick a word from the bank, then click the board to weld it in.', kind: 'info' },
  };
}

let state = freshState();

function setMessage(text, kind = 'info') {
  state.message = { text, kind };
}

// The ghost is the preview of the selected word at the hovered cell.
function updateGhost(row, col) {
  if (!state.selected || row < 0 || state.screen !== 'play') {
    state.ghost = null;
    return;
  }
  const check = canPlace(state.grid, state.selected, row, col, state.dir);
  const first = boardEmpty(state.grid);
  state.ghost = {
    row,
    col,
    dir: state.dir,
    ok: check.ok && (first || check.crossings > 0),
    crossings: check.crossings,
    reason: check.reason,
  };
}

function selectWord(word) {
  if (state.screen !== 'play') return;
  if (state.placed.some((p) => p.word === word)) return;
  state.selected = state.selected === word ? null : word;
  state.dir = 'H';
  // Show the preview at the middle of the board at once, so keyboard
  // players can nudge it with the arrow keys without touching the mouse.
  if (state.selected) updateGhost(4, 4);
  else state.ghost = null;
  sound.playClick();
  setMessage(
    state.selected
      ? `${word} picked — click the board to place it, R rotates. It must weld across another word.`
      : 'Word put back. Pick another from the bank.',
  );
  renderAll(state);
}

function tryPlace(row, col) {
  if (!state.selected || state.screen !== 'play') return;
  const word = state.selected;
  const check = canPlace(state.grid, word, row, col, state.dir);
  const first = boardEmpty(state.grid);
  if (!check.ok) {
    sound.playBad();
    setMessage(REASONS[check.reason] || 'That spot does not work.', 'bad');
    renderAll(state);
    return;
  }
  if (!first && check.crossings === 0) {
    sound.playBad();
    setMessage(REASONS['no-cross'], 'bad');
    renderAll(state);
    return;
  }
  const points = first ? word.length : pointsForPlacement(word, check.crossings);
  state.grid = placeWord(state.grid, word, row, col, state.dir);
  state.placed.push({ word, row, col, dir: state.dir, crossings: check.crossings, points });
  state.score += points;
  state.welds += check.crossings;
  state.moves++;
  state.selected = null;
  state.ghost = null;
  if (check.crossings > 0) sound.playWeld();
  else sound.playPlace();
  if (state.placed.length === WORDS.length) {
    state.score += COMPLETION_BONUS;
    state.stars = starsFor(state.welds, true);
    sound.playWin();
    setMessage(`Board complete! +${COMPLETION_BONUS} completion bonus.`, 'good');
    finishGame();
    return;
  }
  const weldBit = check.crossings > 0 ? ` Welded ${check.crossings} time${check.crossings > 1 ? 's' : ''} — +${points} points.` : ` +${points} points.`;
  setMessage(`${word} placed.${weldBit} ${WORDS.length - state.placed.length} words left.`, 'good');
  renderAll(state);
}

function finishGame() {
  state.screen = 'end';
  fillEndSheet(state);
  showOverlay('end');
  renderAll(state);
}

function rotate() {
  if (!state.selected || state.screen !== 'play') return;
  state.dir = state.dir === 'H' ? 'V' : 'H';
  if (state.ghost) updateGhost(state.ghost.row, state.ghost.col);
  sound.playClick();
  setMessage(`${state.selected} now runs ${state.dir === 'H' ? 'across' : 'down'}.`, 'info');
  renderAll(state);
}

function undo() {
  if (state.placed.length === 0 || state.screen !== 'play') return;
  const last = state.placed.pop();
  state.score -= last.points;
  state.welds -= last.crossings;
  state.moves++;
  // Rebuild the board from the placements that remain.
  state.grid = emptyGrid();
  for (const p of state.placed) state.grid = placeWord(state.grid, p.word, p.row, p.col, p.dir);
  state.selected = null;
  state.ghost = null;
  sound.playClick();
  setMessage(`${last.word} lifted off the board. Points returned.`, 'info');
  renderAll(state);
}

function hint() {
  if (!state.selected || state.screen !== 'play') return;
  const word = state.selected;
  // The par spot first, when it is still legal; otherwise the best weld the
  // board still offers.
  const par = PAR_LAYOUT.find((p) => p.word === word);
  let spot = null;
  if (par) {
    const check = canPlace(state.grid, word, par.row, par.col, par.dir);
    if (check.ok && (boardEmpty(state.grid) || check.crossings > 0)) {
      spot = { row: par.row, col: par.col, dir: par.dir, crossings: check.crossings };
    }
  }
  if (!spot) spot = findPlacement(state.grid, word);
  if (!spot) {
    sound.playBad();
    setMessage(`${word} has no weld left on this board — undo a word to open one.`, 'bad');
    renderAll(state);
    return;
  }
  state.score = Math.max(0, state.score - HINT_COST);
  state.hintsUsed++;
  state.dir = spot.dir;
  updateGhost(spot.row, spot.col);
  sound.playClick();
  setMessage(
    `Hint (−${HINT_COST} points): ${word} welds at row ${spot.row + 1}, column ${spot.col + 1}, running ${spot.dir === 'H' ? 'across' : 'down'}. Click the board to place it.`,
    'info',
  );
  renderAll(state);
}

function newGame() {
  state = freshState();
  state.muted = sound.isMuted();
  state.screen = 'play';
  showOverlay(null);
  setMessage('Fresh board. Pick a word from the bank, then click the board to weld it in.');
  renderAll(state);
}

function startGame() {
  state.screen = 'play';
  showOverlay(null);
  sound.playClick();
  renderAll(state);
}

function endEarly() {
  if (state.placed.length === 0 || state.screen !== 'play') return;
  state.stars = starsFor(state.welds, false);
  finishGame();
}

function nudge(direction) {
  if (!state.ghost) return;
  const d = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[direction];
  if (!d) return;
  const row = Math.min(SIZE - 1, Math.max(0, state.ghost.row + d[0]));
  const col = Math.min(SIZE - 1, Math.max(0, state.ghost.col + d[1]));
  updateGhost(row, col);
  renderAll(state);
}

buildBoard((r, c, kind) => {
  if (kind === 'leave') {
    state.ghost = null;
    renderAll(state);
    return;
  }
  if (kind === 'hover') {
    updateGhost(r, c);
    renderAll(state);
    return;
  }
  tryPlace(r, c);
});
buildBank(selectWord);
bindInput({
  screen: () => state.screen,
  start: startGame,
  newGame,
  rotate,
  undo,
  hint,
  end: endEarly,
  deselect: () => {
    state.selected = null;
    state.ghost = null;
    renderAll(state);
  },
  placeGhost: () => {
    if (state.ghost) tryPlace(state.ghost.row, state.ghost.col);
  },
  nudge,
  toggleMute: () => {
    sound.setMuted(!sound.isMuted());
    state.muted = sound.isMuted();
    renderAll(state);
  },
  showHowto: () => {
    state.screen = 'howto';
    showOverlay('howto');
    renderAll(state);
  },
});
showOverlay('howto');
renderAll(state);
