// The lanterns' scrubbed timeline (docs/DESIGN.md §6, scene 4), built from
// lanternPlan so it always matches the section height and every reason stays
// fully open for its reading time. Each lantern rises from below, its scroll
// unrolls, stays open, rolls up, and the lantern floats up and shrinks to a warm
// dot at its spot in the sky, where the sky's own light (Sky.jsx) takes over.
// The rolled scroll fades as it floats off, so only the light goes up, and the
// lantern leaves its column quickly (ease out) to clear the next one rising.

import { lanternPlan } from "@/lib/pacing";
import { LANTERN_SPOTS } from "@/lib/atmosphere";

const DOT_PX = 12; // the lantern's width once it is far away, the size of the sky's light
const DRIFT = 8; // px it rises while open, so the held lantern still breathes

export function buildLanternTimeline(tl, { root, stage, reasons, progressRef }) {
  const groups = [...root.querySelectorAll("[data-lantern]")];
  const plan = lanternPlan(reasons);
  const width = () => stage.clientWidth;
  const height = () => stage.clientHeight;
  const span = ([a, b]) => b - a;

  groups.forEach((group, i) => {
    const { rise, unroll, open, rollUp, float } = plan.lanterns[i];
    const body = group.querySelector("[data-lantern-body]");
    const paper = group.querySelector("[data-paper]");
    const scroll = group.querySelector("[data-scroll]");
    const rod = group.querySelector("[data-rod]");
    const tilt = Number(group.dataset.tilt);
    const sway = (i % 2 ? -1 : 1) * 18;
    const [spotX, spotY] = LANTERN_SPOTS[i % LANTERN_SPOTS.length];
    // Offsets, not boxes: they ignore the tweens' own transforms.
    const centre = () => ({
      x: group.offsetLeft + body.offsetLeft + body.offsetWidth / 2,
      y: group.offsetTop + body.offsetTop + body.offsetHeight / 2,
    });
    const origin = () => `${body.offsetLeft + body.offsetWidth / 2}px ${body.offsetTop + body.offsetHeight / 2}px`;
    const closed = () => -paper.offsetHeight;
    const unrolled = { clipPath: "inset(0% 0% 0% 0%)" };
    const rolled = { clipPath: "inset(0% 0% 100% 0%)" };

    // Waiting fully below the stage, its glow included; except the first, whose
    // glow and crown already show at the bottom edge, so it rises in with the
    // stage during the hand-off instead of after a screen of empty sky.
    const below = () => height() - group.offsetTop + (i === 0 ? -body.offsetHeight * 0.3 : body.offsetHeight * 0.9 + 40);
    tl.fromTo(group, { y: below, x: sway }, { y: 0, x: 0, duration: span(rise), ease: "power2.out" }, rise[0]);
    tl.fromTo(body, { rotation: -tilt * 1.6 }, { rotation: tilt, duration: span(rise), ease: "sine.inOut" }, rise[0]);

    tl.fromTo(paper, rolled, { ...unrolled, duration: span(unroll), ease: "power2.inOut" }, unroll[0]);
    tl.fromTo(rod, { y: closed }, { y: 0, duration: span(unroll), ease: "power2.inOut" }, unroll[0]);
    tl.fromTo(group, { y: 0 }, { y: -DRIFT, duration: span(open), ease: "sine.inOut", immediateRender: false }, open[0]);
    tl.fromTo(paper, unrolled, { ...rolled, duration: span(rollUp), ease: "power2.inOut", immediateRender: false }, rollUp[0]);
    tl.fromTo(rod, { y: 0 }, { y: closed, duration: span(rollUp), ease: "power2.inOut", immediateRender: false }, rollUp[0]);

    tl.fromTo(
      group,
      { x: 0, y: -DRIFT, scale: 1, transformOrigin: origin },
      {
        x: () => spotX * width() - centre().x,
        y: () => spotY * height() - centre().y,
        scale: () => DOT_PX / body.offsetWidth,
        transformOrigin: origin,
        duration: span(float),
        ease: "power1.out",
        immediateRender: false,
      },
      float[0],
    );
    tl.fromTo(scroll, { opacity: 1 }, { opacity: 0, duration: span(float) * 0.35, ease: "power1.in" }, float[0]);
    tl.fromTo(group, { opacity: 1 }, { opacity: 0, duration: span(float) * 0.5, ease: "power1.in" }, float[0] + span(float) * 0.5);
  });

  tl.eventCallback("onUpdate", () => {
    progressRef.current = tl.progress();
  });
  return plan;
}
