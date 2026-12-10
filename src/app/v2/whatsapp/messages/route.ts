import { NextRequest, NextResponse } from "next/server";
import { requireUserOrApiKey } from "@/lib/auth";
import { listWaMessages } from "@/lib/whatsapp";

export async function GET(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  const sp = req.nextUrl.searchParams;
  const waAccountId = sp.get("accountId") || sp.get("waAccountId") || undefined;
  const phone = sp.get("phone") || undefined;
  const limit = Number(sp.get("limit") || 50);
  const offset = Number(sp.get("offset") || 0);

  const items = await listWaMessages(auth.userId, {
    waAccountId,
    phone,
    limit,
    offset,
  });

  return NextResponse.json({
    total: items.length,
    limit,
    offset,
    items,
  });
}
