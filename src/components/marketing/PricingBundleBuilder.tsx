"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Crown,
  Layers,
  MessageCircle,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  ALL_APP_IDS,
  APPS,
  PLANS,
  normalizeAppSelection,
  resolveCustomBundlePlan,
  type AppId,
  type PaidPlanId,
  type PlanId,
} from "@/lib/plans";

interface PricingBundleBuilderProps {
  mode: "marketing" | "billing";
  currency: "USD" | "INR";
  onCurrencyChange?: (c: "USD" | "INR") => void;
  isLoggedIn?: boolean;
  initialApps?: AppId[];
  currentPlan?: PlanId;
  payingPlan?: string | null;
  onPayRazorpay?: (planId: PaidPlanId) => void;
  onPayStripe?: (planId: PaidPlanId) => void;
}

const APP_STYLES: Record<
  AppId,
  {
    icon: typeof Send;
    ring: string;
    bg: string;
    badge: string;
    iconColor: string;
  }
> = {
  social: {
    icon: Send,
    ring: "border-indigo-500 bg-indigo-500/10 shadow-lg shadow-indigo-500/10",
    bg: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    badge: "IG • FB • YT + SEO",
    iconColor: "text-indigo-400",
  },
  whatsapp: {
    icon: MessageCircle,
    ring: "border-emerald-500 bg-emerald-500/10 shadow-lg shadow-emerald-500/10",
    bg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    badge: "0% META MARKUP",
    iconColor: "text-emerald-400",
  },
  carousel: {
    icon: Layers,
    ring: "border-fuchsia-500 bg-fuchsia-500/10 shadow-lg shadow-fuchsia-500/10",
    bg: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30",
    badge: "1080PX STUDIO",
    iconColor: "text-fuchsia-400",
  },
};

