"use client";
// Change the password (this signs out every other device) and sign out.

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { changePassword, logout } from "@/actions/auth";
import AdminHeader from "@/components/admin/AdminHeader";

function PasswordField({ id, label, autoComplete, error, hint }) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <input id={id} name={id} type="password" autoComplete={autoComplete} className="input" aria-invalid={error ? "true" : undefined} aria-describedby={`${id}-note`} />
      <p id={`${id}-note`} className={error ? "field-error" : "field-hint"}>
        {error || hint || ""}
      </p>
    </div>
  );
}

export default function Account({ email }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (previous, formData) => {
    const result = await changePassword(previous, formData);
    if (result?.error === "signed-out") router.push("/admin/login?next=/admin/account");
    return result;
  }, null);
  const errors = state?.fieldErrors || {};
  return (
    <div className="admin-page">
      <AdminHeader back />
      <main className="mx-auto grid max-w-lg gap-6 px-4 py-6">
        <h1 className="text-3xl">Account</h1>
        <p>
          Signed in as <strong>{email}</strong>
        </p>
        <form action={action} className="card grid gap-4" key={state?.ok ? "done" : "form"}>
          <h2 className="text-xl">Change password</h2>
          {state?.ok ? (
            <p role="status" className="font-semibold text-[var(--admin-ok)]">
              {state.message}
            </p>
          ) : null}
          {state?.error && state.error !== "signed-out" ? (
            <p role="alert" className="field-error">
              {state.error}
            </p>
          ) : null}
          <PasswordField id="current" label="Current password" autoComplete="current-password" error={errors.current} />
          <PasswordField id="next" label="New password" autoComplete="new-password" error={errors.next} hint="At least 10 characters." />
          <PasswordField id="confirm" label="New password again" autoComplete="new-password" error={errors.confirm} />
          <p className="text-sm text-[var(--admin-muted)]">Changing it signs you out on every other phone and computer.</p>
          <button type="submit" className="btn btn-primary justify-self-start" disabled={pending}>
            {pending ? "Saving…" : "Change password"}
          </button>
        </form>
        <form action={logout}>
          <button type="submit" className="btn">
            Sign out on this device
          </button>
        </form>
      </main>
    </div>
  );
}
