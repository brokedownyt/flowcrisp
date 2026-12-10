import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { checkUserUsageLimits } from "@/lib/session";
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

  const usage = await checkUserUsageLimits(auth.userId);
  if (!usage.canUseWhatsApp) {
    return NextResponse.json(
      {
        error:
          "FlowCrisp WhatsApp Cloud API requires WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access. Upgrade in Plans & Billing.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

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
