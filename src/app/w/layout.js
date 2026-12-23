// Every wish page: generic title and link preview (the night-sky card from the
// root folder), never indexed, nothing from the wish itself (docs/PRD.md §7).
// A segment that sets its own openGraph loses the root folder's card, so it is
// named here (the same file, made by scripts/make-og-image.mjs).
const TITLE = "Something is waiting for you";
const DESCRIPTION = "Open it when you are ready.";
const CARD = {
  url: "/opengraph-image.jpg",
  type: "image/jpeg",
  width: 1200,
  height: 630,
  alt: "A night sky full of stars, a clock at 11:59 and the words: Something is waiting for you",
};

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "Midnight to Sunrise", title: TITLE, description: DESCRIPTION, images: [CARD] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [CARD] },
  robots: { index: false, follow: false },
};

export default function WishLayout({ children }) {
  return children;
}
