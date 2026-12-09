import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "PostFlow Hub — Self-Hosted Social Auto-Poster & Blotato-Compatible API",
  description:
    "Self-hosted Instagram, Facebook & YouTube auto-posting, scheduling dashboard, and drop-in Blotato-compatible /v2 REST API for all your projects.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.className} bg-zinc-950 text-zinc-100 antialiased selection:bg-indigo-500/30`}
      >
        {children}
      </body>
    </html>
  );
}
