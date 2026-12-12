import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getCurrentUser, syncUserEntitlements } from "@/lib/session";
import { getAllSettings } from "@/lib/settings";
import { isPaidPlanId, normalizePlanId } from "@/lib/plans";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
    plan?: string;
  };

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } =
    body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json(
      { error: "Missing Razorpay payment verification fields" },
      { status: 400 }
    );
  }

  const settings = await getAllSettings();
  if (!settings.razorpayKeySecret) {
    return NextResponse.json(
      { error: "Razorpay is not configured on this server." },
      { status: 503 }
    );
  }

  const expectedSig = crypto
    .createHmac("sha256", settings.razorpayKeySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  const sigBuf = Buffer.from(String(razorpay_signature), "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return NextResponse.json(
      { error: "Invalid Razorpay payment signature" },
      { status: 400 }
    );
  }

  const db = await ensureDb();
  const paymentRes = await db.execute({
    sql: `SELECT plan, status FROM payments WHERE external_order_id = ? AND user_id = ? LIMIT 1`,
    args: [razorpay_order_id, user.id],
  });
  if (paymentRes.rows.length === 0) {
    return NextResponse.json(
      { error: "Payment order not found for your account." },
      { status: 404 }
    );
  }
  if (String(paymentRes.rows[0].status) === "paid") {
    return NextResponse.json(
      { error: "This payment order has already been verified." },
      { status: 409 }
    );
  }

  const storedPlan = String(paymentRes.rows[0].plan || "");
  if (!isPaidPlanId(storedPlan)) {
    return NextResponse.json(
      { error: "Invalid plan associated with this payment order." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 30 * 86400_000).toISOString();
  const targetPlan = normalizePlanId(storedPlan);

  await db.batch(
    [
      {
        sql: `UPDATE payments
              SET external_payment_id = ?, status = 'paid', updated_at = ?
              WHERE external_order_id = ? AND user_id = ?`,
        args: [razorpay_payment_id, now, razorpay_order_id, user.id],
      },
      {
        sql: `UPDATE users
              SET plan = ?, plan_expires_at = ?, updated_at = ?
              WHERE id = ?`,
        args: [targetPlan, expiresAt, now, user.id],
      },
    ],
    "write"
  );

  await syncUserEntitlements(user.id, targetPlan, expiresAt);

  return NextResponse.json({
    ok: true,
    plan: targetPlan,
    planExpiresAt: expiresAt,
  });
}
