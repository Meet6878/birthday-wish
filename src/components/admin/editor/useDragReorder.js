"use client";
// Drag to reorder with pointer events (mouse, pen and touch alike), from a
// handle with touch-action: none. Items swap as the pointer passes over them.
// The up/down buttons beside each item do the same from the keyboard.

import { useCallback } from "react";

export function useDragReorder(onMove) {
  return useCallback(
    (index) => ({
      onPointerDown(event) {
        if (event.button !== 0) return;
        const handle = event.currentTarget;
        const item = handle.closest("[data-reorder-item]");
        const list = item?.parentElement;
        if (!list) return;
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
        item.dataset.dragging = "true";
        let current = index;
        const move = (e) => {
          const items = [...list.querySelectorAll(":scope > [data-reorder-item]")];
          const target = items.findIndex((el) => {
            const box = el.getBoundingClientRect();
            return e.clientY >= box.top && e.clientY <= box.bottom;
          });
          if (target >= 0 && target !== current) {
            onMove(current, target);
            current = target;
          }
        };
        const end = () => {
          delete item.dataset.dragging;
          handle.removeEventListener("pointermove", move);
          handle.removeEventListener("pointerup", end);
          handle.removeEventListener("pointercancel", end);
        };
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", end);
        handle.addEventListener("pointercancel", end);
      },
    }),
    [onMove],
  );
}

/** A copy of `list` with the item at `from` moved to `to`. */
export function moveItem(list, from, to) {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
