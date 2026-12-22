import Locked from "@/components/scenes/Locked";
import WishExperience from "@/components/wish/WishExperience";
import { buildPublicWish } from "@/lib/public-wish";

/**
 * Server-side choice between the locked countdown and the story.
 * Call only after `await connection()`, with `now` read at request time.
 * When locked, nothing from the wish but `unlockAt` reaches the HTML.
 */
export default function WishView({ wish, now }) {
  const unlockMs = wish.unlockAt ? Date.parse(wish.unlockAt) : NaN;
  if (Number.isFinite(unlockMs) && now < unlockMs) {
    return <Locked unlockAt={new Date(unlockMs).toISOString()} serverNow={now} />;
  }
  return <WishExperience wish={buildPublicWish(wish, now)} />;
}
