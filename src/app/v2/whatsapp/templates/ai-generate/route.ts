import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import { generateAiWhatsAppTemplate } from "@/lib/whatsapp";

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  if (!(await userHasAppEntitlement(auth.userId, "whatsapp"))) {
    return NextResponse.json(
      {
        error:
          "FlowCrisp AI Template Studio requires WhatsApp Pro, a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      prompt?: string;
      category?: "MARKETING" | "UTILITY" | "AUTHENTICATION";
      tone?: "professional" | "friendly" | "urgent" | "festive";
      language?: "en_US" | "hi" | "hinglish";
      couponCode?: string;
      ctaUrl?: string;
      ctaLabel?: string;
    };

    if (!body.prompt || !body.prompt.trim()) {
      return NextResponse.json(
        { error: "prompt is required to generate a WhatsApp template." },
        { status: 400 }
      );
    }

    const generated = generateAiWhatsAppTemplate({
      prompt: body.prompt,
      category: body.category,
      tone: body.tone,
      language: body.language,
      couponCode: body.couponCode,
      ctaUrl: body.ctaUrl,
      ctaLabel: body.ctaLabel,
    });

    return NextResponse.json({ ok: true, template: generated });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to generate AI template",
      },
      { status: 400 }
    );
  }
}
