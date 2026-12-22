"use client";
// The story root: Lenis on GSAP's ticker, one ScrollTrigger that turns scroll
// into story time (sky, clock, text colour), the gate lock, and keeping her in
// the same scene across rotation and resize. Scenes render as children.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import {
  buildStory,
  formatClock,
  metricsFromRects,
  minuteAt,
  positionAt,
  scrollForPosition,
  skyAt,
  textModeAt,
} from "@/lib/story";
import { THEMES } from "@/data/themes";
import Sky, { createSkyPainter, readSkyTop } from "@/components/wish/Sky";
import StoryClock from "@/components/wish/StoryClock";
import SoundButton from "@/components/wish/SoundButton";
import { StoryContext } from "@/components/wish/StoryContext";
import { REDUCED_MOTION } from "@/components/wish/useReducedMotion";
import Gate from "@/components/scenes/Gate";
import NameInStars from "@/components/scenes/NameInStars";
import PhotoLine from "@/components/scenes/PhotoLine";
import Lanterns from "@/components/scenes/Lanterns";
import Letter from "@/components/scenes/Letter";
import Candle from "@/components/scenes/Candle";
import Garden from "@/components/scenes/Garden";

const SCENES = { gate: Gate, name: NameInStars, photos: PhotoLine, lanterns: Lanterns, letter: Letter, candle: Candle, garden: Garden };
const easeHeavy = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const prefersReduced = () => window.matchMedia(REDUCED_MOTION).matches;

