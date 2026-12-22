"use client";
// The full view of one print: the whole photo, uncropped, with its caption and
// date. It grows out of the print (a FLIP that also uncrops it: transform plus
// clip-path) and shrinks back into it. Closes on a tap, Esc, a swipe (the photo
// follows the finger) or any scroll gesture. The page cannot move while it is
// open, so closing leaves her exactly where she was. Reduced motion: a fade.

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLenis } from "lenis/react";
import { gsap, useGSAP } from "@/lib/gsap";
import { REDUCED_MOTION } from "@/components/wish/useReducedMotion";
import { formatPhotoDate } from "@/lib/format";
import { PRINT_SIZES, printAspect } from "@/components/scenes/photos/Print";

const SCROLL_KEYS = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "]);
const reduced = () => window.matchMedia(REDUCED_MOTION).matches;

// Where the print's visible crop sits inside the full photo, and the transform
// and clip that make the full photo look exactly like the print.
function cropToPrint(frame, print, photo) {
  const imageAspect = photo.width / photo.height;
  const printRatio = printAspect(photo);
  const wide = imageAspect > printRatio;
  const fw = wide ? printRatio / imageAspect : 1;
  const fh = wide ? 1 : imageAspect / printRatio;
  const u = (1 - fw) * photo.focalPoint.x * frame.width;
  const v = (1 - fh) * photo.focalPoint.y * frame.height;
  const scale = print.width / (fw * frame.width);
  const right = frame.width - u - fw * frame.width;
  const bottom = frame.height - v - fh * frame.height;
  return {
    x: print.left - (frame.left + scale * u),
    y: print.top - (frame.top + scale * v),
    scale,
    clipPath: `inset(${v}px ${right}px ${bottom}px ${u}px)`,
  };
}

