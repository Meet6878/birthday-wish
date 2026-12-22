// One garden flower, drawn by hand in SVG for each theme: marigold (layered
// ruffled rings), rose (a spiral cup of petals) and jasmine (white five-point
// stars on green). viewBox 0 0 100 200: head centred at (50, 46), stem to the
// bottom. The default markup is the open flower (the scene's final state);
// Garden animates [data-stem], [data-leaves], [data-bud], [data-petals] and
// [data-petals-inner] from closed.

const STEM = ["M50 64 C47 102 54 146 50 200", "M50 64 C55 104 46 150 51 200", "M50 64 C49 110 52 150 49 200"];
const LEAF = "M0 0 C7 -7 21 -8 31 -1 C21 6 8 6 0 0 Z";

/** A scalloped disc: `lobes` rounded bumps around radius r (a ruffled ring). */
function scallop(r, lobes, depth, rot, wobble = 0) {
  const step = (Math.PI * 2) / lobes;
  const point = (a, radius) => `${(50 + Math.cos(a) * radius).toFixed(2)} ${(46 + Math.sin(a) * radius).toFixed(2)}`;
  let d = `M${point(rot, r - depth)}`;
  for (let i = 0; i < lobes; i++) {
    const a = rot + i * step;
    const bump = r + depth * (1.35 + ((i * 7) % 5) * 0.06 * wobble);
    d += ` Q${point(a + step / 2, bump)} ${point(a + step, r - depth)}`;
  }
  return `${d} Z`;
}

const PALETTE = {
  marigold: { stem: "#5d7c3c", leaf: ["#4e6b33", "#5f8040"], bud: "#6f8f45", tip: "#e98a26" },
  rose: { stem: "#557636", leaf: ["#456632", "#587a3e"], bud: "#5f7f3e", tip: "#b23a4e" },
  jasmine: { stem: "#4f6e41", leaf: ["#4f6e41", "#62824f"], bud: "#5f7d4c", tip: "#f6e7e2" },
};

function Marigold({ variant }) {
  const rot = variant * 0.35;
  return (
    <>
      <g data-petals>
        <path d={scallop(37, 15, 3.6, rot, 1)} fill="#c9631a" />
        <path d={scallop(33, 14, 3.4, rot + 0.2, 1)} fill="#dd7720" stroke="#b9581a" strokeWidth="0.6" />
        <path d={scallop(26, 12, 3.2, rot + 0.45, 1)} fill="#ec8c27" stroke="#c96a1c" strokeWidth="0.5" />
      </g>
      <g data-petals-inner>
        <path d={scallop(18.5, 10, 2.8, rot + 0.1, 1)} fill="#f5a535" stroke="#d97f22" strokeWidth="0.5" />
        <path d={scallop(11.5, 8, 2.2, rot + 0.5, 1)} fill="#f9bb4f" stroke="#e0902c" strokeWidth="0.4" />
        <circle cx="50" cy="46" r="4.6" fill="#c2601b" />
        <circle cx="48.6" cy="44.8" r="1.1" fill="#f3b04a" />
        <circle cx="51.6" cy="47.2" r="0.9" fill="#f3b04a" />
      </g>
    </>
  );
}

function RosePetal({ r, angle, fill, edge }) {
  return (
    <path
      d={`M50 ${46 - r * 0.2} C${50 + r * 0.62} ${46 - r * 0.28} ${50 + r * 0.78} ${46 - r} 50 ${46 - r} C${50 - r * 0.78} ${46 - r} ${50 - r * 0.62} ${46 - r * 0.28} 50 ${46 - r * 0.2} Z`}
      fill={fill}
      stroke={edge}
      strokeWidth="0.8"
      transform={`rotate(${angle} 50 46)`}
    />
  );
}

function Rose({ variant }) {
  const outer = 5 + (variant % 3 === 2 ? 1 : 0);
  const turn = variant * 11;
  return (
    <>
      <g data-petals>
        {Array.from({ length: outer }, (_, i) => (
          <RosePetal key={i} r={37} angle={turn + (i * 360) / outer} fill="#a8334a" edge="#7e2236" />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <RosePetal key={`m${i}`} r={28} angle={turn + 36 + i * 72} fill="#c0465c" edge="#8e2a3f" />
        ))}
      </g>
      <g data-petals-inner>
        {Array.from({ length: 4 }, (_, i) => (
          <RosePetal key={`i${i}`} r={19} angle={turn + 20 + i * 90} fill="#b23a4e" edge="#7e2236" />
        ))}
        <circle cx="50" cy="46" r="9" fill="#9c2c43" />
        <path
          d="M50 46 m-1.5 0 a1.5 1.5 0 1 1 3 0 a3.2 3.2 0 1 1 -6.4 0 a5 5 0 1 1 10 0 a6.8 6.8 0 1 1 -13.6 0"
          fill="none"
          stroke="#6d1a2d"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}

function Jasmine({ variant }) {
  const turn = variant * 13;
  const petal = "M50 41 C57 32 57 15 50 8 C43 15 43 32 50 41 Z";
  return (
    <>
      <g data-petals>
        {Array.from({ length: 5 }, (_, i) => (
          <g key={i} transform={`rotate(${turn + i * 72} 50 46)`}>
            <path d={petal} fill="#fff8ee" stroke="#e2d6bd" strokeWidth="0.8" transform="rotate(9 50 41)" />
            <path d="M50 38 C51 30 51 20 50 13" fill="none" stroke="#eadfc8" strokeWidth="0.7" transform="rotate(9 50 41)" />
          </g>
        ))}
      </g>
      <g data-petals-inner>
        <circle cx="50" cy="46" r="5.2" fill="#f4ecd2" />
        <circle cx="50" cy="46" r="2.6" fill="#d9c36a" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx="50" cy="41.6" r="0.8" fill="#b59f3f" transform={`rotate(${a + turn} 50 46)`} />
        ))}
      </g>
    </>
  );
}

const HEADS = { marigold: Marigold, rose: Rose, jasmine: Jasmine };

export default function Flower({ theme, variant = 0 }) {
  const colours = PALETTE[theme] ?? PALETTE.marigold;
  const Head = HEADS[theme] ?? Marigold;
  const flip = variant % 2 ? -1 : 1;
  return (
    <svg viewBox="0 0 100 200" className="block h-auto w-full overflow-visible" aria-hidden="true">
      <path data-stem d={STEM[variant % 3]} fill="none" stroke={colours.stem} strokeWidth="3.2" strokeLinecap="round" />
      <g data-leaves>
        <path d={LEAF} fill={colours.leaf[0]} transform={`translate(50 ${128 + variant * 6}) rotate(${flip * -28}) scale(${flip} 1)`} />
        <path d={LEAF} fill={colours.leaf[1]} transform={`translate(50 ${156 - variant * 4}) rotate(${flip * 208}) scale(${-flip} 1)`} />
      </g>
      <g data-bloom>
        <Head variant={variant} />
      </g>
      <g data-bud opacity="0">
        <path d="M50 66 C41 58 43 40 50 30 C57 40 59 58 50 66 Z" fill={colours.bud} />
        <path d="M50 34 C46 39 46 45 50 48 C54 45 54 39 50 34 Z" fill={colours.tip} />
      </g>
    </svg>
  );
}
