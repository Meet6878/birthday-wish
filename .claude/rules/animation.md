---
paths:
  - "src/components/**"
  - "src/lib/gsap.js"
  - "src/lib/story.js"
  - "src/lib/particles.js"
  - "src/lib/audio.js"
---

# Animation rules (GSAP, Lenis, canvas, sound)

Look, easing tokens and storyboards are in `docs/DESIGN.md`. Layers and the story clock are in `docs/ARCHITECTURE.md` §9.

## GSAP

1. Register plugins once in `src/lib/gsap.js` (`'use client'`): `useGSAP`, `ScrollTrigger`, `SplitText`, `DrawSVGPlugin`, `Flip`. Import `gsap` and plugins **only** from `@/lib/gsap`, never from `gsap` directly.
2. Create all animation inside `useGSAP(() => { ... }, { scope: ref })`. Wrap event handlers that animate in `contextSafe`. Remove listeners in the cleanup function you return.
3. Per-frame values (sky colour, clock text, canvas data) are written with refs, `gsap.quickSetter` or `gsap.quickTo`, never with React state.
4. Scenes never work out story time or sky colour themselves; they read them from `src/lib/story.js`.

## Scroll structure

5. Each scene is a **tall `<section>` with a `sticky top-0 h-svh` stage inside**, plus **one scrubbed timeline** (`scrub: 0.6`). Do not use ScrollTrigger `pin` unless sticky truly cannot do it.
6. Never put `overflow: hidden` or `overflow: auto` on any ancestor of a sticky stage. Use `overflow-x: clip`. (The gate lock sets overflow on `<html>` only, which is safe.)
7. Use `svh`, never `vh`. `ScrollTrigger.config({ ignoreMobileResize: true })` is set in `gsap.js`.
8. The photo line measures its own width with function-based values (`x: () => -(track.scrollWidth - innerWidth)`) and `invalidateOnRefresh: true`. Call `ScrollTrigger.refresh()` after `document.fonts.ready` and after the first photos load.
9. Create ScrollTriggers in page order, or set `refreshPriority`.

## Lenis

10. `<ReactLenis root options={{ autoRaf: false, syncTouch: false }}>` lives only inside `WishExperience`. Drive it from `gsap.ticker.add((t) => lenis.raf(t * 1000))` with `gsap.ticker.lagSmoothing(0)`, and call `ScrollTrigger.update` on its `scroll` event. Touch scrolling stays native. Read the instance with `useLenis()` in a child of `ReactLenis`. In reduced motion it stays mounted with `smoothWheel: false`, so scrolling is fully native and Lenis only reports scroll events.
11. Automatic scrolling (candle into sunrise, "watch again") goes through `lenis.scrollTo` (or `window.scrollTo` when reduced motion is on). Any wheel or touch from her must cancel it.

## What may animate

12. Animate only `transform`, `opacity`, `clip-path` and SVG stroke (`DrawSVG`). Never `width`, `height`, `top`, `left`, `filter`, `box-shadow` or large blurs. Use `will-change` only while an element is moving.

## Text

13. SplitText: `autoSplit: true`, and build the animation inside `onSplit`, returning it. Latin text may split by character. **Hindi and every other non-Latin script split by word or line only**, because splitting characters breaks joined letters. Detect with `/[^\u0000-\u024F\s\p{P}]/u`. SplitText cannot split SVG `<text>`.

## Canvas particles

14. Name in stars: draw the name to an offscreen canvas, sample filled pixels on a grid, and use the points as star targets (works for any script). Shrink long names to fit, wrapping at a space. Cap the stars at about 700 on phones and 1,600 on desktop. Long names may raise the cap, following the plan and readability test in `docs/DESIGN.md` §6, scene 2.
15. One shared canvas and one loop on `gsap.ticker` for all particles. Stop the loop when the tab is hidden or no particle scene is on screen. Clamp `devicePixelRatio` to 2. The background star field is drawn once, not every frame.

## Never trap her

16. Every tap interaction (lightbox, lanterns, candle) also completes by scrolling. Only the gate blocks scroll. Scrolling back up must reverse every scene cleanly; test both directions.

## Reduced motion

17. Use `gsap.matchMedia()` with `(prefers-reduced-motion: reduce)`. Turn off smooth scrolling, scrubbing and particles, and show each scene as a still, complete picture with simple fades. Every piece of content and every button must still be there.
18. In reduced motion, sections lose their tall heights. Each is its content's height, at least `100svh`, with no sticky stage. This is set in CSS with the media query (`.scene` and `.scene-stage` in `globals.css`), never by JavaScript, so the first paint is already right.
19. **The markup's default styles are a scene's complete, final state.** Motion timelines use `fromTo` from the start state, so with no timeline (reduced motion, or before hydration) the scene is already complete. Never put `stagger` in those tweens: a refresh restores the start state of the first target only. Use `addStagger` (one tween per element) from `useSceneTimeline.js`.

## Lifecycle

20. Next 16 keeps hidden routes mounted (React `Activity`) and runs effect cleanups when they hide. Start GSAP, Lenis, canvas, audio and mic work only in effects, and stop all of it in their cleanup.

## Sound and mic

21. Audio starts only inside the gate tap handler (create or resume the `AudioContext` synchronously there). The mute button is always visible. Pause music when `document.hidden`.
22. The mic is requested only after she taps "blow with mic". Analyse its level in memory only, never record or upload, and stop every track when the flame is out or the scene unmounts. If it is refused or missing, the tap works the same.
