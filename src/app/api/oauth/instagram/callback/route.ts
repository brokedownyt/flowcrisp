import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/session";

const IG_GRAPH_BASE = "https://graph.instagram.com/v21.0";

export async function GET(req: NextRequest) {
  const settings = await getAllSettings();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(`${settings.appUrl}/login`);
  }

  const rawCode = req.nextUrl.searchParams.get("code");
  const code = rawCode ? rawCode.replace(/#_$/, "").trim() : null;
  const error =
    req.nextUrl.searchParams.get("error_description") ||
    req.nextUrl.searchParams.get("error_reason") ||
    req.nextUrl.searchParams.get("error");

  if (error || !code) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
        error || "Instagram authorization cancelled."
      )}`
    );
  }

  if (!settings.instagramAppId || !settings.instagramAppSecret) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
        "Instagram App ID & Secret are not configured in Admin Panel → Settings."
      )}`
    );
  }

  try {
    const redirectUri = `${settings.appUrl}/api/oauth/instagram/callback`;

    // Step 1: Exchange authorization code for short-lived Instagram User Access Token
    const form = new URLSearchParams({
      client_id: settings.instagramAppId,
      client_secret: settings.instagramAppSecret,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      code,
    });

    const tokenRes = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      user_id?: string | number;
      permissions?: string[];
      error_message?: string;
      error?: { message?: string };
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(
        tokenData.error_message ||
          tokenData.error?.message ||
          "Failed to exchange Instagram authorization code"
      );
    }

    // Step 2: Exchange short-lived token (1h) for long-lived token (60 days)
    const longParams = new URLSearchParams({
      grant_type: "ig_exchange_token",
      client_secret: settings.instagramAppSecret,
      access_token: tokenData.access_token,
    });
    const longRes = await fetch(
      `https://graph.instagram.com/access_token?${longParams.toString()}`
    );
    const longData = (await longRes.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: { message?: string };
    };

    const accessToken = longData.access_token || tokenData.access_token;
    const expiresAt = new Date(
      Date.now() + (longData.expires_in || 60 * 24 * 3600) * 1000
    ).toISOString();

    // Step 3: Fetch Instagram professional account profile (user_id is the IG publishing ID)
    const profileRes = await fetch(
      `${IG_GRAPH_BASE}/me?fields=id,user_id,username,name,profile_picture_url,account_type&access_token=${encodeURIComponent(accessToken)}`
    );
    const profileData = (await profileRes.json()) as {
      id?: string;
      user_id?: string;
      username?: string;
      name?: string;
      profile_picture_url?: string;
      account_type?: string;
      error?: { message?: string };
    };

    if (!profileRes.ok || profileData.error) {
      throw new Error(
        profileData.error?.message ||
          "Failed to fetch Instagram professional account profile. Make sure your Instagram account is switched to Business or Creator."
      );
    }

    const igUserId = String(
      profileData.user_id || tokenData.user_id || profileData.id || ""
    );
    if (!igUserId) {
      throw new Error("Instagram did not return a valid professional account user_id.");
    }

    const username = profileData.username || igUserId;
    const fullname = profileData.name || profileData.username || "Instagram Account";
    const now = new Date().toISOString();
    const db = await ensureDb();

    await db.execute({
      sql: `INSERT INTO social_accounts (
              id, user_id, platform, external_id, parent_account_id, username, fullname, avatar_url,
              access_token, token_expires_at, metadata, created_at, updated_at
            ) VALUES (?, ?, 'instagram', ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, platform, external_id) DO UPDATE SET
              username = excluded.username,
              fullname = excluded.fullname,
              avatar_url = excluded.avatar_url,
              access_token = excluded.access_token,
              token_expires_at = excluded.token_expires_at,
              metadata = excluded.metadata,
              updated_at = excluded.updated_at`,
      args: [
        crypto.randomUUID(),
        user.id,
        igUserId,
        username,
        fullname,
        profileData.profile_picture_url || null,
        accessToken,
        expiresAt,
        JSON.stringify({
          authProvider: "instagram_login",
          apiHost: "graph.instagram.com",
          accountType: profileData.account_type || "PROFESSIONAL",
          scopedId: profileData.id || null,
        }),
        now,
        now,
      ],
    });

    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&connected=instagram&count=1`
    );
  } catch (err) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
        err instanceof Error ? err.message : "Instagram connect failed"
      )}`
    );
  }
}
