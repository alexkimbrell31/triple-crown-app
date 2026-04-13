// Hypothetical par arrays for each sport (18 holes each).
// These will eventually be read from the backend/database.

/** Typical par-72 golf course */
export const golfPars: number[] = [
  4, 3, 5, 4, 4, 3, 4, 5, 4,   // Front 9 — par 36
  4, 4, 3, 5, 4, 3, 4, 5, 4,   // Back  9 — par 36
];

/** Typical disc-golf course (mostly par-3s with a few par-4s) */
export const discGolfPars: number[] = [
  3, 3, 4, 3, 3, 3, 4, 3, 3,   // Front 9 — par 29
  3, 4, 3, 3, 3, 4, 3, 3, 3,   // Back  9 — par 29
];

/** Putt-putt — every hole is par 2 */
export const puttPuttPars: number[] = [
  2, 2, 2, 2, 2, 2, 2, 2, 2,   // Front 9 — par 18
  2, 2, 2, 2, 2, 2, 2, 2, 2,   // Back  9 — par 18
];
