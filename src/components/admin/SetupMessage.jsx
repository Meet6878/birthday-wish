import Link from "next/link";

// Missing environment variables: name them (never their values) instead of crashing.
export default function SetupMessage({ missing }) {
  return (
    <main className="admin-page grid place-items-center px-5 py-10">
      <div className="card grid max-w-lg gap-4">
        <h1 className="text-3xl">Almost ready</h1>
        <p>The admin side needs these environment variables before it can open:</p>
        <ul className="list-disc pl-6 font-mono text-[0.9375rem]">
          {missing.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <p className="text-[var(--admin-muted)]">
          Add them to <code>.env.local</code> (or your host&apos;s settings), restart, then run <code>npm run check:env</code>. The demo at{" "}
          <Link className="underline" href="/w/demo">
            /w/demo
          </Link>{" "}
          works without them.
        </p>
      </div>
    </main>
  );
}
