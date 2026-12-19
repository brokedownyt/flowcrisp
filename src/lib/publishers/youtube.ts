import fs from "fs";
import { ensureDb, type SocialAccountRow } from "../db";
import { getAllSettings } from "../settings";
import { resolveLocalUploadPath } from "../uploads";
import type { PublishResult } from "./instagram";

export interface YouTubeTargetConfig {
  title?: string;
  privacyStatus?: "public" | "unlisted" | "private";
  shouldNotifySubscribers?: boolean;
  isMadeForKids?: boolean;
  tags?: string[];
  categoryId?: string;
  thumbnailUrl?: string;
}

const YT_UPLOAD_CHUNK_BYTES = 16 * 1024 * 1024; // 16 MB (multiple of 256 KB required by YouTube Resumable API)

export async function getValidYouTubeAccessToken(
  account: SocialAccountRow
): Promise<string> {
  const now = Date.now();
  const expiresAt = account.token_expires_at
    ? new Date(account.token_expires_at).getTime()
    : 0;

  // Refresh if expired or expiring within 2 minutes
  if (expiresAt > now + 120_000) {
    return account.access_token;
  }

  if (!account.refresh_token) {
    return account.access_token;
  }

  const settings = await getAllSettings();
  if (!settings.googleClientId || !settings.googleClientSecret) {
    throw new Error(
      "Google OAuth credentials are missing in Settings. Cannot refresh expired YouTube token."
    );
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: settings.googleClientId,
      client_secret: settings.googleClientSecret,
      refresh_token: account.refresh_token,
      grant_type: "refresh_token",
    }),
  });

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (!res.ok || !data.access_token) {
    throw new Error(
      `Failed to refresh YouTube token: ${data.error_description || data.error || "Unknown error"}`
    );
  }

  const newExpiresAt = new Date(
    Date.now() + (data.expires_in || 3600) * 1000
  ).toISOString();

  const db = await ensureDb();
  await db.execute({
    sql: "UPDATE social_accounts SET access_token = ?, token_expires_at = ?, updated_at = ? WHERE id = ?",
    args: [data.access_token, newExpiresAt, new Date().toISOString(), account.id],
  });

  return data.access_token;
}

async function fetchSmallBinary(
  mediaUrl: string
): Promise<{ buffer: Buffer; contentType: string }> {
  const local = resolveLocalUploadPath(mediaUrl);
  if (local) {
    const buffer = fs.readFileSync(local.filePath);
    return { buffer, contentType: local.contentType };
  }

  const res = await fetch(mediaUrl);
  if (!res.ok) {
    throw new Error(
      `Could not download media from URL (${res.status} ${res.statusText})`
    );
  }
  const arrayBuf = await res.arrayBuffer();
  const contentType = res.headers.get("content-type") || "application/octet-stream";
  return { buffer: Buffer.from(arrayBuf), contentType };
}

/**
 * Streams a local file from disk to YouTube's Resumable Upload URL in 16 MB chunks
 * so multi-GB (3-5 GB) 4K videos upload cleanly using ~16 MB RAM without OOM.
 */
async function uploadLocalFileInChunks(
  uploadUrl: string,
  filePath: string,
  totalSize: number,
  contentType: string
): Promise<{ id?: string; error?: { message?: string } }> {
  const fd = fs.openSync(filePath, "r");
  try {
    let offset = 0;
    while (offset < totalSize) {
      const remaining = totalSize - offset;
      const chunkLen = Math.min(YT_UPLOAD_CHUNK_BYTES, remaining);
      const chunkBuf = Buffer.allocUnsafe(chunkLen);
      const bytesRead = fs.readSync(fd, chunkBuf, 0, chunkLen, offset);
      if (bytesRead <= 0) break;

      const slice = bytesRead === chunkLen ? chunkBuf : chunkBuf.subarray(0, bytesRead);
      const end = offset + bytesRead - 1;
      const isFinal = offset + bytesRead >= totalSize;

      let res: Response | null = null;
      let lastErr: unknown = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          res = await fetch(uploadUrl, {
            method: "PUT",
            headers: {
              "Content-Type": contentType,
              "Content-Length": String(bytesRead),
              "Content-Range": `bytes ${offset}-${end}/${totalSize}`,
            },
            body: new Uint8Array(slice.buffer, slice.byteOffset, slice.byteLength),
          });
          if (res.status < 500) break;
        } catch (e) {
          lastErr = e;
        }
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      }

      if (!res) {
        throw new Error(
          `YouTube chunk upload failed at byte ${offset}: ${
            lastErr instanceof Error ? lastErr.message : "Network error"
          }`
        );
      }

      if (res.status === 308 && !isFinal) {
        offset += bytesRead;
        continue;
      }

      if (res.ok) {
        return (await res.json()) as { id?: string; error?: { message?: string } };
      }

      const errText = await res.text();
      throw new Error(
        `YouTube video upload failed at byte ${offset} (HTTP ${res.status}): ${errText}`
      );
    }

    throw new Error("YouTube resumable upload completed without returning a video ID.");
  } finally {
    fs.closeSync(fd);
  }
}

