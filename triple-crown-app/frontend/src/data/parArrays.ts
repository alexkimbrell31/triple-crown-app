// Fallback per-hole pars for each sport, used when the backend hasn't
// returned an event yet. Golf and putt-putt are 18 holes; the disc-golf
// fallback matches the Clay course (21 holes, Blue pads / long basket).
// These will eventually be read from the backend/database only.

/** Typical par-72 golf course */
export const golfPars: number[] = [
  4, 3, 5, 4, 4, 3, 4, 5, 4,   // Front 9 — par 36
  4, 4, 3, 5, 4, 3, 4, 5, 4,   // Back  9 — par 36
];

/** Clay disc-golf course (Blue pads / long basket) — 21 holes, par 64 */
export const discGolfPars: number[] = [
  4, 3, 3, 3, 3, 3, 3, 3, 3,   // Holes 1-9  — par 28
  3, 3, 3, 3, 3, 3, 3, 3, 3,   // Holes 10-18 — par 27
  3, 3, 3,                     // Holes 19-21 — par 9
];

/** Putt-putt — every hole is par 2 */
export const puttPuttPars: number[] = [
  2, 2, 2, 2, 2, 2, 2, 2, 2,   // Front 9 — par 18
  2, 2, 2, 2, 2, 2, 2, 2, 2,   // Back  9 — par 18
];
