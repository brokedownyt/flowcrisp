import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import {
  deleteUserResearchHistory,
  listUserResearchHistory,
  runYouTubeChannelExplorer,
  runYouTubeVideoSearch,
} from "@/lib/youtubeResearch";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const history = await listUserResearchHistory(user.id, 25);
  return NextResponse.json({ history });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing history id" }, { status: 400 });
  }
  await deleteUserResearchHistory(user.id, id);
  return NextResponse.json({ deleted: true, id });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      mode?: "videos" | "channel";
      query?: string;
      regionCode?: string;
      publishedDays?: number | null;
      duration?: "any" | "short" | "medium" | "long";
      sortBy?: "relevance" | "viewCount" | "date";
    };

    const mode = body.mode || "videos";

    if (mode === "videos") {
      const result = await runYouTubeVideoSearch({
        userId: user.id,
        query: String(body.query || ""),
        regionCode: body.regionCode || "ANY",
        duration: body.duration || "any",
        sortBy: body.sortBy || "relevance",
        publishedDays: body.publishedDays ?? null,
      });
      return NextResponse.json(result);
    }

    if (mode === "channel") {
      const result = await runYouTubeChannelExplorer({
        userId: user.id,
        query: String(body.query || ""),
      });
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Invalid explorer mode" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "YouTube Explorer request failed",
      },
      { status: 400 }
    );
  }
}
