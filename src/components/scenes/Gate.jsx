"use client";
// Scene 1, 11:59 PM. Phase 1: one tap turns the clock to 12:00 and unlocks
// scrolling. The flip, light burst and music arrive in Phase 2.

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import { useStory } from "@/components/wish/StoryContext";
import { addProgress } from "@/components/scenes/ScenePlaceholder";

export default function Gate({ scene, wish }) {
  const ref = useRef(null);
  const { gateOpen, openGate } = useStory();

  useSceneTimeline(ref, (tl) => {
    addProgress(tl);
    tl.to("[data-gate-line]", { opacity: 0, y: -12, duration: 0.3 }, 0.1);
    tl.to("[data-gate-clock]", { scale: 0.4, opacity: 0, duration: 0.5 }, 0.4);
  });

  return (
    <SceneSection scene={scene} label="The gate">
      <div ref={ref} className="h-full">
        <button
          type="button"
          onClick={openGate}
          disabled={gateOpen}
          aria-label={gateOpen ? "Midnight" : "Start: turn the clock to midnight"}
          className="scene-content story-text w-full cursor-pointer disabled:cursor-default"
        >
          <span className="text-xs font-medium tracking-[0.3em] uppercase opacity-75">Scene 1 · 11:59 PM</span>
          <span data-gate-clock className="block font-display text-clock tabular-nums" aria-hidden="true">
            {gateOpen ? "12:00" : "11:59"}
          </span>
          <span data-gate-line className="block max-w-md text-body" dir="auto">
            {wish.gateLine}
          </span>
          {wish.sender?.at === "start" ? (
            <span className="block text-sm opacity-80" dir="auto">
              {wish.copy.senderFrom}
            </span>
          ) : null}
          <span className="block text-sm tracking-widest uppercase opacity-70">
            {gateOpen ? wish.copy.scrollHint : wish.copy.gateHint}
          </span>
          <span className="block h-1 w-40 overflow-hidden rounded-full bg-current/20" aria-hidden="true">
            <span data-progress className="block h-full w-full origin-left rounded-full bg-current" />
          </span>
        </button>
      </div>
    </SceneSection>
  );
}
