import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import {
  deleteUserResearchHistory,
  listUserResearchHistory,
  runYouTubeChannelAudit,
  runYouTubeKeywordResearch,
  runYouTubeOutlierFinder,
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
      mode?: "keywords" | "outliers" | "channel";
      keyword?: string;
      niche?: string;
      query?: string;
      regionCode?: string;
      relevanceLanguage?: string;
      publishedDays?: number | null;
      duration?: "any" | "short" | "medium" | "long";
      minOutlierScore?: number;
      sortBy?: "relevance" | "viewCount" | "date";
      maxChannelSubs?: number | null;
      minViews?: number;
    };

    const mode = body.mode || "keywords";

    if (mode === "keywords") {
      const result = await runYouTubeKeywordResearch({
        userId: user.id,
        keyword: String(body.keyword || body.query || ""),
        regionCode: body.regionCode,
        publishedDays: body.publishedDays ?? null,
      });
      return NextResponse.json(result);
    }

    if (mode === "outliers") {
      const result = await runYouTubeOutlierFinder({
        userId: user.id,
        niche: String(body.niche || body.keyword || body.query || ""),
        publishedDays: body.publishedDays ?? 30,
        duration: body.duration || "any",
        minOutlierScore: body.minOutlierScore ?? 1.5,
        sortBy: body.sortBy || "relevance",
        regionCode: body.regionCode || "ANY",
        relevanceLanguage: body.relevanceLanguage || "any",
        maxChannelSubs: body.maxChannelSubs ?? null,
        minViews: body.minViews ?? 0,
      });
      return NextResponse.json(result);
    }

    if (mode === "channel") {
      const result = await runYouTubeChannelAudit({
        userId: user.id,
        query: String(body.query || body.keyword || ""),
      });
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Invalid research mode" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "YouTube research request failed",
      },
      { status: 400 }
    );
  }
}
