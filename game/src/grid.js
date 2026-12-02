// grid.js — the crossword board: cells, placement rules, validation.
// One job: know what a legal weld is. A word may be placed when it fits inside
// the board, every letter it overlaps matches, it never runs alongside or into
// another word, and (after the very first word) it crosses at least one word
// already on the board, on a shared letter, at a right angle.
export const SIZE = 10;

// A cell is { ch: string | null, across: boolean, down: boolean } — the two
// flags record which directions already pass through the cell, so a new word
// can only cross a cell at a right angle, never merge along it.
export function emptyGrid() {
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => ({ ch: null, across: false, down: false })),
  );
}

export function cloneGrid(grid) {
  return grid.map((row) => row.map((c) => ({ ch: c.ch, across: c.across, down: c.down })));
}

// Cells a word would occupy, in order.
export function cellsOf(word, row, col, dir) {
  const cells = [];
  for (let i = 0; i < word.length; i++) {
    cells.push(dir === 'H' ? { r: row, c: col + i } : { r: row + i, c: col });
  }
  return cells;
}

function inside(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

// Check a placement. Returns { ok, crossings, reason } — reason is a short
// code the UI turns into a readable message: 'fit' | 'clash' | 'merge' |
// 'touch' | 'ends' | 'no-cross'.
export function canPlace(grid, word, row, col, dir) {
  const cells = cellsOf(word, row, col, dir);
  let crossings = 0;
  for (let i = 0; i < cells.length; i++) {
    const { r, c } = cells[i];
    if (!inside(r, c)) return { ok: false, crossings: 0, reason: 'fit' };
    const cell = grid[r][c];
    if (cell.ch === null) {
      // A fresh cell must not sit beside a perpendicular word: that would
      // glue two words together without a weld.
      if (dir === 'H') {
        if ((r > 0 && grid[r - 1][c].ch !== null) || (r + 1 < SIZE && grid[r + 1][c].ch !== null)) {
          return { ok: false, crossings: 0, reason: 'touch' };
        }
      } else {
        if ((c > 0 && grid[r][c - 1].ch !== null) || (c + 1 < SIZE && grid[r][c + 1].ch !== null)) {
          return { ok: false, crossings: 0, reason: 'touch' };
        }
      }
      // The cells just past each end must be empty, or the word would extend
      // a word already there.
      if (i === 0) {
        const pr = dir === 'H' ? r : r - 1;
        const pc = dir === 'H' ? c - 1 : c;
        if (inside(pr, pc) && grid[pr][pc].ch !== null) return { ok: false, crossings: 0, reason: 'ends' };
      }
      if (i === word.length - 1) {
        const nr = dir === 'H' ? r : r + 1;
        const nc = dir === 'H' ? c + 1 : c;
        if (inside(nr, nc) && grid[nr][nc].ch !== null) return { ok: false, crossings: 0, reason: 'ends' };
      }
    } else {
      if (cell.ch !== word[i]) return { ok: false, crossings: 0, reason: 'clash' };
      if ((dir === 'H' && cell.across) || (dir === 'V' && cell.down)) {
        return { ok: false, crossings: 0, reason: 'merge' };
      }
      crossings++;
    }
  }
  return { ok: true, crossings, reason: 'fit' };
}

// Is any word on the board yet?
export function boardEmpty(grid) {
  for (const row of grid) for (const cell of row) if (cell.ch !== null) return false;
  return true;
}

// Place a word, returning a fresh grid. Callers check canPlace first.
export function placeWord(grid, word, row, col, dir) {
  const next = cloneGrid(grid);
  for (let i = 0; i < word.length; i++) {
    const r = dir === 'H' ? row : row + i;
    const c = dir === 'H' ? col + i : col;
    next[r][c].ch = word[i];
    if (dir === 'H') next[r][c].across = true;
    else next[r][c].down = true;
  }
  return next;
}

// Find a legal placement for a word: the one with the most crossings wins,
// ties broken by reading order, so hints are steady. Returns
// { row, col, dir, crossings } or null when no weld exists.
export function findPlacement(grid, word) {
  let best = null;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      for (const dir of ['H', 'V']) {
        const check = canPlace(grid, word, r, c, dir);
        if (!check.ok || check.crossings === 0) continue;
        if (!best || check.crossings > best.crossings) {
          best = { row: r, col: c, dir, crossings: check.crossings };
        }
      }
    }
  }
  return best;
}
