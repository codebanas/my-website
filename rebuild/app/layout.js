import localFont from "next/font/local";
import ThemeFavicon from "./theme-favicon";
import "./globals.css";

const geistSans = localFont({
  src: "../../app/fonts/Geist-Variable.ttf",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata = { title: "Codebanas" };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "dark light", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#FAFAFA" }, { media: "(prefers-color-scheme: dark)", color: "#080808" }] };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body>
        <ThemeFavicon />
        {children}
      </body>
    </html>
  );
}