export default function Story({ wish }) {
  const lenis = useLenis();
  const rootRef = useRef(null);
  const skyRef = useRef(null);
  const clockRef = useRef(null);
  const live = useRef({ gateOpen: false, metrics: [], minute: 0, paint: null });
  const story = useMemo(() => buildStory(wish), [wish]);
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    live.current.lenis = lenis;
  }, [lenis]);

  // A reload always starts at the gate: no browser scroll restoration (stored on
  // the history entry), and back to the top before the first paint.
  useLayoutEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  // Lenis runs on GSAP's ticker; every Lenis scroll updates ScrollTrigger.
  useEffect(() => {
    if (!lenis) return;
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const stop = lenis.on("scroll", ScrollTrigger.update);
    return () => {
      gsap.ticker.remove(raf);
      stop();
    };
  }, [lenis]);

  // CSS already blocks native scroll while the gate is locked; Lenis waits too.
  useEffect(() => {
    if (!lenis) return;
    if (gateOpen) lenis.start();
    else lenis.stop();
  }, [lenis, gateOpen]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const sections = [...root.querySelectorAll("[data-scene]")];
      const paintSky = createSkyPainter(skyRef.current);
      let lastText = "";
      let lastClock = "";
      let pos = { index: 0, id: "gate", local: 0, handoff: 0 };
      let frozen = false;
      let unfreezeTimer;
      let refreshes = 0;

      const measure = () => {
        const stageHeight = sections[0].querySelector(".scene-stage").offsetHeight;
        const largestViewport = skyRef.current.offsetHeight; // the sky is 100lvh tall
        const rects = sections.map((el) => {
          const box = el.getBoundingClientRect();
          return { top: box.top + window.scrollY, height: box.height };
        });
        live.current.metrics = metricsFromRects(rects, story.scenes, stageHeight, prefersReduced(), largestViewport);
      };

      // Pure function of scroll position, so scrolling back reverses exactly.
      const paint = () => {
        const y = window.scrollY;
        const { metrics } = live.current;
        if (!frozen) pos = positionAt(y, metrics);
        const minute = minuteAt(y, metrics);
        live.current.minute = minute;
        paintSky(minute);
        const text = textModeAt(minute);
        if (text !== lastText) root.dataset.text = lastText = text;
        const clock = formatClock(minute, !live.current.gateOpen);
        if (clock !== lastClock) clockRef.current.textContent = lastClock = clock;
      };
      live.current.paint = paint;

      // Freeze her position as soon as a resize will trigger a refresh (the
      // layout has already changed, the metrics have not). Mirrors ScrollTrigger's
      // own rule: touch-only devices ignore small height-only changes (address bar).
      let baseW = window.innerWidth;
      let baseH = window.innerHeight;
      const onResize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const ignoring = ScrollTrigger.isTouch === 1;
        if (ignoring && w === baseW && Math.abs(h - baseH) <= h * 0.25) return;
        frozen = true;
        clearTimeout(unfreezeTimer);
        unfreezeTimer = setTimeout(() => (frozen = false), 2000);
      };
      const onRefreshInit = () => (frozen = true);
      const onRefresh = () => {
        refreshes += 1;
        baseW = window.innerWidth;
        baseH = window.innerHeight;
        measure();
        const target = Math.round(scrollForPosition(pos, live.current.metrics));
        if (Math.abs(window.scrollY - target) > 1) {
          const l = live.current.lenis;
          // Lenis re-reads the page height 250 ms after a resize, later than this
          // refresh: resize it now, or the restore is clamped to the old height.
          if (l) {
            l.resize();
            l.scrollTo(target, { immediate: true, force: true });
          } else window.scrollTo(0, target);
        }
        clearTimeout(unfreezeTimer);
        frozen = false;
        paint();
      };

      measure();
      paint();
      ScrollTrigger.create({ trigger: root, start: "top top", end: "bottom bottom", onUpdate: paint });
      window.addEventListener("resize", onResize);
      ScrollTrigger.addEventListener("refreshInit", onRefreshInit);
      ScrollTrigger.addEventListener("refresh", onRefresh);
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
      root.dataset.ready = "true";

      // Read-only test hook: what the page already shows, nothing more.
      window.__midnight = {
        snapshot() {
          const { metrics } = live.current;
          const y = window.scrollY;
          const minute = minuteAt(y, metrics);
          const at = positionAt(y, metrics);
          return {
            y,
            minute,
            scene: at.id,
            local: at.local,
            handoff: at.handoff,
            clock: clockRef.current.textContent,
            text: root.dataset.text,
            gate: root.dataset.gate,
            skyTop: readSkyTop(skyRef.current),
            expectedSky: skyAt(minute),
            refreshes,
          };
        },
        yFor(id, local = 0) {
          const { metrics } = live.current;
          const index = metrics.findIndex((m) => m.id === id);
          return index < 0 ? null : Math.round(scrollForPosition({ index, local, handoff: 0 }, metrics));
        },
        metrics: () => live.current.metrics.map(({ keys, ...m }) => m),
      };

      return () => {
        window.removeEventListener("resize", onResize);
        ScrollTrigger.removeEventListener("refreshInit", onRefreshInit);
        ScrollTrigger.removeEventListener("refresh", onRefresh);
        clearTimeout(unfreezeTimer);
        delete root.dataset.ready;
        delete window.__midnight;
      };
    },
    { scope: rootRef, dependencies: [story] },
  );

  const openGate = useCallback(() => {
    if (live.current.gateOpen) return;
    live.current.gateOpen = true;
    setGateOpen(true);
    live.current.paint?.();
  }, []);

  const scrollToScene = useCallback((id, { duration = 3.5 } = {}) => {
    const target = live.current.metrics.find((m) => m.id === id);
    if (!target) return;
    const l = live.current.lenis;
    if (l && !prefersReduced()) l.scrollTo(target.sectionTop, { duration, easing: easeHeavy });
    else window.scrollTo(0, target.sectionTop);
  }, []);

  const context = useMemo(() => ({ gateOpen, openGate, scrollToScene }), [gateOpen, openGate, scrollToScene]);
  const theme = THEMES[wish.theme];

  return (
    <StoryContext value={context}>
      <Sky ref={skyRef} />
      <div
        ref={rootRef}
        data-story=""
        data-gate={gateOpen ? "open" : "locked"}
        data-text="light"
        data-theme={wish.theme}
        className="relative z-10"
        style={{ "--accent": theme.accent, "--accent-ink": theme.ink }}
      >
        <StoryClock ref={clockRef} />
        <SoundButton />
        <main>
          {story.scenes.map((scene) => {
            const Scene = SCENES[scene.id];
            return <Scene key={scene.id} scene={scene} wish={wish} />;
          })}
        </main>
      </div>
    </StoryContext>
  );
}