export function PricingBundleBuilder({
  mode,
  currency,
  onCurrencyChange,
  isLoggedIn = false,
  initialApps,
  currentPlan,
  payingPlan = null,
  onPayRazorpay,
  onPayStripe,
}: PricingBundleBuilderProps) {
  const defaultSelection = useMemo<AppId[]>(() => {
    const clean = normalizeAppSelection(initialApps);
    return clean.length > 0 ? clean : ["social", "whatsapp", "carousel"];
  }, [initialApps]);

  const [selectedApps, setSelectedApps] = useState<AppId[]>(defaultSelection);

  const toggleApp = (appId: AppId) => {
    setSelectedApps((prev) => {
      if (prev.includes(appId)) {
        // Always keep at least 1 app selected
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== appId);
      }
      return normalizeAppSelection([...prev, appId]);
    });
  };

  const bundle = useMemo(
    () => resolveCustomBundlePlan(selectedApps)!,
    [selectedApps]
  );

  const fmt = (inr: number, usd: number) =>
    currency === "INR" ? `₹${inr.toLocaleString("en-IN")}` : `$${usd}`;

  const appsQuery = selectedApps.join(",");
  const checkoutHref = isLoggedIn
    ? `/app?tab=billing&apps=${appsQuery}`
    : `/signup?apps=${appsQuery}`;

  const agencyPlan = PLANS.agency;
  const freePlan = PLANS.free;
  const isCurrentBundle = mode === "billing" && currentPlan === bundle.planId;
  const isCurrentAgency = mode === "billing" && currentPlan === "agency";

  return (
    <div className="space-y-8">
      {/* Top Controls: Presets + Currency */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-zinc-400 mr-1">
            Quick Pick:
          </span>
          {(
            [
              ["Social Only", ["social"]],
              ["WhatsApp Only", ["whatsapp"]],
              ["Carousel Only", ["carousel"]],
              ["Social + WhatsApp", ["social", "whatsapp"]],
              ["All 3 Apps (Best Value)", ["social", "whatsapp", "carousel"]],
            ] as Array<[string, AppId[]]>
          ).map(([label, preset]) => {
            const active =
              preset.length === selectedApps.length &&
              preset.every((id) => selectedApps.includes(id));
            return (
              <button
                key={label}
                type="button"
                onClick={() => setSelectedApps(preset)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-indigo-500 bg-indigo-600 text-white"
                    : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {onCurrencyChange && (
          <div className="inline-flex items-center rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => onCurrencyChange("INR")}
              className={`rounded-lg px-3 py-1.5 transition ${
                currency === "INR"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              INR (₹)
            </button>
            <button
              type="button"
              onClick={() => onCurrencyChange("USD")}
              className={`rounded-lg px-3 py-1.5 transition ${
                currency === "USD"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              USD ($)
            </button>
          </div>
        )}
      </div>

      {/* Main Interactive Builder Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Toggleable Standalone App Cards */}
        <div className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              1. Pick the Apps You Need (Mix & Match)
            </p>
            <span className="text-[11px] font-medium text-emerald-400">
              2 apps = 15% OFF • 3 apps = 28% OFF
            </span>
          </div>

          {ALL_APP_IDS.map((appId) => {
            const app = APPS[appId];
            const style = APP_STYLES[appId];
            const Icon = style.icon;
            const isSelected = selectedApps.includes(appId);

            return (
              <motion.button
                key={appId}
                type="button"
                whileTap={{ scale: 0.99 }}
                onClick={() => toggleApp(appId)}
                className={`w-full text-left rounded-2xl border p-5 transition ${
                  isSelected
                    ? style.ring
                    : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${style.bg}`}
                    >
                      <Icon className={`h-5 w-5 ${style.iconColor}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-white">
                          {app.name}
                        </h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.bg}`}
                        >
                          {style.badge}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        Replaces{" "}
                        <span className="line-through text-zinc-500">
                          {app.competitorLabel} ({fmt(app.competitorPriceInr, app.competitorPriceUsd)}/mo)
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2.5">
                    <div className="text-right">
                      <span className="text-xl font-extrabold text-white leading-none">
                        {fmt(app.priceInr, app.priceUsd)}
                      </span>
                      <span className="block text-[10px] text-zinc-400 mt-0.5">
                        / month
                      </span>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${
                        isSelected
                          ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                          : "border-zinc-700 bg-zinc-950 text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                  {app.tagline}
                </p>

                <ul className="mt-3 grid grid-cols-1 gap-1.5 text-xs text-zinc-300">
                  {app.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </motion.button>
            );
          })}
        </div>

        {/* Right 5 cols: Sticky Live Plan Summary & Checkout */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-indigo-500/60 bg-gradient-to-b from-indigo-500/15 via-zinc-900/95 to-zinc-950 p-6 shadow-2xl shadow-indigo-500/10">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white">
                {bundle.plan.badge}
              </span>
              {bundle.discountPercent > 0 && (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  SAVE {bundle.discountPercent}%
                </span>
              )}
            </div>

            <h3 className="mt-3 text-xl font-extrabold text-white">
              {bundle.plan.name}
            </h3>
            <p className="mt-1 text-xs text-zinc-400">{bundle.plan.tagline}</p>

            {/* Selected Apps Pills */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {bundle.selectedApps.map((id) => (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-200"
                >
                  <Check className="h-3 w-3 text-emerald-400" />
                  {APPS[id].shortName}
                </span>
              ))}
            </div>

            {/* Price Display */}
            <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-white">
                    {fmt(bundle.finalInr, bundle.finalUsd)}
                  </span>
                  <span className="text-xs text-zinc-400">/ month</span>
                </div>
                {bundle.savingsInr > 0 && (
                  <span className="text-sm font-semibold text-zinc-500 line-through">
                    {fmt(bundle.originalInr, bundle.originalUsd)}
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-emerald-400 font-medium">
                  Save{" "}
                  {fmt(
                    Math.max(0, bundle.competitorInr - bundle.finalInr),
                    Math.max(0, bundle.competitorUsd - bundle.finalUsd)
                  )}
                  /mo vs separate tools
                </span>
                <span className="text-zinc-400">
                  {currency === "INR"
                    ? `or $${bundle.finalUsd}/mo USD`
                    : `or ₹${bundle.finalInr}/mo INR`}
                </span>
              </div>
            </div>

            {/* Included Quotas */}
            <ul className="mt-5 space-y-2 text-xs text-zinc-200">
              {bundle.plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            {/* Action Buttons */}
            <div className="mt-6 space-y-2.5">
              {mode === "billing" ? (
                isCurrentBundle ? (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-2.5 text-center text-xs font-bold text-emerald-300">
                    Current Active Plan
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onPayRazorpay?.(bundle.planId)}
                      disabled={payingPlan !== null}
                      className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50 transition"
                    >
                      {payingPlan === `rzp_${bundle.planId}`
                        ? "Opening Razorpay..."
                        : `Pay ₹${bundle.finalInr} / mo (UPI / Razorpay)`}
                    </button>
                    <button
                      type="button"
                      onClick={() => onPayStripe?.(bundle.planId)}
                      disabled={payingPlan !== null}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-800 py-2.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:opacity-50 transition"
                    >
                      {payingPlan === `stripe_${bundle.planId}`
                        ? "Redirecting to Stripe..."
                        : `Pay $${bundle.finalUsd} USD / mo (Stripe)`}
                    </button>
                  </>
                )
              ) : (
                <Link
                  href={checkoutHref}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 transition"
                >
                  Get {bundle.plan.name}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <p className="text-center text-[11px] text-zinc-400">
                Instant activation • Cancel anytime • 0% Meta WhatsApp markup
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Strip: Starter Sandbox (Free) + Agency Unlimited */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
        {/* Starter Sandbox */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-300">
                {freePlan.badge}
              </span>
              <span className="text-xl font-extrabold text-white">
                {fmt(0, 0)}
                <span className="text-xs font-normal text-zinc-400"> / mo</span>
              </span>
            </div>
            <h4 className="mt-3 text-base font-bold text-white flex items-center gap-2">
              <Zap className="h-4 w-4 text-sky-400" />
              {freePlan.name}
            </h4>
            <p className="mt-1 text-xs text-zinc-400">{freePlan.tagline}</p>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-300">
              {freePlan.features.map((f) => (
                <li key={f} className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5">
            {mode === "billing" ? (
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 py-2 text-center text-xs font-semibold text-zinc-400">
                {currentPlan === "free"
                  ? "Current Active Tier (Upgrade above to unlock full limits & WhatsApp)"
                  : "Default free sandbox tier"}
              </div>
            ) : (
              <Link
                href={isLoggedIn ? "/app" : "/signup"}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 transition"
              >
                {isLoggedIn ? "Open Dashboard" : "Try Free Sandbox"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Agency Unlimited */}
        <div className="rounded-2xl border border-amber-500/35 bg-gradient-to-br from-amber-500/10 via-zinc-900/80 to-zinc-950 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-amber-500/40 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                {agencyPlan.badge}
              </span>
              <span className="text-xl font-extrabold text-white">
                {fmt(agencyPlan.priceInr, agencyPlan.priceUsd)}
                <span className="text-xs font-normal text-zinc-400"> / mo</span>
              </span>
            </div>
            <h4 className="mt-3 text-base font-bold text-white flex items-center gap-2">
              <Crown className="h-4 w-4 text-amber-400" />
              {agencyPlan.name}
            </h4>
            <p className="mt-1 text-xs text-zinc-400">{agencyPlan.tagline}</p>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-200">
              {agencyPlan.features.map((f) => (
                <li key={f} className="flex items-start gap-1.5">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5">
            {mode === "billing" ? (
              isCurrentAgency ? (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-2 text-center text-xs font-bold text-emerald-300">
                  Current Active Plan
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onPayRazorpay?.("agency")}
                    disabled={payingPlan !== null}
                    className="rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-50 transition"
                  >
                    {payingPlan === "rzp_agency"
                      ? "Opening Razorpay..."
                      : `Pay ₹${agencyPlan.priceInr} (Razorpay)`}
                  </button>
                  <button
                    type="button"
                    onClick={() => onPayStripe?.("agency")}
                    disabled={payingPlan !== null}
                    className="rounded-xl border border-zinc-700 bg-zinc-800 py-2.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:opacity-50 transition"
                  >
                    {payingPlan === "stripe_agency"
                      ? "Redirecting..."
                      : `Pay $${agencyPlan.priceUsd} USD (Stripe)`}
                  </button>
                </div>
              )
            ) : (
              <Link
                href={isLoggedIn ? "/app?tab=billing" : "/signup"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition"
              >
                Get Agency Unlimited
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
