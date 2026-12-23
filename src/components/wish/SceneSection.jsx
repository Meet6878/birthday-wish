"use client";
// The reusable scene shell: a tall section with a sticky 100svh stage inside.
// Heights come from lib/story.js; reduced motion drops them in CSS (globals.css).
// More than half a screen off screen, a scene is marked `data-offscreen` and
// its CSS loops (lantern flicker, lamp hum, candle breath) pause: nobody sees
// them, yet on a phone they cost frames in the scene she is in. Nothing is
// marked before hydration, so the server HTML animates as before.
import { useEffect, useRef } from "react";

export default function SceneSection({ scene, label, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const section = ref.current;
    if (!section || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => section.toggleAttribute("data-offscreen", !entry.isIntersecting),
      { rootMargin: "50% 0px" },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      section.removeAttribute("data-offscreen");
    };
  }, []);

  return (
    <section
      ref={ref}
      data-scene={scene.id}
      data-mode={scene.mode}
      aria-label={label}
      className="scene"
      style={{ "--scene-h": `${scene.heightSvh}svh` }}
    >
      <div className="scene-stage">{children}</div>
    </section>
  );
}
