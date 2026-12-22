"use client";
// A paper sky lantern: a domed paper body with pleated folds and ribs, lit from
// inside by a small flame on a wire ring. `look` picks one of four papers and
// two body shapes, so every lantern differs a little. The flame and the inner
// light flicker in CSS (transform and opacity), each at its own pace.

import { useId } from "react";

const PAPERS = [
  { edge: "#df7a2c", mid: "#f6ad4d", ink: "#7a3410" }, // marigold
  { edge: "#d8634b", mid: "#f39f70", ink: "#6e2a1c" }, // rose clay
  { edge: "#d59a4f", mid: "#f8d18c", ink: "#6b4019" }, // cream
  { edge: "#c95a3a", mid: "#ef9452", ink: "#5e2414" }, // ember
];
const BODIES = [
  "M19 36C19 15 33 4 50 4s31 11 31 32l-6.5 83c-.4 3.6-48.6 3.6-49 0Z",
  "M23 32C23 13 35 4 50 4s27 9 27 28l-4 87c-.4 3.6-45.6 3.6-46 0Z",
];
const FOLDS = [
  ["M50 5v114.5", "M37 8c-8 22-7 70-1 111", "M63 8c8 22 7 70 1 111", "M27 18c-6 30-3 70 2 100", "M73 18c6 30 3 70-2 100"],
  ["M50 5v114.5", "M39 7c-6 22-6 72-1 112", "M61 7c6 22 6 72 1 112", "M30 15c-4 30-2 72 1 103", "M70 15c4 30 2 72-1 103"],
];

export default function Lantern({ look = 0, label }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const paper = PAPERS[look % PAPERS.length];
  const shape = look % BODIES.length;
  return (
    <svg className="lantern-svg" viewBox="0 0 100 140" aria-hidden="true">
      <defs>
        <radialGradient id={`glow${id}`} cx="50" cy="108" r="92" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff4cf" />
          <stop offset="0.38" stopColor={paper.mid} />
          <stop offset="1" stopColor={paper.edge} />
        </radialGradient>
        <linearGradient id={`round${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#5a1d05" stopOpacity="0.42" />
          <stop offset="0.3" stopColor="#5a1d05" stopOpacity="0" />
          <stop offset="0.7" stopColor="#5a1d05" stopOpacity="0" />
          <stop offset="1" stopColor="#5a1d05" stopOpacity="0.42" />
        </linearGradient>
      </defs>
      <path d={BODIES[shape]} fill={`url(#glow${id})`} />
      <path className="lantern-inner" d={BODIES[shape]} fill="#fff1c2" />
      <path d={BODIES[shape]} fill={`url(#round${id})`} />
      <g fill="none" strokeLinecap="round">
        {FOLDS[shape].map((d) => (
          <path key={d} d={d} stroke={paper.ink} strokeOpacity="0.26" strokeWidth="1.1" />
        ))}
        {FOLDS[shape].map((d) => (
          <path key={`h${d}`} d={d} transform="translate(1.6 0)" stroke="#fff6dc" strokeOpacity="0.28" strokeWidth="0.7" />
        ))}
        <path d="M22 44c18 4 38 4 56 0M24 82c17 3 35 3 52 0" stroke={paper.ink} strokeOpacity="0.16" strokeWidth="0.9" />
      </g>
      <text x="50" y="70" textAnchor="middle" fill={paper.ink} fillOpacity="0.72" fontSize="15" style={{ fontFamily: "var(--font-hand)" }}>
        {label}
      </text>
      <ellipse cx="50" cy="119.5" rx="24.5" ry="3.6" fill="none" stroke="#6e3f1c" strokeWidth="1.6" />
      <path d="M26.5 120 50 128.5 73.5 120" fill="none" stroke="#6e3f1c" strokeWidth="0.8" />
      <rect x="46" y="127.5" width="8" height="3.4" rx="1" fill="#4a2a14" />
      <g className="lantern-flame">
        <path d="M50 113.5c3.2 4.6 4.6 8.3 3.1 11.2a3.4 3.4 0 0 1-6.2 0c-1.5-2.9-.1-6.6 3.1-11.2Z" fill="#ffb347" />
        <path d="M50 118c1.6 2.5 2.2 4.4 1.4 5.9a1.6 1.6 0 0 1-2.8 0c-.8-1.5-.2-3.4 1.4-5.9Z" fill="#fff6d0" />
      </g>
    </svg>
  );
}
