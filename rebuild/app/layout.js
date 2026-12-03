import "./globals.css";
import Navigation from "./navigation";

export const metadata = { title: "Codebanas" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Navigation />
        {children}
      </body>
    </html>
  );
}
