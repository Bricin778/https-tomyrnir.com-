import type { Metadata } from "next";
import "./globals.css";
import "./additions.css";
import "./royal-background.css";
import "./landing.css";
import "./map-finale.css";
import "./team-roster.css";
import "./site-sections.css";
import "./logo-brand.css";
import "./winter.css";
import "./registration.css";
import "./schedule.css";

export const metadata: Metadata = {
  title: "ТОМУРНИР · Пик и бан карт",
  description: "Выберите карты и стартовые стороны для вашего матча CS2.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="antialiased">{children}</body>
    </html>
  );
}





