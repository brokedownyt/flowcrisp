export type PlanId = "free" | "pro" | "agency";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  priceInr: number;
  priceUsd: number;
  maxAccounts: number; // -1 = unlimited
  maxPostsPerMonth: number;
  allowApiAndMcp: boolean;
  features: string[];
  highlighted?: boolean;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Starter Free",
    tagline: "Test the platform & automate your first accounts",
    priceInr: 0,
    priceUsd: 0,
    maxAccounts: 2,
    maxPostsPerMonth: 15,
    allowApiAndMcp: true, // Allow testing MCP/API even on free tier (within 15 posts/mo)
    features: [
      "Up to 2 Social Accounts (IG, FB, YT)",
      "15 Scheduled / Published Posts per month",
      "REST API & MCP Server (AI Agent control)",
      "Basic Media Uploads",
    ],
  },
  pro: {
    id: "pro",
    name: "Creator Pro",
    tagline: "For creators & indie hackers automating daily content",
    priceInr: 299,
    priceUsd: 9,
    maxAccounts: 10,
    maxPostsPerMonth: 300,
    allowApiAndMcp: true,
    highlighted: true,
    features: [
      "Up to 10 Social Accounts (IG, FB, YT)",
      "300 Posts / Reels / Shorts per month",
      "Full Blotato-Compatible /v2 REST API",
      "MCP Server for Claude, Cursor & ChatGPT",
      "Multiple Project API Keys",
    ],
  },
  agency: {
    id: "agency",
    name: "Agency Unlimited",
    tagline: "For agencies, power automators & multi-project teams",
    priceInr: 999,
    priceUsd: 29,
    maxAccounts: -1,
    maxPostsPerMonth: 3000,
    allowApiAndMcp: true,
    features: [
      "Unlimited Social Accounts",
      "3,000 Posts / Reels / Shorts per month",
      "Priority Scheduler Queue",
      "Full REST API + MCP + OpenAPI Actions",
      "Access to all upcoming Bonzer AI apps",
    ],
  },
};

export function getPlan(planId: string | null | undefined): PlanDefinition {
  if (planId === "pro") return PLANS.pro;
  if (planId === "agency") return PLANS.agency;
  return PLANS.free;
}
