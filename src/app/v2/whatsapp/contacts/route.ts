import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { checkUserUsageLimits } from "@/lib/session";
import {
  listWaContacts,
  updateWaContact,
  upsertWaContactsBulk,
} from "@/lib/whatsappPhase2";

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const waAccountId =
    req.nextUrl.searchParams.get("accountId") ||
    req.nextUrl.searchParams.get("waAccountId") ||
    undefined;
  const search = req.nextUrl.searchParams.get("search") || undefined;
  const tag = req.nextUrl.searchParams.get("tag") || undefined;
  const optOutOnly = req.nextUrl.searchParams.get("optOutOnly") === "1";

  const items = await listWaContacts(auth.userId, {
    waAccountId,
    search,
    tag,
    optOutOnly,
  });

  return NextResponse.json({ total: items.length, items });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const usage = await checkUserUsageLimits(auth.userId);
  if (!usage.canUseWhatsApp) {
    return NextResponse.json(
      {
        error:
          "FlowCrisp WhatsApp CRM requires WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      accountId?: string;
      waAccountId?: string;
      contacts?: Array<{ phone: string; name?: string; tags?: string[] | string }>;
      csvText?: string;
      defaultTags?: string;
    };

    const waAccountId = String(body.accountId || body.waAccountId || "").trim();
    if (!waAccountId) {
      return NextResponse.json({ error: "accountId is required." }, { status: 400 });
    }

    let contacts = Array.isArray(body.contacts) ? body.contacts : [];
    if (contacts.length === 0 && typeof body.csvText === "string" && body.csvText.trim()) {
      const lines = body.csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const defaultTags = String(body.defaultTags || "").trim();
      contacts = lines
        .filter((line, idx) => !(idx === 0 && /^phone/i.test(line)))
        .map((line) => {
          const parts = line.split(",").map((p) => p.trim());
          return {
            phone: parts[0] || "",
            name: parts[1] || "",
            tags: parts.slice(2).join(",") || defaultTags,
          };
        });
    }

    if (contacts.length === 0) {
      return NextResponse.json(
        { error: "Provide contacts array or csvText (phone,name,tags)." },
        { status: 400 }
      );
    }

    if (
      usage.maxWaContacts !== -1 &&
      usage.waContactsUsed + contacts.length > usage.maxWaContacts
    ) {
      const remaining = Math.max(0, usage.maxWaContacts - usage.waContactsUsed);
      return NextResponse.json(
        {
          error: `WhatsApp contact limit exceeded (${usage.waContactsUsed}/${usage.maxWaContacts} on ${usage.plan.name}; ${remaining} slot(s) remaining). Upgrade your plan to import more contacts.`,
        },
        { status: 402 }
      );
    }

    const result = await upsertWaContactsBulk(auth.userId, waAccountId, contacts);
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to import contacts" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as {
      id?: string;
      name?: string;
      tags?: string[] | string;
      optOut?: boolean;
      notes?: string;
      attributes?: Record<string, string>;
    };
    if (!body.id) {
      return NextResponse.json({ error: "Contact id is required." }, { status: 400 });
    }

    const ok = await updateWaContact(auth.userId, body.id, {
      name: body.name,
      tags: body.tags,
      optOut: body.optOut,
      notes: body.notes,
      attributes: body.attributes,
    });
    if (!ok) {
      return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update contact" },
      { status: 400 }
    );
  }
}
