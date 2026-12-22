// The candle scene's cake, drawn by hand in SVG: plate, sponge, frosting drips,
// sprinkles, a striped candle in the theme colour, a layered flame, a smoke
// thread and a silhouette copy for the dawn. Groups carry data attributes the
// scene animates: [data-flame-hold] (her press), [data-flame-scroll] (the
// scrubbed snuff), [data-smoke], [data-cake-lit], [data-cake-body] (the lit cake,
// faded at dawn) and [data-cake-silhouette].

const BODY = "M33 146 C33 141 167 141 167 146 L166 205 C166 214 34 214 34 205 Z";
const TOP = "M30 146 C30 128 170 128 170 146 C170 160 30 160 30 146 Z";
const DRIPS =
  "M31 146 C31 158 37 166 40 160 C43 154 44 170 49 171 C54 172 53 158 58 159 C63 160 62 176 68 176 C74 176 72 160 78 161 C84 162 84 168 89 168 C95 168 94 158 100 159 C106 160 105 174 111 174 C117 174 116 161 122 161 C128 161 128 169 133 169 C139 169 137 158 143 158 C149 158 149 173 155 172 C161 171 158 158 163 158 C168 158 169 151 169 146 C169 160 31 160 31 146 Z";
const SPRINKLES = [
  [52, 184, 18],
  [70, 196, -30],
  [88, 186, 50],
  [108, 197, 10],
  [124, 183, -40],
  [142, 194, 25],
  [61, 202, 70],
  [133, 203, -10],
  [98, 205, 40],
];

export default function Cake() {
  return (
    <svg viewBox="0 0 200 240" className="h-auto w-full overflow-visible" aria-hidden="true">
      <defs>
        <clipPath id="candle-clip">
          <rect x="94" y="76" width="12" height="62" rx="3" />
        </clipPath>
        <linearGradient id="sponge" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#f2e2c6" />
          <stop offset="1" stopColor="#e3c9a2" />
        </linearGradient>
        <radialGradient id="cake-light" cx="0.5" cy="0" r="0.9">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g data-cake-body>
        <ellipse cx="100" cy="220" rx="96" ry="13" fill="#0a0d1c" opacity="0.45" />
        <ellipse cx="100" cy="214" rx="92" ry="12" fill="#e9dfcd" />
        <ellipse cx="100" cy="212" rx="84" ry="9" fill="#f6efe2" />

        <path d={BODY} fill="url(#sponge)" />
        <path d="M34 182 C70 186 130 186 166 182 L166 188 C130 192 70 192 34 188 Z" fill="var(--accent)" opacity="0.85" />
        {SPRINKLES.map(([x, y, r], i) => (
          <rect key={i} x={x - 3} y={y - 1} width="6" height="2" rx="1" fill={i % 3 ? "#f6a93b" : "#fff8ee"} transform={`rotate(${r} ${x} ${y})`} />
        ))}
        <path d={TOP} fill="#fbf3e4" />
        <path d={DRIPS} fill="#fbf3e4" />
        <path d="M44 143 C70 136 130 136 156 143" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />

        <g clipPath="url(#candle-clip)">
          <rect x="94" y="76" width="12" height="62" fill="#fff8ee" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M90 ${84 + i * 11} l20 -8 v5 l-20 8 z`} fill="var(--accent)" />
          ))}
        </g>
        <ellipse cx="100" cy="77" rx="6" ry="2" fill="#fff8ee" />
        <path d="M100 77 C100 73 101 71 100.5 68" fill="none" stroke="#3b2a20" strokeWidth="1.6" strokeLinecap="round" />
      </g>

      <path data-cake-lit d="M30 146 C30 128 170 128 170 146 L166 205 C166 214 34 214 34 205 Z" fill="url(#cake-light)" />

      <path
        data-smoke
        d="M100.5 68 C96 60 106 52 100 43 C95 35 104 27 99 18 C96 12 101 6 98 0"
        fill="none"
        stroke="#d6dbe6"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0"
      />

      <g data-flame-hold>
        <g data-flame-scroll>
          <g className="flame-flicker">
            <path d="M100.5 70 C88 60 92 44 100.5 30 C109 44 113 60 100.5 70 Z" fill="#f6a93b" opacity="0.55" />
            <path d="M100.5 70 C91 61 94 48 100.5 37 C107 48 110 61 100.5 70 Z" fill="#ffc861" />
            <path d="M100.5 69.5 C95 63 96.5 54 100.5 47 C104.5 54 106 63 100.5 69.5 Z" fill="#fff3d0" />
            <ellipse cx="100.5" cy="67.5" rx="3" ry="2.4" fill="#7fa3d9" opacity="0.55" />
          </g>
        </g>
      </g>

      {/* Dawn comes up behind the cake: the lit cake fades out and this
          backlit one takes its place. Warm darks, the frosting a tone lighter
          (its top catches the sky) so the drips still say "cake", a slim plate
          (a wide dark one reads as a hat brim), and light on the top edges. */}
      <g data-cake-silhouette opacity="0">
        <ellipse cx="100" cy="212" rx="80" ry="7" fill="#2e1d24" />
        <path d={BODY} fill="#3a252c" />
        <path d={TOP} fill="#5e3d45" />
        <path d={DRIPS} fill="#5e3d45" />
        <rect x="94" y="76" width="12" height="62" rx="3" fill="#3a252c" />
        <path d="M100 77 C100 73 101 71 100.5 68" fill="none" stroke="#3a252c" strokeWidth="1.6" strokeLinecap="round" />
        <g fill="none" stroke="#ffd3a6" strokeLinecap="round">
          <path d="M31 145 C31 129 169 129 169 145" strokeWidth="1.5" strokeOpacity="0.8" />
          <path d="M105.4 137 V80 C105.4 77.5 104 76.6 102 76.4" strokeWidth="1.1" strokeOpacity="0.55" />
          <path d="M22 211 C32 203 168 203 178 211" strokeWidth="1.1" strokeOpacity="0.4" />
        </g>
      </g>
    </svg>
  );
}
