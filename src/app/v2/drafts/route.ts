import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";
import { resolveUserProjectId } from "@/lib/projects";
import { BoardError, resolveCardId } from "@/lib/board";

const CreateDraftSchema = z.object({
  project: z.string().trim().min(1).optional(),
  accountId: z.string().trim().min(1).optional(),
  title: z.string().max(150).optional(),
  text: z.string().default(""),
  mediaUrls: z.array(z.string().min(1)).default([]),
  tags: z.array(z.string()).optional(),
  categoryId: z.string().optional(),
  privacyStatus: z.enum(["public", "unlisted", "private"]).optional(),
  isMadeForKids: z.boolean().optional(),
  shouldNotifySubscribers: z.boolean().optional(),
  thumbnailUrl: z.string().optional(),
  scheduledTime: z.string().datetime().optional().nullable(),
  allowDuplicate: z.boolean().optional(),
  /** Content board card that should follow this draft */
  cardId: z.string().optional(),
});

/**
 * GET /v2/drafts
 *
 * Lists local FlowCrisp workspace drafts & queued items (`pending_approval` and `scheduled`)
 * so automation scripts can avoid creating duplicate entries.
 * Per YouTube API Services Developer Policies Section III.I.15:
 * - Never calls YouTube Data API and never returns OAuth account IDs, channel info,
 *   platform identifiers, or external YouTube URLs.
 */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const projectRef = req.nextUrl.searchParams.get("project")?.trim() || null;
  const statusFilter = req.nextUrl.searchParams.get("status")?.trim() || "active";
  const limit = Math.min(
    Math.max(Number(req.nextUrl.searchParams.get("limit") || 50), 1),
    200
  );

  const db = await ensureDb();
  const clauses: string[] = ["user_id = ?"];
  const args: (string | number)[] = [auth.userId];

  if (statusFilter === "pending_approval") {
    clauses.push("status = 'pending_approval'");
  } else if (statusFilter === "scheduled") {
    clauses.push("status = 'scheduled'");
  } else {
    clauses.push("status IN ('pending_approval', 'scheduled')");
  }

  if (projectRef) {
    const projectId = await resolveUserProjectId(auth.userId, projectRef);
    if (!projectId) {
      return NextResponse.json(
        { error: `Project '${projectRef}' not found.` },
        { status: 404 }
      );
    }
    clauses.push(
      "account_id IN (SELECT id FROM social_accounts WHERE user_id = ? AND project_id = ?)"
    );
    args.push(auth.userId, projectId);
  }

  args.push(limit);
  const res = await db.execute({
    sql: `SELECT id, status, text, media_urls, target_config, scheduled_time, created_at
          FROM posts
          WHERE ${clauses.join(" AND ")}
          ORDER BY COALESCE(scheduled_time, created_at) DESC
          LIMIT ?`,
    args,
  });

  const items = res.rows.map((r) => {
    let target: Record<string, unknown> = {};
    let mediaUrls: string[] = [];
    try {
      target = JSON.parse(String(r.target_config || "{}"));
    } catch {
      target = {};
    }
    try {
      mediaUrls = JSON.parse(String(r.media_urls || "[]"));
    } catch {
      mediaUrls = [];
    }
    return {
      draftId: String(r.id),
      status: String(r.status),
      title: typeof target.title === "string" ? target.title : "",
      text: String(r.text || ""),
      mediaUrls,
      scheduledTime: r.scheduled_time ? String(r.scheduled_time) : null,
      createdAt: String(r.created_at),
    };
  });

  return NextResponse.json({ total: items.length, items });
}

/**
 * POST /v2/drafts
 *
 * Saves a local workspace content draft (`status = 'pending_approval'`) inside FlowCrisp.
 * Per YouTube API Services Developer Policies Section III.I.15:
 * - This endpoint NEVER calls any external publishing API (including YouTube Data API).
 * - It NEVER returns OAuth account data, channel metadata, or YouTube IDs.
 * - It NEVER schedules or publishes automatically; the authenticated owner must manually
 *   review and click "Approve" inside the FlowCrisp web dashboard (https://flowcrisp.com/app).
 */
