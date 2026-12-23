"use client";
// The admin's live preview (inside its iframe) can open the gate without a
// tap and jump to a scene, and asks where she is before the story remounts
// with new content. Real wishes never pass `preview`, so none of this runs there.

import { useEffect } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { positionAt, scrollForPosition } from "@/lib/story";

export function usePreviewBridge(preview, { openGate, live }) {
  useEffect(() => {
    if (!preview) return;
    const scrollTo = (id, local) => {
      // A frame that was hidden (the phone's Edit tab) measured itself at 0 × 0,
      // and the resize refresh is debounced: measure now, before jumping.
      ScrollTrigger.refresh();
      const { metrics, lenis } = live.current;
      const index = metrics.findIndex((m) => m.id === id);
      if (index < 0) return;
      const y = Math.ceil(scrollForPosition({ index, local, handoff: 0 }, metrics));
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(y, { immediate: true, force: true });
      } else window.scrollTo(0, y);
    };
    const jump = (id, local = 0) => {
      if (id === "gate" && !live.current.gateOpen) return;
      const wasOpen = live.current.gateOpen;
      openGate();
      // Opening re-renders the root without the scroll lock; scroll after that frame.
      if (wasOpen) scrollTo(id, local);
      else requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(id, local)));
    };
    const where = () => (live.current.gateOpen ? positionAt(window.scrollY, live.current.metrics) : null);
    return preview.connect({ jump, where });
  }, [preview, openGate, live]);
}
