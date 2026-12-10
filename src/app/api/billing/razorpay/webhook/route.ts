import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { isPaidPlanId, normalizePlanId } from "@/lib/plans";
import { syncUserEntitlements } from "@/lib/session";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sig = req.headers.get("x-razorpay-signature") || "";
  const settings = await getAllSettings();

  if (settings.razorpayWebhookSecret) {
    const expected = crypto
      .createHmac("sha256", settings.razorpayWebhookSecret)
      .update(rawBody)
      .digest("hex");
    if (!sig || !safeEqual(sig, expected)) {
      return NextResponse.json(
        { error: "Invalid Razorpay webhook signature" },
        { status: 400 }
      );
    }
  }

  let event: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          notes?: { userId?: string; plan?: string };
        };
      };
      order?: {
        entity?: {
          id?: string;
          notes?: { userId?: string; plan?: string };
        };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (event.event === "payment.captured" || event.event === "order.paid") {
    const paymentEntity = event.payload?.payment?.entity;
    const orderEntity = event.payload?.order?.entity;
    const orderId = paymentEntity?.order_id || orderEntity?.id;
    const paymentId = paymentEntity?.id || orderId;

    if (orderId) {
      const db = await ensureDb();
      const payRes = await db.execute({
        sql: `SELECT user_id, plan, status FROM payments WHERE external_order_id = ? LIMIT 1`,
        args: [orderId],
      });
      const row = payRes.rows[0];
      const userId =
        (row?.user_id ? String(row.user_id) : "") ||
        paymentEntity?.notes?.userId ||
        orderEntity?.notes?.userId ||
        "";
      const rawPlan =
        (row?.plan ? String(row.plan) : "") ||
        paymentEntity?.notes?.plan ||
        orderEntity?.notes?.plan ||
        "";

      if (userId && isPaidPlanId(rawPlan)) {
        const plan = normalizePlanId(rawPlan);
        const now = new Date().toISOString();
        const expiresAt = new Date(Date.now() + 30 * 86400_000).toISOString();

        await db.batch(
          [
            {
              sql: `UPDATE payments
                    SET external_payment_id = COALESCE(?, external_payment_id),
                        status = 'paid',
                        updated_at = ?
                    WHERE external_order_id = ?`,
              args: [paymentId || null, now, orderId],
            },
            {
              sql: `UPDATE users
                    SET plan = ?, plan_expires_at = ?, updated_at = ?
                    WHERE id = ?`,
              args: [plan, expiresAt, now, userId],
            },
          ],
          "write"
        );

        await syncUserEntitlements(userId, plan, expiresAt);
      }
    }
  }

  return NextResponse.json({ received: true });
}
