"use client";
// Scene 7, 6:10 AM. Phase 1 placeholder: one dot per flower (her age, or 24),
// the final message, the sender's name, reply and "watch again". The real
// garden, bloom and sun come in Phase 2. Content finishes by 0.75 so it is
// complete even where the phone's address bar shortens the last scroll.

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { addStagger, useSceneTimeline } from "@/components/wish/useSceneTimeline";
import { useStory } from "@/components/wish/StoryContext";
import ScenePlaceholder, { addProgress } from "@/components/scenes/ScenePlaceholder";

export default function Garden({ scene, wish }) {
  const ref = useRef(null);
  const { scrollToScene } = useStory();

  useSceneTimeline(ref, (tl) => {
    addProgress(tl);
    const flowers = ref.current.querySelectorAll("[data-flower]");
    addStagger(tl, flowers, { scale: 0 }, { scale: 1, duration: 0.05 }, { at: 0.05, each: 0.4 / flowers.length });
    const endings = ref.current.querySelectorAll("[data-ending]");
    addStagger(tl, endings, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.1 }, { at: 0.5, each: 0.05 });
  });

  return (
    <SceneSection scene={scene} label="The garden">
      <div ref={ref} className="h-full">
        <ScenePlaceholder number={7} time="6:10 AM">
          <ul className="grid max-w-sm grid-cols-8 gap-2 sm:max-w-md sm:grid-cols-10" aria-label={`${wish.flowerCount} flowers`}>
            {Array.from({ length: wish.flowerCount }, (_, i) => (
              <li key={i} data-flower className="size-4 rounded-full bg-accent sm:size-5" />
            ))}
          </ul>
          <p data-ending className="text-body" dir="auto">
            {wish.copy.flowersLine}
          </p>
          <p data-ending className="max-w-lg font-display text-title text-balance" dir="auto">
            {wish.finalMessage}
          </p>
          {wish.sender?.at === "end" ? (
            <p data-ending className="font-hand text-letter" dir="auto">
              {wish.copy.senderSign}
            </p>
          ) : null}
          <div data-ending className="flex flex-wrap items-center justify-center gap-3">
            {wish.reply ? (
              <a
                href={wish.reply.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-medium text-accent-ink"
              >
                {wish.copy.reply}
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => scrollToScene("name")}
              className="min-h-11 cursor-pointer rounded-full border border-current px-5 font-medium"
            >
              {wish.copy.watchAgain}
            </button>
          </div>
        </ScenePlaceholder>
      </div>
    </SceneSection>
  );
}
