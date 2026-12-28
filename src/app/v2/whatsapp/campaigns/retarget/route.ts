import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import {
  createRetargetCampaign,
  getCampaignRetargetRecipients,
  type WaRetargetSegment,
} from "@/lib/whatsappPhase2";

const VALID_SEGMENTS = new Set<WaRetargetSegment>([
  "read_no_reply",
  "delivered_unread",
  "replied",
  "failed",
]);

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const campaignId = req.nextUrl.searchParams.get("campaignId") || "";
  const segment = (req.nextUrl.searchParams.get("segment") ||
    "read_no_reply") as WaRetargetSegment;

  if (!campaignId) {
    return NextResponse.json(
      { error: "campaignId query parameter is required." },
      { status: 400 }
    );
  }
  if (!VALID_SEGMENTS.has(segment)) {
    return NextResponse.json(
      {
        error:
          "segment must be one of: read_no_reply, delivered_unread, replied, failed",
      },
      { status: 400 }
    );
  }

  try {
    const result = await getCampaignRetargetRecipients(
      auth.userId,
      campaignId,
      segment
    );
    return NextResponse.json({
      ok: true,
      campaignId,
      segment,
      count: result.recipients.length,
      sample: result.recipients.slice(0, 15),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to preview retarget segment",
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
          "Smart Campaign Retargeting requires WhatsApp Pro, a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      campaignId?: string;
      segment?: WaRetargetSegment;
      name?: string;
      templateName?: string;
      templateLanguage?: string;
      bodyParams?: string[];
      scheduledAt?: string;
      sendImmediately?: boolean;
    };

    if (!body.campaignId || !body.segment) {
      return NextResponse.json(
        { error: "campaignId and segment are required." },
        { status: 400 }
      );
    }
    if (!VALID_SEGMENTS.has(body.segment)) {
      return NextResponse.json(
        {
          error:
            "segment must be one of: read_no_reply, delivered_unread, replied, failed",
        },
        { status: 400 }
      );
    }

    const campaign = await createRetargetCampaign(auth.userId, {
      sourceCampaignId: body.campaignId,
      segment: body.segment,
      name: body.name,
      templateName: body.templateName,
      templateLanguage: body.templateLanguage,
      bodyParams: body.bodyParams,
      scheduledAt: body.scheduledAt,
      sendImmediately: body.sendImmediately !== false,
    });

    return NextResponse.json(
      { ok: true, campaign },
      { status: 201 }
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to launch retarget campaign";
    const status = msg.toLowerCase().includes("daily limit") ? 429 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
