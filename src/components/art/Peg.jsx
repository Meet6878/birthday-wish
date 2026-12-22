// A wooden clothes peg: two jaws, the split between them and the steel spring.
export default function Peg({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 16 42" aria-hidden="true">
      <path d="M2.4 1.5h5.3v37.6a2.65 2.65 0 0 1-5.3 0Z" fill="#d2ab79" />
      <path d="M8.3 1.5h5.3v37.6a2.65 2.65 0 0 1-5.3 0Z" fill="#b48a5a" />
      <path d="M2.6 2.2h10.8" stroke="#ecd1a8" strokeWidth="0.9" />
      <path d="M8 2v37.5" stroke="#7d5c3a" strokeWidth="0.6" opacity="0.7" />
      <rect x="1" y="13.5" width="14" height="5.2" rx="2.6" fill="none" stroke="#a7adb7" strokeWidth="1.3" />
      <path d="M3 16.1h10" stroke="#6f7580" strokeWidth="0.6" />
    </svg>
  );
}
