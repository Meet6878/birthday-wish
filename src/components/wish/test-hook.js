"use client";
// window.__midnight: a read-only test hook. It reports what the page already
// shows (scroll, story time, sky, sound, particles) and changes nothing.

import { minuteAt, positionAt, scrollForPosition, skyAt } from "@/lib/story";
import { readSkyTop } from "@/components/wish/Sky";

export function installTestHook({ live, root, clockEl, skyEl, refreshes }) {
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
        clock: clockEl.textContent,
        text: root.dataset.text,
        gate: root.dataset.gate,
        skyTop: readSkyTop(skyEl),
        expectedSky: skyAt(minute),
        refreshes: refreshes(),
        auto: live.current.autoPhase,
      };
    },
    yFor(id, local = 0) {
      const { metrics } = live.current;
      const index = metrics.findIndex((m) => m.id === id);
      return index < 0 ? null : Math.round(scrollForPosition({ index, local, handoff: 0 }, metrics));
    },
    metrics: () => live.current.metrics.map(({ keys, ...m }) => m),
    sound: () => live.current.sound?.state() ?? null,
    particles: () => live.current.particles?.state() ?? null,
    /** Values a scene publishes for tests, e.g. probe("name") → readability. */
    probe: (name) => live.current.probes.get(name)?.() ?? null,
  };
  return () => delete window.__midnight;
}
