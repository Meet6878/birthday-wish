import { Rozha_One, Mukta, Kalam } from "next/font/google";
import "./globals.css";

// Latin + Devanagari so English and Hindi names both render well (docs/DESIGN.md §2).
const rozha = Rozha_One({
  weight: "400",
  subsets: ["latin", "devanagari"],
  variable: "--font-rozha",
  display: "swap",
});
const mukta = Mukta({
  weight: ["400", "500", "600"],
  subsets: ["latin", "devanagari"],
  variable: "--font-mukta",
  display: "swap",
});
// Only the letter and captions use Kalam, far below the first screen: no preload.
const kalam = Kalam({
  weight: "400",
  subsets: ["latin", "devanagari"],
  variable: "--font-kalam",
  display: "swap",
  preload: false,
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "Midnight to Sunrise",
  description: "A birthday that begins at midnight and ends at sunrise.",
};

export const viewport = {
  themeColor: "#0c1226",
  viewportFit: "cover",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${rozha.variable} ${mukta.variable} ${kalam.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
