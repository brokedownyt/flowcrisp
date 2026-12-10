import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { sendWhatsAppMessage } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      accountId?: string;
      waAccountId?: string;
      to?: string;
      phone?: string;
      type?: "text" | "template" | "image" | "document";
      text?: string;
      templateName?: string;
      languageCode?: string;
      headerParams?: string[];
      bodyParams?: string[];
      components?: Array<Record<string, unknown>>;
      mediaUrl?: string;
      caption?: string;
      filename?: string;
      category?: "MARKETING" | "UTILITY" | "AUTHENTICATION";
      overrideOptOut?: boolean;
    };

    const waAccountId = String(body.accountId || body.waAccountId || "").trim();
    const to = String(body.to || body.phone || "").trim();
    const type = body.type || (body.templateName ? "template" : "text");

    if (!waAccountId || !to) {
      return NextResponse.json(
        { error: "accountId and to (recipient phone) are required." },
        { status: 400 }
      );
    }

    const result = await sendWhatsAppMessage({
      userId: auth.userId,
      waAccountId,
      to,
      type,
      text: body.text,
      templateName: body.templateName,
      languageCode: body.languageCode,
      headerParams: body.headerParams,
      bodyParams: body.bodyParams,
      components: body.components,
      mediaUrl: body.mediaUrl,
      caption: body.caption,
      filename: body.filename,
      category: body.category,
      overrideOptOut: body.overrideOptOut,
    });

    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to send WhatsApp message",
      },
      { status: 400 }
    );
  }
}
