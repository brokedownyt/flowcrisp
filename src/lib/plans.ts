export type AppId = "social" | "whatsapp" | "carousel";

export interface AppDefinition {
  id: AppId;
  name: string;
  shortName: string;
  tagline: string;
  status: "live";
  standalonePlanId: PaidPlanId;
  priceInr: number;
  priceUsd: number;
  competitorLabel: string;
  competitorPriceInr: number;
  competitorPriceUsd: number;
  highlights: string[];
}

export type PlanId =
  | "free"
  | "social_pro"
  | "whatsapp_pro"
  | "carousel_pro"
  | "bundle_social_whatsapp"
  | "bundle_social_carousel"
  | "bundle_whatsapp_carousel"
  | "all_access"
  | "agency";

export type PaidPlanId = Exclude<PlanId, "free">;
export type PlanScope = "sandbox" | "single_app" | "custom_bundle" | "all_access";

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
  maxWaNumbers: number; // 0 = not included, -1 = unlimited
  maxWaContacts: number; // 0 = not included, -1 = unlimited
  maxCarouselsPerMonth: number; // -1 = unlimited
  allowApiAndMcp: boolean;
  features: string[];
  highlighted?: boolean;
}

export const ALL_APP_IDS: AppId[] = ["social", "whatsapp", "carousel"];

export const APPS: Record<AppId, AppDefinition> = {
  social: {
    id: "social",
    name: "FlowCrisp Social",
    shortName: "Social",
    tagline:
      "Auto-post & schedule Reels, Shorts, Carousels, and Posts to Instagram, Facebook & YouTube + YouTube SEO & Outlier Research.",
    status: "live",
    standalonePlanId: "social_pro",
    priceInr: 399,
    priceUsd: 12,
    competitorLabel: "Buffer + VidIQ",
    competitorPriceInr: 3500,
    competitorPriceUsd: 49,
    highlights: [
      "10 Social Accounts (IG, FB, YT) & 300 Posts/month",
      "YouTube Keyword, SEO & Outlier Research (25 live scans/day)",
      "Unified Comments Reader + 7 IG/FB Social MCP Tools",
    ],
  },
  whatsapp: {
    id: "whatsapp",
    name: "FlowCrisp WhatsApp",
    shortName: "WhatsApp",
    tagline:
      "Official Meta WhatsApp Cloud API v22.0 + Coexistence (0% Meta Markup) with 2-Way Team Chat, Bulk Broadcasts, CSV CRM & Auto-Replies.",
    status: "live",
    standalonePlanId: "whatsapp_pro",
    priceInr: 599,
    priceUsd: 15,
    competitorLabel: "WATI / AiSensy",
    competitorPriceInr: 2499,
    competitorPriceUsd: 49,
    highlights: [
      "0% Markup on Meta Rates + WhatsApp Business App Coexistence",
      "2-Way Team Chat Inbox + Bulk Broadcast Campaigns & CSV CRM",
      "Auto-Reply Rules, STOP Opt-Out Guard, Sheets Forwarder & 11 MCP Tools",
    ],
  },
  carousel: {
    id: "carousel",
    name: "AI Carousel & Visual Studio",
    shortName: "Carousel Studio",
    tagline:
      "Turn any prompt or YouTube video into publish-ready 1080px Instagram & LinkedIn carousels with custom Brand Kits.",
    status: "live",
    standalonePlanId: "carousel_pro",
    priceInr: 249,
    priceUsd: 7,
    competitorLabel: "Canva Pro + aiCarousels",
    competitorPriceInr: 1200,
    competitorPriceUsd: 15,
    highlights: [
      "Unlimited 1080px PNG Carousels (4:5 & 1:1) & 6 Pro Themes",
      "Custom Brand Kit (Avatar, Handle, Colors) & YouTube-to-Carousel",
      "1-Click Export to Social + 5 Carousel MCP Tools",
    ],
  },
};

export const ALL_PLAN_IDS: PlanId[] = [
  "free",
  "social_pro",
  "whatsapp_pro",
  "carousel_pro",
  "bundle_social_whatsapp",
  "bundle_social_carousel",
  "bundle_whatsapp_carousel",
  "all_access",
  "agency",
];

