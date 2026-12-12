import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { runDueScheduledPosts } from "@/lib/publishers";
import { getAllSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/session";
import { processDueWaCampaigns } from "@/lib/whatsappPhase2";

function safeSecretEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

let lastCleanupMs = 0;

/**
 * Automatically delete uploaded files older than 7 days that are no longer
 * referenced by any pending/scheduled post. Runs at most once per hour.
 */
async function cleanupExpiredUploads(): Promise<number> {
  const now = Date.now();
  if (now - lastCleanupMs < 60 * 60 * 1000) return 0;
  lastCleanupMs = now;

  try {
    const db = await ensureDb();
    const cutoffIso = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [oldAssets, pendingPosts] = await Promise.all([
      db.execute({
        sql: `SELECT id, storage_path, public_url FROM media_assets WHERE created_at < ? LIMIT 100`,
        args: [cutoffIso],
      }),
      db.execute({
        sql: `SELECT media_urls, target_config FROM posts WHERE status IN ('scheduled', 'publishing')`,
      }),
    ]);

    if (oldAssets.rows.length === 0) return 0;

    const activeUrls = new Set<string>();
    for (const p of pendingPosts.rows) {
      try {
        const urls = JSON.parse(String(p.media_urls || "[]"));
        if (Array.isArray(urls)) {
          for (const u of urls) activeUrls.add(String(u));
        }
      } catch {
        // ignore
      }
      try {
        const cfg = JSON.parse(String(p.target_config || "{}"));
        if (cfg?.thumbnailUrl) activeUrls.add(String(cfg.thumbnailUrl));
      } catch {
        // ignore
      }
    }

    let cleaned = 0;
    for (const asset of oldAssets.rows) {
      const publicUrl = String(asset.public_url || "");
      if (activeUrls.has(publicUrl)) continue;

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
    return 0;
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
  return NextResponse.json({
    ok: true,
    ranAt: new Date().toISOString(),
    cleanedUploads,
    waBroadcasts,
    ...summary,
  });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
