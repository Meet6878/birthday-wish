"use client";
// Scene 6, 5:30 AM (peak 2), or the text-free dawn bridge when the candle is off.
// Phase 1 placeholder: the flame goes out with scroll at the flame-out point
// (local 0.5, 5:44), then the dark hold and the first light. Tap, mic and smoke
// come in Phase 2. Nothing here may show text between 5:44 and 5:50.

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import ScenePlaceholder, { addProgress } from "@/components/scenes/ScenePlaceholder";

function Bridge({ scene }) {
  const ref = useRef(null);
  useSceneTimeline(ref, (tl) => {
    tl.fromTo("[data-horizon]", { scaleX: 0.1, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.75 }, 0.25);
  });
  return (
    <SceneSection scene={scene} label="Dawn">
      <div ref={ref} className="flex h-full items-end justify-center pb-[30svh]" aria-hidden="true">
        <div data-horizon className="h-px w-3/4 max-w-2xl bg-glow shadow-[0_0_24px_4px_rgb(246_169_59/0.5)]" />
      </div>
    </SceneSection>
  );
}

export default function Candle({ scene, wish }) {
  const ref = useRef(null);

  useSceneTimeline(ref, (tl) => {
    if (scene.mode !== "candle") return;
    addProgress(tl);
    tl.to("[data-flame]", { opacity: 0, scale: 0.3, duration: 0.05 }, 0.45);
    tl.to("[data-candle-copy]", { opacity: 0, duration: 0.04 }, 0.46);
    tl.fromTo("[data-dawn]", { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.72);
  });

  if (scene.mode === "bridge") return <Bridge scene={scene} />;

  return (
    <SceneSection scene={scene} label="The candle">
      <div ref={ref} className="h-full">
        <ScenePlaceholder number={6} time="5:30 AM">
          <div data-candle-copy className="flex flex-col items-center gap-5">
            <p className="max-w-md font-display text-title" dir="auto">
              {wish.copy.candlePrompt}
            </p>
            <div className="flex flex-col items-center" aria-hidden="true">
              <span
                data-flame
                className="block h-8 w-5 rounded-[50%_50%_45%_45%] bg-glow shadow-[0_0_32px_10px_rgb(246_169_59/0.55)]"
              />
              <span className="mt-1 block h-24 w-6 rounded-sm bg-paper" />
            </div>
            <p className="text-sm tracking-widest uppercase opacity-70">{wish.copy.candleHint}</p>
          </div>
          <p data-dawn className="text-sm tracking-[0.3em] uppercase">
            First light
          </p>
        </ScenePlaceholder>
      </div>
    </SceneSection>
  );
}
