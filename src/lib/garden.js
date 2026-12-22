// Where the garden's flowers grow: rows with depth (back rows smaller and
// denser), deterministic jitter so the server and browser draw the same field,
// and a left-to-right order for the blooming wave. Pure and unit-tested.

import { mulberry32 } from "@/lib/particles";

// Rows from back to front: where the stems stand (share of the field's height,
// matched to the hills in Garden) and how big the flowers are.
const ROWS = [
  { base: 0.5, scale: 0.62, weight: 0.4 },
  { base: 0.73, scale: 0.8, weight: 0.33 },
  { base: 1.02, scale: 1, weight: 0.27 },
];

function rowsFor(count) {
  if (count <= 3) return ROWS.slice(2);
  if (count <= 10) return ROWS.slice(1);
  return ROWS;
}

/** One entry per flower: { x, base, scale, tilt, variant, row, wave } (x, base and wave are 0..1). */
export function gardenLayout(count, seed = 23) {
  const rng = mulberry32(seed * 131 + count);
  const rows = rowsFor(count);
  const total = rows.reduce((sum, r) => sum + r.weight, 0);
  let left = count;
  const perRow = rows.map((r, i) => {
    const n = i === rows.length - 1 ? left : Math.max(1, Math.round((count * r.weight) / total));
    left -= n;
    return n;
  });
  // A crowded field draws smaller flowers; a few flowers draw larger ones.
  const density = Math.min(1.15, Math.max(0.65, Math.sqrt(24 / Math.max(1, count))));
  const flowers = [];
  rows.forEach((row, r) => {
    const n = perRow[r];
    const shift = r % 2 && n > 1 ? 0.25 / n : 0; // alternate rows sit between each other
    for (let i = 0; i < n; i++) {
      const slot = (i + 0.5) / n + shift;
      const x = Math.min(0.96, Math.max(0.04, slot + (rng() - 0.5) * (0.55 / n)));
      flowers.push({
        x,
        base: row.base + (rng() - 0.5) * 0.05,
        scale: row.scale * density * (0.88 + rng() * 0.24),
        tilt: (rng() - 0.5) * 18,
        variant: Math.floor(rng() * 3),
        row: r + (ROWS.length - rows.length),
      });
    }
  });
  const byX = flowers.map((f, i) => [f.x, i]).sort((a, b) => a[0] - b[0]);
  byX.forEach(([, i], rank) => (flowers[i].wave = count > 1 ? rank / (count - 1) : 0));
  return flowers;
}
