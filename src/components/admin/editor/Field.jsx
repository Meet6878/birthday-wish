"use client";
// Labelled inputs with a counter, a hint and the problem message right beside
// the field (linked with aria-describedby). Counters count characters the way
// people do (graphemes), the same as the server.

import { graphemeCount } from "@/lib/schema";

export function Counter({ value, max, id }) {
  const used = graphemeCount(value);
  return (
    <span id={id} className="field-counter" data-over={used > max ? "true" : "false"} aria-live={used > max ? "polite" : "off"}>
      {used}/{max}
    </span>
  );
}

export function Field({ id, label, hint, error, max, value, children, action }) {
  const notes = [hint ? `${id}-hint` : "", error ? `${id}-error` : "", max ? `${id}-count` : ""].filter(Boolean).join(" ");
  return (
    <div className="field" data-field={id}>
      <div className="field-row">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        {action}
      </div>
      {children({ "aria-describedby": notes || undefined, "aria-invalid": error ? "true" : undefined, id })}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : null}
      {hint || max ? (
        <div className="field-row">
          <span id={`${id}-hint`} className="field-hint">
            {hint}
          </span>
          {max ? <Counter id={`${id}-count`} value={value} max={max} /> : null}
        </div>
      ) : null}
    </div>
  );
}

export function TextField({ id, label, value, onChange, max, hint, error, placeholder, type = "text", action, ...rest }) {
  return (
    <Field id={id} label={label} hint={hint} error={error} max={max} value={value} action={action}>
      {(a11y) => (
        <input {...a11y} {...rest} type={type} className="input" dir="auto" value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function TextArea({ id, label, value, onChange, max, hint, error, placeholder, rows = 3, action }) {
  return (
    <Field id={id} label={label} hint={hint} error={error} max={max} value={value} action={action}>
      {(a11y) => (
        <textarea {...a11y} className="textarea" dir="auto" rows={rows} style={{ "--rows": rows }} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function Section({ id, number, title, intro, children }) {
  return (
    <section id={id} className="card editor-section grid gap-5" aria-labelledby={`${id}-title`}>
      <div className="grid gap-1">
        <h2 id={`${id}-title`} className="text-2xl">
          <span className="text-[var(--admin-muted)]">{number}.</span> {title}
        </h2>
        {intro ? <p className="text-[var(--admin-muted)]">{intro}</p> : null}
      </div>
      {children}
    </section>
  );
}
