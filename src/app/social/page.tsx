import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { SocialLandingClient } from "@/components/marketing/SocialLandingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FlowCrisp Social — Multi-Platform Publishing, Comments Reader & YouTube Outlier Engine",
  description:
    "Schedule and publish to Instagram, Facebook & YouTube, export viewer comments across platforms, discover YouTube outliers with 8 precision filters, and automate via 11 MCP tools.",
};

export default async function SocialLandingPage() {
  const user = await getCurrentUser();
  return <SocialLandingClient isLoggedIn={Boolean(user)} />;
}
