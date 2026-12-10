import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import { sendWhatsAppInteractiveOrMedia } from "@/lib/whatsappPhase2";

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  if (!(await userHasAppEntitlement(auth.userId, "whatsapp"))) {
    return NextResponse.json(
      {
        error:
          "WhatsApp Interactive & Media messages require WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      accountId?: string;
      waAccountId?: string;
      to?: string;
      mode?: "buttons" | "list" | "image" | "document" | "video";
      bodyText?: string;
      headerText?: string;
      footerText?: string;
      buttons?: Array<{ id: string; title: string }>;
      listButtonText?: string;
      listRows?: Array<{ id: string; title: string; description?: string }>;
      mediaUrl?: string;
      caption?: string;
      filename?: string;
    };

    const waAccountId = String(body.accountId || body.waAccountId || "").trim();
    const to = String(body.to || "").trim();
    const mode = body.mode || "buttons";

    if (!waAccountId || !to) {
      return NextResponse.json(
        { error: "accountId and to (recipient phone with country code) are required." },
        { status: 400 }
      );
    }

    const result = await sendWhatsAppInteractiveOrMedia({
      userId: auth.userId,
      waAccountId,
      to,
      mode,
      bodyText: body.bodyText,
      headerText: body.headerText,
      footerText: body.footerText,
      buttons: body.buttons,
      listButtonText: body.listButtonText,
      listRows: body.listRows,
      mediaUrl: body.mediaUrl,
      caption: body.caption,
      filename: body.filename,
    });

    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send interactive/media message" },
      { status: 400 }
    );
  }
}
