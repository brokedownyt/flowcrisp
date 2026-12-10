import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import {
  listUserWaAccounts,
  serializeWaAccount,
  upsertWaAccount,
} from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const rows = await listUserWaAccounts(auth.userId);
  return NextResponse.json({
    items: rows.map(serializeWaAccount),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      displayName?: string;
      phoneNumber?: string;
      phoneNumberId?: string;
      wabaId?: string;
      accessToken?: string;
      coexistence?: boolean;
      forwardWebhookUrl?: string;
      forwardWebhookSecret?: string;
      autoreplyEnabled?: boolean;
    };

    const saved = await upsertWaAccount({
      userId: auth.userId,
      displayName: body.displayName,
      phoneNumber: body.phoneNumber,
      phoneNumberId: String(body.phoneNumberId || ""),
      wabaId: body.wabaId,
      accessToken: String(body.accessToken || ""),
      coexistence: body.coexistence !== false,
      forwardWebhookUrl: body.forwardWebhookUrl,
      forwardWebhookSecret: body.forwardWebhookSecret,
      autoreplyEnabled: body.autoreplyEnabled !== false,
    });

    return NextResponse.json(
      { ok: true, account: serializeWaAccount(saved) },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to connect WhatsApp account",
      },
      { status: 400 }
    );
  }
}
