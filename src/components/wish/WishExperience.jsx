"use client";
// Client root of a wish. Lenis drives the page from GSAP's ticker (autoRaf off).
// In reduced motion it stays mounted but with smoothWheel off: scrolling is
// fully native and Lenis only reports scroll events.

import { ReactLenis } from "lenis/react";
import Story from "@/components/wish/Story";
import { useReducedMotion } from "@/components/wish/useReducedMotion";

export default function WishExperience({ wish, preview = null }) {
  const reduced = useReducedMotion();
  return (
    <ReactLenis root options={{ autoRaf: false, syncTouch: false, smoothWheel: !reduced }}>
      <Story wish={wish} preview={preview} />
    </ReactLenis>
  );
}
