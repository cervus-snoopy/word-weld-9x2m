// score.js — points, welds and stars. One job: turn a placement into a
// score, and a finished board into a rating.
// +1 per letter placed, +5 per weld (a crossing), +10 extra for a double
// weld (two crossings in one placement), +25 for finishing all eight words.
// A hint costs 10 points, never below zero.
export const POINTS_PER_LETTER = 1;
export const POINTS_PER_WELD = 5;
export const DOUBLE_WELD_BONUS = 10;
export const HINT_COST = 10;

export function pointsForPlacement(word, crossings) {
  let points = word.length * POINTS_PER_LETTER + crossings * POINTS_PER_WELD;
  if (crossings >= 2) points += DOUBLE_WELD_BONUS;
  return points;
}

// Stars for a finished board, by welds against par (7).
export function starsFor(welds, finished) {
  if (!finished) return 0;
  if (welds >= 7) return 3;
  if (welds >= 5) return 2;
  return 1;
}

export function starLine(stars) {
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}
