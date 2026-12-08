import type { Metadata, Viewport } from "next";
import {
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Fredoka,
  Outfit,
  Bricolage_Grotesque,
} from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["700", "800"],
});

export const metadata: Metadata = {
  title: "UMK Spin — Roda Undian Universitas Muria Kudus",
  description:
    "Aplikasi spinner roda undian acak tanpa database bertema resmi Universitas Muria Kudus (Dignity • Quality • Integrity). Cocok untuk doorprize, acara kampus, dan undian kelas.",
  icons: {
    icon: "/umk/lambang-umk.png",
    apple: "/umk/lambang-umk.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#2657A3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} ${fredoka.variable} ${outfit.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F4F7FC] text-[#0D2246] font-sans selection:bg-[#F9BE2C]/40 selection:text-[#0D2246]">
        {children}
      </body>
    </html>
  );
}
