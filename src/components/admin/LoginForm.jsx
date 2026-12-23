"use client";
// Email + password. One message for a wrong email or a wrong password; the
// server counts failures and locks the form for the rest of the window.

import { useActionState, useState } from "react";
import { login } from "@/actions/auth";

export default function LoginForm({ next = "/admin", stay = false, onSignedIn, compact = false }) {
  const [state, action, pending] = useActionState(async (previous, formData) => {
    const result = await login(previous, formData);
    if (result?.ok) onSignedIn?.();
    return result;
  }, null);
  const [show, setShow] = useState(false);
  const errors = state?.fieldErrors || {};

  const form = (
    <form action={action} className="grid gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      {stay ? <input type="hidden" name="stay" value="1" /> : null}
      {state?.error ? (
        <p role="alert" className="field-error">
          {state.error}
        </p>
      ) : null}
      <div className="field">
        <label className="field-label" htmlFor="login-email">
          Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          defaultValue={state?.email ?? ""}
          className="input"
          aria-invalid={errors.email ? "true" : undefined}
          aria-describedby={errors.email ? "login-email-error" : undefined}
        />
        {errors.email ? (
          <p id="login-email-error" className="field-error">
            {errors.email}
          </p>
        ) : null}
      </div>
      <div className="field">
        <label className="field-label" htmlFor="login-password">
          Password
        </label>
        <div className="flex gap-2">
          <input
            id="login-password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            className="input"
            aria-invalid={errors.password ? "true" : undefined}
            aria-describedby={errors.password ? "login-password-error" : undefined}
          />
          <button type="button" className="btn btn-small" onClick={() => setShow((v) => !v)} aria-pressed={show}>
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {errors.password ? (
          <p id="login-password-error" className="field-error">
            {errors.password}
          </p>
        ) : null}
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );

  if (compact) return form;
  return (
    <main className="admin-page grid place-items-center px-5 py-10">
      <div className="card grid w-full max-w-sm gap-5">
        <div className="grid gap-1">
          <p className="text-sm tracking-[0.25em] text-[var(--admin-muted)] uppercase">11:59 PM</p>
          <h1 className="text-3xl">Sign in</h1>
        </div>
        {form}
        <p className="text-sm text-[var(--admin-muted)]">
          First time here? The admin account is made in the terminal with <code>npm run create-admin</code>. There is no sign-up page.
        </p>
      </div>
    </main>
  );
}
