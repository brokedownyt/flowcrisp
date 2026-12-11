import { NextRequest, NextResponse } from "next/server";
import { requireApiKey } from "@/lib/auth";
import {
  getPostCommentsForAccount,
  getUserSocialAccount,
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
      if (account.platform === "youtube") {
        return NextResponse.json(
          {
            error:
              "YouTube videos and comments are exclusively available directly inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from external REST API access.",
          },
          { status: 403 }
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

    if (!accountId || !postId) {
      return NextResponse.json(
        { error: "Provide accountId and postId for a connected Instagram or Facebook account." },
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
    if (account.platform === "youtube") {
      return NextResponse.json(
        {
          error:
            "YouTube comments are exclusively available directly inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from external REST API access.",
        },
        { status: 403 }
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
