import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { checkUserUsageLimits } from "@/lib/session";
import {
  exchangeWhatsAppEmbeddedSignupCode,
  serializeWaAccount,
} from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const usage = await checkUserUsageLimits(auth.userId);
  if (!usage.canUseWhatsApp) {
    return NextResponse.json(
      {
        error:
          "FlowCrisp WhatsApp requires FlowCrisp WhatsApp Pro (₹599/mo), All-Access, or Agency plan. Upgrade in Plans & Billing to connect WhatsApp Cloud API.",
      },
      { status: 402 }
    );
  }
  if (!usage.canAddWaNumber) {
    return NextResponse.json(
      {
        error: `WhatsApp number limit reached (${usage.waNumbersUsed}/${usage.maxWaNumbers} on ${usage.plan.name}). Upgrade your plan to connect more WhatsApp numbers.`,
      },
      { status: 402 }
    );
  }

  try {
    const body = (await req.json()) as {
      code?: string;
      phoneNumberId?: string;
      wabaId?: string;
      coexistence?: boolean;
    };

    if (!body.code || !body.code.trim()) {
      return NextResponse.json(
        { error: "Authorization code from Meta Embedded Signup is required." },
        { status: 400 }
      );
    }

    const account = await exchangeWhatsAppEmbeddedSignupCode({
      userId: auth.userId,
      code: body.code,
      phoneNumberId: body.phoneNumberId,
      wabaId: body.wabaId,
      coexistence: body.coexistence !== false,
    });

    return NextResponse.json({
      ok: true,
      account: serializeWaAccount(account),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to complete WhatsApp Embedded Signup",
      },
      { status: 400 }
    );
  }
}
