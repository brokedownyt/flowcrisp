import { NextRequest, NextResponse } from "next/server";
import { requireApiKey } from "@/lib/auth";
import { ensureDb, type SocialAccountRow } from "@/lib/db";
import {
  getPostCommentsForAccount,
  getUserSocialAccount,
  getYouTubeVideoComments,
  listAccountPosts,
  type CommentSort,
} from "@/lib/comments";

export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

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
          { error: "accountId is required for action=posts." },
          { status: 400 }
        );
      }
      const account = await getUserSocialAccount(auth.userId, accountId);
      if (!account) {
        return NextResponse.json(
          { error: "Connected account not found." },
          { status: 404 }
        );
      }
      const posts = await listAccountPosts(account, Math.min(limit, 30));
      return NextResponse.json({
        accountId: account.id,
        platform: account.platform,
        total: posts.length,
        items: posts,
      });
    }

    if (youtubeUrl) {
      let ytAccount: SocialAccountRow | null = null;
      if (accountId) {
        const candidate = await getUserSocialAccount(auth.userId, accountId);
        if (candidate?.platform === "youtube") ytAccount = candidate;
      } else {
        const db = await ensureDb();
        const ytRes = await db.execute({
          sql: "SELECT * FROM social_accounts WHERE user_id = ? AND platform = 'youtube' ORDER BY created_at DESC LIMIT 1",
          args: [auth.userId],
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
        items: comments,
      });
    }

    if (!accountId || !postId) {
      return NextResponse.json(
        { error: "Provide accountId and postId (or youtubeUrl)." },
        { status: 400 }
      );
    }

    const account = await getUserSocialAccount(auth.userId, accountId);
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
      items: comments,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch comments" },
      { status: 400 }
    );
  }
}
