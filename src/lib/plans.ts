export type AppId = "social" | "whatsapp" | "carousel" | "reels";

export interface AppDefinition {
  id: AppId;
  name: string;
  shortName: string;
  tagline: string;
  status: "live" | "coming_soon";
}

export const APPS: Record<AppId, AppDefinition> = {
  social: {
    id: "social",
    name: "FlowCrisp Social",
    shortName: "Social",
    tagline:
      "Auto-post & schedule Reels, Shorts, Carousels, and Posts to Instagram, Facebook & YouTube via Dashboard, MCP, or /v2 REST API.",
    status: "live",
  },
  whatsapp: {
    id: "whatsapp",
    name: "FlowCrisp WhatsApp",
    shortName: "WhatsApp",
    tagline:
      "Official Meta WhatsApp Cloud API v22.0 + Coexistence with Templates, Auto-Reply Rules, CRM Webhook Forwarding, REST API & MCP.",
    status: "live",
  },
  carousel: {
    id: "carousel",
    name: "AI Carousel & Visual Studio",
    shortName: "Carousel Studio",
    tagline:
      "Turn any prompt or YouTube video into publish-ready Instagram carousels and send them directly to FlowCrisp Social.",
    status: "live",
  },
  reels: {
    id: "reels",
    name: "AI Faceless Reels Generator",
    shortName: "Reels AI",
    tagline:
      "Generate scripts, voiceovers, captions, and vertical videos — then auto-schedule to Reels & YouTube Shorts.",
    status: "coming_soon",
  },
};

export const ALL_APP_IDS: AppId[] = ["social", "whatsapp", "carousel", "reels"];

export type PlanId = "free" | "social_pro" | "all_access" | "agency";
export type PaidPlanId = Exclude<PlanId, "free">;
export type PlanScope = "single_app" | "all_access";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  badge: string;
  scope: PlanScope;
  includedApps: AppId[];
  includesFutureApps: boolean;
  tagline: string;
  priceInr: number;
  priceUsd: number;
  maxAccounts: number; // -1 = unlimited
  maxPostsPerMonth: number;
  dailyResearchLimit: number;
  allowApiAndMcp: boolean;
  features: string[];
  highlighted?: boolean;
}

export const PLAN_ORDER: PlanId[] = [
  "free",
  "social_pro",
  "all_access",
  "agency",
];

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Starter Free",
    badge: "FREE TIER",
    scope: "single_app",
    includedApps: ["social", "carousel"],
    includesFutureApps: false,
    tagline: "Test FlowCrisp Social, Carousel Studio & YouTube SEO",
    priceInr: 0,
    priceUsd: 0,
    maxAccounts: 2,
    maxPostsPerMonth: 15,
    dailyResearchLimit: 5,
    allowApiAndMcp: true,
    features: [
      "FlowCrisp Social (IG, FB, YT) + AI Carousel Studio",
      "Up to 2 Social Accounts & 15 Posts/month",
      "YouTube Keyword & Outlier Research (5 live scans/day + unlimited cached)",
      "Unified MCP Server (16 Tools) & REST API",
    ],
  },
  social_pro: {
    id: "social_pro",
    name: "Social Pro",
    badge: "SINGLE APP",
    scope: "single_app",
    includedApps: ["social"],
    includesFutureApps: false,
    tagline: "FlowCrisp Social + YouTube SEO for daily creators",
    priceInr: 299,
    priceUsd: 9,
    maxAccounts: 10,
    maxPostsPerMonth: 300,
    dailyResearchLimit: 25,
    allowApiAndMcp: true,
    features: [
      "FlowCrisp Social App (Single-App Plan)",
      "Up to 10 Social Accounts & 300 Posts/month",
      "YouTube Keyword & Outlier Research (25 live scans/day + unlimited cached)",
      "Full Blotato-Compatible /v2 REST API",
      "Unified MCP Server for Claude, Cursor & ChatGPT",
    ],
  },
  all_access: {
    id: "all_access",
    name: "FlowCrisp All-Access",
    badge: "ALL APPS BUNDLE",
    scope: "all_access",
    includedApps: ALL_APP_IDS,
    includesFutureApps: true,
    tagline: "One subscription unlocking every current & future FlowCrisp app",
    priceInr: 799,
    priceUsd: 24,
    maxAccounts: 25,
    maxPostsPerMonth: 1500,
    dailyResearchLimit: 60,
    allowApiAndMcp: true,
    highlighted: true,
    features: [
      "All Current & Future Apps (Social + AI Carousel Studio + Upcoming)",
      "Up to 25 Social Accounts & 1,500 Posts/month",
      "YouTube Keyword, Outlier & Channel Audit (60 live scans/day + unlimited cached)",
      "Unified Multi-App MCP Server (16+ Tools) & OpenAPI Actions",
      "Priority Scheduler Queue & Early Access",
    ],
  },
  agency: {
    id: "agency",
    name: "Agency Unlimited",
    badge: "ALL-ACCESS + UNLIMITED",
    scope: "all_access",
    includedApps: ALL_APP_IDS,
    includesFutureApps: true,
    tagline: "For agencies, power automators & multi-project teams",
    priceInr: 1499,
    priceUsd: 49,
    maxAccounts: -1,
    maxPostsPerMonth: 5000,
    dailyResearchLimit: 150,
    allowApiAndMcp: true,
    features: [
      "All Current & Future FlowCrisp AI Apps",
      "Unlimited Social Accounts & 5,000 Posts/month",
      "YouTube Keyword, Outlier & Channel Audit (150 live scans/day + unlimited cached)",
      "Multiple Project API Keys & Priority Queue",
      "Unified Multi-App MCP Server (16+ Tools) & OpenAPI Actions",
    ],
  },
};

export function normalizePlanId(planId: string | null | undefined): PlanId {
  if (planId === "pro" || planId === "social_pro") return "social_pro";
  if (planId === "all_access") return "all_access";
  if (planId === "agency") return "agency";
  return "free";
}

export function isPaidPlanId(planId: string | null | undefined): planId is PaidPlanId {
  return (
    planId === "social_pro" ||
    planId === "all_access" ||
    planId === "agency" ||
    planId === "pro"
  );
}

export function getPlan(planId: string | null | undefined): PlanDefinition {
  return PLANS[normalizePlanId(planId)];
}
