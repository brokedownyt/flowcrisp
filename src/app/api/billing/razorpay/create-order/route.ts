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
  if (!settings.razorpayKeyId || !settings.razorpayKeySecret) {
    return NextResponse.json(
      {
        error:
          "Razorpay keys are not configured yet. Admin must add RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in Settings.",
      },
      { status: 400 }
    );
  }

  const plan = PLANS[planId];
  const amountPaise = plan.priceInr * 100;
  const authHeader = Buffer.from(
    `${settings.razorpayKeyId}:${settings.razorpayKeySecret}`
  ).toString("base64");

  const orderRes = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: `fc_${user.id.slice(0, 8)}_${Date.now()}`,
      notes: { userId: user.id, plan: planId },
    }),
  });

  const orderData = (await orderRes.json()) as {
    id?: string;
    error?: { description?: string };
  };

  if (!orderRes.ok || !orderData.id) {
    return NextResponse.json(
      {
        error:
          orderData.error?.description || "Failed to create Razorpay order",
      },
      { status: 500 }
    );
  }

  const db = await ensureDb();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO payments (id, user_id, provider, external_order_id, plan, amount, currency, status, created_at, updated_at)
          VALUES (?, ?, 'razorpay', ?, ?, ?, 'INR', 'created', ?, ?)`,
    args: [
      crypto.randomUUID(),
      user.id,
      orderData.id,
      planId,
      plan.priceInr,
      now,
      now,
    ],
  });

  return NextResponse.json({
    orderId: orderData.id,
    amount: amountPaise,
    currency: "INR",
    keyId: settings.razorpayKeyId,
    planName: plan.name,
    user: { name: user.name, email: user.email },
  });
}
