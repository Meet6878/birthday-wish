// The static shell of every admin page while the session and data stream in.
export default function AdminLoading() {
  return (
    <main className="admin-page grid place-items-center" aria-busy="true">
      <p className="text-[var(--admin-muted)]">Loading…</p>
    </main>
  );
}
