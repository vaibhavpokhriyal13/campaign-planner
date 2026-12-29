import localFont from "next/font/local";
import "./globals.css";

const instrument = localFont({
  src: [
    { path: "./fonts/InstrumentSans-Regular.ttf", weight: "400" },
    { path: "./fonts/InstrumentSans-Bold.ttf", weight: "700" },
  ],
  variable: "--font",
});

export const metadata = {
  title: { default: "Campaign Planner | Connected University", template: "%s | Campaign Planner" },
  description: "Turn an event brief into approved, ready-to-launch campaigns.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={instrument.variable}>
      <body>{children}</body>
    </html>
  );
}
