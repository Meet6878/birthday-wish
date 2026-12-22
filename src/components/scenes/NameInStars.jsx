"use client";
// Scene 2, 12:00 AM (peak 1). Phase 1 placeholder: her name as text. The star
// field, touch and long-name handling arrive in Phase 2 (docs/DESIGN.md §6).

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import ScenePlaceholder, { addProgress } from "@/components/scenes/ScenePlaceholder";

export default function NameInStars({ scene, wish }) {
  const ref = useRef(null);
  const long = [...wish.name].length > 16;

  useSceneTimeline(ref, (tl) => {
    addProgress(tl);
    tl.fromTo("[data-name]", { opacity: 0.15, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.35 }, 0);
    tl.to("[data-name]", { opacity: 0.2, y: -24, duration: 0.25 }, 0.75);
  });

  return (
    <SceneSection scene={scene} label="Her name in stars">
      <div ref={ref} className="h-full">
        <ScenePlaceholder number={2} time="12:00 AM">
          <h2
            data-name
            dir="auto"
            className={`max-w-5xl font-display text-balance break-words ${long ? "text-display" : "text-name"}`}
          >
            {wish.name}
          </h2>
          <p className="text-title" dir="auto">
            {wish.copy.happyBirthday}
          </p>
        </ScenePlaceholder>
      </div>
    </SceneSection>
  );
}
