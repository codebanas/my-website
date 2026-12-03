import type { Metadata } from "next";
import localFont from "next/font/local";
import { initialScrollScript } from "@/lib/initial-scroll";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/Geist-Variable.ttf",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Codebanas",
  description: "Codebanas",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geistSans.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialScrollScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
