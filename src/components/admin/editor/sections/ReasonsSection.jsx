"use client";
// 3. Reasons: up to 10, each carried by a lantern. Add, edit, reorder, remove.

import { useLayoutEffect, useRef, useState } from "react";
import { nanoid } from "nanoid";
import { LIMITS } from "@/lib/schema";
import { Section, TextArea } from "@/components/admin/editor/Field";
import { moveItem, useDragReorder } from "@/components/admin/editor/useDragReorder";

export default function ReasonsSection({ content, update, errors }) {
  const reasons = content.reasons;
  // Stable keys for reasons (plain strings in the wish), moved along with them.
  const [ids, setIds] = useState(() => reasons.map(() => nanoid(6)));
  const keyFor = (index) => (ids.length === reasons.length ? ids[index] : `r${index}`);

  const change = (fn, idFn) => {
    setIds((list) => idFn([...list]));
    update((c) => ({ ...c, reasons: fn([...c.reasons]) }));
  };
  const move = (from, to) => change((list) => moveItem(list, from, to), (list) => moveItem(list, from, to));
  const dragHandle = useDragReorder(move);
  // Focus moves right after the render that adds or moves a reason, never on a
  // timer: a late timer pulled focus back while she was typing in another field.
  const focusNext = useRef(null);
  useLayoutEffect(() => {
    if (!focusNext.current) return;
    document.querySelector(focusNext.current)?.focus();
    focusNext.current = null;
  });
  const focusLater = (selector) => {
    focusNext.current = selector;
  };

  return (
    <Section id="reasons" number={3} title="Reasons" intro="Each reason rides a lantern into the sky. Leave this empty to skip the lanterns.">
      {errors.reasons ? (
        <p className="field-error" role="alert">
          {errors.reasons}
        </p>
      ) : null}
      {reasons.length ? (
        <ol className="grid gap-3" aria-label="Reasons in order">
          {reasons.map((reason, index) => {
            const id = keyFor(index);
            return (
              <li key={id} data-reorder-item className="grid gap-2 rounded-xl border border-[var(--admin-line)] bg-white p-3">
                <div className="flex items-start gap-2">
                  <div className="drag-handle grid h-11 w-6 flex-none place-items-center text-xl text-[var(--admin-muted)]" aria-hidden="true" {...dragHandle(index)}>
                    ⋮⋮
                  </div>
                  <div className="min-w-0 flex-1">
                    <TextArea
                      id={`reason-${id}`}
                      label={`Reason ${index + 1}`}
                      rows={3}
                      value={reason}
                      max={LIMITS.reason}
                      error={errors[`reasons.${index}`]}
                      onChange={(value) => change((list) => ((list[index] = value), list), (list) => list)}
                    />
                  </div>
                </div>
                <div className="flex gap-2 pl-8">
                  <button
                    type="button"
                    id={`reason-${id}-up`}
                    className="icon-btn"
                    disabled={index === 0}
                    aria-label={`Move reason ${index + 1} up`}
                    onClick={() => (move(index, index - 1), focusLater(`#reason-${id}-up`))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    id={`reason-${id}-down`}
                    className="icon-btn"
                    disabled={index === reasons.length - 1}
                    aria-label={`Move reason ${index + 1} down`}
                    onClick={() => (move(index, index + 1), focusLater(`#reason-${id}-down`))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet btn-small text-[var(--admin-error)]"
                    onClick={() => change((list) => (list.splice(index, 1), list), (list) => (list.splice(index, 1), list))}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
      <button
        type="button"
        className="btn justify-self-start"
        disabled={reasons.length >= LIMITS.reasons}
        onClick={() => {
          const id = nanoid(6);
          change((list) => [...list, ""], (list) => [...list, id]);
          focusLater(`#reason-${id}`);
        }}
      >
        Add a reason
      </button>
      <p className="field-hint">
        {reasons.length} of {LIMITS.reasons}. Up to {LIMITS.reason} characters each.
      </p>
    </Section>
  );
}
