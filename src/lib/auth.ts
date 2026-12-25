import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "./db";

export function generateApiKey(): string {
  return `fc_live_${crypto.randomBytes(24).toString("hex")}`;
}

export function extractApiKey(req: NextRequest): string | null {
  const blotatoHeader = req.headers.get("blotato-api-key");
  if (blotatoHeader) return blotatoHeader.trim();

  const xApiKey = req.headers.get("x-api-key");
  if (xApiKey) return xApiKey.trim();

  const authHeader = req.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }

  return null;
}

export async function requireApiKey(
  req: NextRequest
): Promise<
  | { ok: true; keyId: string; userId: string }
  | { ok: false; response: NextResponse }
> {
  const provided = extractApiKey(req);
  if (!provided) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Missing API key",
          message:
            "Provide your API key via the 'blotato-api-key', 'x-api-key', or 'Authorization: Bearer <key>' header.",
        },
        { status: 401 }
      ),
    };
  }

  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT k.id, k.user_id, COALESCE(u.is_suspended, 0) AS is_suspended
          FROM api_keys k
          LEFT JOIN users u ON u.id = k.user_id
          WHERE k.key_value = ? AND k.is_active = 1
          LIMIT 1`,
    args: [provided],
  });

  if (res.rows.length === 0) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or revoked API key" },
        { status: 401 }
      ),
    };
  }

  if (Number(res.rows[0].is_suspended || 0) === 1) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Account suspended due to policy violation. Contact support@flowcrisp.com." },
        { status: 403 }
      ),
    };
  }

  const keyId = String(res.rows[0].id);
  const userId = String(res.rows[0].user_id);
  await db.execute({
    sql: "UPDATE api_keys SET last_used_at = ? WHERE id = ?",
    args: [new Date().toISOString(), keyId],
  });

  return { ok: true, keyId, userId };
}

export async function requireUserOrApiKey(
  req: NextRequest
): Promise<
  | { ok: true; userId: string; authMethod: "api_key" | "session" }
  | { ok: false; response: NextResponse }
> {
  const providedKey = extractApiKey(req);
  if (providedKey) {
    const apiAuth = await requireApiKey(req);
    if (!apiAuth.ok) return apiAuth;
    return { ok: true, userId: apiAuth.userId, authMethod: "api_key" };
  }

  const { getCurrentUser } = await import("./session");
  const user = await getCurrentUser();
  if (user) {
    return { ok: true, userId: user.id, authMethod: "session" };
  }

  return {
    ok: false,
    response: NextResponse.json(
      {
        error: "Unauthorized",
        message:
          "Sign in to FlowCrisp or provide your API key via 'Authorization: Bearer <key>', 'x-api-key', or 'blotato-api-key'.",
      },
      { status: 401 }
    ),
  };
}
