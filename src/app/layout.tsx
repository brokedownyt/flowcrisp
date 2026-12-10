import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FlowCrisp — AI-Native SaaS Suite for Social, WhatsApp & Visual Studio",
  description:
    "All-in-one AI SaaS platform for multi-platform Social Automation, Official WhatsApp Cloud API (0% markup), and AI Carousel Studio — controllable by humans or AI agents via MCP & REST API.",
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
