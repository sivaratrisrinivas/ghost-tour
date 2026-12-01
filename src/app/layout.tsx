import type { Metadata, Viewport } from "next";
import "./globals.css";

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
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // System font (SF Pro on iPhone): no web font to download (design.md §19).
    <html lang="en" className="h-full bg-canvas antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
