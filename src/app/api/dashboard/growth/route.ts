import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getGrowth, setOwnYouTubeChannels, setYouTubeHistory } from "@/lib/growth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getGrowth(user.id));
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    youtubeHistory?: unknown;
    youtubeOwnChannels?: unknown;
  };
  const { youtubeHistory: history, youtubeOwnChannels: own } = body;
  if (history === undefined && own === undefined) {
    return NextResponse.json({ error: "Send youtubeHistory or youtubeOwnChannels" }, { status: 400 });
  }
  if (history !== undefined && typeof history !== "boolean") {
    return NextResponse.json({ error: "youtubeHistory must be true or false" }, { status: 400 });
  }
  if (own !== undefined && !Array.isArray(own)) {
    return NextResponse.json({ error: "youtubeOwnChannels must be a list of account ids" }, { status: 400 });
  }
  if (own) await setOwnYouTubeChannels(user.id, own.map(String));
  if (history !== undefined) await setYouTubeHistory(user.id, history);
  return NextResponse.json(await getGrowth(user.id));
}
