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
    statusBarStyle: "default",
    title: "FlowCrisp",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light-saas">
      <body
        className={`${inter.className} bg-slate-50 text-slate-900 antialiased selection:bg-indigo-600/15 selection:text-indigo-900`}
      >
        {children}
      </body>
    </html>
  );
}
