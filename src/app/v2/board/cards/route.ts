import { NextRequest } from "next/server";
import { boardRoute } from "@/lib/boardApi";
import { saveCard } from "@/lib/board";

/** POST /v2/board/cards: creates a card, or updates the one with the same project + externalKey. */
export async function POST(req: NextRequest) {
  return boardRoute(req, async (userId, body) => {
    const { card, created } = await saveCard(userId, { ...body, cardId: undefined }, "ai");
    return { data: { card, created }, status: created ? 201 : 200 };
  });
}
