"use client";
// The last resort, when even the root layout fails. It replaces the whole
// document, so it brings its own <html> and styles (inline, in case the CSS
// itself is what failed) and stays the same quiet 11:59 night.

const PAGE = {
  margin: 0,
  minHeight: "100svh",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "1.25rem",
  padding: "2rem 1.5rem",
  background: "linear-gradient(#0c1226, #1b2b4b)",
  color: "#f4ede0",
  fontFamily: "ui-sans-serif, system-ui, sans-serif",
  textAlign: "center",
};
const BUTTON = {
  minHeight: "2.75rem",
  padding: "0 1.5rem",
  border: "2px solid #f4ede0",
  borderRadius: "999px",
  background: "transparent",
  color: "#f4ede0",
  font: "inherit",
  fontWeight: 600,
  cursor: "pointer",
};

export default function GlobalError({ retry }) {
  return (
    <html lang="en">
      <body style={PAGE}>
        <title>Midnight to Sunrise</title>
        <h1 style={{ margin: 0, fontFamily: "ui-serif, Georgia, serif", fontSize: "clamp(1.5rem, 5vw, 2.5rem)" }}>Something went wrong</h1>
        <p style={{ margin: 0, maxWidth: "26rem", opacity: 0.82 }}>The night is still here. Try again in a moment.</p>
        <button type="button" style={BUTTON} onClick={() => retry()}>
          Try again
        </button>
      </body>
    </html>
  );
}
