import type { Metadata } from "next";
import "./globals.css";
import "./forms.css";
import "./policies.css";
import "./pages.css";
import "./signs.css";
export const metadata: Metadata = {
  title: { default: "DriveSeal | Driveway Sealing in Tri-Cities, WA", template: "%s | DriveSeal" },
  description:
    "Asphalt sealcoating and concrete sealing in Pasco, Kennewick and Richland, Washington. Get an estimate using dimensions or photos.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/oswald.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/open.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
