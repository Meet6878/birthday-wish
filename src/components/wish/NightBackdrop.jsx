// The 11:59 night behind the small pages (home, locked, not found, errors): the
// story's own ink sky and star field, a few stars that twinkle (CSS opacity,
// still in reduced motion) and a faint glow on the horizon. Decoration only.

import StarField from "@/components/wish/StarField";

// Hand-placed, so the twinkles never land behind the words in the middle.
const TWINKLES = [
  [12, 14, 0],
  [27, 31, 1.6],
  [71, 9, 0.8],
  [86, 24, 2.4],
  [8, 62, 3.1],
  [91, 57, 1.2],
  [63, 82, 2.0],
];

export default function NightBackdrop() {
  return (
    <div className="night-backdrop" aria-hidden="true">
      <StarField />
      {TWINKLES.map(([x, y, delay]) => (
        <span key={`${x}-${y}`} className="night-twinkle" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }} />
      ))}
      <div className="night-horizon" />
    </div>
  );
}
