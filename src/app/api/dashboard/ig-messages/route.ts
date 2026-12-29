import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import {
  getUserSocialAccount,
  listInstagramConversations,
  sendInstagramDirectMessage,
} from "@/lib/comments";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const accountId = String(sp.get("accountId") || "").trim();
  const limit = Math.min(Math.max(Number(sp.get("limit") || 15), 1), 30);

  if (!accountId) {
    return NextResponse.json(
      { error: "accountId is required." },
      { status: 400 }
    );
  }

  try {
    const account = await getUserSocialAccount(user.id, accountId);
    if (!account || account.platform !== "instagram") {
      return NextResponse.json(
        { error: "Connected Instagram account not found." },
        { status: 404 }
      );
    }

    const conversations = await listInstagramConversations(account, limit);
    return NextResponse.json({
      accountId: account.id,
      username: account.username,
      conversations,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load Instagram messages",
      },
      { status: 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      accountId?: string;
      recipientId?: string;
      text?: string;
    };
    const accountId = String(body.accountId || "").trim();
    const recipientId = String(body.recipientId || "").trim();
    const text = String(body.text || "").trim();

    if (!accountId || !recipientId || !text) {
      return NextResponse.json(
        { error: "accountId, recipientId, and text are required." },
        { status: 400 }
      );
    }

    const account = await getUserSocialAccount(user.id, accountId);
    if (!account || account.platform !== "instagram") {
      return NextResponse.json(
        { error: "Connected Instagram account not found." },
        { status: 404 }
      );
    }

    const sent = await sendInstagramDirectMessage(account, recipientId, text);
    return NextResponse.json({ ok: true, sent });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to send Instagram DM",
      },
      { status: 400 }
    );
  }
}
