import Link from "next/link";
import NightBackdrop from "@/components/wish/NightBackdrop";

// The front door: what this is, the demo, and the way in for the admin.
export default function Home() {
  return (
    <main className="night-page">
      <NightBackdrop />
      <h1 className="font-display text-display">Midnight to Sunrise</h1>
      <p className="night-lede text-body">
        A birthday that begins at midnight. She scrolls, the night moves on, and her wish brings the sunrise.
      </p>
      <div className="night-path" aria-hidden="true">
        <span>11:59 PM</span>
        <span className="night-path-line" />
        <span>6:40 AM</span>
      </div>
      <div className="night-actions">
        <Link href="/w/demo" className="night-button night-button-solid text-body">
          See the demo
        </Link>
        <Link href="/admin" className="night-link text-sm">
          Make a wish (sign in)
        </Link>
      </div>
    </main>
  );
}
