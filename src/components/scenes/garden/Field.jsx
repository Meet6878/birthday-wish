// The garden's field: three layered hills with rows of flowers between them
// (back rows behind nearer hills, so stems sink into the grass), a soft paper
// texture, and a few loose petals for the still beat. Static markup; Garden.jsx
// animates it. The layout is deterministic, so server and browser agree.

import { gardenLayout } from "@/lib/garden";
import Flower from "@/components/art/Flower";

const HILLS = [
  { d: "M0 118 C140 74 300 92 455 80 C620 67 790 112 1000 72 L1000 300 L0 300 Z", fill: "#cbd3a6", rim: "#efe7c1" },
  { d: "M0 168 C170 130 350 152 520 140 C700 127 860 170 1000 134 L1000 300 L0 300 Z", fill: "#9fb27a", rim: "#d9dcae" },
  { d: "M0 226 C190 196 420 218 600 205 C780 193 900 222 1000 201 L1000 300 L0 300 Z", fill: "#708e52", rim: "#b8c48c" },
];
const PETALS = [
  [0.22, 0.18, 30],
  [0.38, 0.1, -20],
  [0.55, 0.22, 60],
  [0.68, 0.08, 10],
  [0.81, 0.2, -45],
  [0.12, 0.3, 80],
  [0.47, 0.32, -70],
];

function Hill({ hill }) {
  return (
    <svg className="garden-hill" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
      <path d={hill.d} fill={hill.fill} />
      <path d={hill.d.split(" L1000 300")[0]} fill="none" stroke={hill.rim} strokeWidth="2.5" vectorEffect="non-scaling-stroke" opacity="0.7" />
    </svg>
  );
}

export default function Field({ count, theme }) {
  const flowers = gardenLayout(count);
  return (
    <div className="garden-field" aria-hidden="true">
      {HILLS.map((hill, row) => (
        <div key={row} className="contents">
          <Hill hill={hill} />
          {flowers.map((f, i) =>
            f.row === row ? (
              <div
                key={i}
                data-flower
                data-wave={f.wave.toFixed(4)}
                className="garden-flower"
                style={{ left: `${f.x * 100}%`, top: `${f.base * 100}%`, "--s": f.scale.toFixed(3), rotate: `${f.tilt.toFixed(1)}deg` }}
              >
                <Flower theme={theme} variant={f.variant} />
              </div>
            ) : null,
          )}
        </div>
      ))}
      <div className="paper-noise" />
      {PETALS.map(([x, y, r], i) => (
        <span key={i} data-drift className={`drift-petal drift-${theme}`} style={{ left: `${x * 100}%`, top: `${y * 100}%`, rotate: `${r}deg` }} />
      ))}
    </div>
  );
}
