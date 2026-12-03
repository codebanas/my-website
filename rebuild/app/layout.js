import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "../../app/fonts/Geist-Variable.ttf",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata = { title: "Codebanas" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body>
        {children}
      </body>
    </html>
  );
}
