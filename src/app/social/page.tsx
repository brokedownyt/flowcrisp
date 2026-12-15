import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { SocialLandingClient } from "@/components/marketing/SocialLandingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FlowCrisp Social — Multi-Platform Publishing, Comments Reader & YouTube Explorer",
  description:
    "Schedule and publish to Instagram, Facebook & YouTube (Web Dashboard), export viewer comments across platforms, explore official YouTube Data API v3 statistics, and automate IG/FB via 10 MCP tools.",
};

export default async function SocialLandingPage() {
  const user = await getCurrentUser();
  return <SocialLandingClient isLoggedIn={Boolean(user)} />;
}
