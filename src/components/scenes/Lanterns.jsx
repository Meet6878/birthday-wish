"use client";
// Scene 4, 2:30 AM. Phase 1 placeholder: each reason on a paper card, lighting
// up in turn as she scrolls. Real lanterns, rising and tap-to-open come in Phase 3.

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { addStagger, useSceneTimeline } from "@/components/wish/useSceneTimeline";
import ScenePlaceholder, { addProgress, addSlide } from "@/components/scenes/ScenePlaceholder";

export default function Lanterns({ scene, wish }) {
  const ref = useRef(null);

  useSceneTimeline(ref, (tl) => {
    addProgress(tl);
    addSlide(tl, ref.current, { from: 0.1, to: 0.9 });
    const reasons = ref.current.querySelectorAll("[data-reason]");
    addStagger(tl, reasons, { opacity: 0.25, y: 16 }, { opacity: 1, y: 0, duration: 0.15 }, { at: 0.05, each: 0.6 / reasons.length });
  });

  return (
    <SceneSection scene={scene} label="Lanterns">
      <div ref={ref} className="h-full">
        <ScenePlaceholder number={4} time="2:30 AM" title="Reasons, one lantern each" slide>
          <ol className="flex w-full max-w-md flex-col gap-4">
            {wish.reasons.map((reason, i) => (
              <li
                key={i}
                data-reason
                dir="auto"
                className="rounded-2xl bg-paper px-5 py-4 text-left text-body text-paper-ink shadow-[0_0_24px_rgb(246_169_59/0.35)]"
              >
                {reason}
              </li>
            ))}
          </ol>
        </ScenePlaceholder>
      </div>
    </SceneSection>
  );
}
