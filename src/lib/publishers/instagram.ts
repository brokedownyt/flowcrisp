import type { SocialAccountRow } from "../db";

const FB_GRAPH_BASE = "https://graph.facebook.com/v21.0";
const IG_GRAPH_BASE = "https://graph.instagram.com/v21.0";

function resolveInstagramGraphBase(account: SocialAccountRow): string {
  try {
    const meta = account.metadata ? JSON.parse(account.metadata) : {};
    if (
      meta?.authProvider === "instagram_login" ||
      meta?.apiHost === "graph.instagram.com"
    ) {
      return IG_GRAPH_BASE;
    }
  } catch {
    // Ignore malformed metadata JSON
  }
  if (/^IG/i.test(account.access_token || "")) {
    return IG_GRAPH_BASE;
  }
  return FB_GRAPH_BASE;
}

export interface PublishResult {
  externalPostId: string;
  publicUrl: string;
}

export interface InstagramTargetConfig {
  mediaType?: "post" | "reel" | "story";
  shareToFeed?: boolean;
  altText?: string;
}

function isVideoUrl(url: string): boolean {
  const clean = url.split("?")[0].toLowerCase();
  return /\.(mp4|mov|m4v|webm|avi)$/.test(clean);
}

async function graphRequest(
  graphBase: string,
  path: string,
  method: "GET" | "POST",
  params: Record<string, string>
): Promise<Record<string, unknown>> {
  let url = `${graphBase}${path}`;
  let body: URLSearchParams | undefined;

  if (method === "GET") {
    const qs = new URLSearchParams(params).toString();
    url += `?${qs}`;
  } else {
    body = new URLSearchParams(params);
  }

  const res = await fetch(url, {
    method,
    headers:
      method === "POST"
        ? { "Content-Type": "application/x-www-form-urlencoded" }
        : undefined,
    body,
  });

  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok || data.error) {
    const errObj = data.error as { message?: string; code?: number } | undefined;
    throw new Error(
      `Instagram API error: ${errObj?.message || JSON.stringify(data)}`
    );
  }
  return data;
}

async function waitForContainer(
  graphBase: string,
  containerId: string,
  accessToken: string,
  maxAttempts = 40
): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    const status = await graphRequest(graphBase, `/${containerId}`, "GET", {
      fields: "status_code,status",
      access_token: accessToken,
    });
    const code = String(status.status_code || "");
    if (code === "FINISHED" || code === "PUBLISHED") return;
    if (code === "ERROR" || code === "EXPIRED") {
      throw new Error(
        `Instagram media container failed (${code}): ${String(status.status || "Unknown error")}`
      );
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error("Timed out waiting for Instagram media container to finish processing.");
}

export async function publishToInstagram(
  account: SocialAccountRow,
  text: string,
  mediaUrls: string[],
  target: InstagramTargetConfig = {}
): Promise<PublishResult> {
  if (!mediaUrls || mediaUrls.length === 0) {
    throw new Error(
      "Instagram requires at least one publicly accessible image or video URL in mediaUrls."
    );
  }

  const graphBase = resolveInstagramGraphBase(account);
  const igUserId = account.external_id;
  const accessToken = account.access_token;
  let creationId = "";

  if (mediaUrls.length > 1) {
    // Carousel post (2-10 items)
    const childIds: string[] = [];
    for (const mediaUrl of mediaUrls.slice(0, 10)) {
      const video = isVideoUrl(mediaUrl);
      const childParams: Record<string, string> = {
        is_carousel_item: "true",
        access_token: accessToken,
      };
      if (video) {
        childParams.media_type = "VIDEO";
        childParams.video_url = mediaUrl;
      } else {
        childParams.image_url = mediaUrl;
      }
      const child = await graphRequest(graphBase, `/${igUserId}/media`, "POST", childParams);
      const cid = String(child.id);
      if (video) {
        await waitForContainer(graphBase, cid, accessToken);
      }
      childIds.push(cid);
    }

    const parent = await graphRequest(graphBase, `/${igUserId}/media`, "POST", {
      media_type: "CAROUSEL",
      children: childIds.join(","),
      caption: text,
      access_token: accessToken,
    });
    creationId = String(parent.id);
    await waitForContainer(graphBase, creationId, accessToken);
  } else {
    const mediaUrl = mediaUrls[0];
    const video = isVideoUrl(mediaUrl) || target.mediaType === "reel";
    const params: Record<string, string> = {
      access_token: accessToken,
    };

    if (target.mediaType === "story") {
      params.media_type = "STORIES";
      if (video) params.video_url = mediaUrl;
      else params.image_url = mediaUrl;
    } else if (video) {
      params.media_type = "REELS";
      params.video_url = mediaUrl;
      params.caption = text;
      params.share_to_feed = target.shareToFeed === false ? "false" : "true";
    } else {
      params.image_url = mediaUrl;
      params.caption = text;
    }

    const container = await graphRequest(graphBase, `/${igUserId}/media`, "POST", params);
    creationId = String(container.id);
    await waitForContainer(graphBase, creationId, accessToken);
  }

  const published = await graphRequest(graphBase, `/${igUserId}/media_publish`, "POST", {
    creation_id: creationId,
    access_token: accessToken,
  });

  const mediaId = String(published.id);
  let permalink = `https://www.instagram.com/${account.username}/`;
  try {
    const details = await graphRequest(graphBase, `/${mediaId}`, "GET", {
      fields: "permalink",
      access_token: accessToken,
    });
    if (details.permalink) permalink = String(details.permalink);
  } catch {
    // Fallback to profile URL if permalink fetch fails
  }

  return {
    externalPostId: mediaId,
    publicUrl: permalink,
  };
}
