import type { Metadata, Viewport } from "next";
import { DM_Mono, IBM_Plex_Sans_Thai, Kanit, Newsreader, Noto_Serif_Thai, Oswald } from "next/font/google";
import "./globals.css";
import "./hall.css";

// Latin faces set the look; each has a Thai partner because none of them has Thai glyphs.
const oswald = Oswald({ variable: "--font-oswald", subsets: ["latin"], weight: ["500", "600"], display: "swap" });
const kanit = Kanit({ variable: "--font-kanit", subsets: ["thai"], weight: ["400", "500", "600"], display: "swap" });
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});
const serifThai = Noto_Serif_Thai({ variable: "--font-serif-thai", subsets: ["thai"], weight: ["400", "500"], display: "swap" });
const dmMono = DM_Mono({ variable: "--font-dm-mono", subsets: ["latin"], weight: ["400", "500"], display: "swap" });
const plexThai = IBM_Plex_Sans_Thai({ variable: "--font-plex-thai", subsets: ["thai"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  // Default Firebase Hosting URL for project "faa-preorder" (.firebaserc).
  metadataBase: new URL("https://faa-preorder.web.app"),
  title: "ฟ้าโฮมเมด | สั่งแซนวิชล่วงหน้า",
  description: "แซนวิชโฮมเมด ขนมปังหวาน และเครื่องดื่ม เริ่มต้น 10 บาท เลือกเมนู เลือกวันและเวลารับ แล้วมารับได้เลย",
  openGraph: {
    title: "ฟ้าโฮมเมด — เดินชมเมนูแล้วสั่งล่วงหน้า",
    description: "แซนวิชโฮมเมด ขนมปังหวาน และเครื่องดื่ม เริ่มต้น 10 บาท",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
    locale: "th_TH",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#2C2933" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fonts = [oswald, kanit, newsreader, serifThai, dmMono, plexThai].map((f) => f.variable).join(" ");
  return (
    <html lang="th" className={fonts}>
      <body className="min-h-dvh bg-wall font-serif text-ink antialiased">{children}</body>
    </html>
  );
}
