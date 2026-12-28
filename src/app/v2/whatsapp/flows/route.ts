import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import {
  WA_FLOW_STARTER_TEMPLATES,
  deleteWaFlow,
  listWaFlows,
  saveWaFlow,
  toggleWaFlow,
  type WaFlowEdge,
  type WaFlowNode,
} from "@/lib/whatsappFlows";

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const accountId = req.nextUrl.searchParams.get("accountId") || undefined;
  const items = await listWaFlows(auth.userId, accountId);

  return NextResponse.json({
    ok: true,
    total: items.length,
    items,
    templates: WA_FLOW_STARTER_TEMPLATES,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  if (!(await userHasAppEntitlement(auth.userId, "whatsapp"))) {
    return NextResponse.json(
      {
        error:
          "Visual Chatbot Flow Builder requires WhatsApp Pro, a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      id?: string;
      accountId?: string;
      waAccountId?: string;
      name?: string;
      description?: string;
      triggerKeywords?: string[] | string;
      active?: boolean;
      nodes?: WaFlowNode[];
      edges?: WaFlowEdge[];
    };

    const waAccountId = body.accountId || body.waAccountId || "";
    if (!waAccountId || !body.name) {
      return NextResponse.json(
        { error: "accountId and name are required." },
        { status: 400 }
      );
    }

    const flow = await saveWaFlow(auth.userId, {
      id: body.id,
      waAccountId,
      name: body.name,
      description: body.description,
      triggerKeywords: body.triggerKeywords || ["hi"],
      active: Boolean(body.active),
      nodes: Array.isArray(body.nodes) ? body.nodes : [],
      edges: Array.isArray(body.edges) ? body.edges : [],
    });

    return NextResponse.json({ ok: true, flow }, { status: body.id ? 200 : 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save flow" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as { id?: string; active?: boolean };
    if (!body.id || typeof body.active !== "boolean") {
      return NextResponse.json(
        { error: "id and boolean active are required." },
        { status: 400 }
      );
    }
    const ok = await toggleWaFlow(auth.userId, body.id, body.active);
    if (!ok) {
      return NextResponse.json({ error: "Flow not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to toggle flow" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json(
      { error: "id query parameter is required." },
      { status: 400 }
    );
  }
  const ok = await deleteWaFlow(auth.userId, id);
  if (!ok) {
    return NextResponse.json({ error: "Flow not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
