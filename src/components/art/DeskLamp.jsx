// An arm lamp clamped to the right edge, its shade tipped down and to the left,
// with the cone of warm light it throws (faded by opacity only). The cone
// reaches far outside the lamp's box on purpose: the SVG does not clip it.
// The light (cone and bulb) sits in [data-lamp-on] groups so a scene can switch
// it on; the cone's own hum is a CSS animation on the path inside.
export default function DeskLamp({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" data-lamp>
      <defs>
        <linearGradient id="lamp-cone" x1="24" y1="78" x2="-70" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.38" />
          <stop offset="0.45" stopColor="#ffd28a" stopOpacity="0.11" />
          <stop offset="1" stopColor="#ffd28a" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="lamp-bulb" cx="24" cy="78" r="16" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fffbea" />
          <stop offset="0.5" stopColor="#ffe3a3" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffd28a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g data-lamp-on>
        <path className="lamp-cone" data-lamp-light d="M37 89 11 67-190 300-20 345Z" fill="url(#lamp-cone)" />
      </g>
      <rect x="106" y="4" width="16" height="20" rx="3" fill="#221e28" />
      <rect x="110" y="24" width="8" height="6" rx="1.5" fill="#2e2935" />
      <path d="M112 15 70 40 46 52" fill="none" stroke="#3b3542" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M112 15 70 40" fill="none" stroke="#5a5262" strokeWidth="1.1" strokeLinecap="round" transform="translate(0 -1.4)" />
      <circle cx="70" cy="40" r="4.6" fill="#2b2631" />
      <circle cx="70" cy="40" r="1.6" fill="#6b6273" />
      <circle cx="46" cy="52" r="4" fill="#2b2631" />
      <path d="M42 48.5Q47 44 51 55L37.5 89Q23 86 10.5 67Z" fill="#2f2a36" />
      <path d="M44 50.5 48.6 54.6 36 86" fill="none" stroke="#6d6377" strokeWidth="1" strokeLinecap="round" />
      <g data-lamp-on>
        <ellipse cx="24" cy="78" rx="14.5" ry="4.2" transform="rotate(40 24 78)" fill="#ffe7b0" />
        <circle cx="24" cy="78" r="16" fill="url(#lamp-bulb)" />
      </g>
    </svg>
  );
}
