import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ghost Tour: NYC building records as a viewing script",
  description:
    "Before you view a NYC rental, get a 10-minute walkthrough: where to look and what to ask, each line linked to the city record behind it.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Safe areas (env(safe-area-inset-*)) only report real values with viewport-fit=cover.
  viewportFit: "cover",
  // Android keyboard shrinks the layout, so the sticky bar stays above it. Zoom is never disabled.
  interactiveWidget: "resizes-content",
  // Dark-only app, so one theme colour (matches the page top).
  themeColor: "#0b1020",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
