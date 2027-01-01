/**
 * De plaats van elke rij in een op punten gesorteerde lijst. Evenveel punten is
 * een gedeelde plaats; daarna slaat de telling over (1, 1, 3).
 */
export const ranksOf = (rows: { points: number }[]): number[] =>
  rows.map((row) => rows.findIndex((r) => r.points === row.points) + 1);
