import { NextRequest, NextResponse } from "next/server";
import { requireApiKey } from "@/lib/auth";
import { listUserSocialMetrics } from "@/lib/comments";

export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const limitParam = Number(req.nextUrl.searchParams.get("limit") || 15);
  const limit = Math.min(Math.max(Number.isFinite(limitParam) ? limitParam : 15, 1), 30);

  try {
    const data = await listUserSocialMetrics(auth.userId, limit);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "private, max-age=120",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch recent metrics" },
      { status: 500 }
    );
  }
}
