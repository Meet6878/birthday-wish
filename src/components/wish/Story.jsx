"use client";
// The story root: Lenis on GSAP's ticker, one ScrollTrigger that turns scroll
// into story time (sky, clock, text colour, music level), the gate lock, the
// candle's auto-sunrise, and keeping her in the same scene across rotation and
// resize. Owns the one sound engine and the one particle canvas. Scenes render
// as children and reach these through StoryContext.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { buildStory, formatClock, metricsFromRects, minuteAt, positionAt, scrollForPosition, textModeAt } from "@/lib/story";
import { lanternLights, musicLevelAt } from "@/lib/atmosphere";
import { createSound } from "@/lib/audio";
import { THEMES } from "@/data/themes";
import Sky, { createSkyPainter } from "@/components/wish/Sky";
import StoryClock from "@/components/wish/StoryClock";
import SoundButton from "@/components/wish/SoundButton";
import ParticleCanvas from "@/components/wish/ParticleCanvas";
import { createParticleEngine } from "@/components/wish/particle-engine";
import { runAutoSunrise } from "@/components/wish/auto-sunrise";
import { installTestHook } from "@/components/wish/test-hook";
import { usePreviewBridge } from "@/components/wish/preview-bridge";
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
const FLAME_OUT_LOCAL = 0.52; // just past the snuff (0.5), inside the dark hold
const HILL_AT_SUN = 0.29; // the back hill's top under the sun, as a share of the field's height (garden/Field.jsx)
const easeHeavy = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const prefersReduced = () => window.matchMedia(REDUCED_MOTION).matches;

