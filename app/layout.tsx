import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TuitMe — Find your people. Learn better.",
  description:
    "A calm campus tutor-matching and weekly study hall for students helping students.",
  applicationName: "TuitMe",
  keywords: ["campus tutoring", "study groups", "peer learning", "student matching"],
  authors: [{ name: "TuitMe" }],
  appleWebApp: {
    capable: true,
    title: "TuitMe",
    statusBarStyle: "default"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6B1D2F"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
