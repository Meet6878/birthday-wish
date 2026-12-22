"use client";
// Scene 5, 4:00 AM. A folded page opens under the lamp and the letter inks in
// line by line with her scroll; the newest line stays near 55% of the screen.
// Line breaks are kept (each line of the letter is its own block, a blank line
// is a gap) and any script works. Signed only when the sender chose to be named
// at the start; otherwise it ends with a drawn flourish. On wide screens the
// room around the lamp has a window onto the same sky. Reduced motion: the open
// page with every line.

import { useEffect, useRef } from "react";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import { useStory } from "@/components/wish/StoryContext";
import { senderShownIn } from "@/lib/sender";
import DeskLamp from "@/components/art/DeskLamp";
import { buildLetterTimeline } from "@/components/scenes/letter/letter-timeline";

export default function Letter({ scene, wish }) {
  const ref = useRef(null);
  const probeRef = useRef(null);
  const { registerProbe } = useStory();
  const signed = senderShownIn(wish, "letter");
  const lines = wish.letter.split("\n");

  useSceneTimeline(ref, (tl, { stage }) => {
    return buildLetterTimeline(tl, { root: ref.current, stage, letter: wish.letter, probeRef });
  });

  useEffect(
    () =>
      registerProbe("letter", () => {
        const state = probeRef.current;
        if (!state) return null;
        const newest = state.shares.findLastIndex((s) => s > 0);
        const box = newest >= 0 ? state.lines[newest].el.getBoundingClientRect() : null;
        return {
          lines: state.lines.length,
          inked: state.shares.filter((s) => s >= 1).length,
          newest,
          newestCentre: box ? (box.top + box.height / 2) / state.stageHeight : null,
          texts: state.lines.map((l) => l.el.textContent),
        };
      }),
    [registerProbe],
  );

  return (
    <SceneSection scene={scene} label="The letter">
      <div ref={ref} className="letter-scene">
        <div className="letter-room" data-room aria-hidden="true" />
        <div className="letter-window" data-room aria-hidden="true">
          <span className="letter-window-bar letter-window-bar-v" />
          <span className="letter-window-bar letter-window-bar-h" />
          <span className="letter-window-sill" />
        </div>
        <DeskLamp className="letter-lamp" />
        <div className="letter-desk" data-desk>
          <div className="letter-fold" data-fold aria-hidden="true">
            <div className="fold-half fold-bottom" />
            <div className="fold-half fold-top" data-fold-top>
              <span className="fold-shade" data-fold-shade />
            </div>
          </div>
          <article className="letter-sheet" data-sheet>
            <p className="letter-greeting" data-ink dir="auto">
              {wish.copy.letterGreeting}
            </p>
            {lines.map((line, i) =>
              line.trim() ? (
                <p key={i} className="letter-text" data-ink dir="auto">
                  {line}
                </p>
              ) : (
                <div key={i} className="letter-gap" />
              ),
            )}
            {signed ? (
              <p className="letter-sign" data-ink dir="auto">
                {wish.copy.senderSign}
              </p>
            ) : null}
            <div className="letter-dusk" data-dusk aria-hidden="true" />
            <div className="letter-flourish" data-flourish aria-hidden="true">
              <svg viewBox="0 0 180 28">
                <path d="M4 18c14-1 24-9 36-8 9 1 9 11 1 11-7 0-6-12 6-15 15-4 26 9 41 10 17 1 30-10 46-9 13 1 22 7 42 4" />
              </svg>
            </div>
          </article>
        </div>
        <div className="letter-pool-light" data-lamp-on aria-hidden="true">
          <div className="letter-pool" />
        </div>
      </div>
    </SceneSection>
  );
}