export async function POST(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const raw = await req.json();
    const parsed = CreateDraftSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid draft payload",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (!data.project && !data.accountId) {
      return NextResponse.json(
        {
          error:
            "Provide either 'project' (project name, slug, or ID) or 'accountId' to stage a draft.",
        },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    let targetAccountId = "";
    let targetPlatform = "";

    if (data.accountId) {
      const acctRes = await db.execute({
        sql: "SELECT id, platform FROM social_accounts WHERE id = ? AND user_id = ? LIMIT 1",
        args: [data.accountId, auth.userId],
      });
      if (acctRes.rows.length === 0) {
        return NextResponse.json(
          { error: "Target account not found in your workspace." },
          { status: 404 }
        );
      }
      targetAccountId = String(acctRes.rows[0].id);
      targetPlatform = String(acctRes.rows[0].platform);
    } else if (data.project) {
      const projectId = await resolveUserProjectId(auth.userId, data.project);
      if (!projectId) {
        return NextResponse.json(
          { error: `Project '${data.project}' not found.` },
          { status: 404 }
        );
      }
      // Prefer the project's YouTube channel for web-approval drafts, falling back to any account in the project
      const acctRes = await db.execute({
        sql: `SELECT id, platform FROM social_accounts
              WHERE user_id = ? AND project_id = ?
              ORDER BY CASE WHEN platform = 'youtube' THEN 0 ELSE 1 END, created_at ASC
              LIMIT 1`,
        args: [auth.userId, projectId],
      });
      if (acctRes.rows.length === 0) {
        return NextResponse.json(
          {
            error: `No connected account found inside project '${data.project}'. Connect it in the FlowCrisp web dashboard first.`,
          },
          { status: 404 }
        );
      }
      targetAccountId = String(acctRes.rows[0].id);
      targetPlatform = String(acctRes.rows[0].platform);
    }

    // Automatic duplicate guard: check active (pending_approval / scheduled) items for same title or mediaUrl
    if (!data.allowDuplicate) {
      const normTitle = (data.title || "").trim().toLowerCase();
      const primaryMedia = (data.mediaUrls[0] || "").trim();
      if (normTitle || primaryMedia) {
        const cutoff30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const existingRes = await db.execute({
          sql: `SELECT id, status, media_urls, target_config, scheduled_time
                FROM posts
                WHERE user_id = ? AND account_id = ?
                  AND status IN ('pending_approval', 'scheduled')
                  AND created_at >= ?
                ORDER BY created_at DESC
                LIMIT 100`,
          args: [auth.userId, targetAccountId, cutoff30d],
        });
        for (const row of existingRes.rows) {
          let rowTitle = "";
          let rowMedia: string[] = [];
          try {
            const cfg = JSON.parse(String(row.target_config || "{}")) as Record<string, unknown>;
            rowTitle = typeof cfg.title === "string" ? cfg.title.trim().toLowerCase() : "";
          } catch {
            rowTitle = "";
          }
          try {
            rowMedia = JSON.parse(String(row.media_urls || "[]"));
          } catch {
            rowMedia = [];
          }
          const sameTitle = Boolean(normTitle && rowTitle && normTitle === rowTitle);
          const sameMedia = Boolean(primaryMedia && rowMedia.includes(primaryMedia));
          if (sameTitle || sameMedia) {
            return NextResponse.json(
              {
                error:
                  "Duplicate draft or queued item already exists in FlowCrisp for this project.",
                duplicate: true,
                existingDraftId: String(row.id),
                existingStatus: String(row.status),
                existingScheduledTime: row.scheduled_time ? String(row.scheduled_time) : null,
              },
              { status: 409 }
            );
          }
        }
      }
    }

    // Cap pending drafts per user to prevent DB spam
    const pendingRes = await db.execute({
      sql: "SELECT COUNT(*) AS cnt FROM posts WHERE user_id = ? AND status = 'pending_approval'",
      args: [auth.userId],
    });
    const pendingCount = Number(pendingRes.rows[0]?.cnt || 0);
    if (pendingCount >= 100) {
      return NextResponse.json(
        {
          error:
            "Pending approval queue is full (100 drafts). Please approve or clear existing drafts in the FlowCrisp web dashboard first.",
        },
        { status: 429 }
      );
    }

    const cardId = await resolveCardId(auth.userId, data.cardId);
    const draftId = crypto.randomUUID();
    const now = new Date().toISOString();
    const targetConfig: Record<string, unknown> = {
      ...(data.title ? { title: data.title } : {}),
      ...(data.tags ? { tags: data.tags } : {}),
      ...(data.categoryId ? { categoryId: data.categoryId } : {}),
      ...(data.privacyStatus ? { privacyStatus: data.privacyStatus } : {}),
      ...(data.isMadeForKids !== undefined ? { isMadeForKids: data.isMadeForKids } : {}),
      ...(data.shouldNotifySubscribers !== undefined
        ? { shouldNotifySubscribers: data.shouldNotifySubscribers }
        : {}),
      ...(data.thumbnailUrl ? { thumbnailUrl: data.thumbnailUrl } : {}),
    };

    await db.execute({
      sql: `INSERT INTO posts (
              id, user_id, account_id, platform, status, text, media_urls, target_config,
              scheduled_time, created_at, updated_at, card_id
            ) VALUES (?, ?, ?, ?, 'pending_approval', ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        draftId,
        auth.userId,
        targetAccountId,
        targetPlatform,
        data.text,
        JSON.stringify(data.mediaUrls),
        JSON.stringify(targetConfig),
        data.scheduledTime || null,
        now,
        now,
        cardId,
      ],
    });

    return NextResponse.json(
      {
        ok: true,
        draftId,
        status: "pending_approval",
        requiresUserApproval: true,
        scheduledTime: data.scheduledTime || null,
        approvalUrl: "https://flowcrisp.com/app?tab=queue",
        message:
          "Saved as a local workspace draft (pending_approval). No publishing or scheduling will occur until you review and click Approve inside the FlowCrisp web dashboard.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save draft" },
      { status: err instanceof BoardError ? err.status : 500 }
    );
  }
}
