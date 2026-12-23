"use client";
// Scene 1, 11:59 PM. One tap anywhere flips the clock to 12:00, spreads warm
// light from her finger, throws sparks and starts the music (all inside the
// tap, the only place sound may start). Then scroll carries the big clock into
// the corner pill, which takes over. Reduced motion: the digits crossfade,
// there is no burst, and the clock simply stays.

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import SceneSection from "@/components/wish/SceneSection";
import { addStagger, useSceneTimeline } from "@/components/wish/useSceneTimeline";
import { useStory } from "@/components/wish/StoryContext";
import { REDUCED_MOTION } from "@/components/wish/useReducedMotion";
import FlipClock from "@/components/scenes/gate/FlipClock";
import { senderShownIn } from "@/lib/sender";

export default function Gate({ scene, wish }) {
  const ref = useRef(null);
  const { gateOpen, openGate, particles } = useStory();
  const { contextSafe } = useGSAP({ scope: ref });

  useSceneTimeline(ref, (tl, { stage }) => {
    const pill = document.querySelector("[data-clock-pill]");
    const clock = ref.current.querySelector("[data-gate-clock]");
    const anchor = ref.current.querySelector("[data-clock-anchor]");
    // Where the pill is, seen from the clock's untransformed place in the stage.
    const travel = () => {
      const s = stage.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const p = pill.getBoundingClientRect();
      return {
        x: p.left + p.width / 2 - (a.left - s.left + a.width / 2),
        y: p.top + p.height / 2 - (a.top - s.top + a.height / 2),
        scale: Math.max(0.05, (p.height / a.height) * 0.8),
      };
    };
    addStagger(tl, ref.current.querySelectorAll("[data-gate-fade]"), { opacity: 1, y: 0 }, { opacity: 0, y: -12, duration: 0.25, ease: "power1.out" }, { at: 0.08, each: 0.04 });
    // The flight takes the rest of the scroll, so the clock is still travelling
    // when the next scene's stars come up, instead of leaving a screen of empty sky.
    tl.fromTo(
      clock,
      { x: 0, y: 0, scale: 1 },
      { x: () => travel().x, y: () => travel().y, scale: () => travel().scale, duration: 0.62, ease: "power3.inOut" },
      0.3,
    );
    tl.fromTo(clock, { opacity: 1 }, { opacity: 0, duration: 0.1, immediateRender: false }, 0.86);
    tl.fromTo(pill, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.86);
  });

  // contextSafe at tap time (not render), so the animations join the scene's context.
  const onTap = (event) => contextSafe(() => flipToMidnight(event))();
  const flipToMidnight = (event) => {
    if (!openGate()) return;
    const root = ref.current;
    const anchor = root.querySelector("[data-clock-anchor]");
    const clock = root.querySelector("[data-gate-clock]");
    if (window.matchMedia(REDUCED_MOTION).matches) {
      gsap.fromTo(clock, { opacity: 0.25 }, { opacity: 1, duration: 0.5, ease: "power1.out" });
      return;
    }
    // A keyboard press has no point: the light starts from the clock.
    let { clientX: x, clientY: y } = event;
    if (!x && !y) {
      const c = anchor.getBoundingClientRect();
      x = c.left + c.width / 2;
      y = c.top + c.height / 2;
    }
    root.querySelectorAll("[data-flip-card]").forEach((card, i) => {
      const delay = i === 0 ? 0.12 : 0; // minutes roll first, then the hour
      const top = card.querySelector('[data-flap="top"]');
      const bottom = card.querySelector('[data-flap="bottom"]');
      gsap.fromTo(top, { rotateX: 0 }, { rotateX: -90, duration: 0.36, ease: "power2.in", delay });
      gsap.fromTo(bottom, { rotateX: 90 }, { rotateX: 0, duration: 0.54, ease: "expo.out", delay: delay + 0.36 });
    });
    const light = root.querySelector("[data-gate-light]");
    const stage = root.closest(".scene-stage").getBoundingClientRect();
    const lx = x - stage.left;
    const ly = y - stage.top;
    const reach = Math.hypot(Math.max(lx, stage.width - lx), Math.max(ly, stage.height - ly));
    gsap.set(light, { "--lx": `${lx}px`, "--ly": `${ly}px` });
    gsap.fromTo(
      light,
      { clipPath: `circle(0px at ${lx}px ${ly}px)`, opacity: 1 },
      { clipPath: `circle(${reach}px at ${lx}px ${ly}px)`, duration: 1.6, ease: "expo.out" },
    );
    gsap.to(light, { opacity: 0, duration: 2.6, delay: 0.7, ease: "power1.inOut" });
    particles.sparks(x, y);
  };

  return (
    <SceneSection scene={scene} label="The gate">
      <div ref={ref} className="relative h-full">
        <div data-gate-light className="gate-light" aria-hidden="true" />
        <button
          type="button"
          onClick={onTap}
          disabled={gateOpen}
          aria-label={gateOpen ? "Midnight" : "Start: turn the clock to midnight"}
          className="scene-content story-text relative w-full cursor-pointer gap-6 disabled:cursor-default"
        >
          <span data-clock-anchor className="block">
            <FlipClock />
          </span>
          <span data-gate-fade className="block max-w-[22rem] text-body text-balance opacity-90 md:max-w-[36rem] md:text-[1.75rem] md:leading-snug lg:text-[2rem]" dir="auto">
            {wish.gateLine}
          </span>
          {senderShownIn(wish, "gate") ? (
            <span data-gate-fade className="block font-hand text-base opacity-80 md:text-xl" dir="auto">
              {wish.copy.senderFrom}
            </span>
          ) : null}
          <span data-gate-fade className="flex min-h-16 flex-col items-center justify-start gap-3">
            {gateOpen ? (
              <span key="scroll" className="gate-cue flex flex-col items-center gap-3">
                <span className="scroll-cue" aria-hidden="true">
                  <span />
                </span>
                <span className="text-xs tracking-[0.3em] uppercase opacity-70 md:text-base">{wish.copy.scrollHint}</span>
              </span>
            ) : (
              <span key="tap" data-gate-hint className="gate-hint">
                <span className="breathe text-xs tracking-[0.3em] uppercase md:text-base">{wish.copy.gateHint}</span>
              </span>
            )}
          </span>
        </button>
      </div>
    </SceneSection>
  );
}
