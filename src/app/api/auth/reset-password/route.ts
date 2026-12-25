import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { hashPassword } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      token?: string;
      password?: string;
    };
    const rawToken = (body.token || "").trim();
    const password = body.password || "";

    if (!rawToken || rawToken.length < 32) {
      return NextResponse.json(
        { error: "Invalid or missing reset token." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const db = await ensureDb();
    const res = await db.execute({
      sql: "SELECT user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ? LIMIT 1",
      args: [tokenHash],
    });
    const row = res.rows[0];
    if (!row || row.used_at || new Date(String(row.expires_at)).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "This password reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    await db.execute({
      sql: "UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
      args: [hashPassword(password), now, String(row.user_id)],
    });
    await db.execute({
      sql: "UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ?",
      args: [now, tokenHash],
    });

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully. You can now log in.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to reset password" },
      { status: 500 }
    );
  }
}