export default function Story({ wish, preview = null }) {
  const lenis = useLenis();
  const rootRef = useRef(null);
  const skyRef = useRef(null);
  const clockRef = useRef(null);
  const live = useRef({ gateOpen: false, metrics: [], minute: 0, paint: null, probes: new Map() });
  const story = useMemo(() => buildStory(wish), [wish]);
  const lights = useMemo(() => lanternLights(story, wish.reasons), [story, wish.reasons]);
  const sound = useMemo(() => createSound(wish.music), [wish.music]);
  const particles = useMemo(() => createParticleEngine(), []);
  const [gateOpen, setGateOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    live.current.lenis = lenis;
  }, [lenis]);

  useEffect(() => {
    const state = live.current;
    state.sound = sound;
    state.particles = particles;
    return () => {
      state.autoCancel?.();
      sound.dispose();
    };
  }, [sound, particles]);

  useEffect(() => sound.setMuted(muted), [sound, muted]);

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
      const paintSky = createSkyPainter(skyRef.current, lights);
      let lastText = "";
      let lastClock = "";
      let pos = { index: 0, id: "gate", local: 0, handoff: 0 };
      let frozen = false;
      let unfreezeTimer;
      let refreshes = 0;
      let hillInStage = null;

      const measure = () => {
        const stageHeight = sections[0].querySelector(".scene-stage").offsetHeight;
        const largestViewport = skyRef.current.offsetHeight; // the sky is 100lvh tall
        const rects = sections.map((el) => {
          const box = el.getBoundingClientRect();
          return { top: box.top + window.scrollY, height: box.height };
        });
        live.current.metrics = metricsFromRects(rects, story.scenes, stageHeight, prefersReduced(), largestViewport);
        // Where the garden's back hill sits inside its stage, for the sun.
        const field = root.querySelector('[data-scene="garden"] .garden-field');
        const gardenStage = field?.closest(".scene-stage");
        hillInStage = field ? field.getBoundingClientRect().top - gardenStage.getBoundingClientRect().top + field.offsetHeight * HILL_AT_SUN : null;
      };
      // The hill line on screen: the garden's stage rides up during the hand-off,
      // then sticks (no sticky stage in reduced motion).
      const horizonAt = (y) => {
        const garden = live.current.metrics.find((m) => m.id === "garden");
        if (!garden || hillInStage === null) return undefined;
        const stageTop = garden.sectionTop - y;
        return (prefersReduced() ? stageTop : Math.max(0, stageTop)) + hillInStage;
      };

      // Pure function of scroll position, so scrolling back reverses exactly.
      const paint = () => {
        const y = window.scrollY;
        const { metrics } = live.current;
        // Safari scrolls (clamping to the new page height) before it sends
        // resize: a changed viewport never overwrites her position.
        if (!frozen && !bigResize()) pos = positionAt(y, metrics);
        const minute = minuteAt(y, metrics);
        live.current.minute = minute;
        paintSky(minute, horizonAt(y));
        live.current.sound?.setLevel(musicLevelAt(minute));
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
      const bigResize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        if (ScrollTrigger.isTouch === 1 && w === baseW && Math.abs(h - baseH) <= h * 0.25) return false;
        return w !== baseW || h !== baseH;
      };
      const onResize = () => {
        if (!bigResize()) return;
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
      const removeHook = installTestHook({
        live,
        root,
        clockEl: clockRef.current,
        skyEl: skyRef.current,
        refreshes: () => refreshes,
      });

      return () => {
        window.removeEventListener("resize", onResize);
        ScrollTrigger.removeEventListener("refreshInit", onRefreshInit);
        ScrollTrigger.removeEventListener("refresh", onRefresh);
        clearTimeout(unfreezeTimer);
        delete root.dataset.ready;
        removeHook();
      };
    },
    { scope: rootRef, dependencies: [story, lights] },
  );

  // Called synchronously from the gate tap: the only place sound may start.
  const openGate = useCallback(() => {
    if (live.current.gateOpen) return false;
    live.current.gateOpen = true;
    sound.start();
    sound.flick();
    setGateOpen(true);
    live.current.paint?.();
    return true;
  }, [sound]);

  const scrollToScene = useCallback((id, { duration = 3.5 } = {}) => {
    const target = live.current.metrics.find((m) => m.id === id);
    if (!target) return;
    const l = live.current.lenis;
    if (l && !prefersReduced()) l.scrollTo(target.sectionTop, { duration, easing: easeHeavy, force: true });
    else window.scrollTo(0, target.sectionTop);
  }, []);

  // A short scroll to a point inside a scene (a lantern's open point, a print's
  // rest), for taps and keyboard focus. Scroll stays the only thing that moves time.
  const scrollToLocal = useCallback((id, local, { duration = 1 } = {}) => {
    const { metrics, lenis: l } = live.current;
    const index = metrics.findIndex((m) => m.id === id);
    if (index < 0) return;
    const y = Math.ceil(scrollForPosition({ index, local, handoff: 0 }, metrics));
    if (l && !prefersReduced()) l.scrollTo(y, { duration, easing: easeHeavy, force: true });
    else window.scrollTo(0, y);
  }, []);

  // Tap, hold or blow on the candle. Returns false when there is nothing to do.
  const autoSunrise = useCallback(() => {
    const state = live.current;
    const { metrics, lenis: l } = state;
    const index = metrics.findIndex((m) => m.id === "candle");
    const garden = metrics.find((m) => m.id === "garden");
    if (!l || prefersReduced() || state.autoCancel || index < 0 || !garden) return false;
    state.autoCancel = runAutoSunrise({
      lenis: l,
      flameOutY: scrollForPosition({ index, local: FLAME_OUT_LOCAL, handoff: 0 }, metrics),
      gardenY: Math.ceil(garden.top), // whole pixels: Safari rounds a fraction down, short of the garden
      onPhase: (phase) => (state.autoPhase = phase),
      onEnd: (reason) => {
        state.autoCancel = null;
        state.autoPhase = reason;
      },
    });
    return true;
  }, []);

  usePreviewBridge(preview, { openGate, live });

  const registerProbe = useCallback((name, read) => {
    const { probes } = live.current;
    probes.set(name, read);
    return () => probes.delete(name);
  }, []);

  const context = useMemo(
    () => ({ gateOpen, openGate, scrollToScene, scrollToLocal, autoSunrise, sound, particles, registerProbe }),
    [gateOpen, openGate, scrollToScene, scrollToLocal, autoSunrise, sound, particles, registerProbe],
  );
  const theme = THEMES[wish.theme];

  return (
    <StoryContext value={context}>
      <Sky ref={skyRef} lights={lights} />
      <ParticleCanvas engine={particles} />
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
        {wish.music.kind === "none" ? null : <SoundButton muted={muted} onToggle={() => setMuted((m) => !m)} />}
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
