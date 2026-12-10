import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import { CarouselLandingClient } from "@/components/marketing/CarouselLandingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Carousel & Visual Studio — FlowCrisp (1080px Slides & 1-Click Publish)",
  description:
    "Turn any prompt or YouTube video into 1080px Instagram carousels with 6 pro themes, sticky split-screen editing, Canvas PNG export, 5 MCP tools, and 1-click publish to FlowCrisp Social.",
};

export default async function CarouselLandingPage() {
  const user = await getCurrentUser();
  return <CarouselLandingClient isLoggedIn={Boolean(user)} />;
}
