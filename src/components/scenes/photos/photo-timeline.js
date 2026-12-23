// The photo line's scrubbed timeline (docs/DESIGN.md §6, scene 3), built from
// photoPlan so it always matches the section height. The string, its bulbs
// still dark, is already strung across the stage, so it rides in during the
// hand-off with the first print just peeking in from the right; that print
// slides to the centre, then the track moves from print to print and rests
// while each one develops (cream, then sepia, then colour) and its bulb lights.
// Returns a cleanup for the swing and listeners.

import { gsap, ScrollTrigger } from "@/lib/gsap";
import { photoPlan } from "@/lib/pacing";
import { stringGeometry } from "@/components/scenes/photos/line-geometry";
import { createSwing } from "@/components/scenes/photos/swing";

const Y0 = 24; // the string's height inside its SVG, which sits Y0 above the track
const SVG_H = 96;
const PEEK = 0.88;

export function buildPhotoTimeline(tl, { root, stage, section, onIndex, swingRef }) {
  const track = root.querySelector("[data-track]");
  const svg = root.querySelector("[data-string-svg]");
  const path = root.querySelector("[data-string]");
  const items = [...track.querySelectorAll("[data-print]")];
  const bulbs = [...track.querySelectorAll("[data-bulb]")];
  if (!items.length) return undefined;
  const plan = photoPlan(items.length);
  const width = () => stage.clientWidth;
  const centre = (el) => el.offsetLeft + el.offsetWidth / 2;
  let geo;

  // String and bulbs follow where the prints really are, on every refresh.
  const layout = () => {
    const last = items[items.length - 1];
    const gap = items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft - items[0].offsetWidth : width() * 0.12;
    const reach = width() * 1.4;
    geo = stringGeometry(items.map(centre), { y0: Y0, lead: reach, tail: reach });
    const left = items[0].offsetLeft - reach - 20;
    const w = last.offsetLeft + last.offsetWidth + reach + 20 - left;
    svg.setAttribute("viewBox", `${left} 0 ${w} ${SVG_H}`);
    svg.setAttribute("width", w);
    svg.setAttribute("height", SVG_H);
    svg.style.left = `${left}px`;
    path.setAttribute("d", geo.d);
    bulbs.forEach((bulb, i) => {
      const x = items[i].offsetLeft + items[i].offsetWidth + gap / 2;
      bulb.style.left = `${x}px`;
      bulb.style.top = `${geo.yAt(x) - Y0}px`;
    });
  };
  layout();

  // The first print's left edge peeks in at PEEK of the width.
  const xStart = () => width() * PEEK - items[0].offsetLeft;
  const restAt = (i) => width() / 2 - centre(items[i]);
  tl.fromTo(track, { x: xStart }, { x: () => restAt(0), duration: plan.prints[0].arrive, ease: "power2.inOut" }, 0);
  for (let i = 1; i < items.length; i++) {
    const from = plan.prints[i - 1].leave;
    tl.fromTo(
      track,
      { x: () => restAt(i - 1) },
      { x: () => restAt(i), duration: plan.prints[i].arrive - from, ease: "sine.inOut", immediateRender: false },
      from,
    );
  }

  items.forEach((item, i) => {
    const { arrive, leave } = plan.prints[i];
    const dwell = leave - arrive;
    const before = Math.min(plan.move || dwell, dwell) * 0.3;
    const q = (s) => bulbs[i].querySelector(s);
    tl.fromTo(q("[data-bulb-glow]"), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: before + dwell * 0.2, ease: "back.out(1.7)" }, arrive - before);
    tl.fromTo(q("[data-bulb-lit]"), { opacity: 0 }, { opacity: 1, duration: before * 0.7, ease: "power1.out" }, arrive - before);
    tl.fromTo(item.querySelector("[data-blank]"), { opacity: 1 }, { opacity: 0, duration: before + dwell * 0.35, ease: "power1.inOut" }, arrive - before);
    tl.fromTo(item.querySelector("[data-tone]"), { opacity: 1 }, { opacity: 0, duration: dwell * 0.7, ease: "power1.inOut" }, arrive + dwell * 0.15);
  });

  // Which print she is at, so the next ones load early.
  let lastIndex = -1;
  tl.eventCallback("onUpdate", () => {
    const p = tl.progress();
    if (p <= 0) return; // the first print peeks in at 0%, but she is not there yet
    let index = -1;
    plan.prints.forEach((print, i) => {
      if (p >= print.arrive - plan.move) index = i;
    });
    if (index > lastIndex) onIndex((lastIndex = index));
  });

  const swing = createSwing(
    items.map((item) => item.querySelector("[data-print-swing]")),
    () => gsap.getProperty(track, "x"),
  );
  swingRef.current = swing;
  ScrollTrigger.create({ trigger: section, start: "top bottom", end: "bottom top", onToggle: (self) => swing.setActive(self.isActive) });
  ScrollTrigger.addEventListener("refreshInit", layout);

  return () => {
    swing.kill();
    swingRef.current = null;
    ScrollTrigger.removeEventListener("refreshInit", layout);
  };
}