// Primary plan cards shown alongside the interactive Custom Bundle Builder
export const PLAN_ORDER: PlanId[] = [
  "free",
  "social_pro",
  "whatsapp_pro",
  "all_access",
  "agency",
];

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Starter Sandbox",
    badge: "FREE TRIAL TIER",
    scope: "sandbox",
    includedApps: ["social", "carousel"],
    includesFutureApps: false,
    tagline: "Test the dashboard & MCP workflow before upgrading",
    priceInr: 0,
    priceUsd: 0,
    maxAccounts: 1,
    maxPostsPerMonth: 5,
    dailyResearchLimit: 3,
    maxWaNumbers: 0,
    maxWaContacts: 0,
    maxCarouselsPerMonth: 2,
    allowApiAndMcp: true,
    features: [
      "1 Social Account & 5 Posts/month",
      "2 AI Carousel Exports/month (1080px PNG)",
      "YouTube Keyword & Outlier Research (3 live scans/day)",
      "WhatsApp Cloud API requires WhatsApp Pro or Bundle",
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
    priceInr: 399,
    priceUsd: 12,
    maxAccounts: 10,
    maxPostsPerMonth: 300,
    dailyResearchLimit: 25,
    maxWaNumbers: 0,
    maxWaContacts: 0,
    maxCarouselsPerMonth: 2,
    allowApiAndMcp: true,
    features: [
      "FlowCrisp Social App (IG, FB, YouTube)",
      "Up to 10 Social Accounts & 300 Posts/month",
      "YouTube Keyword, SEO & Outlier Research (25 live scans/day)",
      "Unified Comments Reader + /v2 REST API & 11 Social MCP Tools",
    ],
  },
  whatsapp_pro: {
    id: "whatsapp_pro",
    name: "WhatsApp Pro",
    badge: "SINGLE APP • 0% MARKUP",
    scope: "single_app",
    includedApps: ["whatsapp"],
    includesFutureApps: false,
    tagline: "Official Meta Cloud API v22.0 + Coexistence at 0% markup",
    priceInr: 599,
    priceUsd: 15,
    maxAccounts: 1,
    maxPostsPerMonth: 5,
    dailyResearchLimit: 3,
    maxWaNumbers: 1,
    maxWaContacts: 5000,
    maxCarouselsPerMonth: 2,
    allowApiAndMcp: true,
    features: [
      "Official WhatsApp Cloud API v22.0 + Coexistence (0% Meta Markup)",
      "1 WhatsApp Business Number & 5,000 CSV CRM Contacts",
      "2-Way Team Chat Inbox + Bulk Broadcast Campaigns",
      "Auto-Reply Rules, STOP Opt-Out Guard, Sheets CRM & 9 MCP Tools",
    ],
  },
  carousel_pro: {
    id: "carousel_pro",
    name: "Carousel Pro",
    badge: "SINGLE APP",
    scope: "single_app",
    includedApps: ["carousel"],
    includesFutureApps: false,
    tagline: "Unlimited 1080px AI Carousels & Custom Brand Kits",
    priceInr: 249,
    priceUsd: 7,
    maxAccounts: 1,
    maxPostsPerMonth: 5,
    dailyResearchLimit: 3,
    maxWaNumbers: 0,
    maxWaContacts: 0,
    maxCarouselsPerMonth: -1,
    allowApiAndMcp: true,
    features: [
      "Unlimited 1080px PNG Carousels (4:5 & 1:1)",
      "All 6 Pro Themes + Custom Brand Kit & Avatar",
      "Prompt & YouTube-to-Carousel Generator",
      "1-Click Export + 5 Carousel MCP Tools",
    ],
  },
  bundle_social_whatsapp: {
    id: "bundle_social_whatsapp",
    name: "Social + WhatsApp Bundle",
    badge: "CUSTOM BUNDLE • 15% OFF",
    scope: "custom_bundle",
    includedApps: ["social", "whatsapp"],
    includesFutureApps: false,
    tagline: "Social automation + Official WhatsApp Cloud API (0% markup)",
    priceInr: 849,
    priceUsd: 23,
    maxAccounts: 15,
    maxPostsPerMonth: 500,
    dailyResearchLimit: 35,
    maxWaNumbers: 1,
    maxWaContacts: 10000,
    maxCarouselsPerMonth: 2,
    allowApiAndMcp: true,
    features: [
      "FlowCrisp Social (15 Accounts, 500 Posts/mo, 35 YT scans/day)",
      "FlowCrisp WhatsApp (1 Number, 10,000 CRM Contacts, 0% Markup)",
      "2-Way Team Chat, Bulk Broadcasts & Google Sheets Forwarder",
      "Unified REST API & 20+ Social + WhatsApp MCP Tools",
    ],
  },
  bundle_social_carousel: {
    id: "bundle_social_carousel",
    name: "Social + Carousel Bundle",
    badge: "CUSTOM BUNDLE • 15% OFF",
    scope: "custom_bundle",
    includedApps: ["social", "carousel"],
    includesFutureApps: false,
    tagline: "Full creator stack: AI Carousels + Multi-platform auto-posting",
    priceInr: 549,
    priceUsd: 16,
    maxAccounts: 15,
    maxPostsPerMonth: 500,
    dailyResearchLimit: 35,
    maxWaNumbers: 0,
    maxWaContacts: 0,
    maxCarouselsPerMonth: -1,
    allowApiAndMcp: true,
    features: [
      "FlowCrisp Social (15 Accounts, 500 Posts/mo, 35 YT scans/day)",
      "AI Carousel Studio (Unlimited 1080px Carousels & Brand Kits)",
      "1-Click Carousel-to-Instagram Publishing",
      "Unified Comments Reader + 16 Social & Carousel MCP Tools",
    ],
  },
  bundle_whatsapp_carousel: {
    id: "bundle_whatsapp_carousel",
    name: "WhatsApp + Carousel Bundle",
    badge: "CUSTOM BUNDLE • 15% OFF",
    scope: "custom_bundle",
    includedApps: ["whatsapp", "carousel"],
    includesFutureApps: false,
    tagline: "Official WhatsApp Cloud API + Unlimited AI Carousel Studio",
    priceInr: 719,
    priceUsd: 19,
    maxAccounts: 1,
    maxPostsPerMonth: 5,
    dailyResearchLimit: 3,
    maxWaNumbers: 1,
    maxWaContacts: 10000,
    maxCarouselsPerMonth: -1,
    allowApiAndMcp: true,
    features: [
      "FlowCrisp WhatsApp (1 Number, 10,000 CRM Contacts, 0% Markup)",
      "AI Carousel Studio (Unlimited 1080px Carousels & Brand Kits)",
      "2-Way Team Chat, Bulk Broadcasts & Auto-Replies",
      "Unified REST API & 14 WhatsApp + Carousel MCP Tools",
    ],
  },
  all_access: {
    id: "all_access",
    name: "FlowCrisp All-Access",
    badge: "ALL 3 APPS • SAVE 28%",
    scope: "all_access",
    includedApps: ALL_APP_IDS,
    includesFutureApps: true,
    tagline: "Every live FlowCrisp app under one profitable bundle",
    priceInr: 899,
    priceUsd: 25,
    maxAccounts: 25,
    maxPostsPerMonth: 1500,
    dailyResearchLimit: 60,
    maxWaNumbers: 2,
    maxWaContacts: 25000,
    maxCarouselsPerMonth: -1,
    allowApiAndMcp: true,
    highlighted: true,
    features: [
      "All 3 Live Apps (Social + WhatsApp Cloud API + AI Carousel Studio)",
      "25 Social Accounts, 1,500 Posts/mo & 60 YT live scans/day",
      "2 WhatsApp Numbers, 25,000 CRM Contacts & 0% Meta Markup",
      "Unlimited 1080px Carousels + All 28 Unified MCP Tools",
    ],
  },
  agency: {
    id: "agency",
    name: "Agency Unlimited",
    badge: "ALL-ACCESS + AGENCY SCALE",
    scope: "all_access",
    includedApps: ALL_APP_IDS,
    includesFutureApps: true,
    tagline: "Built for agencies, D2C brands & multi-client automation teams",
    priceInr: 1999,
    priceUsd: 59,
    maxAccounts: -1,
    maxPostsPerMonth: 5000,
    dailyResearchLimit: 150,
    maxWaNumbers: 5,
    maxWaContacts: -1,
    maxCarouselsPerMonth: -1,
    allowApiAndMcp: true,
    features: [
      "All 3 Live FlowCrisp Apps with Agency Scale Limits",
      "Unlimited Social Accounts & 5,000 Posts/month",
      "5 WhatsApp Numbers, Unlimited CRM Contacts & Broadcasts (0% Markup)",
      "150 YT live scans/day, Multi-Project API Keys & All 28 MCP Tools",
    ],
  },
};

