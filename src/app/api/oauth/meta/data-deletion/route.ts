import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { deleteAccountMetrics } from "@/lib/growth";

function base64UrlDecode(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64");
}

function parseMetaSignedRequest(
  signedRequest: string,
  appSecret: string
): { user_id?: string } | null {
  const parts = signedRequest.split(".");
  if (parts.length !== 2) return null;
  const [encodedSig, encodedPayload] = parts;

  if (appSecret) {
    const expectedSig = crypto
      .createHmac("sha256", appSecret)
      .update(encodedPayload)
      .digest();
    const providedSig = base64UrlDecode(encodedSig);
    if (
      expectedSig.length !== providedSig.length ||
      !crypto.timingSafeEqual(expectedSig, providedSig)
    ) {
      return null;
    }
  }

  try {
    const json = base64UrlDecode(encodedPayload).toString("utf8");
    return JSON.parse(json) as { user_id?: string };
  } catch {
    return null;
  }
}

export async function GET() {
  const settings = await getAllSettings();
  return NextResponse.json({
    status: "ok",
    service: "FlowCrisp Meta Data Deletion Callback",
    instructionsUrl: `${settings.appUrl}/privacy#data-deletion`,
  });
}

export async function POST(req: NextRequest) {
  const settings = await getAllSettings();

  let signedRequest = "";
  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const form = await req.formData();
    signedRequest = String(form.get("signed_request") || "");
  } else if (contentType.includes("application/json")) {
    const body = (await req.json().catch(() => ({}))) as {
      signed_request?: string;
    };
    signedRequest = String(body.signed_request || "");
  } else {
    const raw = await req.text();
    const params = new URLSearchParams(raw);
    signedRequest = params.get("signed_request") || "";
  }

  if (!signedRequest) {
    return NextResponse.json(
      { error: "Missing signed_request parameter" },
      { status: 400 }
    );
  }

  const payload = parseMetaSignedRequest(signedRequest, settings.metaAppSecret);
  if (!payload) {
    return NextResponse.json(
      { error: "Invalid signed_request signature or payload" },
      { status: 400 }
    );
  }

  if (payload.user_id) {
    const db = await ensureDb();
    const accounts = await db.execute({
      sql: "SELECT id FROM social_accounts WHERE platform IN ('facebook', 'instagram') AND external_id = ?",
      args: [String(payload.user_id)],
    });
    await db.execute({
      sql: "DELETE FROM social_accounts WHERE platform IN ('facebook', 'instagram') AND external_id = ?",
      args: [String(payload.user_id)],
    });
    for (const row of accounts.rows) await deleteAccountMetrics(String(row.id));
  }

  const confirmationCode = `fc_del_${crypto.randomBytes(8).toString("hex")}`;
  return NextResponse.json({
    url: `${settings.appUrl}/privacy#data-deletion`,
    confirmation_code: confirmationCode,
  });
}
