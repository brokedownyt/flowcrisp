import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { email?: string };
    const email = (body.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const res = await db.execute({
      sql: "SELECT id, name, email FROM users WHERE email = ? LIMIT 1",
      args: [email],
    });

    const resendKey = process.env.RESEND_API_KEY?.trim();

    if (res.rows.length > 0) {
      const userId = String(res.rows[0].id);
      const userName = String(res.rows[0].name || "Creator");

      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const recentCountRes = await db.execute({
        sql: "SELECT COUNT(*) as c FROM password_reset_tokens WHERE user_id = ? AND created_at >= ?",
        args: [userId, oneHourAgo],
      });
      if (Number(recentCountRes.rows[0]?.c ?? 0) >= 3) {
        return NextResponse.json(
          { error: "Too many password reset requests. Please try again in an hour." },
          { status: 429 }
        );
      }

      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

      await db.execute({
        sql: `INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, created_at)
              VALUES (?, ?, ?, ?)`,
        args: [tokenHash, userId, expiresAt, now.toISOString()],
      });

      const settings = await getAllSettings();
      const resetUrl = `${settings.appUrl.replace(/\/+$/, "")}/forgot-password?token=${rawToken}`;

      if (resendKey) {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || "FlowCrisp <support@flowcrisp.com>",
            to: [email],
            subject: "Reset your FlowCrisp password",
            html: `<p>Hi ${userName},</p><p>Click the link below to reset your FlowCrisp password (expires in 1 hour):</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you didn't request this, you can safely ignore this email.</p>`,
          }),
        }).catch(() => {});
      }
    }

    return NextResponse.json({
      ok: true,
      emailDeliveryConfigured: Boolean(resendKey),
      message: resendKey
        ? "If an account exists for that email, we have sent a password reset link (valid for 1 hour)."
        : "Reset request recorded. Email delivery is being finalized during Public Beta — please email support@flowcrisp.com from your registered email for an instant reset link.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process reset request" },
      { status: 500 }
    );
  }
}
