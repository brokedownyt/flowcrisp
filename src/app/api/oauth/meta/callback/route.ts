import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";

const GRAPH_BASE = "https://graph.facebook.com/v21.0";

export async function GET(req: NextRequest) {
  const settings = await getAllSettings();
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error_description") || req.nextUrl.searchParams.get("error");

  if (error || !code) {
    return NextResponse.redirect(
      `${settings.appUrl}/?tab=accounts&error=${encodeURIComponent(
        error || "Meta authorization cancelled."
      )}`
    );
  }

  try {
    const redirectUri = `${settings.appUrl}/api/oauth/meta/callback`;

    // 1. Exchange code for short-lived user token
    const tokenParams = new URLSearchParams({
      client_id: settings.metaAppId,
      client_secret: settings.metaAppSecret,
      redirect_uri: redirectUri,
      code,
    });
    const tokenRes = await fetch(`${GRAPH_BASE}/oauth/access_token?${tokenParams}`);
    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: { message?: string };
    };
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error?.message || "Failed to exchange Meta code");
    }

    // 2. Exchange for 60-day long-lived user token
    const longParams = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: settings.metaAppId,
      client_secret: settings.metaAppSecret,
      fb_exchange_token: tokenData.access_token,
    });
    const longRes = await fetch(`${GRAPH_BASE}/oauth/access_token?${longParams}`);
    const longData = (await longRes.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    const userAccessToken = longData.access_token || tokenData.access_token;
    const expiresAt = new Date(
      Date.now() + (longData.expires_in || 60 * 24 * 3600) * 1000
    ).toISOString();

    // 3. Fetch Facebook Pages + linked Instagram Business/Creator accounts
    const pagesRes = await fetch(
      `${GRAPH_BASE}/me/accounts?fields=id,name,access_token,picture{url},instagram_business_account{id,username,name,profile_picture_url}&access_token=${encodeURIComponent(userAccessToken)}`
    );
    const pagesData = (await pagesRes.json()) as {
      data?: Array<{
        id: string;
        name: string;
        access_token: string;
        picture?: { data?: { url?: string } };
        instagram_business_account?: {
          id: string;
          username?: string;
          name?: string;
          profile_picture_url?: string;
        };
      }>;
      error?: { message?: string };
    };

    if (!pagesRes.ok || pagesData.error) {
      throw new Error(pagesData.error?.message || "Failed to fetch Facebook Pages");
    }

    const db = await ensureDb();
    const now = new Date().toISOString();
    let count = 0;

    for (const page of pagesData.data || []) {
      const fbRowId = crypto.randomUUID();
      await db.execute({
        sql: `INSERT INTO social_accounts (
                id, platform, external_id, username, fullname, avatar_url,
                access_token, token_expires_at, metadata, created_at, updated_at
              ) VALUES (?, 'facebook', ?, ?, ?, ?, ?, ?, '{}', ?, ?)
              ON CONFLICT(platform, external_id) DO UPDATE SET
                fullname = excluded.fullname,
                avatar_url = excluded.avatar_url,
                access_token = excluded.access_token,
                token_expires_at = excluded.token_expires_at,
                updated_at = excluded.updated_at`,
        args: [
          fbRowId,
          page.id,
          page.name.toLowerCase().replace(/\s+/g, "_"),
          page.name,
          page.picture?.data?.url || null,
          page.access_token,
          expiresAt,
          now,
          now,
        ],
      });
      count++;

      const ig = page.instagram_business_account;
      if (ig?.id) {
        await db.execute({
          sql: `INSERT INTO social_accounts (
                  id, platform, external_id, parent_account_id, username, fullname, avatar_url,
                  access_token, token_expires_at, metadata, created_at, updated_at
                ) VALUES (?, 'instagram', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(platform, external_id) DO UPDATE SET
                  username = excluded.username,
                  fullname = excluded.fullname,
                  avatar_url = excluded.avatar_url,
                  access_token = excluded.access_token,
                  token_expires_at = excluded.token_expires_at,
                  updated_at = excluded.updated_at`,
          args: [
            crypto.randomUUID(),
            ig.id,
            page.id,
            ig.username || ig.id,
            ig.name || ig.username || "Instagram Account",
            ig.profile_picture_url || null,
            page.access_token,
            expiresAt,
            JSON.stringify({ linkedPageId: page.id, linkedPageName: page.name }),
            now,
            now,
          ],
        });
        count++;
      }
    }

    return NextResponse.redirect(
      `${settings.appUrl}/?tab=accounts&connected=meta&count=${count}`
    );
  } catch (err) {
    return NextResponse.redirect(
      `${settings.appUrl}/?tab=accounts&error=${encodeURIComponent(
        err instanceof Error ? err.message : "Meta connect failed"
      )}`
    );
  }
}
