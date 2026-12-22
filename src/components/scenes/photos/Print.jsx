"use client";
// One print on the line. Its photo keeps its shape (aspect clamped 0.6 to 1.6)
// and is cropped around the focal point. Four layers, bottom to top: the photo,
// a sepia tone and a cream blank (both faded by the scene's timeline as it
// develops), and a cover that stays until the photo has really loaded, so a
// photo is never developed before it exists. If it fails, the print stays a
// blank cream print with its caption.

import { useState } from "react";
import Image from "next/image";
import Peg from "@/components/art/Peg";

export const PRINT_SIZES = "(max-width: 767px) 82vw, 42vw";
export const printAspect = (photo) => Math.min(1.6, Math.max(0.6, photo.width / photo.height));

export default function Print({ photo, index, eager, onOpen, onFocusPrint }) {
  const [state, setState] = useState("loading");
  const label = photo.caption ? `Open photo ${index + 1}: ${photo.caption}` : `Open photo ${index + 1}`;

  return (
    <li className="print-item" data-print={index} data-state={state} style={{ "--a": printAspect(photo) }}>
      <button
        type="button"
        className="print"
        data-print-swing
        aria-label={label}
        onClick={(event) => onOpen(index, event.currentTarget)}
        onFocus={(event) => onFocusPrint(index, event.currentTarget)}
      >
        <span className="print-photo" data-photo>
          <Image
            src={photo.url}
            alt=""
            width={photo.width}
            height={photo.height}
            sizes={PRINT_SIZES}
            loading={eager ? "eager" : "lazy"}
            draggable={false}
            className="print-img"
            style={{ objectPosition: `${photo.focalPoint.x * 100}% ${photo.focalPoint.y * 100}%` }}
            // A photo broken before hydration still reports a load, with no pixels.
            onLoad={(event) => setState(event.currentTarget.naturalWidth > 0 ? "ready" : "failed")}
            onError={() => setState("failed")}
          />
          <span className="print-tone" data-tone />
          <span className="print-blank" data-blank />
          <span className="print-wait" />
        </span>
        <span className="print-caption" dir="auto">
          {photo.caption}
        </span>
      </button>
      <Peg className="print-peg" />
    </li>
  );
}
