"use client";
// Unexpected failures on the admin side (the database is down, for example).
// Expected ones (wrong password, invalid field) never get here.

export default function AdminError({ retry }) {
  return (
    <main className="admin-page grid place-items-center px-6 text-center">
      <div className="card grid max-w-md gap-4">
        <h1 className="text-2xl">Something went wrong</h1>
        <p>We couldn&apos;t reach the database or finish that step. Nothing you saved before is lost.</p>
        <button type="button" className="btn btn-primary justify-self-center" onClick={() => retry()}>
          Try again
        </button>
      </div>
    </main>
  );
}
