"use client";
// Scene 3, 1:00 AM. Phase 1 placeholder: the prints travel sideways with scroll,
// measured with function-based values. String, bulbs, developing and the full
// view arrive in Phase 3. Reduced motion: a wrapped gallery.

import { useRef } from "react";
import Image from "next/image";
import SceneSection from "@/components/wish/SceneSection";
import { useSceneTimeline } from "@/components/wish/useSceneTimeline";
import ScenePlaceholder, { addProgress } from "@/components/scenes/ScenePlaceholder";

const centre = (el) => el.offsetLeft + el.offsetWidth / 2;

export default function PhotoLine({ scene, wish }) {
  const ref = useRef(null);

  useSceneTimeline(ref, (tl, { stage }) => {
    addProgress(tl);
    const track = ref.current.querySelector("[data-track]");
    const prints = track.children;
    const first = prints[0];
    const last = prints[prints.length - 1];
    tl.fromTo(
      track,
      { x: () => stage.clientWidth / 2 - centre(first) },
      { x: () => stage.clientWidth / 2 - centre(last), duration: 1 },
      0,
    );
  });

  return (
    <SceneSection scene={scene} label="The photo line">
      <div ref={ref} className="h-full">
        <ScenePlaceholder number={3} time="1:00 AM" title={`${wish.photos.length} prints on the line`}>
          <div className="w-full">
            <div data-track className="flex w-max items-end gap-6 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center">
              {wish.photos.map((photo, i) => (
                <figure key={`${photo.url}-${i}`} className="flex shrink-0 flex-col items-center gap-2">
                  <Image
                    src={photo.url}
                    alt={photo.caption || `Photo ${i + 1}`}
                    width={photo.width}
                    height={photo.height}
                    sizes="(max-width: 640px) 78vw, 36rem"
                    loading={i < 2 ? "eager" : "lazy"}
                    className="h-[34svh] w-auto max-w-[78vw] rounded-sm bg-paper object-cover p-2 motion-reduce:h-auto motion-reduce:max-h-[60svh] motion-reduce:max-w-[86vw]"
                    style={{ objectPosition: `${photo.focalPoint.x * 100}% ${photo.focalPoint.y * 100}%` }}
                  />
                  <figcaption className="max-w-[60vw] font-hand text-sm sm:max-w-xs" dir="auto">
                    {photo.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </ScenePlaceholder>
      </div>
    </SceneSection>
  );
}
