// All default text, per relationship (docs/PRD.md §4). English only for now.
// `crush` stays light and warm with no pressure: never "love", "mine" or
// "forever" (a unit test enforces this). Tokens like {name} are filled by fillCopy().

export const RELATIONSHIPS = ["crush", "girlfriend", "friend"];

export const COPY = {
  crush: {
    gateLine: "Some nights are worth staying up for.",
    happyBirthday: "Happy birthday",
    candlePrompt: "Make a wish, {name}.",
    flowersWithAge: "{age} flowers, one for every year",
    flowersNoAge: "A whole field, just for today",
    finalMessage: "Hope this year is as bright as this morning.",
    letterGreeting: "Dear {name},",
    replyText: "I just watched the sunrise you made for me. Thank you!",
  },
  girlfriend: {
    gateLine: "Stay up with me. It's almost your day.",
    happyBirthday: "Happy birthday",
    candlePrompt: "Close your eyes, {name}. Make a wish.",
    flowersWithAge: "{age} flowers for {age} years of you",
    flowersNoAge: "A field of flowers, all for you",
    finalMessage: "Every sunrise this year, I'm on your side.",
    letterGreeting: "My dearest {name},",
    replyText: "I just watched our sunrise. Come here.",
  },
  friend: {
    gateLine: "Wake up. This is important. (It's you.)",
    happyBirthday: "Happy birthday",
    candlePrompt: "Make a wish, {name}. Make it a big one.",
    flowersWithAge: "{age} flowers. Yes, we counted.",
    flowersNoAge: "A field of flowers. Don't ask how.",
    finalMessage: "Another year of being the best. Try to stay humble.",
    letterGreeting: "Hey {name},",
    replyText: "Okay, that was actually amazing. Thank you!",
  },
};

export const SHARED_COPY = {
  gateHint: "Tap anywhere",
  scrollHint: "Scroll slowly",
  candleHint: "Tap the flame, or blow",
  candleHintTap: "Tap or hold the flame",
  blowOut: "Blow out the candle",
  blowWithMic: "Blow with mic",
  micAsking: "Asking for the mic…",
  micListening: "Listening… blow now",
  micBlocked: "No mic here. Tap the flame instead.",
  seeSunrise: "See the sunrise",
  watchAgain: "Watch again",
  reply: "Reply on WhatsApp",
  senderFrom: "from {sender}",
  senderSign: "— {sender}",
  lockedTitle: "Something is waiting for you",
  lockedSub: "It opens in",
  lockedNow: "It's time",
};

export function fillCopy(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, key) => (vars[key] ?? "").toString());
}
