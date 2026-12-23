"use client";
// Scene 3, 1:00 AM. One string of lights across the night with every print
// pegged to it. Each print starts blank and develops into colour at the centre
// as its bulb switches on; prints swing with the line's speed. The next prints
// start loading before she reaches them. Tap (or Enter) opens a print full
// screen. Reduced motion: a still column of developed prints; tapping still
// opens the full view.

import { useCallback, useEffect, useRef, useState } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import { useStory } from "@/components/wish/StoryContext";
import { REDUCED_MOTION } from "@/components/wish/useReducedMotion";
import { ScrollTrigger } from "@/lib/gsap";
import { photoPlan } from "@/lib/pacing";
import Bulb from "@/components/art/Bulb";
import Print from "@/components/scenes/photos/Print";
import Lightbox from "@/components/scenes/photos/Lightbox";
import { buildPhotoTimeline } from "@/components/scenes/photos/photo-timeline";

// docs/PROMPT.md §8: the first two early, the rest as she nears them. "Early"
// means as soon as the page is interactive, not with the HTML: on slow data the
// photos must never hold up the scripts the gate needs.
const EAGER_AT_START = 2;
const LOAD_AHEAD = 3;

export default function PhotoLine({ scene, wish }) {
  const ref = useRef(null);
  const lightboxRef = useRef(null);
  const swingRef = useRef(null);
  const { scrollToLocal, registerProbe } = useStory();
  const [eager, setEager] = useState(0);
  const photos = wish.photos;

  const loadUpTo = useCallback((count) => setEager((n) => Math.max(n, Math.min(photos.length, count))), [photos.length]);

  useSceneTimeline(ref, (tl, { stage, section }) =>
    buildPhotoTimeline(tl, { root: ref.current, stage, section, swingRef, onIndex: (i) => loadUpTo(i + 1 + LOAD_AHEAD) }),
  );

  // After the page's own files have loaded (the photos are not among them).
  useEffect(() => {
    const start = () => loadUpTo(EAGER_AT_START);
    if (document.readyState === "complete") {
      const timer = setTimeout(start, 0);
      return () => clearTimeout(timer);
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, [loadUpTo]);

  // One screen before the scene, start on the third photo too.
  useEffect(() => {
    const section = ref.current.closest("[data-scene]");
    const early = ScrollTrigger.create({ trigger: section, start: "top bottom+=100%", onEnter: () => loadUpTo(LOAD_AHEAD) });
    return () => early.kill();
  }, [loadUpTo]);

  useEffect(
    () =>
      registerProbe("photos", () => ({
        eager,
        swing: swingRef.current?.maxAngle() ?? 0,
        lightbox: lightboxRef.current?.state() ?? null,
        prints: [...ref.current.querySelectorAll("[data-print]")].map((el) => ({
          state: el.dataset.state,
          blank: Number(getComputedStyle(el.querySelector("[data-blank]")).opacity),
          tone: Number(getComputedStyle(el.querySelector("[data-tone]")).opacity),
          eager: el.querySelector("img").getAttribute("loading") === "eager",
        })),
        bulbs: [...ref.current.querySelectorAll("[data-bulb-glow]")].map((el) => Number(getComputedStyle(el).opacity)),
      })),
    [registerProbe, eager],
  );

  const open = (index, button) => lightboxRef.current.open(index, button);

  // Keyboard only: bring the focused print to the centre (scrolling, as always).
  const focusPrint = (index, button) => {
    if (!button.matches(":focus-visible") || "returning" in button.dataset || window.matchMedia(REDUCED_MOTION).matches) return;
    const { arrive, leave } = photoPlan(photos.length).prints[index];
    scrollToLocal("photos", (arrive + leave) / 2, { duration: 0.9 });
  };

  return (
    <SceneSection scene={scene} label="The photo line">
      <div ref={ref} className="photo-scene">
        <div data-track className="photo-track">
          <svg data-string-svg className="photo-string" aria-hidden="true">
            <path data-string d="" />
          </svg>
          {photos.map((_, i) => (
            <Bulb key={i} className="photo-bulb" />
          ))}
          <ul className="photo-prints" aria-label="Photos">
            {photos.map((photo, i) => (
              <Print key={`${photo.url}-${i}`} photo={photo} index={i} eager={i < eager} onOpen={open} onFocusPrint={focusPrint} />
            ))}
          </ul>
        </div>
        <Lightbox ref={lightboxRef} photos={photos} />
      </div>
    </SceneSection>
  );
}
