// The demo wish: a made-up person with free-licence stock photos (no faces,
// brands or readable signs; sources in public/demo/CREDITS.md). Works with no
// database and no keys. Never put real people, photos or numbers here (public repo).

const photo = (file, width, height, caption, date, focalPoint = { x: 0.5, y: 0.5 }) => ({
  url: `/demo/${file}.jpg`,
  publicId: `demo/${file}`,
  width,
  height,
  caption,
  date,
  focalPoint,
});

// All 15 demo photos in story order (tall, wide, square and one panorama).
export const DEMO_LIBRARY = {
  sparkler: photo("sparkler", 1600, 1066, "Your sparkler, two seconds before it burned your sleeve", "2025-12-31", { x: 0.62, y: 0.45 }),
  latte: photo("latte", 1300, 1300, "The café where they know your order", "2026-01-18", { x: 0.42, y: 0.5 }),
  openBook: photo("open-book", 1600, 800, "The book you made me read. I finished it.", "2026-02-07", { x: 0.5, y: 0.55 }),
  tulips: photo("tulips", 1066, 1600, "First tulips of the season", "2026-03-12", { x: 0.4, y: 0.45 }),
  benchSunset: photo("bench-sunset", 1600, 1060, "Two seats, one long sunset", "2026-04-05", { x: 0.56, y: 0.6 }),
  stringLights: photo("string-lights", 768, 1024, "That lane with the lights, walking home slow", "2026-04-27", { x: 0.5, y: 0.45 }),
  emptyBeach: photo("empty-beach", 1600, 1200, "The beach, before everyone else woke up", "2026-05-16", { x: 0.4, y: 0.5 }),
  warmHands: photo("warm-hands", 1600, 1600, "Monsoon, sweaters, too much coffee", "2026-07-09"),
  postcards: photo("postcards", 1600, 1068, "Every postcard you kept", "2026-07-30", { x: 0.5, y: 0.4 }),
  goldenField: photo("golden-field", 1067, 1600, "Running ahead, as always", "2026-08-15", { x: 0.45, y: 0.4 }),
  orangeTulips: photo("orange-tulips", 1392, 1392, "Orange, because you said so", "2026-09-02", { x: 0.5, y: 0.7 }),
  sundayTea: photo("sunday-tea", 1600, 1066, "Sunday, tea, no plans", "2026-09-21", { x: 0.6, y: 0.45 }),
  lifeguardTower: photo("lifeguard-tower", 1600, 900, "Our evening at the sea", "2026-10-11", { x: 0.35, y: 0.55 }),
  dandelion: photo("dandelion", 1113, 1391, "You made a wish on this one too", "2026-11-03", { x: 0.5, y: 0.4 }),
  fireworks: photo("fireworks", 1280, 1280, "Diwali from the rooftop", "2026-11-08", { x: 0.5, y: 0.35 }),
};

// The default demo shows eight of them.
export const DEMO_PHOTOS = [
  DEMO_LIBRARY.sparkler,
  DEMO_LIBRARY.latte,
  DEMO_LIBRARY.tulips,
  DEMO_LIBRARY.benchSunset,
  DEMO_LIBRARY.stringLights,
  DEMO_LIBRARY.goldenField,
  DEMO_LIBRARY.sundayTea,
  DEMO_LIBRARY.fireworks,
];

export const DEMO_WISH = {
  slug: "demo",
  status: "published",
  name: "Ananya",
  nickname: "Anu",
  relationship: "crush",
  birthDate: "2002-12-23",
  ageMode: "birthDate",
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
  replyWhatsApp: "+00 00000 00000", // obviously fake: shows the reply button, reaches no one
  unlockAt: null,
  unlockTimeZone: "Asia/Kolkata",
  theme: "marigold",
  scenes: { photos: true, lanterns: true, letter: true, candle: true },
};
