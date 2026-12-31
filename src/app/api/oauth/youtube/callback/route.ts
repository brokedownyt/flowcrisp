import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { assignOAuthAccountsToProject } from "@/lib/projects";
import { canConnectSocialAccount, getCurrentUser } from "@/lib/session";

async function handleGET(req: NextRequest) {
  const settings = await getAllSettings();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(`${settings.appUrl}/login`);
  }

  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");

  if (error || !code) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
        error || "YouTube authorization cancelled."
      )}`
    );
  }

  try {
    const redirectUri = `${settings.appUrl}/api/oauth/youtube/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: settings.googleClientId,
        client_secret: settings.googleClientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error_description?: string;
      error?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(
        tokenData.error_description || tokenData.error || "Token exchange failed"
      );
    }

    const channelRes = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    const channelData = (await channelRes.json()) as {
      items?: Array<{
        id: string;
        snippet?: {
          title?: string;
          customUrl?: string;
          thumbnails?: { default?: { url?: string } };
        };
      }>;
    };

    const channel = channelData.items?.[0];
    if (!channel) {
      throw new Error("No YouTube channel found on this Google account.");
    }

    const quota = await canConnectSocialAccount(user.id, "youtube", channel.id);
    if (!quota.allowed) {
      return NextResponse.redirect(
        `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
          quota.reason || "Account limit reached. Please upgrade your plan."
        )}`
      );
    }

    const now = new Date().toISOString();
    const expiresAt = new Date(
      Date.now() + (tokenData.expires_in || 3600) * 1000
    ).toISOString();

    const db = await ensureDb();
    await db.execute({
      sql: `INSERT INTO social_accounts (
              id, user_id, platform, external_id, username, fullname, avatar_url,
              access_token, refresh_token, token_expires_at, metadata, created_at, updated_at
            ) VALUES (?, ?, 'youtube', ?, ?, ?, ?, ?, ?, ?, '{}', ?, ?)
            ON CONFLICT(user_id, platform, external_id) DO UPDATE SET
              username = excluded.username,
              fullname = excluded.fullname,
              avatar_url = excluded.avatar_url,
              access_token = excluded.access_token,
              refresh_token = COALESCE(excluded.refresh_token, social_accounts.refresh_token),
              token_expires_at = excluded.token_expires_at,
              updated_at = excluded.updated_at,
              reconnected_at = excluded.updated_at`,
      args: [
        crypto.randomUUID(),
        user.id,
        channel.id,
        channel.snippet?.customUrl || channel.id,
        channel.snippet?.title || "YouTube Channel",
        channel.snippet?.thumbnails?.default?.url || null,
        tokenData.access_token,
        tokenData.refresh_token || null,
        expiresAt,
        now,
        now,
      ],
    });

    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&connected=youtube`
    );
  } catch (err) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
        err instanceof Error ? err.message : "YouTube connect failed"
      )}`
    );
  }
}

export async function GET(req: NextRequest) {
  const startedAt = new Date(Date.now() - 2000).toISOString();
  const res = await handleGET(req);
  try {
    await assignOAuthAccountsToProject(req, startedAt);
    res.cookies.delete("fc_oauth_project_id");
  } catch {
    // non-fatal: account stays Unassigned
  }
  return res;
}
