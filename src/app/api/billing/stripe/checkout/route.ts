import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getAllSettings } from "@/lib/settings";
import {
  isPaidPlanId,
  normalizePlanId,
  PLANS,
  resolveCustomBundlePlan,
  type PaidPlanId,
} from "@/lib/plans";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }

  const body = (await req.json()) as { plan?: string; apps?: string[] };
  let planId: PaidPlanId | null = null;
  if (Array.isArray(body.apps) && body.apps.length > 0) {
    const resolved = resolveCustomBundlePlan(body.apps);
    if (resolved) planId = resolved.planId;
  } else if (isPaidPlanId(body.plan)) {
    planId = normalizePlanId(body.plan) as PaidPlanId;
  }

  if (!planId) {
    return NextResponse.json(
      { error: "Invalid plan or app bundle selected." },
      { status: 400 }
    );
  }

  const settings = await getAllSettings();
  if (!settings.stripeSecretKey) {
    return NextResponse.json(
      {
        error:
          "Stripe Secret Key is not configured yet. Admin must add STRIPE_SECRET_KEY in Settings.",
      },
      { status: 400 }
    );
  }

  const plan = PLANS[planId];
  const params = new URLSearchParams({
    mode: "payment",
    customer_email: user.email,
    success_url: `${settings.appUrl}/app?tab=billing&upgraded=${planId}`,
    cancel_url: `${settings.appUrl}/app?tab=billing&cancelled=1`,
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][product_data][name]": `FlowCrisp — ${plan.name} (30 Days)`,
    "line_items[0][price_data][unit_amount]": String(plan.priceUsd * 100),
    "line_items[0][quantity]": "1",
    "metadata[userId]": user.id,
    "metadata[plan]": planId,
  });

  const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.stripeSecretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });

  const session = (await stripeRes.json()) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  };

  if (!stripeRes.ok || !session.url || !session.id) {
    return NextResponse.json(
      { error: session.error?.message || "Failed to create Stripe checkout" },
      { status: 500 }
    );
  }

  const db = await ensureDb();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO payments (id, user_id, provider, external_order_id, plan, amount, currency, status, created_at, updated_at)
          VALUES (?, ?, 'stripe', ?, ?, ?, 'USD', 'created', ?, ?)`,
    args: [
      crypto.randomUUID(),
      user.id,
      session.id,
      planId,
      plan.priceUsd,
      now,
      now,
    ],
  });

  return NextResponse.json({ url: session.url, sessionId: session.id });
}
