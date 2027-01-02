import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { runDueScheduledPosts } from "@/lib/publishers";
import { getAllSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/session";
import { processDueWaCampaigns } from "@/lib/whatsappPhase2";
import { recordDueMetrics } from "@/lib/growth";

function safeSecretEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

import path from "path";
import { getUploadsDir } from "@/lib/uploads";

let lastCleanupMs = 0;

/**
 * Automatically delete:
 * 1) Orphan `.chunks/*.part` incomplete uploads older than 6 hours
 * 2) Published media files older than 24 hours (when no scheduled/publishing/pending post still needs them)
 * 3) Any unreferenced media files older than 7 days
 * Runs at most once per hour.
 */
async function cleanupExpiredUploads(): Promise<number> {
  const now = Date.now();
  if (now - lastCleanupMs < 60 * 60 * 1000) return 0;
  lastCleanupMs = now;

  let cleaned = 0;

  // 1) Clean abandoned partial chunk uploads older than 6 hours
  try {
    const chunksDir = path.join(getUploadsDir(), ".chunks");
    if (fs.existsSync(chunksDir)) {
      const cutoffChunkMs = now - 6 * 60 * 60 * 1000;
      for (const name of fs.readdirSync(chunksDir)) {
        const full = path.join(chunksDir, name);
        try {
          const st = fs.statSync(full);
          if (st.isFile() && st.mtimeMs < cutoffChunkMs) {
            fs.unlinkSync(full);
            cleaned++;
          }
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore
  }

  // 2) Clean published (>24h) or unreferenced (>7d) media assets
  try {
    const db = await ensureDb();
    const cutoff24h = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const cutoff7d = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [candidateAssets, activePosts, publishedPosts] = await Promise.all([
      db.execute({
        sql: `SELECT id, storage_path, public_url, created_at FROM media_assets WHERE created_at < ? LIMIT 200`,
        args: [cutoff24h],
      }),
      db.execute({
        sql: `SELECT media_urls, target_config FROM posts WHERE status IN ('scheduled', 'publishing', 'pending_approval')`,
      }),
      db.execute({
        sql: `SELECT media_urls, target_config FROM posts WHERE status = 'published' AND COALESCE(published_at, updated_at) < ?`,
        args: [cutoff24h],
      }),
    ]);

    if (candidateAssets.rows.length === 0) return cleaned;

    const extractUrls = (rows: typeof activePosts.rows) => {
      const set = new Set<string>();
      for (const p of rows) {
        try {
          const urls = JSON.parse(String(p.media_urls || "[]"));
          if (Array.isArray(urls)) {
            for (const u of urls) set.add(String(u));
          }
        } catch {
          // ignore
        }
        try {
          const cfg = JSON.parse(String(p.target_config || "{}"));
          if (cfg?.thumbnailUrl) set.add(String(cfg.thumbnailUrl));
        } catch {
          // ignore
        }
      }
      return set;
    };

    const activeUrls = extractUrls(activePosts.rows);
    const oldPublishedUrls = extractUrls(publishedPosts.rows);

    for (const asset of candidateAssets.rows) {
      const publicUrl = String(asset.public_url || "");
      const createdAt = String(asset.created_at || "");
      if (activeUrls.has(publicUrl)) continue;

      const isOlderThan7d = createdAt < cutoff7d;
      const isPublished24hAgo = oldPublishedUrls.has(publicUrl);
      if (!isOlderThan7d && !isPublished24hAgo) continue;

      const storagePath = String(asset.storage_path || "");
      if (storagePath && fs.existsSync(storagePath)) {
        try {
          fs.unlinkSync(storagePath);
        } catch {
          // ignore filesystem race
        }
      }

      await db.execute({
        sql: `DELETE FROM media_assets WHERE id = ?`,
        args: [String(asset.id)],
      });
      cleaned++;
    }
    return cleaned;
  } catch {
    return cleaned;
  }
}

async function handleCron(req: NextRequest) {
  const settings = await getAllSettings();

  // If CRON_SECRET is configured, require either matching secret OR a real authenticated user session
  if (settings.cronSecret) {
    const provided =
      req.nextUrl.searchParams.get("secret") ||
      req.headers.get("x-cron-secret") ||
      req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
      "";

    const hasValidSecret =
      Boolean(provided) && safeSecretEqual(provided, settings.cronSecret);
    const hasAuthenticatedDashboardSession =
      req.headers.get("x-dashboard-trigger") === "1" &&
      Boolean(await getCurrentUser());

    if (!hasValidSecret && !hasAuthenticatedDashboardSession) {
      return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
    }
  }

  const summary = await runDueScheduledPosts();
  const waBroadcasts = await processDueWaCampaigns(25);
  const cleanedUploads = await cleanupExpiredUploads();
  const metricsSaved = await recordDueMetrics().catch(() => 0);
  return NextResponse.json({
    ok: true,
    ranAt: new Date().toISOString(),
    cleanedUploads,
    waBroadcasts,
    metricsSaved,
    ...summary,
  });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
