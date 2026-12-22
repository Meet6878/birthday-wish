"use client";
import { gsap, useGSAP } from "@/lib/gsap";
import { sceneScrollLength } from "@/lib/story";

// The sky is 100lvh tall: the largest viewport, address bar hidden.
const largestViewport = () => document.querySelector(".sky")?.offsetHeight || window.innerHeight;

/**
 * One scrubbed timeline per scene, over exactly the stretch where its stage is
 * stuck (the same active length the clock uses). Skipped entirely in reduced
 * motion, so the markup's default (complete) state is what she sees. The last
 * scene ends at the true bottom of the page (sceneScrollLength in lib/story).
 * build(tl, { section, stage }) adds tweens at positions 0..1 (shares of the
 * scene's scroll) and may return a cleanup; selectors are scoped to scopeRef. The timeline is padded to
 * exactly 1, so a scene that finishes early keeps its still beat instead of
 * being stretched to the end of its scroll.
 */
export function useSceneTimeline(scopeRef, build) {
  useGSAP(
    () => {
      const section = scopeRef.current?.closest("[data-scene]");
      if (!section) return;
      const stage = section.querySelector(".scene-stage");
      const isLast = !section.nextElementSibling;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${sceneScrollLength(section.offsetHeight, stage.offsetHeight, largestViewport(), isLast)}`,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });
        const cleanup = build(tl, { section, stage });
        tl.set({}, {}, 1);
        return cleanup;
      });
      return () => mm.revert();
    },
    { scope: scopeRef },
  );
}

/**
 * Stagger as separate tweens, one per element. Never use `stagger` inside a
 * fromTo here: on every refresh, invalidateOnRefresh reverts the timeline and
 * re-renders only the first moment of each child tween (ScrollTrigger.js), so
 * a staggered tween restores the start state of its first target only and the
 * rest jump to their final state.
 */
export function addStagger(tl, targets, fromVars, toVars, { at = 0, each = 0.1 } = {}) {
  gsap.utils.toArray(targets).forEach((target, i) => tl.fromTo(target, fromVars, { ...toVars }, at + i * each));
}
