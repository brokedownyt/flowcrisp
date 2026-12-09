import type { SocialAccountRow } from "../db";
import type { PublishResult } from "./instagram";

const GRAPH_BASE = "https://graph.facebook.com/v21.0";

export interface FacebookTargetConfig {
  pageId?: string;
  title?: string;
  link?: string;
}

function isVideoUrl(url: string): boolean {
  const clean = url.split("?")[0].toLowerCase();
  return /\.(mp4|mov|m4v|webm|avi)$/.test(clean);
}

async function fbPost(
  path: string,
  params: Record<string, string>
): Promise<Record<string, unknown>> {
  const res = await fetch(`${GRAPH_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok || data.error) {
    const errObj = data.error as { message?: string } | undefined;
    throw new Error(
      `Facebook API error: ${errObj?.message || JSON.stringify(data)}`
    );
  }
  return data;
}

export async function publishToFacebook(
  account: SocialAccountRow,
  text: string,
  mediaUrls: string[],
  target: FacebookTargetConfig = {}
): Promise<PublishResult> {
  const pageId = target.pageId || account.external_id;
  const accessToken = account.access_token;

  if (!mediaUrls || mediaUrls.length === 0) {
    // Text-only or link post
    const params: Record<string, string> = {
      message: text,
      access_token: accessToken,
    };
    if (target.link) params.link = target.link;
    const res = await fbPost(`/${pageId}/feed`, params);
    const id = String(res.id);
    return {
      externalPostId: id,
      publicUrl: `https://www.facebook.com/${id}`,
    };
  }

  if (mediaUrls.length === 1 && isVideoUrl(mediaUrls[0])) {
    // Video post
    const params: Record<string, string> = {
      file_url: mediaUrls[0],
      description: text,
      access_token: accessToken,
    };
    if (target.title) params.title = target.title;
    const res = await fbPost(`/${pageId}/videos`, params);
    const id = String(res.id);
    return {
      externalPostId: id,
      publicUrl: `https://www.facebook.com/${pageId}/videos/${id}`,
    };
  }

  if (mediaUrls.length === 1) {
    // Single photo post
    const res = await fbPost(`/${pageId}/photos`, {
      url: mediaUrls[0],
      caption: text,
      access_token: accessToken,
    });
    const postId = String(res.post_id || res.id);
    return {
      externalPostId: postId,
      publicUrl: `https://www.facebook.com/${postId}`,
    };
  }

  // Multiple photos post
  const attached: Record<string, string> = {};
  let idx = 0;
  for (const mediaUrl of mediaUrls.slice(0, 10)) {
    const uploaded = await fbPost(`/${pageId}/photos`, {
      url: mediaUrl,
      published: "false",
      access_token: accessToken,
    });
    attached[`attached_media[${idx}]`] = JSON.stringify({
      media_fbid: String(uploaded.id),
    });
    idx++;
  }

  const res = await fbPost(`/${pageId}/feed`, {
    message: text,
    ...attached,
    access_token: accessToken,
  });
  const id = String(res.id);
  return {
    externalPostId: id,
    publicUrl: `https://www.facebook.com/${id}`,
  };
}
