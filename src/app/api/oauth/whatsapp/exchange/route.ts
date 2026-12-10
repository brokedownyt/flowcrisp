import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import {
  exchangeWhatsAppEmbeddedSignupCode,
  serializeWaAccount,
} from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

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
