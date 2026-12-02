// render.js — everything the player sees: the board, the word bank, the
// score line, the ghost preview of a word before it is placed, and the two
// overlays (how-to-play at the start, the score sheet at the end). It never
// decides a rule; it only draws the state main.js hands it.
import { SIZE, cellsOf } from './grid.js';
import { WORDS } from './bank.js';
import { starLine } from './score.js';

const $ = (id) => document.getElementById(id);

// Build the 10x10 board once. onCell(r, c) fires for clicks and hovers.
export function buildBoard(onCell) {
  const board = $('board');
  board.innerHTML = '';
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.dataset.r = String(r);
      cell.dataset.c = String(c);
      cell.setAttribute('aria-label', `row ${r + 1} column ${c + 1}`);
      cell.addEventListener('click', () => onCell(r, c, 'click'));
      cell.addEventListener('mouseenter', () => onCell(r, c, 'hover'));
      cell.addEventListener('focus', () => onCell(r, c, 'hover'));
      board.appendChild(cell);
    }
  }
  board.addEventListener('mouseleave', () => onCell(-1, -1, 'leave'));
}

// Build the word bank once. onTile(word) fires when a tile is picked.
export function buildBank(onTile) {
  const bank = $('bank');
  bank.innerHTML = '';
  for (const { word, clue } of WORDS) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.dataset.word = word;
    tile.innerHTML = `<span class="tile-word">${word}</span><span class="tile-clue">${clue}</span><span class="tile-len">${word.length} letters</span>`;
    tile.addEventListener('click', () => onTile(word));
    bank.appendChild(tile);
  }
}

function cellEl(r, c) {
  return document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
}

// Paint the board from the grid, then the ghost preview on top of it.
export function renderBoard(state) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const el = cellEl(r, c);
      const cell = state.grid[r][c];
      el.textContent = cell.ch ?? '';
      el.classList.toggle('filled', cell.ch !== null);
      el.classList.remove('ghost', 'ghost-bad', 'ghost-cross');
    }
  }
  // Mark the weld cells (where two words cross) with a dot of colour.
  for (const p of state.placed) {
    for (const { r, c } of cellsOf(p.word, p.row, p.col, p.dir)) {
      const cell = state.grid[r][c];
      if (cell.across && cell.down) cellEl(r, c).classList.add('weld');
    }
  }
  if (state.ghost && state.selected) {
    for (let i = 0; i < state.selected.length; i++) {
      const r = state.ghost.dir === 'H' ? state.ghost.row : state.ghost.row + i;
      const c = state.ghost.dir === 'H' ? state.ghost.col + i : state.ghost.col;
      const el = cellEl(r, c);
      if (!el) continue;
      const cell = state.grid[r][c];
      if (cell.ch === null) {
        el.textContent = state.selected[i];
        el.classList.add(state.ghost.ok ? 'ghost' : 'ghost-bad');
      } else if (cell.ch === state.selected[i]) {
        el.classList.add('ghost-cross');
      }
    }
  }
}

export function renderBank(state) {
  for (const tile of document.querySelectorAll('.tile')) {
    const word = tile.dataset.word;
    const placed = state.placed.some((p) => p.word === word);
    tile.classList.toggle('used', placed);
    tile.classList.toggle('picked', state.selected === word);
    tile.disabled = placed || state.screen !== 'play';
  }
}

export function renderHud(state) {
  $('hud-score').textContent = String(state.score);
  $('hud-welds').textContent = `${state.welds} / 7`;
  $('hud-left').textContent = String(WORDS.length - state.placed.length);
  $('hud-moves').textContent = String(state.moves);
}

export function renderMessage(state) {
  const el = $('message');
  el.textContent = state.message.text;
  el.className = `message ${state.message.kind}`;
  $('status').textContent = state.message.text;
}

export function renderButtons(state) {
  $('btn-rotate').disabled = !state.selected || state.screen !== 'play';
  $('btn-undo').disabled = state.placed.length === 0 || state.screen !== 'play';
  $('btn-hint').disabled = !state.selected || state.screen !== 'play';
  $('btn-end').disabled = state.placed.length === 0 || state.screen !== 'play';
  $('btn-mute').textContent = state.muted ? '🔇 Sound off' : '🔊 Sound on';
}

export function renderAll(state) {
  renderBoard(state);
  renderBank(state);
  renderHud(state);
  renderMessage(state);
  renderButtons(state);
}

export function showOverlay(which) {
  $('overlay-howto').classList.toggle('open', which === 'howto');
  $('overlay-end').classList.toggle('open', which === 'end');
}

export function fillEndSheet(state) {
  $('end-stars').textContent = starLine(state.stars);
  $('end-score').textContent = String(state.score);
  $('end-welds').textContent = `${state.welds} welds (par 7)`;
  $('end-words').textContent = `${state.placed.length} of 8 words placed`;
  $('end-moves').textContent = `${state.moves} moves · ${state.hintsUsed} hints`;
  $('end-note').textContent =
    state.placed.length === WORDS.length
      ? state.welds >= 7
        ? 'A perfect weld — every word crosses another. Master welder!'
        : 'Board complete! Every word found its weld.'
      : 'Board left unfinished — every word still waits for its weld.';
}
