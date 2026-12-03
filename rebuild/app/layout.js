import localFont from "next/font/local";
import "./globals.css";
import Navigation from "./navigation";

const helveticaNeue = localFont({
  src: [
    { path: "../../app/fonts/HelveticaNeueUltraLight.otf", weight: "100", style: "normal" },
    { path: "../../app/fonts/HelveticaNeueUltraLightItalic.otf", weight: "100", style: "italic" },
    { path: "../../app/fonts/HelveticaNeueThin.otf", weight: "200", style: "normal" },
    { path: "../../app/fonts/HelveticaNeueThinItalic.otf", weight: "200", style: "italic" },
    { path: "../../app/fonts/HelveticaNeueLight.otf", weight: "300", style: "normal" },
    { path: "../../app/fonts/HelveticaNeueLightItalic.otf", weight: "300", style: "italic" },
    { path: "../../app/fonts/HelveticaNeueRoman.otf", weight: "400", style: "normal" },
    { path: "../../app/fonts/HelveticaNeueItalic.ttf", weight: "400", style: "italic" },
    { path: "../../app/fonts/HelveticaNeueMedium.otf", weight: "500", style: "normal" },
    { path: "../../app/fonts/HelveticaNeueMediumItalic.otf", weight: "500", style: "italic" },
    { path: "../../app/fonts/HelveticaNeueBold.otf", weight: "700", style: "normal" },
    { path: "../../app/fonts/HelveticaNeueBoldItalic.otf", weight: "700", style: "italic" },
    { path: "../../app/fonts/HelveticaNeueHeavy.otf", weight: "800", style: "normal" },
    { path: "../../app/fonts/HelveticaNeueHeavyItalic.otf", weight: "800", style: "italic" },
    { path: "../../app/fonts/HelveticaNeueBlack.otf", weight: "900", style: "normal" },
    { path: "../../app/fonts/HelveticaNeueBlackItalic.otf", weight: "900", style: "italic" },
  ],
  variable: "--font-helvetica-neue",
  display: "swap",
  preload: false,
});

export const metadata = { title: "Codebanas" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={helveticaNeue.variable}>
        <Navigation />
        {children}
      </body>
    </html>
  );
}
