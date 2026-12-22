"use client";
// Scene 4, 2:30 AM. One paper lantern per reason. Each rises with its flame
// flickering, its scroll unrolls and stays open long enough to read at a normal
// scroll (lib/pacing.js), then it rolls up and the lantern floats away to stay
// in the sky as a warm light until dawn. A tap (or Enter) opens a lantern at
// once by scrolling to its open point, so scroll stays the only thing that moves
// time; scrolling back closes it again. Reduced motion: every scroll open, in a column.

import { useEffect, useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import { useStory } from "@/components/wish/StoryContext";
import { REDUCED_MOTION } from "@/components/wish/useReducedMotion";
import { lanternPlan } from "@/lib/pacing";
import Lantern from "@/components/art/Lantern";
import { buildLanternTimeline } from "@/components/scenes/lanterns/lantern-timeline";

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const TILTS = [-3, 2.5, -1.5, 3.5, -2.5];
const SCALES = [1, 0.92, 1.06, 0.95, 1.02];

export default function Lanterns({ scene, wish }) {
  const ref = useRef(null);
  const progressRef = useRef(0);
  const { scrollToLocal, registerProbe } = useStory();
  const reasons = wish.reasons;

  useSceneTimeline(ref, (tl, { stage }) => {
    buildLanternTimeline(tl, { root: ref.current, stage, reasons, progressRef });
  });

  useEffect(
    () =>
      registerProbe("lanterns", () => ({
        progress: progressRef.current,
        papers: [...ref.current.querySelectorAll("[data-paper]")].map((el) => {
          const box = el.getBoundingClientRect();
          return {
            clip: getComputedStyle(el).clipPath,
            opacity: Number(getComputedStyle(el.closest("[data-lantern]")).opacity),
            box: { top: box.top, left: box.left, right: box.right, bottom: box.bottom },
            overflow: el.scrollHeight - el.clientHeight,
          };
        }),
      })),
    [registerProbe],
  );

  // A tap opens a lantern that has not opened yet: scroll to its open point.
  const openLantern = (index) => {
    if (window.matchMedia(REDUCED_MOTION).matches) return;
    const { open } = lanternPlan(reasons).lanterns[index];
    if (progressRef.current < open[0]) scrollToLocal("lanterns", open[0] + 0.002, { duration: 0.8 });
  };
  const focusLantern = (index, button) => {
    if (!button.matches(":focus-visible") || window.matchMedia(REDUCED_MOTION).matches) return;
    const { open } = lanternPlan(reasons).lanterns[index];
    scrollToLocal("lanterns", (open[0] + open[1]) / 2, { duration: 0.9 });
  };

  return (
    <SceneSection scene={scene} label="Lanterns">
      <div ref={ref} className="lantern-scene">
        <ol className="lantern-list">
          {reasons.map((reason, i) => (
            <li
              key={i}
              className="lantern"
              data-lantern={i}
              data-tilt={TILTS[i % TILTS.length]}
              style={{ "--lscale": SCALES[i % SCALES.length], "--flicker": `${2 + (i % 3) * 0.45}s`, "--flame": `${0.7 + (i % 4) * 0.13}s` }}
            >
              <button
                type="button"
                className="lantern-body"
                data-lantern-body
                aria-label={`Lantern ${NUMBERS[i] ?? i + 1}`}
                onClick={() => openLantern(i)}
                onFocus={(event) => focusLantern(i, event.currentTarget)}
              >
                <span className="lantern-halo" aria-hidden="true" />
                <Lantern look={i} label={NUMBERS[i] ?? String(i + 1)} />
              </button>
              <div className="lantern-scroll" data-scroll>
                <svg className="scroll-threads" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 10">
                  <path d="M4 10 47 0M96 10 53 0" vectorEffect="non-scaling-stroke" />
                </svg>
                <span className="scroll-rod" aria-hidden="true" />
                <div className="scroll-paper" data-paper>
                  <p data-reason dir="auto">
                    {reason}
                  </p>
                </div>
                <span className="scroll-roll" data-rod aria-hidden="true" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </SceneSection>
  );
}
