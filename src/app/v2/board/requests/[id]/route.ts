import { NextRequest } from "next/server";
import { boardRoute } from "@/lib/boardApi";
import { answerRequest } from "@/lib/board";

type Ctx = { params: Promise<{ id: string }> };

/** DELETE /v2/board/requests/:id: takes back an open question. Answering stays with the owner. */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  return boardRoute(req, async (userId) => ({
    data: { request: await answerRequest(userId, id, "dismissed", "", "ai") },
  }));
}
