import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { createSessionCookie, verifyPassword } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const res = await db.execute({
      sql: "SELECT id, name, email, password_hash, role, plan, COALESCE(is_suspended, 0) AS is_suspended FROM users WHERE email = ? LIMIT 1",
      args: [email],
    });

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const row = res.rows[0];
    if (!verifyPassword(password, String(row.password_hash))) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (Number(row.is_suspended || 0) === 1) {
      return NextResponse.json(
        {
          error:
            "This account has been suspended due to a policy violation. Contact support@flowcrisp.com.",
        },
        { status: 403 }
      );
    }

    const userId = String(row.id);
    await createSessionCookie(userId);

    return NextResponse.json({
      ok: true,
      user: {
        id: userId,
        name: String(row.name),
        email: String(row.email),
        role: String(row.role),
        plan: String(row.plan),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
