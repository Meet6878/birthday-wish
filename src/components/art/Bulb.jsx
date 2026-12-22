// A small string-light bulb. Off: clear glass and a cold filament. On: the warm
// glass and its halo fade in by opacity (the photo line's timeline does that).
const GLASS = "M6.9 10C3.2 14 3.6 21.6 10 29.5 16.4 21.6 16.8 14 13.1 10Z";

export default function Bulb({ className = "" }) {
  return (
    <span className={`bulb ${className}`} data-bulb aria-hidden="true">
      <span className="bulb-halo" data-bulb-glow />
      <svg className="bulb-svg" viewBox="0 0 20 32">
        <path d="M10 0v3.2" stroke="#24212b" strokeWidth="1.3" />
        <rect x="6.6" y="3" width="6.8" height="7.4" rx="1.3" fill="#2d2934" />
        <path d="M6.6 5.4h6.8M6.6 7.6h6.8" stroke="#46414f" strokeWidth="0.6" />
        <path d={GLASS} fill="rgb(255 244 222 / 0.16)" stroke="rgb(255 244 222 / 0.42)" strokeWidth="0.8" />
        <g data-bulb-lit>
          <path d={GLASS} fill="#ffcf7d" />
          <ellipse cx="10" cy="18.5" rx="3.6" ry="5.2" fill="#fff4d6" />
        </g>
        <path d="M8.7 11.2 9.6 19l.9-3.6.9 3.6.9-7.8" fill="none" stroke="rgb(255 226 180 / 0.55)" strokeWidth="0.6" />
      </svg>
    </span>
  );
}
