export type AppId = "social" | "whatsapp";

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
  | "all_access"
  | "agency";

export type PaidPlanId = Exclude<PlanId, "free">;
export type PlanScope = "sandbox" | "single_app" | "all_access";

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
  allowApiAndMcp: boolean;
  features: string[];
  highlighted?: boolean;
}

export const ALL_APP_IDS: AppId[] = ["social", "whatsapp"];

export const APPS: Record<AppId, AppDefinition> = {
  social: {
    id: "social",
    name: "FlowCrisp Social",
    shortName: "Social",
    tagline:
      "Auto-post & schedule Reels, Shorts, and Posts to Instagram, Facebook & YouTube (Web Dashboard) + Official YouTube Explorer & Comments.",
    status: "live",
    standalonePlanId: "social_pro",
    priceInr: 399,
    priceUsd: 12,
    competitorLabel: "Buffer + Hootsuite",
    competitorPriceInr: 3500,
    competitorPriceUsd: 49,
    highlights: [
      "10 Social Accounts (IG, FB, YT) & 300 Posts/month",
      "YouTube Video & Channel Explorer (Official YouTube Data API v3)",
      "Unified Comments Reader + 10 IG/FB Social MCP Tools",
    ],
  },
  whatsapp: {
    id: "whatsapp",
    name: "FlowCrisp WhatsApp",
    shortName: "WhatsApp",
    tagline:
      "Official Meta WhatsApp Cloud API v27.0 + Coexistence (0% Meta Markup) with 2-Way Team Chat, Bulk Broadcasts, CSV CRM & Auto-Replies.",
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
};

export const ALL_PLAN_IDS: PlanId[] = [
  "free",
  "social_pro",
  "whatsapp_pro",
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

export const PUBLIC_BETA_FREE_MODE = true;

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: PUBLIC_BETA_FREE_MODE
    ? {
        id: "free",
        name: "Public Beta (Free)",
        badge: "FOUNDING CREATOR BETA • $0",
        scope: "all_access",
        includedApps: ["social", "whatsapp"],
        includesFutureApps: false,
        tagline:
          "All live apps unlocked free during Public Beta — no credit card required. Early creators lock 50% off forever.",
        priceInr: 0,
        priceUsd: 0,
        maxAccounts: 10,
        maxPostsPerMonth: 300,
        dailyResearchLimit: 3,
        maxWaNumbers: 2,
        maxWaContacts: 2000,
        allowApiAndMcp: true,
        highlighted: true,
        features: [
          "FlowCrisp Social + WhatsApp Cloud API Unlocked ($0 during Beta)",
          "Up to 10 Social Accounts, 300 Posts/month & 2 WhatsApp Numbers",
          "Projects, Content Calendar, Space Queue & 26 Unified MCP Tools",
          "500 MB/file & 2 GB active media storage • 3 YT Explorer searches/day",
        ],
      }
    : {
        id: "free",
        name: "Starter Sandbox",
        badge: "FREE TRIAL TIER",
        scope: "sandbox",
        includedApps: ["social"],
        includesFutureApps: false,
        tagline: "Test the dashboard & MCP workflow before upgrading",
        priceInr: 0,
        priceUsd: 0,
        maxAccounts: 1,
        maxPostsPerMonth: 5,
        dailyResearchLimit: 3,
        maxWaNumbers: 0,
        maxWaContacts: 0,
        allowApiAndMcp: true,
        features: [
          "1 Social Account & 5 Posts/month",
          "YouTube Video & Channel Explorer (3 live searches/day, Web Dashboard)",
          "IG & FB REST API + MCP Sandbox Access",
          "WhatsApp Cloud API requires WhatsApp Pro or All-Access",
        ],
      },
  social_pro: {
    id: "social_pro",
    name: "Social Pro",
    badge: "SINGLE APP",
    scope: "single_app",
    includedApps: ["social"],
    includesFutureApps: false,
    tagline: "FlowCrisp Social for daily creators & social teams",
    priceInr: 399,
    priceUsd: 12,
    maxAccounts: 10,
    maxPostsPerMonth: 300,
    dailyResearchLimit: 25,
    maxWaNumbers: 0,
    maxWaContacts: 0,
    allowApiAndMcp: true,
    features: [
      "FlowCrisp Social App (IG, FB & Web-Dashboard YouTube)",
      "Up to 10 Social Accounts & 300 Posts/month",
      "YouTube Video & Channel Explorer (25 live searches/day, Web Dashboard)",
      "Unified Comments Reader + /v2 REST API & 10 IG/FB Social MCP Tools",
    ],
  },
  whatsapp_pro: {
    id: "whatsapp_pro",
    name: "WhatsApp Pro",
    badge: "SINGLE APP • 0% MARKUP",
    scope: "single_app",
    includedApps: ["whatsapp"],
    includesFutureApps: false,
    tagline: "Official Meta Cloud API v27.0 + Coexistence at 0% markup",
    priceInr: 599,
    priceUsd: 15,
    maxAccounts: 1,
    maxPostsPerMonth: 5,
    dailyResearchLimit: 3,
    maxWaNumbers: 1,
    maxWaContacts: 5000,
    allowApiAndMcp: true,
    features: [
      "Official WhatsApp Cloud API v27.0 + Coexistence (0% Meta Markup)",
      "1 WhatsApp Business Number & 5,000 CSV CRM Contacts",
      "2-Way Team Chat Inbox + Bulk Broadcast Campaigns",
      "Auto-Reply Rules, STOP Opt-Out Guard, Sheets CRM & 11 MCP Tools",
    ],
  },
  all_access: {
    id: "all_access",
    name: "FlowCrisp All-Access",
    badge: "BOTH APPS • SAVE 15%",
    scope: "all_access",
    includedApps: ALL_APP_IDS,
    includesFutureApps: true,
    tagline: "FlowCrisp Social + WhatsApp Cloud API under one bundle",
    priceInr: 849,
    priceUsd: 23,
    maxAccounts: 25,
    maxPostsPerMonth: 1500,
    dailyResearchLimit: 60,
    maxWaNumbers: 2,
    maxWaContacts: 25000,
    allowApiAndMcp: true,
    highlighted: true,
    features: [
      "Both Live Apps (FlowCrisp Social + Official WhatsApp Cloud API)",
      "25 Social Accounts, 1,500 Posts/mo & 60 YT Explorer searches/day",
      "2 WhatsApp Numbers, 25,000 CRM Contacts & 0% Meta Markup",
      "All 26 Unified MCP Tools (IG, FB, WhatsApp & Suite)",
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
    allowApiAndMcp: true,
    features: [
      "Both Live FlowCrisp Apps with Agency Scale Limits",
      "Unlimited Social Accounts & 5,000 Posts/month",
      "5 WhatsApp Numbers, Unlimited CRM Contacts & Broadcasts (0% Markup)",
      "150 YT Explorer searches/day, Multi-Project API Keys & All 26 MCP Tools",
    ],
  },
};

export function normalizePlanId(planId: string | null | undefined): PlanId {
  if (!planId) return "free";
  if (planId === "pro" || planId === "social_pro" || planId === "carousel_pro" || planId === "bundle_social_carousel") {
    return "social_pro";
  }
  if (planId === "bundle_social_whatsapp" || planId === "bundle_whatsapp_carousel") {
    return "all_access";
  }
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
  if (selectedApps.length >= 2) {
    planId = "all_access";
  } else {
    planId = APPS[selectedApps[0]].standalonePlanId;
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
