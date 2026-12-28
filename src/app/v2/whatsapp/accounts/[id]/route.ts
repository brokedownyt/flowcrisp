import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import {
  deleteWaAccount,
  forwardWebhookEvents,
  getUserWaAccount,
  getWaAccountHealth,
  serializeWaAccount,
  updateWaAccount,
} from "@/lib/whatsapp";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const refresh = req.nextUrl.searchParams.get("refresh") === "1";

  try {
    const health = await getWaAccountHealth(auth.userId, id, refresh);
    if (!health) {
      return NextResponse.json(
        { error: "WhatsApp account not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, health });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to fetch WhatsApp account health",
      },
      { status: 400 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  try {
    const body = (await req.json()) as {
      displayName?: string;
      wabaId?: string;
      accessToken?: string;
      coexistence?: boolean;
      forwardWebhookUrl?: string;
      forwardWebhookSecret?: string;
      autoreplyEnabled?: boolean;
      status?: string;
    };

    const updated = await updateWaAccount(auth.userId, id, body);
    return NextResponse.json({
      ok: true,
      account: serializeWaAccount(updated),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to update WhatsApp account",
      },
      { status: 400 }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const account = await getUserWaAccount(auth.userId, id);
  if (!account) {
    return NextResponse.json(
      { error: "WhatsApp account not found." },
      { status: 404 }
    );
  }

  const result = await forwardWebhookEvents(
    account,
    [
      {
        eventType: "message",
        timestamp: new Date().toISOString(),
        phoneNumberId: account.phone_number_id,
        metaMsgId: `wamid.test_${Date.now()}`,
        phone: "15550001234",
        contactName: "FlowCrisp Test Contact",
        direction: "inbound",
        messageType: "text",
        body: "Test webhook event from FlowCrisp WhatsApp",
        optOut: false,
      },
    ],
    { timeoutMs: 8000 }
  );

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        status: result.status,
        error: result.error || `Target returned HTTP ${result.status}`,
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    status: result.status,
    message: `Test event delivered (HTTP ${result.status}).`,
  });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const deleted = await deleteWaAccount(auth.userId, id);
  if (!deleted) {
    return NextResponse.json(
      { error: "WhatsApp account not found." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