const Lightbox = forwardRef(function Lightbox({ photos }, ref) {
  const dialogRef = useRef(null);
  const live = useRef({ origin: null, closing: false, finished: true, drag: null, lenis: null });
  const [index, setIndex] = useState(null);
  const [sharp, setSharp] = useState(false);
  const lenis = useLenis();
  const { contextSafe } = useGSAP({ scope: dialogRef });
  const photo = index === null ? null : photos[index];

  useEffect(() => {
    live.current.lenis = lenis;
  }, [lenis]);

  useImperativeHandle(ref, () => ({
    open(i, originButton) {
      live.current.origin = originButton;
      live.current.closing = false;
      live.current.finished = false;
      setSharp(false);
      setIndex(i);
    },
    state: () => ({ open: index !== null, index }),
  }));

  const q = (s) => dialogRef.current.querySelector(s);
  const printPhoto = () => live.current.origin?.querySelector("[data-photo]");

  // Open: into the top layer, then grow out of the print.
  useLayoutEffect(() => {
    if (index === null) return;
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
    live.current.lenis?.stop();
    contextSafe(() => {
      const frame = q("[data-frame]");
      const words = q("[data-words]");
      gsap.set(frame, { clearProps: "transform,clipPath" });
      if (reduced() || !printPhoto()) {
        gsap.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: 0.3 });
        return;
      }
      gsap.set(dialog, { opacity: 1 });
      const crop = cropToPrint(frame.getBoundingClientRect(), printPhoto().getBoundingClientRect(), photos[index]);
      printPhoto().style.visibility = "hidden";
      gsap.fromTo(q("[data-backdrop]"), { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power1.out" });
      gsap.fromTo(frame, { ...crop, transformOrigin: "0 0" }, { x: 0, y: 0, scale: 1, clipPath: "inset(0px 0px 0px 0px)", transformOrigin: "0 0", duration: 0.7, ease: "power3.inOut" });
      gsap.fromTo(words, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, delay: 0.45, ease: "power1.out" });
    })();
  }, [index, photos, contextSafe]);

  const finish = () => {
    if (live.current.finished) return;
    live.current.finished = true;
    const dialog = dialogRef.current;
    const origin = live.current.origin;
    const print = origin?.querySelector("[data-photo]");
    if (print) print.style.visibility = "";
    // Focus goes back to the print (the dialog does it too): marked, so the
    // print's keyboard handler does not take it as a reason to scroll.
    if (origin) origin.dataset.returning = "";
    if (dialog.open) dialog.close();
    live.current.lenis?.start();
    origin?.focus({ preventScroll: true });
    setTimeout(() => origin && delete origin.dataset.returning, 0);
    live.current.closing = false;
    setIndex(null);
  };

  // contextSafe at event time (not render), so the tweens join this context.
  const close = () => contextSafe(shrinkBack)();
  const shrinkBack = () => {
    if (index === null || live.current.closing || live.current.finished) return;
    live.current.closing = true;
    const frame = q("[data-frame]");
    if (reduced() || !printPhoto()) {
      gsap.to(dialogRef.current, { opacity: 0, duration: 0.25, onComplete: finish });
      return;
    }
    const at = gsap.getProperty(frame, "y");
    gsap.set(frame, { y: 0 });
    const crop = cropToPrint(frame.getBoundingClientRect(), printPhoto().getBoundingClientRect(), photos[index]);
    gsap.set(frame, { y: at });
    gsap.to(q("[data-words]"), { opacity: 0, duration: 0.2 });
    gsap.to(q("[data-backdrop]"), { opacity: 0, duration: 0.5, delay: 0.1, ease: "power1.in" });
    gsap.to(frame, { ...crop, transformOrigin: "0 0", duration: 0.6, ease: "power3.inOut", onComplete: finish });
  };

  // A swipe drags the photo (and fades the dark); far or fast enough, it closes.
  const onPointerDown = (event) => {
    live.current.drag = { y: event.clientY, t: event.timeStamp, dy: 0, moved: false };
  };
  const onPointerMove = (event) => contextSafe(follow)(event);
  const follow = (event) => {
    const drag = live.current.drag;
    if (!drag || live.current.closing) return;
    drag.dy = event.clientY - drag.y;
    if (Math.abs(drag.dy) > 8) drag.moved = true;
    if (!drag.moved || reduced()) return;
    gsap.set(q("[data-frame]"), { y: drag.dy });
    gsap.set(q("[data-words]"), { y: drag.dy, opacity: 1 - Math.min(1, Math.abs(drag.dy) / 160) });
    gsap.set(q("[data-backdrop]"), { opacity: 1 - Math.min(0.7, Math.abs(drag.dy) / 500) });
  };
  const onPointerUp = (event) => contextSafe(letGo)(event);
  const letGo = (event) => {
    const drag = live.current.drag;
    live.current.drag = null;
    if (!drag) return;
    const speed = Math.abs(drag.dy) / Math.max(1, event.timeStamp - drag.t);
    if (!drag.moved || Math.abs(drag.dy) > 70 || speed > 0.5) return close();
    gsap.to([q("[data-frame]"), q("[data-words]")], { y: 0, opacity: 1, duration: 0.35, ease: "back.out(1.7)" });
    gsap.to(q("[data-backdrop]"), { opacity: 1, duration: 0.3 });
  };

  const onKeyDown = (event) => {
    if (!SCROLL_KEYS.has(event.key) || (event.key === " " && event.target.tagName === "BUTTON")) return;
    event.preventDefault();
    close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="lightbox"
      aria-label={photo?.caption || (photo ? `Photo ${index + 1}` : "Photo")}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClose={finish}
      onWheel={close}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (live.current.drag = null)}
    >
      <div className="lightbox-backdrop" data-backdrop />
      {photo ? (
        <figure className="lightbox-figure" style={{ "--a": photo.width / photo.height }}>
          <div className="lightbox-frame" data-frame>
            {/* The print's own image (same srcset and sizes, so already loaded), then a sharper one on top. */}
            <Image src={photo.url} alt="" fill sizes={PRINT_SIZES} className="lightbox-img" draggable={false} />
            <Image
              src={photo.url}
              alt={photo.caption || `Photo ${index + 1}`}
              fill
              sizes="100vw"
              className="lightbox-img lightbox-sharp"
              data-sharp={sharp ? "" : undefined}
              onLoad={() => setSharp(true)}
              draggable={false}
            />
          </div>
          <figcaption className="lightbox-words" data-words>
            {photo.caption ? (
              <span className="lightbox-caption" dir="auto">
                {photo.caption}
              </span>
            ) : null}
            {formatPhotoDate(photo.date) ? <span className="lightbox-date">{formatPhotoDate(photo.date)}</span> : null}
          </figcaption>
        </figure>
      ) : null}
      <button type="button" className="lightbox-close" aria-label="Close photo" onClick={close} autoFocus>
        <span aria-hidden="true">×</span>
      </button>
    </dialog>
  );
});

export default Lightbox;
