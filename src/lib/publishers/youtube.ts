import fs from "fs";
import path from "path";
import { ensureDb, type SocialAccountRow } from "../db";
import { getAllSettings } from "../settings";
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

async function fetchVideoBinary(
  mediaUrl: string
): Promise<{ buffer: Buffer; contentType: string }> {
  // Fast path: if URL points to our own /uploads/ file, read directly from disk
  try {
    const parsed = new URL(mediaUrl);
    if (parsed.pathname.startsWith("/uploads/")) {
      const safeName = path.basename(parsed.pathname);
      const localPath = path.join(process.cwd(), "public", "uploads", safeName);
      if (fs.existsSync(localPath)) {
        const buffer = fs.readFileSync(localPath);
        return { buffer, contentType: "video/mp4" };
      }
    }
  } catch {
    // Fall back to remote fetch
  }

  const res = await fetch(mediaUrl);
  if (!res.ok) {
    throw new Error(
      `Could not download video from mediaUrls[0] (${res.status} ${res.statusText})`
    );
  }
  const arrayBuf = await res.arrayBuffer();
  const contentType = res.headers.get("content-type") || "video/mp4";
  return { buffer: Buffer.from(arrayBuf), contentType };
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
  const { buffer, contentType } = await fetchVideoBinary(mediaUrls[0]);

  const rawTitle =
    target.title?.trim() ||
    text.split("\n")[0]?.trim() ||
    "New Video Upload";
  const title = rawTitle.slice(0, 100);

  const metadata = {
    snippet: {
      title,
      description: text,
      categoryId: target.categoryId || "22",
      ...(target.tags && target.tags.length > 0 ? { tags: target.tags } : {}),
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
        "X-Upload-Content-Length": String(buffer.byteLength),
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

  // Step 2: Upload video bytes
  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(buffer.byteLength),
    },
    body: new Uint8Array(buffer),
  });

  const data = (await uploadRes.json()) as {
    id?: string;
    error?: { message?: string };
  };

  if (!uploadRes.ok || !data.id) {
    throw new Error(
      `YouTube video upload failed: ${data.error?.message || JSON.stringify(data)}`
    );
  }

  // Step 3: Optional custom thumbnail upload (uses the same youtube.upload scope)
  if (target.thumbnailUrl?.trim()) {
    try {
      const thumb = await fetchVideoBinary(target.thumbnailUrl.trim());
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
