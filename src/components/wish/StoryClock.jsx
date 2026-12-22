"use client";
// The small corner clock. Its text is written by Story on every scroll update
// (never through React state). Hidden only in the text-free window (CSS).

import { forwardRef, memo } from "react";

const StoryClock = forwardRef(function StoryClock(_props, ref) {
  return (
    <div
      className="story-clock pointer-events-none fixed z-30"
      style={{
        top: "max(1rem, env(safe-area-inset-top))",
        right: "max(1.25rem, env(safe-area-inset-right))",
      }}
      aria-hidden="true"
    >
      <span ref={ref} data-clock className="text-sm font-medium tracking-wider tabular-nums">
        11:59 PM
      </span>
    </div>
  );
});

export default memo(StoryClock);
