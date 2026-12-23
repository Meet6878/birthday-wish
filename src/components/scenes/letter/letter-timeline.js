// The letter's scrubbed timeline (docs/DESIGN.md §6, scene 5), built from
// letterPlan so it matches the section height. The folded page opens under the
// lamp, then the ink follows her scroll line by line (each line's share weighted
// by its length), and the page slides up so the newest line stays near 55% of
// the screen. Then the ending draws. Lines come from SplitText (lines only, so
// Hindi and every joined script stay whole) and re-split on resize and fonts.
// A page short enough to fit on screen is centred under the lamp instead of
// hanging from the top (--sheet-shift, set only on measure, never per frame).
// Below the newest line the blank page falls into shadow ([data-dusk]), so the
// lamp seems to light the words she is reading, not an empty slab of paper.
// Where the lamp hangs over the page (phones, tablets) it rises with the page,
// so the lines she has read never slide under it; beside the page it stays.

import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { letterPlan } from "@/lib/pacing";

const NEWEST_AT = 0.55;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function buildLetterTimeline(tl, { root, stage, letter, probeRef }) {
  const plan = letterPlan(letter);
  const desk = root.querySelector("[data-desk]");
  const sheet = root.querySelector("[data-sheet]");
  const fold = root.querySelector("[data-fold]");
  const flourish = root.querySelector("[data-flourish]");
  const dusk = root.querySelector("[data-dusk]");
  const setSheetY = gsap.quickSetter(sheet, "y", "px");
  const setDuskY = gsap.quickSetter(dusk, "y", "px");
  const setDuskOpacity = gsap.quickSetter(dusk, "opacity");
  const lamp = root.querySelector("[data-lamp]");
  const setLampY = gsap.quickSetter(lamp, "y", "px");
  let lampOverPage = false;
  let lines = [];
  let total = 1;
  let shares = [];

  const centreShortPage = () => {
    const shift = parseFloat(desk.style.getPropertyValue("--sheet-shift")) || 0;
    const top = desk.offsetTop + sheet.offsetTop - shift;
    const next = Math.max(0, Math.round((stage.clientHeight - sheet.offsetHeight) / 2 - top));
    if (next !== shift) desk.style.setProperty("--sheet-shift", `${next}px`);
  };

  const measure = (split) => {
    centreShortPage();
    lines = split.lines.map((el) => ({
      el,
      weight: Math.max(6, el.textContent.trim().length),
      top: el.offsetTop,
      height: el.offsetHeight,
      rtl: getComputedStyle(el).direction === "rtl",
    }));
    total = lines.reduce((sum, line) => sum + line.weight, 0) || 1;
    shares = lines.map(() => -1);
    fold.style.height = `${Math.min(stage.clientHeight * 0.44, sheet.offsetHeight)}px`;
    // Horizontal boxes only (the y transforms do not change them).
    const lampBox = lamp.getBoundingClientRect();
    lampOverPage = lampBox.left + lampBox.width * 0.2 < sheet.getBoundingClientRect().right;
  };

  const paint = () => {
    const p = tl.progress();
    let left = clamp01((p - plan.ink[0]) / (plan.ink[1] - plan.ink[0])) * total;
    let anchor = lines[0]?.top ?? 0;
    lines.forEach((line, k) => {
      const share = clamp01(left / line.weight);
      left -= line.weight;
      const rounded = Math.round(share * 1000) / 1000;
      if (shares[k] !== rounded) {
        const hidden = `${((1 - rounded) * 100).toFixed(1)}%`;
        line.el.style.clipPath = line.rtl ? `inset(-0.4em 0 -0.4em ${hidden})` : `inset(-0.4em ${hidden} -0.4em 0)`;
        shares[k] = rounded;
      }
      if (share > 0) {
        const end = k + 1 < lines.length ? lines[k + 1].top : line.top + line.height;
        anchor = line.top + share * (end - line.top);
      }
    });
    // After the last line, glide on to show the ending.
    const ending = clamp01((p - plan.flourish[0]) / (plan.flourish[1] - plan.flourish[0]));
    const last = lines[lines.length - 1];
    if (ending > 0 && last) {
      const from = last.top + last.height;
      anchor = from + ending * (flourish.offsetTop + flourish.offsetHeight - from);
    }
    const sheetTop = desk.offsetTop + sheet.offsetTop;
    const sheetY = Math.min(0, NEWEST_AT * stage.clientHeight - (sheetTop + anchor));
    setSheetY(sheetY);
    setLampY(lampOverPage ? sheetY : 0);
    // The shadow starts a line and a half below where she is reading; it comes
    // in as the page settles and is gone once the ending has drawn.
    const lead = (lines[0]?.height ?? 30) * 1.5;
    const settled = clamp01((p - (plan.unfold[1] - (plan.unfold[1] - plan.unfold[0]) * 0.3)) / ((plan.unfold[1] - plan.unfold[0]) * 0.3));
    const done = clamp01((p - plan.flourish[1]) / 0.04);
    setDuskY(anchor + lead);
    setDuskOpacity(settled * (1 - done));
    probeRef.current = { lines, shares, sheetTop, stageHeight: stage.clientHeight };
  };

  SplitText.create(root.querySelectorAll("[data-ink]"), {
    type: "lines",
    linesClass: "ink-line",
    autoSplit: true,
    onSplit(split) {
      measure(split);
      paint();
    },
  });

  // The folded page: its top half lies folded over the bottom half, then swings up.
  const [u0, u1] = plan.unfold;
  const u = u1 - u0;
  const foldTop = fold.querySelector("[data-fold-top]");
  const shade = fold.querySelector("[data-fold-shade]");
  const hinge = { transformOrigin: "50% 100%" };
  // The lamp is dark while the stage slides in, then it switches on.
  tl.fromTo(root.querySelector("[data-lamp]"), { opacity: 0 }, { opacity: 1, duration: u * 0.12, ease: "power1.out" }, u0);
  root.querySelectorAll("[data-lamp-on]").forEach((light) => {
    tl.fromTo(light, { opacity: 0 }, { opacity: 1, duration: u * 0.06, ease: "power2.in" }, u0 + u * 0.14);
  });
  tl.fromTo(fold, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: u * 0.25, ease: "power2.out" }, u0 + u * 0.08);
  tl.fromTo(foldTop, { rotateX: -180, ...hinge }, { rotateX: 0, ...hinge, duration: u * 0.58, ease: "power3.inOut" }, u0 + u * 0.2);
  tl.fromTo(shade, { opacity: 0 }, { opacity: 0.32, duration: u * 0.29, ease: "power1.in" }, u0 + u * 0.2);
  tl.fromTo(shade, { opacity: 0.32 }, { opacity: 0, duration: u * 0.29, ease: "power1.out", immediateRender: false }, u0 + u * 0.49);
  tl.fromTo(sheet, { opacity: 0, clipPath: () => `inset(0px 0px ${Math.max(0, sheet.offsetHeight - fold.offsetHeight)}px 0px)` }, { opacity: 1, clipPath: "inset(0px 0px 0px 0px)", duration: u * 0.22, ease: "power1.inOut" }, u0 + u * 0.78);
  tl.fromTo(fold, { opacity: 1 }, { opacity: 0, duration: u * 0.12, immediateRender: false }, u0 + u * 0.88);

  tl.fromTo(flourish.querySelector("path"), { drawSVG: "0%" }, { drawSVG: "100%", duration: plan.flourish[1] - plan.flourish[0], ease: "power1.inOut" }, plan.flourish[0]);
  root.querySelectorAll("[data-room]").forEach((el) => {
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.06, ease: "power1.out" }, 0);
    tl.fromTo(el, { opacity: 1 }, { opacity: 0, duration: 0.05, ease: "power1.in", immediateRender: false }, 0.95);
  });

  tl.eventCallback("onUpdate", paint);
  paint();
  ScrollTrigger.addEventListener("refreshInit", centreShortPage);
  return () => {
    ScrollTrigger.removeEventListener("refreshInit", centreShortPage);
    desk.style.removeProperty("--sheet-shift");
    gsap.set(lamp, { clearProps: "transform" });
  };
}
