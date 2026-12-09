import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import {
  createSessionCookie,
  hashPassword,
  syncUserEntitlements,
} from "@/lib/session";
import { generateApiKey } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    const name = body.name?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password || "";

    if (!name || !email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please provide a valid name and email address." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const existing = await db.execute({
      sql: "SELECT id FROM users WHERE email = ? LIMIT 1",
      args: [email],
    });
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please log in." },
        { status: 409 }
      );
    }

    // First registered user becomes platform Admin with Agency plan automatically
    const countRes = await db.execute("SELECT COUNT(*) as c FROM users");
    const isFirstUser = Number(countRes.rows[0]?.c ?? 0) === 0;

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);
    const role = isFirstUser ? "admin" : "user";
    const plan = isFirstUser ? "agency" : "free";

    await db.execute({
      sql: `INSERT INTO users (id, name, email, password_hash, role, plan, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [userId, name, email, passwordHash, role, plan, now, now],
    });

    await syncUserEntitlements(userId, plan, null);

    // Auto-create a default API key for this user so they can connect AI/MCP immediately
    await db.execute({
      sql: `INSERT INTO api_keys (id, user_id, name, key_value, is_active, created_at)
            VALUES (?, ?, 'Default AI / API Key', ?, 1, ?)`,
      args: [crypto.randomUUID(), userId, generateApiKey(), now],
    });

    await createSessionCookie(userId);

    return NextResponse.json(
      { ok: true, user: { id: userId, name, email, role, plan } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
