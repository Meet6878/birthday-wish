// Where the sender's name appears (docs/PRD.md, revealSender). Pure.
// start: "from {sender}" at the gate, and the letter is signed.
// end:   the letter stays unsigned; the name first appears in the garden.
// never: nowhere (buildPublicWish leaves the name out of the page entirely).

const PLACES = {
  start: ["gate", "letter"],
  end: ["garden"],
};

/** True when the sender's name belongs in `place`: "gate", "letter" or "garden". */
export function senderShownIn(wish, place) {
  return Boolean(wish.sender && PLACES[wish.sender.at]?.includes(place));
}
