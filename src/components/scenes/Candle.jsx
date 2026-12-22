"use client";
// Scene 6, 5:30 AM (peak 2), or the text-free dawn bridge when the candle is off.
// The cake rises into the flame's light, the vignette closes in, the flame
// leans, snuffs and smokes at 50% (5:44), then one second of real darkness and
// near silence, then dawn. Tap, hold or blow runs the auto-sunrise (Story);
// plain scrolling does exactly the same. Nothing here may show text between
// 5:44 and 5:50. Reduced motion: a tap fades the flame, and after a second a
// small sunrise appears with a button to the garden.

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import { useStory } from "@/components/wish/StoryContext";
import { REDUCED_MOTION } from "@/components/wish/useReducedMotion";
import Cake from "@/components/art/Cake";
import DawnBridge from "@/components/scenes/candle/DawnBridge";
import { useBlowDetector } from "@/components/scenes/candle/useBlowDetector";

const SNUFF = 0.47; // the flame is gone from here on (5:44 is at 0.5)
const HOLD_MS = 600;

function CandleScene({ scene, wish }) {
  const ref = useRef(null);
  const holdTimer = useRef(null);
  const { autoSunrise, scrollToScene, sound } = useStory();
  const [quietPhase, setQuietPhase] = useState("lit"); // reduced motion only: lit | out | sunrise
  const { contextSafe } = useGSAP({ scope: ref });

  const isOut = () => ref.current?.dataset.flame === "out";
  const blowOut = () => {
    clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (isOut()) return;
    mic.stop("done");
    if (window.matchMedia(REDUCED_MOTION).matches) {
      ref.current.dataset.flame = "out";
      setQuietPhase("out");
      setTimeout(() => setQuietPhase("sunrise"), 1000);
      return;
    }
    autoSunrise();
  };
  const mic = useBlowDetector({ sound, onBlow: blowOut });

  useSceneTimeline(ref, (tl) => {
    const q = (s) => ref.current.querySelector(s);
    tl.eventCallback("onUpdate", () => {
      const out = tl.progress() >= SNUFF;
      if (out !== isOut()) {
        ref.current.dataset.flame = out ? "out" : "lit";
        if (out) mic.stop("done");
      }
    });
    // From darkness, so nothing of the cake slides in with the stage during the hand-off.
    tl.fromTo(q("[data-cake]"), { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.14, ease: "power2.out" }, 0);
    tl.fromTo(q("[data-flame-glow]"), { opacity: 0 }, { opacity: 1, duration: 0.14 }, 0);
    tl.fromTo(q("[data-candle-copy]"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.1, ease: "power1.out" }, 0.03);
    // From 0, so the vignette's edge never shows while the stage slides in.
    tl.fromTo(q("[data-vignette]"), { opacity: 0 }, { opacity: 0.9, duration: 0.32, ease: "sine.inOut" }, 0);
    // 45%: the flame leans and shrinks, as if from a breath; then it snuffs.
    const base = { transformOrigin: "50% 100%" }; // in from and to, or smoothOrigin shifts the flame
    tl.fromTo(q("[data-flame-scroll]"), { rotation: 0, scaleY: 1, scaleX: 1, ...base }, { rotation: -16, scaleY: 0.62, scaleX: 0.86, ...base, duration: 0.05, ease: "power2.in" }, 0.42);
    tl.fromTo(q("[data-candle-copy]"), { opacity: 1 }, { opacity: 0, duration: 0.04, immediateRender: false }, 0.42);
    tl.fromTo(
      q("[data-flame-scroll]"),
      { opacity: 1, scaleX: 0.86, scaleY: 0.62, ...base },
      { opacity: 0, scaleX: 0.3, scaleY: 0.1, ...base, duration: 0.03, ease: "expo.out", immediateRender: false },
      SNUFF,
    );
    tl.fromTo(q("[data-flame-glow]"), { opacity: 1 }, { opacity: 0, duration: 0.03, immediateRender: false }, SNUFF);
    tl.fromTo(q("[data-cake-lit]"), { opacity: 1 }, { opacity: 0, duration: 0.03 }, SNUFF);
    tl.fromTo(q("[data-smoke]"), { drawSVG: "0% 0%", opacity: 0.75 }, { drawSVG: "0% 100%", duration: 0.06, ease: "power1.out" }, SNUFF + 0.01);
    tl.fromTo(q("[data-smoke]"), { opacity: 0.75 }, { opacity: 0, duration: 0.06, immediateRender: false }, 0.56);
    // 50 to 58%: real darkness. Nothing moves.
    tl.fromTo(q("[data-darkness]"), { opacity: 0 }, { opacity: 0.94, duration: 0.04 }, 0.46);
    tl.fromTo(q("[data-darkness]"), { opacity: 0.94 }, { opacity: 0, duration: 0.12, immediateRender: false }, 0.58);
    // Still in the dark the cake becomes a silhouette, so the dawn rises behind
    // a backlit shape; by 75% it sinks against the rose sky.
    tl.fromTo(q("[data-cake-silhouette]"), { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.53);
    tl.fromTo(q("[data-cake-body]"), { opacity: 1 }, { opacity: 0, duration: 0.06 }, 0.53);
    tl.fromTo(q("[data-vignette]"), { opacity: 0.9 }, { opacity: 0, duration: 0.15, immediateRender: false }, 0.6);
    tl.fromTo(q("[data-cake]"), { y: 0 }, { y: 60, duration: 0.3, ease: "power1.in", immediateRender: false }, 0.66);
    // By sunrise it has gone: the morning belongs to the garden.
    tl.fromTo(q("[data-cake]"), { opacity: 1 }, { opacity: 0, duration: 0.14, immediateRender: false }, 0.82);
  });

  // Holding leans the flame away from her finger; letting go (or 600 ms) blows it out.
  const press = (event) =>
    contextSafe(() => {
      if (isOut() || event.button > 0) return;
      gsap.to("[data-flame-hold]", { rotation: -12, scaleY: 0.8, transformOrigin: "50% 100%", duration: HOLD_MS / 1000, ease: "power1.in" });
      holdTimer.current = setTimeout(blowOut, HOLD_MS);
    })();
  const release = () => {
    if (holdTimer.current) blowOut();
  };
  const cancelPress = () =>
    contextSafe(() => {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
      gsap.to("[data-flame-hold]", { rotation: 0, scaleY: 1, duration: 0.3, ease: "power1.out" });
    })();

  const hint = mic.supported ? wish.copy.candleHint : wish.copy.candleHintTap;
  const micLabel = { asking: wish.copy.micAsking, listening: wish.copy.micListening }[mic.status] ?? wish.copy.blowWithMic;

  return (
    <SceneSection scene={scene} label="The candle">
      <div ref={ref} data-flame="lit" data-quiet={quietPhase} className="candle relative h-full">
        <div data-vignette className="candle-vignette" aria-hidden="true" />
        <div data-candle-copy className="scene-content story-text relative z-[3] h-auto justify-start gap-4 pt-[max(6.5rem,15svh)]">
          <p className="max-w-[18ch] font-display text-display text-balance" dir="auto">
            {wish.copy.candlePrompt}
          </p>
          <p className="text-xs tracking-[0.28em] uppercase opacity-75">{hint}</p>
          {mic.supported && mic.status !== "done" ? (
            <button
              type="button"
              data-mic
              onClick={mic.listen}
              disabled={mic.status === "asking"}
              aria-pressed={mic.status === "listening"}
              className="mic-button inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm"
            >
              <span className="mic-dot" aria-hidden="true" />
              {micLabel}
            </button>
          ) : null}
          <p className="min-h-5 text-sm opacity-80" aria-live="polite">
            {mic.status === "blocked" ? wish.copy.micBlocked : ""}
          </p>
        </div>
        <div data-cake className="cake-wrap">
          <div data-flame-glow className="flame-glow" aria-hidden="true" />
          <button
            type="button"
            data-flame-button
            aria-label={wish.copy.blowOut}
            onPointerDown={press}
            onPointerUp={release}
            onPointerCancel={cancelPress}
            onPointerLeave={cancelPress}
            onClick={(e) => e.detail === 0 && blowOut()}
            onContextMenu={(e) => e.preventDefault()}
            className="flame-button"
          />
          <Cake />
        </div>
        <div className="quiet-dawn" aria-hidden={quietPhase !== "sunrise"}>
          <button type="button" onClick={() => scrollToScene("garden", { duration: 0 })} className="ink-button" tabIndex={quietPhase === "sunrise" ? 0 : -1}>
            {wish.copy.seeSunrise}
          </button>
        </div>
        <div data-darkness className="candle-darkness" aria-hidden="true" />
      </div>
    </SceneSection>
  );
}

export default function Candle({ scene, wish }) {
  if (scene.mode === "bridge") return <DawnBridge scene={scene} />;
  return <CandleScene scene={scene} wish={wish} />;
}
