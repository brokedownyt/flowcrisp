import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { WhatsAppLandingClient } from "@/components/marketing/WhatsAppLandingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FlowCrisp WhatsApp — Official Meta Cloud API v22.0 + Coexistence (0% Markup)",
  description:
    "Run Official Meta WhatsApp Cloud API with 0% per-message markup, Coexistence Mode, 1-click Embedded Signup, 24h auto-replies, STOP opt-out guard, CRM webhook forwarder & MCP.",
};

export default async function WhatsAppLandingPage() {
  const user = await getCurrentUser();
  return <WhatsAppLandingClient isLoggedIn={Boolean(user)} />;
}
