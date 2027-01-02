import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getGrowth, setYouTubeHistory } from "@/lib/growth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getGrowth(user.id));
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { youtubeHistory?: unknown };
  if (typeof body.youtubeHistory !== "boolean") {
    return NextResponse.json({ error: "youtubeHistory must be true or false" }, { status: 400 });
  }
  await setYouTubeHistory(user.id, body.youtubeHistory);
  return NextResponse.json(await getGrowth(user.id));
}