export function normalizePlanId(planId: string | null | undefined): PlanId {
  if (!planId) return "free";
  if (planId === "pro" || planId === "social_pro") return "social_pro";
  if (ALL_PLAN_IDS.includes(planId as PlanId)) return planId as PlanId;
  return "free";
}

export function isPaidPlanId(planId: string | null | undefined): planId is PaidPlanId {
  const normalized = normalizePlanId(planId);
  return normalized !== "free";
}

export function getPlan(planId: string | null | undefined): PlanDefinition {
  return PLANS[normalizePlanId(planId)];
}

export interface CustomBundleCalculation {
  selectedApps: AppId[];
  planId: PaidPlanId;
  plan: PlanDefinition;
  originalInr: number;
  originalUsd: number;
  finalInr: number;
  finalUsd: number;
  savingsInr: number;
  savingsUsd: number;
  discountPercent: number;
  competitorInr: number;
  competitorUsd: number;
}

export function normalizeAppSelection(apps: string[] | null | undefined): AppId[] {
  if (!Array.isArray(apps)) return [];
  const valid = new Set<AppId>();
  for (const a of apps) {
    const clean = String(a || "").trim().toLowerCase() as AppId;
    if (ALL_APP_IDS.includes(clean)) valid.add(clean);
  }
  return ALL_APP_IDS.filter((id) => valid.has(id));
}

