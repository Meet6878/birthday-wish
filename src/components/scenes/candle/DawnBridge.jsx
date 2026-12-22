"use client";
// The dawn bridge (candle switched off): 200svh with no text at all, because no
// text may show between `predawn` and `rose`. A warm line opens along the
// horizon while the sky (keyed to story time) does the rest.

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";

export default function DawnBridge({ scene }) {
  const ref = useRef(null);
  useSceneTimeline(ref, (tl) => {
    tl.fromTo("[data-horizon]", { scaleX: 0.05, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.6, ease: "power1.out" }, 0.25);
  });
  return (
    <SceneSection scene={scene} label="Dawn">
      <div ref={ref} className="flex h-full items-end justify-center pb-[12svh]" aria-hidden="true">
        <div data-horizon className="dawn-line" />
      </div>
    </SceneSection>
  );
}
