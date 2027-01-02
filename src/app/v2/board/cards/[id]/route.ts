import { NextRequest } from "next/server";
import { boardRoute } from "@/lib/boardApi";
import { deleteCard, saveCard } from "@/lib/board";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  return boardRoute(req, async (userId, body) => ({
    data: { card: (await saveCard(userId, { ...body, cardId: id }, "ai")).card },
  }));
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;
  return boardRoute(req, async (userId) => {
    await deleteCard(userId, id, "ai");
    return { data: { ok: true } };
  });
}
