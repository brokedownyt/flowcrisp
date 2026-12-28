import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import {
  createMetaTemplate,
  getUserWaAccount,
  listMetaTemplates,
} from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const accountId = req.nextUrl.searchParams.get("accountId") || "";
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId query parameter is required." },
      { status: 400 }
    );
  }

  const account = await getUserWaAccount(auth.userId, accountId);
  if (!account) {
    return NextResponse.json(
      { error: "WhatsApp account not found." },
      { status: 404 }
    );
  }

  try {
    const templates = await listMetaTemplates(account);
    return NextResponse.json({
      waAccountId: account.id,
      wabaId: account.waba_id,
      total: templates.length,
      items: templates,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to sync Meta templates",
      },
      { status: 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  if (!(await userHasAppEntitlement(auth.userId, "whatsapp"))) {
    return NextResponse.json(
      {
        error:
          "FlowCrisp WhatsApp Templates require WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      accountId?: string;
      name?: string;
      category?: "UTILITY" | "MARKETING" | "AUTHENTICATION";
      language?: string;
      headerText?: string;
      bodyText?: string;
      footerText?: string;
      bodyExamples?: string[];
      buttons?: Array<{
        type: "QUICK_REPLY" | "URL" | "PHONE_NUMBER" | "COPY_CODE";
        text?: string;
        url?: string;
        phoneNumber?: string;
        couponCode?: string;
      }>;
    };

    if (!body.accountId || !body.name || !body.bodyText) {
      return NextResponse.json(
        { error: "accountId, name, and bodyText are required." },
        { status: 400 }
      );
    }

    const account = await getUserWaAccount(auth.userId, body.accountId);
    if (!account) {
      return NextResponse.json(
        { error: "WhatsApp account not found." },
        { status: 404 }
      );
    }

    const category =
      body.category === "MARKETING" || body.category === "AUTHENTICATION"
        ? body.category
        : "UTILITY";

    const created = await createMetaTemplate(account, {
      name: body.name,
      category,
      language: body.language || "en_US",
      headerText: body.headerText,
      bodyText: body.bodyText,
      footerText: body.footerText,
      bodyExamples: body.bodyExamples,
      buttons: Array.isArray(body.buttons) ? body.buttons : undefined,
    });

    return NextResponse.json({ ok: true, template: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to create template",
      },
      { status: 400 }
    );
  }
}
