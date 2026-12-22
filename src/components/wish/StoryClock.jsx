"use client";
// The small corner clock. Its text is written by Story on every scroll update
// (never through React state). Hidden only in the text-free window (CSS). The
// inner pill is what the gate's big clock lands on; the gate's timeline keeps
// it hidden until then.

import { forwardRef, memo } from "react";

const StoryClock = forwardRef(function StoryClock(_props, ref) {
  return (
    <div
      className="story-clock pointer-events-none fixed z-30"
      style={{
        top: "max(0.625rem, env(safe-area-inset-top))",
        right: "max(0.75rem, env(safe-area-inset-right))",
      }}
      aria-hidden="true"
    >
      <span data-clock-pill className="clock-pill">
        <span ref={ref} data-clock className="text-sm font-medium tracking-wider tabular-nums">
          11:59 PM
        </span>
      </span>
    </div>
  );
});

export default memo(StoryClock);
