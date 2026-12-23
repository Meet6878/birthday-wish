import { Rozha_One, Mukta, Kalam } from "next/font/google";
import Script from "next/script";
import { publicSiteUrl } from "@/lib/site-url";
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
// Kalam (handwriting) is not needed for the first paint: no preload.
const kalam = Kalam({
  weight: "400",
  subsets: ["latin", "devanagari"],
  variable: "--font-kalam",
  display: "swap",
  preload: false,
});

// Link previews use the generic night-sky card (opengraph-image.jpg in this
// folder); its address is absolute and https on Vercel through metadataBase.
export const metadata = {
  metadataBase: new URL(publicSiteUrl() || "http://localhost:3000"),
  title: "Midnight to Sunrise",
  description: "A birthday that begins at midnight and ends at sunrise.",
  openGraph: {
    type: "website",
    siteName: "Midnight to Sunrise",
    title: "Midnight to Sunrise",
    description: "A birthday that begins at midnight and ends at sunrise.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport = {
  themeColor: "#0c1226",
  viewportFit: "cover",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${rozha.variable} ${mukta.variable} ${kalam.variable} antialiased`}>
      <body>
        {children}
        {/* A reload always starts a wish at the gate. Safari resets this flag on
            reload and restores the old position before React runs, so it is set
            here, before the page has loaded. Wish pages only. */}
        <Script id="wish-scroll-restoration" strategy="beforeInteractive">
          {`if(location.pathname.indexOf("/w/")===0&&"scrollRestoration"in history)history.scrollRestoration="manual"`}
        </Script>
      </body>
    </html>
  );
}
