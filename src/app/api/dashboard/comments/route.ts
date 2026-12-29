import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { ensureDb, type SocialAccountRow } from "@/lib/db";
import {
  getPostCommentsForAccount,
  getUserSocialAccount,
  getYouTubeVideoComments,
  listAccountPosts,
  replyToComment,
  type CommentSort,
} from "@/lib/comments";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const action = sp.get("action") || "comments";
  const accountId = sp.get("accountId") || "";
  const postId = sp.get("postId") || "";
  const youtubeUrl = sp.get("youtubeUrl") || "";
  const sort: CommentSort = sp.get("sort") === "newest" ? "newest" : "top";
  const limit = Math.min(Math.max(Number(sp.get("limit") || 50), 1), 100);
  const query = sp.get("query") || "";
  const minLikes = Math.max(0, Number(sp.get("minLikes") || 0));

  try {
    if (action === "posts") {
      if (!accountId) {
        return NextResponse.json(
          { error: "accountId is required to list posts." },
          { status: 400 }
        );
      }
      const account = await getUserSocialAccount(user.id, accountId);
      if (!account) {
        return NextResponse.json(
          { error: "Connected account not found." },
          { status: 404 }
        );
      }
      const posts = await listAccountPosts(account, Math.min(limit, 30));
      return NextResponse.json({
        account: {
          id: account.id,
          platform: account.platform,
          username: account.username,
          fullname: account.fullname,
        },
        posts,
      });
    }

    // Direct YouTube URL / Video ID mode
    if (youtubeUrl) {
      let ytAccount: SocialAccountRow | null = null;
      if (accountId) {
        const candidate = await getUserSocialAccount(user.id, accountId);
        if (candidate?.platform === "youtube") ytAccount = candidate;
      } else {
        const db = await ensureDb();
        const ytRes = await db.execute({
          sql: "SELECT * FROM social_accounts WHERE user_id = ? AND platform = 'youtube' ORDER BY created_at DESC LIMIT 1",
          args: [user.id],
        });
        if (ytRes.rows.length > 0) {
          ytAccount = ytRes.rows[0] as unknown as SocialAccountRow;
        }
      }

      const { videoId, comments } = await getYouTubeVideoComments(youtubeUrl, {
        account: ytAccount,
        sort,
        limit,
        query,
        minLikes,
      });
      return NextResponse.json({
        platform: "youtube",
        postId: videoId,
        total: comments.length,
        comments,
      });
    }

    if (!accountId || !postId) {
      return NextResponse.json(
        { error: "Provide accountId + postId, or youtubeUrl." },
        { status: 400 }
      );
    }

    const account = await getUserSocialAccount(user.id, accountId);
    if (!account) {
      return NextResponse.json(
        { error: "Connected account not found." },
        { status: 404 }
      );
    }

    const comments = await getPostCommentsForAccount(account, postId, {
      sort,
      limit,
      query,
      minLikes,
    });

    return NextResponse.json({
      platform: account.platform,
      accountId: account.id,
      postId,
      total: comments.length,
      comments,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch comments" },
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
      commentId?: string;
      text?: string;
    };
    const accountId = String(body.accountId || "").trim();
    const commentId = String(body.commentId || "").trim();
    const text = String(body.text || "").trim();

    if (!accountId || !commentId || !text) {
      return NextResponse.json(
        { error: "accountId, commentId, and text are required." },
        { status: 400 }
      );
    }

    const account = await getUserSocialAccount(user.id, accountId);
    if (!account) {
      return NextResponse.json(
        { error: "Connected account not found." },
        { status: 404 }
      );
    }

    const reply = await replyToComment(account, commentId, text);
    return NextResponse.json({ ok: true, reply });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to post reply" },
      { status: 400 }
    );
  }
}
