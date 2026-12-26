import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import {
  createWaCampaign,
  deleteWaCampaign,
  listWaCampaigns,
  updateWaCampaignAction,
} from "@/lib/whatsappPhase2";

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const waAccountId =
    req.nextUrl.searchParams.get("accountId") ||
    req.nextUrl.searchParams.get("waAccountId") ||
    undefined;

  const items = await listWaCampaigns(auth.userId, waAccountId);
  return NextResponse.json({ total: items.length, items });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  if (!(await userHasAppEntitlement(auth.userId, "whatsapp"))) {
    return NextResponse.json(
      {
        error:
          "Bulk WhatsApp Broadcast Campaigns require WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      accountId?: string;
      waAccountId?: string;
      name?: string;
      templateName?: string;
      templateLanguage?: string;
      bodyParams?: string[];
      scheduledAt?: string | null;
      targetTag?: string;
      recipients?: Array<{ phone: string; name?: string; params?: string[] }>;
      csvText?: string;
      sendImmediately?: boolean;
    };

    let recipients = Array.isArray(body.recipients) ? body.recipients : undefined;
    if ((!recipients || recipients.length === 0) && typeof body.csvText === "string" && body.csvText.trim()) {
      const lines = body.csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      recipients = lines
        .filter((line, idx) => !(idx === 0 && /^phone/i.test(line)))
        .map((line) => {
          const parts = line.split(",").map((p) => p.trim());
          return {
            phone: parts[0] || "",
            name: parts[1] || "",
          };
        });
    }

    const campaign = await createWaCampaign(auth.userId, {
      waAccountId: String(body.accountId || body.waAccountId || ""),
      name: String(body.name || ""),
      templateName: String(body.templateName || ""),
      templateLanguage: body.templateLanguage,
      bodyParams: body.bodyParams,
      scheduledAt: body.scheduledAt,
      targetTag: body.targetTag,
      recipients,
      sendImmediately: body.sendImmediately !== false && !body.scheduledAt,
    });

    return NextResponse.json({ ok: true, campaign }, { status: 201 });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to create broadcast campaign";
    const status = msg.toLowerCase().includes("daily broadcast limit") ? 429 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      id?: string;
      action?: "pause" | "resume" | "run_now";
    };
    if (!body.id || !body.action) {
      return NextResponse.json(
        { error: "Campaign id and action (pause|resume|run_now) are required." },
        { status: 400 }
      );
    }

    const result = await updateWaCampaignAction(auth.userId, body.id, body.action);
    if (!result.ok) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Campaign action failed" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ error: "Campaign id is required." }, { status: 400 });
  }

  const ok = await deleteWaCampaign(auth.userId, id);
  if (!ok) {
    return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
