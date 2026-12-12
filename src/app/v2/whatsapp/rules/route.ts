import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import { createWaRule, deleteWaRule, listWaRules } from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const waAccountId =
    req.nextUrl.searchParams.get("accountId") ||
    req.nextUrl.searchParams.get("waAccountId") ||
    undefined;
  const items = await listWaRules(auth.userId, waAccountId);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  if (!(await userHasAppEntitlement(auth.userId, "whatsapp"))) {
    return NextResponse.json(
      {
        error:
          "FlowCrisp WhatsApp Auto-Reply Rules require WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      accountId?: string;
      waAccountId?: string;
      keyword?: string;
      replyText?: string;
      enabled?: boolean;
    };

    const rule = await createWaRule({
      userId: auth.userId,
      waAccountId: String(body.accountId || body.waAccountId || ""),
      keyword: String(body.keyword || ""),
      replyText: String(body.replyText || ""),
      enabled: body.enabled !== false,
    });

    return NextResponse.json({ ok: true, rule }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to create auto-reply rule",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json(
      { error: "Rule id query parameter is required." },
      { status: 400 }
    );
  }

  const deleted = await deleteWaRule(auth.userId, id);
  if (!deleted) {
    return NextResponse.json({ error: "Rule not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
