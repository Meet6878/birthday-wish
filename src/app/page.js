import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 px-6 text-center">
      <p className="text-sm tracking-[0.3em] text-text-light/70 uppercase">11:59 PM</p>
      <h1 className="font-display text-display text-text-light">Midnight to Sunrise</h1>
      <p className="max-w-md text-body text-text-light/85">
        A birthday that begins at midnight. She scrolls, the night moves on, and her wish brings the
        sunrise.
      </p>
      <Link
        href="/w/demo"
        className="inline-flex min-h-11 items-center rounded-full border-2 border-text-light px-6 text-body font-semibold text-text-light transition-colors hover:bg-text-light hover:text-sky-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-glow"
      >
        See the demo
      </Link>
      <Link href="/admin" className="inline-flex min-h-11 items-center text-sm text-text-light/70 underline underline-offset-4 hover:text-text-light">
        Make a wish (sign in)
      </Link>
    </main>
  );
}
