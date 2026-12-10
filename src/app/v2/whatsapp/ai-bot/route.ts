import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import {
  generateWaAiReply,
  getWaAiBotConfig,
  setContactAiPaused,
  updateWaAiBotConfig,
  type AiBotProvider,
} from "@/lib/whatsappAiBot";

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const accountId =
    req.nextUrl.searchParams.get("accountId") ||
    req.nextUrl.searchParams.get("waAccountId") ||
    "";
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId query param is required." },
      { status: 400 }
    );
  }

  const config = await getWaAiBotConfig(auth.userId, accountId);
  if (!config) {
    return NextResponse.json(
      { error: "WhatsApp account not found." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true, config });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  if (!(await userHasAppEntitlement(auth.userId, "whatsapp"))) {
    return NextResponse.json(
      {
        error:
          "WhatsApp AI Smart Chatbot requires WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  const body = (await req.json()) as {
    accountId?: string;
    waAccountId?: string;
    // Contact-level pause/resume
    phone?: string;
    aiPaused?: boolean;
    // Account-level AI chatbot config
    enabled?: boolean;
    provider?: AiBotProvider;
    model?: string;
    apiKey?: string;
    clearApiKey?: boolean;
    systemPrompt?: string;
    handoffKeywords?: string;
    handoffMessage?: string;
  };

  const accountId = String(body.accountId || body.waAccountId || "").trim();
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId is required." },
      { status: 400 }
    );
  }

  if (body.phone && typeof body.aiPaused === "boolean") {
    await setContactAiPaused(auth.userId, accountId, body.phone, body.aiPaused);
    return NextResponse.json({
      ok: true,
      phone: body.phone,
      aiPaused: body.aiPaused,
    });
  }

  const updated = await updateWaAiBotConfig(auth.userId, accountId, {
    enabled: body.enabled,
    provider: body.provider,
    model: body.model,
    apiKey: body.apiKey,
    clearApiKey: body.clearApiKey,
    systemPrompt: body.systemPrompt,
    handoffKeywords: body.handoffKeywords,
    handoffMessage: body.handoffMessage,
  });

  if (!updated) {
    return NextResponse.json(
      { error: "WhatsApp account not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, config: updated });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json()) as {
    accountId?: string;
    waAccountId?: string;
    message?: string;
    contactName?: string;
  };

  const accountId = String(body.accountId || body.waAccountId || "").trim();
  const message = String(body.message || "").trim();
  if (!accountId || !message) {
    return NextResponse.json(
      { error: "accountId and message are required for simulation." },
      { status: 400 }
    );
  }

  const config = await getWaAiBotConfig(auth.userId, accountId);
  if (!config) {
    return NextResponse.json(
      { error: "WhatsApp account not found." },
      { status: 404 }
    );
  }

  const result = await generateWaAiReply({
    waAccountId: accountId,
    phone: "0000000000",
    contactName: body.contactName || "Test Customer",
    inboundText: message,
    dryRun: true,
  });

  return NextResponse.json({ ok: true, simulation: result });
}