export function resolveCustomBundlePlan(
  rawApps: string[] | null | undefined
): CustomBundleCalculation | null {
  const selectedApps = normalizeAppSelection(rawApps);
  if (selectedApps.length === 0) return null;

  let planId: PaidPlanId;
  if (selectedApps.length === 3) {
    planId = "all_access";
  } else if (selectedApps.length === 1) {
    planId = APPS[selectedApps[0]].standalonePlanId;
  } else {
    const key = selectedApps.join("_");
    if (key === "social_whatsapp") planId = "bundle_social_whatsapp";
    else if (key === "social_carousel") planId = "bundle_social_carousel";
    else planId = "bundle_whatsapp_carousel";
  }

  const plan = PLANS[planId];
  const originalInr = selectedApps.reduce((sum, id) => sum + APPS[id].priceInr, 0);
  const originalUsd = selectedApps.reduce((sum, id) => sum + APPS[id].priceUsd, 0);
  const competitorInr = selectedApps.reduce(
    (sum, id) => sum + APPS[id].competitorPriceInr,
    0
  );
  const competitorUsd = selectedApps.reduce(
    (sum, id) => sum + APPS[id].competitorPriceUsd,
    0
  );
  const savingsInr = Math.max(0, originalInr - plan.priceInr);
  const savingsUsd = Math.max(0, originalUsd - plan.priceUsd);
  const discountPercent =
    originalInr > 0 ? Math.round((savingsInr / originalInr) * 100) : 0;

  return {
    selectedApps,
    planId,
    plan,
    originalInr,
    originalUsd,
    finalInr: plan.priceInr,
    finalUsd: plan.priceUsd,
    savingsInr,
    savingsUsd,
    discountPercent,
    competitorInr,
    competitorUsd,
  };
}
