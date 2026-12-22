// The demo wish: a made-up person, SVG placeholder art. Works with no database
// and no keys. Never put real people, photos or numbers here (public repo).

const photo = (file, width, height, caption, date, focalPoint = { x: 0.5, y: 0.5 }) => ({
  url: `/demo/${file}.svg`,
  publicId: `demo/${file}`,
  width,
  height,
  caption,
  date,
  focalPoint,
});

export const DEMO_PHOTOS = [
  photo("sea-dusk", 1200, 800, "The evening we missed the last ferry", "2025-11-14"),
  photo("hill-road", 800, 1200, "That road with forty bends", "2025-08-02"),
  photo("chai", 1000, 1000, "Cutting chai, extra ginger", "2025-07-19"),
  photo("rooftop", 1600, 900, "Rooftop, power cut, whole city glowing", "2025-10-24"),
  photo("kite", 900, 1200, "Your kite. Still up there somewhere.", "2026-01-14"),
  photo("first-rain", 1200, 900, "First rain of the year", "2025-06-11"),
  photo("bicycle", 1000, 1000, "The cycle you refused to return", "2026-03-08"),
  photo("tent", 800, 1100, "Counting satellites, not stars", "2026-04-26"),
];

export const DEMO_WISH = {
  slug: "demo",
  status: "published",
  name: "Ananya",
  nickname: "Anu",
  relationship: "crush",
  birthDate: "2002-12-23",
  showAge: true,
  senderName: "Kabir",
  revealSender: "end",
  gateLine: "Some nights are worth staying up for.",
  photos: DEMO_PHOTOS,
  reasons: [
    "You laugh at your own jokes before the punchline. It works every single time.",
    "You know the name of every street dog between the station and your gate.",
    "You make terrible playlists sound like great decisions.",
    "You always save the last bite for whoever is sitting next to you.",
    "You have never once let a good sunset go unphotographed.",
  ],
  letter: [
    "I wasn't sure how to say this, so I built you a night instead.",
    "",
    "There is a small list in my head of things I've noticed: the way you hum when you're concentrating, how you always know which auto driver will say yes, and how \"one minute\" means twenty.",
    "",
    "None of it is big. All of it made this year better.",
    "",
    "So tonight, at midnight, I wanted you to have something that was only yours. No speech, no pressure. Just a sky, a few lights and a lot of good wishes.",
    "",
    "I hope this year is kind to you.",
  ].join("\n"),
  finalMessage: "Here's to a year as bright as this morning.",
  music: { kind: "builtin" },
  replyWhatsApp: "",
  unlockAt: null,
  unlockTimeZone: "Asia/Kolkata",
  theme: "marigold",
  scenes: { photos: true, lanterns: true, letter: true, candle: true },
};
