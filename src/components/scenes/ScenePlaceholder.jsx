// Phase 1 placeholder frame: scene number, story time, title, content, and a
// progress bar driven by the scene's own timeline (full when there is none).
// With `slide`, content taller than the stage sits in a clipped window and
// slides up with scroll; in reduced motion the window opens to full height.
export default function ScenePlaceholder({ number, time, title, slide = false, children, className = "" }) {
  return (
    <div className={`scene-content story-text ${className}`}>
      <p className="shrink-0 text-xs font-medium tracking-[0.3em] uppercase opacity-75">
        Scene {number} · {time}
      </p>
      {title ? (
        <h2 className="shrink-0 font-display text-title" dir="auto">
          {title}
        </h2>
      ) : null}
      {slide ? (
        <div
          data-viewport
          className="flex min-h-0 w-full flex-1 flex-col overflow-clip motion-reduce:flex-none motion-reduce:overflow-visible"
        >
          <div data-slide className="my-auto flex w-full flex-col items-center gap-5">
            {children}
          </div>
        </div>
      ) : (
        children
      )}
      <div className="h-1 w-40 shrink-0 overflow-hidden rounded-full bg-current/20" aria-hidden="true">
        <div data-progress className="h-full w-full origin-left rounded-full bg-current" />
      </div>
    </div>
  );
}

/** Standard progress tween for placeholders: 0 → full across the scene. */
export function addProgress(tl) {
  tl.fromTo("[data-progress]", { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
}

/**
 * Slides `[data-slide]` up by however much it overflows its window, measured on
 * every refresh (function values + invalidateOnRefresh). No overflow, no slide.
 */
export function addSlide(tl, scope, { from = 0, to = 1 } = {}) {
  const viewport = scope.querySelector("[data-viewport]");
  const slide = scope.querySelector("[data-slide]");
  if (!viewport || !slide) return;
  const overflow = () => Math.min(0, viewport.clientHeight - slide.offsetHeight);
  tl.fromTo(slide, { y: 0 }, { y: overflow, duration: to - from }, from);
}
