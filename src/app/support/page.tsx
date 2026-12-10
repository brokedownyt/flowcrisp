import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/session";
import {
  listPublicCommunityRequests,
  listUserSupportRequests,
  type SupportRequestType,
} from "@/lib/support";
import { SupportHubClient } from "@/components/marketing/SupportHubClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Support, Feature Requests & New Tool Demands — FlowCrisp",
  description:
    "Request technical support, suggest new features for FlowCrisp Social, WhatsApp or Carousel Studio, or demand a brand-new AI tool and upvote community ideas.",
};

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const [user, params, community] = await Promise.all([
    getCurrentUser(),
    searchParams,
    listPublicCommunityRequests(40),
  ]);

  const myRequests = user
    ? await listUserSupportRequests(user.id, user.role === "admin", 60)
    : [];

  const rawType = params.type;
  const initialType: SupportRequestType =
    rawType === "feature_request" || rawType === "new_tool" || rawType === "support"
      ? rawType
      : "feature_request";

  return (
    <SupportHubClient
      isLoggedIn={Boolean(user)}
      isAdmin={user?.role === "admin"}
      initialName={user?.name || ""}
      initialEmail={user?.email || ""}
      initialType={initialType}
      initialCommunity={community}
      initialMyRequests={myRequests}
    />
  );
}
