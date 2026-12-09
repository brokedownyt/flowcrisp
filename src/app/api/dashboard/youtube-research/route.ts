import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import {
  runYouTubeChannelAudit,
  runYouTubeKeywordResearch,
  runYouTubeOutlierFinder,
} from "@/lib/youtubeResearch";

export const dynamic = "force-dynamic";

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
      publishedDays?: number | null;
      duration?: "any" | "short" | "medium" | "long";
      minOutlierScore?: number;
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
