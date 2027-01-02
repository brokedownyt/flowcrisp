import { NextRequest } from "next/server";
import { boardRoute } from "@/lib/boardApi";
import { createRequest, listRequests } from "@/lib/board";

/** GET /v2/board/requests?project=&status=&id=: the owner's answers. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  return boardRoute(req, async (userId) => ({
    data: {
      items: await listRequests(userId, {
        project: q.get("project"),
        status: q.get("status"),
        requestId: q.get("id"),
      }),
    },
  }));
}

/** POST /v2/board/requests: asks the owner for an approval or a to-do. */
export async function POST(req: NextRequest) {
  return boardRoute(req, async (userId, body) => ({
    data: { request: await createRequest(userId, body, "ai") },
    status: 201,
  }));
}