export async function publishToYouTube(
  account: SocialAccountRow,
  text: string,
  mediaUrls: string[],
  target: YouTubeTargetConfig = {}
): Promise<PublishResult> {
  if (!mediaUrls || mediaUrls.length === 0) {
    throw new Error("YouTube requires a video URL in mediaUrls[0].");
  }

  const accessToken = await getValidYouTubeAccessToken(account);
  const mediaUrl = mediaUrls[0];
  const local = resolveLocalUploadPath(mediaUrl);

  let totalSize = 0;
  let contentType = "video/mp4";
  let remoteBuffer: Buffer | null = null;

  if (local) {
    totalSize = local.sizeBytes;
    contentType = local.contentType.startsWith("video/")
      ? local.contentType
      : "video/mp4";
  } else {
    const fetched = await fetchSmallBinary(mediaUrl);
    remoteBuffer = fetched.buffer;
    totalSize = remoteBuffer.byteLength;
    contentType = fetched.contentType.startsWith("video/")
      ? fetched.contentType
      : "video/mp4";
  }

/**
 * Sanitizes YouTube video tags to strictly comply with YouTube Data API v3 rules:
 * - Removes forbidden angle brackets (<, >), quotes, newlines/control chars, and leading #
 * - Deduplicates case-insensitively and caps individual tags at 100 chars
 * - Enforces YouTube's 500-character combined budget (multi-word tags count as +2 for quotes,
 *   plus +1 comma between tags), capped safely at 480 chars.
 */
function sanitizeYouTubeTags(rawTags?: string[]): string[] {
  if (!Array.isArray(rawTags) || rawTags.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  let totalChars = 0;
  const MAX_TOTAL = 480;

  for (const raw of rawTags) {
    if (typeof raw !== "string") continue;
    const cleaned = raw
      .replace(/[<>"]/g, "")
      .replace(/[\r\n\t\x00-\x1f]/g, " ")
      .replace(/^#+/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 100)
      .trim();

    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;

    // YouTube counts quotes around multi-word tags plus comma separators
    const tagCost = cleaned.includes(" ") ? cleaned.length + 2 : cleaned.length;
    const separatorCost = result.length > 0 ? 1 : 0;
    if (totalChars + separatorCost + tagCost > MAX_TOTAL) break;

    seen.add(key);
    result.push(cleaned);
    totalChars += separatorCost + tagCost;
  }

  return result;
}

  const rawTitle =
    target.title?.trim() ||
    text.split("\n")[0]?.trim() ||
    "New Video Upload";
  const title = rawTitle.replace(/[<>]/g, "").slice(0, 100).trim() || "New Video Upload";
  const safeDescription = (text || "").replace(/[<>]/g, "").slice(0, 5000);
  const safeTags = sanitizeYouTubeTags(target.tags);

  const metadata = {
    snippet: {
      title,
      description: safeDescription,
      categoryId: target.categoryId || "22",
      ...(safeTags.length > 0 ? { tags: safeTags } : {}),
    },
    status: {
      privacyStatus: target.privacyStatus || "public",
      selfDeclaredMadeForKids: Boolean(target.isMadeForKids),
    },
  };

  const notifyParam =
    target.shouldNotifySubscribers === false ? "false" : "true";

  // Step 1: Initiate resumable upload session
  const initRes = await fetch(
    `https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status&notifySubscribers=${notifyParam}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": String(totalSize),
        "X-Upload-Content-Type": contentType,
      },
      body: JSON.stringify(metadata),
    }
  );

  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`YouTube upload init failed (${initRes.status}): ${errText}`);
  }

  const uploadUrl = initRes.headers.get("location");
  if (!uploadUrl) {
    throw new Error("YouTube did not return a resumable upload Location header.");
  }

  // Step 2: Upload video bytes (16 MB disk streaming for local files -> handles 3-5 GB effortlessly)
  let data: { id?: string; error?: { message?: string } };
  if (local) {
    data = await uploadLocalFileInChunks(
      uploadUrl,
      local.filePath,
      totalSize,
      contentType
    );
  } else {
    const uploadRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(remoteBuffer!.byteLength),
      },
      body: new Uint8Array(remoteBuffer!),
    });
    data = (await uploadRes.json()) as {
      id?: string;
      error?: { message?: string };
    };
    if (!uploadRes.ok || !data.id) {
      throw new Error(
        `YouTube video upload failed: ${data.error?.message || JSON.stringify(data)}`
      );
    }
  }

  if (!data.id) {
    throw new Error(
      `YouTube video upload failed: ${data.error?.message || JSON.stringify(data)}`
    );
  }

  // Step 3: Optional custom thumbnail upload (uses the same youtube.upload scope)
  if (target.thumbnailUrl?.trim()) {
    try {
      const thumb = await fetchSmallBinary(target.thumbnailUrl.trim());
      const thumbContentType = thumb.contentType.startsWith("image/")
        ? thumb.contentType
        : target.thumbnailUrl.toLowerCase().endsWith(".png")
          ? "image/png"
          : "image/jpeg";
      await fetch(
        `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(data.id)}&uploadType=media`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": thumbContentType,
            "Content-Length": String(thumb.buffer.byteLength),
          },
          body: new Uint8Array(thumb.buffer),
        }
      );
    } catch {
      // Non-fatal: video is already published even if channel isn't eligible for custom thumbnails
    }
  }

  return {
    externalPostId: data.id,
    publicUrl: `https://www.youtube.com/watch?v=${data.id}`,
  };
}
