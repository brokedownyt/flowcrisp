import { ensureDb, type PostRow, type SocialAccountRow } from "../db";
import { publishToInstagram, type InstagramTargetConfig } from "./instagram";
import { publishToFacebook, type FacebookTargetConfig } from "./facebook";
import { publishToYouTube, type YouTubeTargetConfig } from "./youtube";

export interface PublishOutcome {
  postSubmissionId: string;
  status: "publishing" | "published" | "failed";
  publicUrl?: string;
  externalPostId?: string;
  errorMessage?: string;
}

export async function publishPostById(postId: string): Promise<PublishOutcome> {
  const db = await ensureDb();
  const postRes = await db.execute({
    sql: "SELECT * FROM posts WHERE id = ? LIMIT 1",
    args: [postId],
  });

  if (postRes.rows.length === 0) {
    throw new Error(`Post not found: ${postId}`);
  }

  const post = postRes.rows[0] as unknown as PostRow;

  // Idempotent guard: never double-publish an already published post
  if (post.status === "published") {
    return {
      postSubmissionId: postId,
      status: "published",
      externalPostId: post.external_post_id || undefined,
      publicUrl: post.public_url || undefined,
    };
  }

  // Atomic lock: only one worker/click can transition a post into 'publishing'
  const now = new Date().toISOString();
  const lockRes = await db.execute({
    sql: `UPDATE posts
          SET status = 'publishing', error_message = NULL, updated_at = ?
          WHERE id = ? AND status NOT IN ('publishing', 'published')`,
    args: [now, postId],
  });

  if (Number(lockRes.rowsAffected ?? 0) === 0) {
    return {
      postSubmissionId: postId,
      status: "publishing",
      errorMessage: "This post is already uploading & publishing. Please wait.",
    };
  }

  const accountRes = await db.execute({
    sql: "SELECT * FROM social_accounts WHERE id = ? LIMIT 1",
    args: [post.account_id],
  });

  if (accountRes.rows.length === 0) {
    const errMsg = `Connected social account not found: ${post.account_id}`;
    await db.execute({
      sql: "UPDATE posts SET status = 'failed', error_message = ?, updated_at = ? WHERE id = ?",
      args: [errMsg, new Date().toISOString(), postId],
    });
    return { postSubmissionId: postId, status: "failed", errorMessage: errMsg };
  }

  const account = accountRes.rows[0] as unknown as SocialAccountRow;

  try {
    const mediaUrls = JSON.parse(post.media_urls || "[]") as string[];
    const targetConfig = JSON.parse(post.target_config || "{}") as Record<
      string,
      unknown
    >;

    let result;
    if (account.platform === "instagram") {
      result = await publishToInstagram(
        account,
        post.text,
        mediaUrls,
        targetConfig as InstagramTargetConfig
      );
    } else if (account.platform === "facebook") {
      result = await publishToFacebook(
        account,
        post.text,
        mediaUrls,
        targetConfig as FacebookTargetConfig
      );
    } else if (account.platform === "youtube") {
      result = await publishToYouTube(
        account,
        post.text,
        mediaUrls,
        targetConfig as YouTubeTargetConfig
      );
    } else {
      throw new Error(`Unsupported platform: ${account.platform}`);
    }

    const doneAt = new Date().toISOString();
    await db.execute({
      sql: `UPDATE posts
            SET status = 'published',
                published_at = ?,
                external_post_id = ?,
                public_url = ?,
                error_message = NULL,
                updated_at = ?
            WHERE id = ?`,
      args: [
        doneAt,
        result.externalPostId,
        result.publicUrl,
        doneAt,
        postId,
      ],
    });

    return {
      postSubmissionId: postId,
      status: "published",
      externalPostId: result.externalPostId,
      publicUrl: result.publicUrl,
    };
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Unknown publishing error";
    const failAt = new Date().toISOString();
    await db.execute({
      sql: `UPDATE posts
            SET status = 'failed',
                error_message = ?,
                retry_count = retry_count + 1,
                updated_at = ?
            WHERE id = ?`,
      args: [errorMessage, failAt, postId],
    });
    return {
      postSubmissionId: postId,
      status: "failed",
      errorMessage,
    };
  }
}

export async function runDueScheduledPosts(): Promise<{
  processed: number;
  published: number;
  failed: number;
  results: PublishOutcome[];
}> {
  const db = await ensureDb();
  const nowIso = new Date().toISOString();

  const dueRes = await db.execute({
    sql: `SELECT id FROM posts
          WHERE status = 'scheduled'
            AND (scheduled_time IS NULL OR scheduled_time <= ?)
          ORDER BY scheduled_time ASC
          LIMIT 20`,
    args: [nowIso],
  });

  const results: PublishOutcome[] = [];
  let published = 0;
  let failed = 0;

  for (const row of dueRes.rows) {
    const outcome = await publishPostById(String(row.id));
    results.push(outcome);
    if (outcome.status === "published") published++;
    else failed++;
  }

  return {
    processed: results.length,
    published,
    failed,
    results,
  };
}
