import { NextRequest } from "next/server";
import { boardRoute } from "@/lib/boardApi";
import { getBoardForAgents } from "@/lib/board";

/**
 * GET /v2/board?project=slug
 *
 * Content board per project: pause switch, the owner's instructions, cards and requests.
 * Per YouTube API Services Developer Policies Section III.I.15 it holds only what was typed
 * into FlowCrisp, never data of a connected YouTube channel.
 */
export async function GET(req: NextRequest) {
  return boardRoute(req, async (userId) => ({
    data: await getBoardForAgents(userId, req.nextUrl.searchParams.get("project")?.trim()),
  }));
}
