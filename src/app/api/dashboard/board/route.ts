import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import {
  BoardError,
  answerRequest,
  createRequest,
  deleteCard,
  getBoardForDashboard,
  saveCard,
  updateProjectSettings,
} from "@/lib/board";
import type { RequestStatus } from "@/lib/board.shared";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getBoardForDashboard(user.id));
}

/** One action per call; the answer is always the fresh board. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(body.id || "");

  try {
    switch (body.action) {
      case "save_card":
        await saveCard(user.id, body, "user");
        break;
      case "delete_card":
        await deleteCard(user.id, id, "user");
        break;
      case "create_request":
        await createRequest(user.id, body, "user");
        break;
      case "answer_request":
        await answerRequest(user.id, id, body.status as RequestStatus, body.note, "user");
        break;
      case "project_settings":
        await updateProjectSettings(user.id, body.project, body);
        break;
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
    return NextResponse.json(await getBoardForDashboard(user.id));
  } catch (err) {
    if (err instanceof BoardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Board action failed", err);
    return NextResponse.json({ error: "Could not save. Please try again." }, { status: 500 });
  }
}
