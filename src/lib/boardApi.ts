import { NextRequest, NextResponse } from "next/server";
import { requireApiKey } from "@/lib/auth";
import { BoardError } from "@/lib/board";

/** Runs a REST v2 board call: API key check, JSON body, and readable errors. */
export async function boardRoute(
  req: NextRequest,
  run: (userId: string, body: Record<string, unknown>) => Promise<{ data: unknown; status?: number }>
) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;
  let body: Record<string, unknown> = {};
  if (req.method === "POST" || req.method === "PATCH") {
    const raw = await req.json().catch(() => null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return NextResponse.json({ error: "Send a JSON object." }, { status: 400 });
    }
    body = raw as Record<string, unknown>;
  }
  try {
    const { data, status } = await run(auth.userId, body);
    return NextResponse.json(data, { status: status || 200 });
  } catch (err) {
    if (err instanceof BoardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Board API failed", err);
    return NextResponse.json({ error: "Could not complete the request." }, { status: 500 });
  }
}
