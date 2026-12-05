import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Noto_Naskh_Arabic } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-plex-arabic",
});

const naskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-naskh",
});

export const metadata: Metadata = {
  title: {
    default: "Lecture Translator | مترجم المحاضرات",
    template: "%s | Lecture Translator",
  },
  description:
    "Turn English lecture slides, notes, PDFs and photos into a simple English explanation, an Arabic explanation, a full Arabic translation and key terms.",
  applicationName: "Lecture Translator",
  openGraph: {
    title: "Lecture Translator | مترجم المحاضرات",
    description:
      "Understand English lecture material faster: simple English, Arabic explanation, Arabic translation and key terms.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f4ee",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${plexArabic.variable} ${naskh.variable}`} suppressHydrationWarning>
      <body className="antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
