import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { isPaidPlanId, normalizePlanId } from "@/lib/plans";
import { syncUserEntitlements } from "@/lib/session";

function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string
): boolean {
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k, v];
    })
  );
  if (!parts.t || !parts.v1) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${parts.t}.${payload}`)
    .digest("hex");
  return expected === parts.v1;
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get("stripe-signature") || "";
  const settings = await getAllSettings();

  if (settings.stripeWebhookSecret) {
    if (!verifyStripeSignature(rawBody, sig, settings.stripeWebhookSecret)) {
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature" },
        { status: 400 }
      );
    }
  }

  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: {
      object?: {
        id?: string;
        payment_intent?: string;
        metadata?: { userId?: string; plan?: string };
      };
    };
  };

  if (event.type === "checkout.session.completed") {
    const obj = event.data?.object;
    const userId = obj?.metadata?.userId;
    const rawPlan = obj?.metadata?.plan;
    const plan = isPaidPlanId(rawPlan) ? normalizePlanId(rawPlan) : "social_pro";
    if (userId && obj?.id) {
      const db = await ensureDb();
      const now = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 30 * 86400_000).toISOString();
      await db.batch(
        [
          {
            sql: `UPDATE payments SET external_payment_id = ?, status = 'paid', updated_at = ?
                  WHERE external_order_id = ?`,
            args: [obj.payment_intent || obj.id, now, obj.id],
          },
          {
            sql: `UPDATE users SET plan = ?, plan_expires_at = ?, updated_at = ? WHERE id = ?`,
            args: [plan, expiresAt, now, userId],
          },
        ],
        "write"
      );
      await syncUserEntitlements(userId, plan, expiresAt);
    }
  }

  return NextResponse.json({ received: true });
}
