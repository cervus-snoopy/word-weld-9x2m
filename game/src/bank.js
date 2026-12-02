// bank.js — the word bank: eight words, each with a one-line clue, and the
// par layout: one full crossword the eight words make, checked by a solver
// before the game shipped (seven welds, the most any eight-word game scores).
// The bank is the whole vocabulary of the game — no dictionary is needed,
// because every word a player places comes from this bank.
export const WORDS = [
  { word: 'WELD', clue: 'Join metal with heat' },
  { word: 'LETTER', clue: 'One character of the alphabet' },
  { word: 'CROSS', clue: 'Go from one side to the other' },
  { word: 'SCORE', clue: 'Points on the board' },
  { word: 'BRAIN', clue: 'The thinking organ' },
  { word: 'TRAIL', clue: 'A path through the woods' },
  { word: 'PLANT', clue: 'Grows in a garden' },
  { word: 'STONE', clue: 'A small rock' },
];

// One known-good layout, in an order that welds every word exactly once.
// A hint shows the next word's par spot when it is still legal.
export const PAR_LAYOUT = [
  { word: 'LETTER', row: 5, col: 2, dir: 'H' },
  { word: 'SCORE', row: 1, col: 3, dir: 'V' },
  { word: 'TRAIL', row: 5, col: 4, dir: 'V' },
  { word: 'BRAIN', row: 7, col: 2, dir: 'H' },
  { word: 'PLANT', row: 9, col: 3, dir: 'H' },
  { word: 'STONE', row: 1, col: 3, dir: 'H' },
  { word: 'WELD', row: 0, col: 7, dir: 'V' },
  { word: 'CROSS', row: 3, col: 1, dir: 'H' },
];

// The most welds any finished board can hold: one per word after the first.
export const PAR_WELDS = 7;

// Completion bonus, in points.
export const COMPLETION_BONUS = 25;
