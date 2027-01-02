import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
});
const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  variable: "--font-bricolage",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  preload: false,
});

export const metadata: Metadata = {
  title: "FlowCrisp — AI-Native SaaS Suite for Social & WhatsApp",
  description:
    "All-in-one AI SaaS platform for multi-platform Social Automation and Official WhatsApp Cloud API (0% markup) — controllable by humans via dashboard or AI agents via MCP & REST API.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FlowCrisp",
  },
};

export const viewport: Viewport = {
  // zinc-850, the phone header. Chrome on Android ignores a theme colour whose
  // lightness is above 94%, so the ivory of the page (97%) left its bars lavender.
  themeColor: "#f3efe6",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${bricolage.variable} ${jetbrains.variable}`}
    >
      <body className="font-sans antialiased selection:bg-indigo-600/15">
        {children}
      </body>
    </html>
  );
}
