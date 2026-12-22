"use client";
// Scene 7, 6:10 AM. The sun climbs (the sky does that, keyed to story time);
// one flower per year opens in a wave from left to right (each stem draws, the
// bud swells, the petals unfold); then the final message inks in word by word,
// the sender signs (only when the name was kept for the end), and the buttons arrive: reply on WhatsApp, watch again.
// Everything has finished by 0.86, and this scene's timeline ends at the true
// bottom of the page (useSceneTimeline), so the bottom is always the ending.

import { useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { addStagger, useSceneTimeline } from "@/components/wish/useSceneTimeline";
import { useStory } from "@/components/wish/StoryContext";
import Words from "@/components/wish/Words";
import Field from "@/components/scenes/garden/Field";
import { senderShownIn } from "@/lib/sender";

const WAVE_START = 0.04;
const WAVE_SPREAD = 0.26;

// The origin goes in both from and to: given only in `to`, GSAP's smoothOrigin
// shifts the group to make up for the change, and the petals leave their stem.
function bloom(tl, flower) {
  const at = WAVE_START + Number(flower.dataset.wave) * WAVE_SPREAD;
  const q = (s) => flower.querySelector(s);
  const leaf = { svgOrigin: "50 142" };
  const bud = { svgOrigin: "50 66" };
  const head = { svgOrigin: "50 46" };
  tl.fromTo(q("[data-stem]"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.07, ease: "power1.inOut" }, at);
  tl.fromTo(q("[data-leaves]"), { scale: 0, ...leaf }, { scale: 1, ...leaf, duration: 0.05, ease: "back.out(1.7)" }, at + 0.035);
  tl.fromTo(q("[data-bud]"), { opacity: 0, scale: 0.4, ...bud }, { opacity: 1, scale: 1, ...bud, duration: 0.03 }, at + 0.05);
  tl.fromTo(q("[data-bloom]"), { opacity: 0 }, { opacity: 1, duration: 0.015 }, at + 0.075);
  tl.fromTo(q("[data-petals]"), { scale: 0.15, rotation: -50, ...head }, { scale: 1, rotation: 0, ...head, duration: 0.07, ease: "back.out(1.7)" }, at + 0.075);
  tl.fromTo(q("[data-petals-inner]"), { scale: 0.3, rotation: 30, ...head }, { scale: 1, rotation: 0, ...head, duration: 0.06, ease: "back.out(1.7)" }, at + 0.09);
  tl.fromTo(q("[data-bud]"), { opacity: 1 }, { opacity: 0, duration: 0.03, immediateRender: false }, at + 0.085);
}

export default function Garden({ scene, wish }) {
  const ref = useRef(null);
  const { scrollToScene } = useStory();
  const long = wish.finalMessage.length > 90;

  useSceneTimeline(ref, (tl) => {
    const root = ref.current;
    root.querySelectorAll("[data-flower]").forEach((flower) => bloom(tl, flower));
    const ink = { opacity: 0, y: 8, clipPath: "inset(-25% 100% -25% 0)" };
    const inked = { opacity: 1, y: 0, clipPath: "inset(-25% 0% -25% 0)", duration: 0.05, ease: "power1.out" };
    addStagger(tl, root.querySelectorAll('[data-word="flowers"]'), ink, inked, { at: 0.2, each: 0.015 });
    root.querySelectorAll("[data-drift]").forEach((petal, i) => {
      const dx = (i % 2 ? -1 : 1) * (30 + i * 9);
      tl.fromTo(petal, { opacity: 0, x: 0, y: 0, rotation: 0 }, { opacity: 0.9, x: dx * 0.4, y: -40, rotation: 90, duration: 0.08, ease: "power1.out" }, 0.44 + i * 0.02);
      tl.fromTo(petal, { opacity: 0.9, x: dx * 0.4, y: -40, rotation: 90 }, { opacity: 0, x: dx, y: -110, rotation: 220, duration: 0.12, ease: "power1.in", immediateRender: false }, 0.52 + i * 0.02);
    });
    const words = root.querySelectorAll('[data-word="message"]');
    addStagger(tl, words, ink, inked, { at: 0.58, each: Math.min(0.02, 0.13 / Math.max(1, words.length)) });
    addStagger(tl, root.querySelectorAll("[data-ending]"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.05, ease: "back.out(1.7)" }, { at: 0.74, each: 0.04 });
  });

  return (
    <SceneSection scene={scene} label="The garden">
      <div ref={ref} className="garden relative h-full">
        <Field count={wish.flowerCount} theme={wish.theme} />
        <div className="garden-words story-text">
          <p className="font-hand text-[clamp(1.2rem,4.4vw,1.7rem)] leading-snug opacity-85" dir="auto">
            <Words text={wish.copy.flowersLine} mark="flowers" />
          </p>
          <p
            className={`max-w-[22ch] font-display text-balance ${long ? "text-[clamp(1.35rem,5vw,2.2rem)] leading-tight" : "text-[clamp(1.85rem,7.4vw,3.4rem)] leading-[1.08]"}`}
            dir="auto"
          >
            <Words text={wish.finalMessage} mark="message" />
          </p>
          {senderShownIn(wish, "garden") ? (
            <p data-ending className="font-hand text-letter" dir="auto">
              {wish.copy.senderSign}
            </p>
          ) : null}
          <div data-ending className="mt-1 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            {wish.reply ? (
              <a data-reply href={wish.reply.url} target="_blank" rel="noopener noreferrer" className="ink-button ink-button-accent">
                {wish.copy.reply}
              </a>
            ) : null}
            <button type="button" data-watch-again onClick={() => scrollToScene("name")} className="ink-button">
              {wish.copy.watchAgain}
            </button>
          </div>
        </div>
      </div>
    </SceneSection>
  );
}
