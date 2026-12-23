"use client";
// Scene 2, 12:00 AM (peak 1). Scattered stars gather into her name, a twinkle
// runs along it, "Happy birthday" inks in, the stars hold (and move away from
// her finger), then rise and fade into the sky (docs/DESIGN.md §6). The stars
// live on the shared canvas (useNameStars); the heading stays in the page for
// screen readers and is the whole picture in reduced motion.

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { addStagger, useSceneTimeline } from "@/components/wish/useSceneTimeline";
import Words from "@/components/wish/Words";
import { useNameStars } from "@/components/scenes/name/useNameStars";

export default function NameInStars({ scene, wish }) {
  const ref = useRef(null);
  const progress = useRef({ p: 0 });
  const long = [...wish.name].length > 16;
  useNameStars(ref, wish.name, progress);

  useSceneTimeline(ref, (tl) => {
    tl.fromTo(progress.current, { p: 0 }, { p: 1, duration: 1 }, 0);
    const words = ref.current.querySelectorAll('[data-word="happy"]');
    addStagger(
      tl,
      words,
      { opacity: 0, y: 10, clipPath: "inset(-20% 100% -20% 0)" },
      { opacity: 1, y: 0, clipPath: "inset(-20% 0% -20% 0)", duration: 0.07, ease: "power1.out" },
      { at: 0.37, each: 0.035 },
    );
    addStagger(
      tl,
      words,
      { opacity: 1, y: 0 },
      { opacity: 0, y: -10, duration: 0.06, ease: "power1.in", immediateRender: false },
      { at: 0.74, each: 0.03 },
    );
  });

  return (
    <SceneSection scene={scene} label="Her name in stars">
      <div ref={ref} className="scene-content story-text gap-5">
        <h1
          data-name
          dir="auto"
          className={`name-title max-w-5xl font-display text-balance break-words ${long ? "text-display" : "text-name"}`}
        >
          {wish.name}
        </h1>
        <p data-happy className="font-hand text-[clamp(1.6rem,6.5vw,3rem)] leading-tight" dir="auto">
          <Words text={wish.copy.happyBirthday} mark="happy" />
        </p>
      </div>
    </SceneSection>
  );
}
