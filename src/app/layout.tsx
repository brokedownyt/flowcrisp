import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FlowCrisp (flowcrisp.com) — AI-Native SaaS Platform, Social Automation & MCP Hub",
  description:
    "Automate Instagram, Facebook & YouTube from our dashboard or directly from Claude, ChatGPT, Cursor, and AI agents via MCP & Blotato-compatible /v2 REST API.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FlowCrisp",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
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
