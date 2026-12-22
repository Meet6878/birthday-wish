"use client";
// Scene 5, 4:00 AM. Phase 1 placeholder: the letter on paper, sliding up when
// it is taller than the screen. The writing-in effect and wax seal come in Phase 3.

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import ScenePlaceholder, { addProgress, addSlide } from "@/components/scenes/ScenePlaceholder";

export default function Letter({ scene, wish }) {
  const ref = useRef(null);

  useSceneTimeline(ref, (tl) => {
    addProgress(tl);
    tl.fromTo("[data-paper]", { opacity: 0.4, y: 24 }, { opacity: 1, y: 0, duration: 0.1 }, 0);
    addSlide(tl, ref.current, { from: 0.1, to: 0.95 });
  });

  return (
    <SceneSection scene={scene} label="The letter">
      <div ref={ref} className="h-full">
        <ScenePlaceholder number={5} time="4:00 AM" slide>
          <article
            data-paper
            className="w-full max-w-xl rounded-md bg-paper px-6 py-7 text-left text-paper-ink sm:px-10 sm:py-9"
          >
            <p className="mb-4 font-hand text-letter" dir="auto">
              {wish.copy.letterGreeting}
            </p>
            <p className="font-hand text-letter break-words whitespace-pre-line" dir="auto">
              {wish.letter}
            </p>
            {wish.sender?.at === "end" ? (
              <p className="mt-6 text-right font-hand text-letter" dir="auto">
                {wish.copy.senderSign}
              </p>
            ) : null}
          </article>
        </ScenePlaceholder>
      </div>
    </SceneSection>
  );
}
