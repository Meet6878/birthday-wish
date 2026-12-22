// The photo line's string, in track pixels: one quadratic curve per span
// between pegs, sagging like a real line (longer spans sag deeper), plus a
// lead and a tail that run off the screen from slightly higher anchors.
// A quadratic with its control point over the span's middle is a parabola,
// which at this sag is indistinguishable from a true catenary. Pure.

const SAMPLES = 24;

export function stringGeometry(pegXs, { y0, lead, tail, sag = 0.055, maxSag = 34, endSag = 0.03, maxEndSag = 26, endRise = 12 }) {
  const anchors = [
    { x: pegXs[0] - lead, y: y0 - endRise },
    ...pegXs.map((x) => ({ x, y: y0 })),
    { x: pegXs[pegXs.length - 1] + tail, y: y0 - endRise },
  ];
  const spans = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    const isEnd = i === 0 || i === anchors.length - 2;
    const width = b.x - a.x;
    const depth = isEnd ? Math.min(endSag * width, maxEndSag) : Math.min(sag * width, maxSag);
    spans.push({ a, b, depth });
  }

  const yAt = (x) => {
    const span = spans.find((s) => x <= s.b.x) ?? spans[spans.length - 1];
    const t = Math.min(1, Math.max(0, (x - span.a.x) / (span.b.x - span.a.x)));
    return span.a.y + (span.b.y - span.a.y) * t + 4 * span.depth * t * (1 - t);
  };

  // Cumulative length at sampled x positions, for drawing the string in by distance.
  const table = [{ x: anchors[0].x, len: 0 }];
  let len = 0;
  for (const s of spans) {
    let px = s.a.x;
    let py = s.a.y;
    for (let k = 1; k <= SAMPLES; k++) {
      const x = s.a.x + ((s.b.x - s.a.x) * k) / SAMPLES;
      const y = yAt(x);
      len += Math.hypot(x - px, y - py);
      table.push({ x, len });
      px = x;
      py = y;
    }
  }
  const lengthAt = (x) => {
    if (x <= table[0].x) return 0;
    for (let i = 1; i < table.length; i++) {
      if (x <= table[i].x) {
        const p = table[i - 1];
        const q = table[i];
        return p.len + ((x - p.x) / (q.x - p.x)) * (q.len - p.len);
      }
    }
    return len;
  };

  const f = (n) => n.toFixed(1);
  const d = spans.reduce(
    (path, { a, b, depth }) => `${path} Q${f((a.x + b.x) / 2)} ${f((a.y + b.y) / 2 + 2 * depth)} ${f(b.x)} ${f(b.y)}`,
    `M${f(anchors[0].x)} ${f(anchors[0].y)}`,
  );
  return { d, yAt, lengthAt, length: len };
}
