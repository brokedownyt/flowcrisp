import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { assignOAuthAccountsToProject } from "@/lib/projects";
import { canConnectSocialAccount, getCurrentUser } from "@/lib/session";

const FB_GRAPH_BASE = "https://graph.facebook.com/v27.0";
const IG_GRAPH_BASE = "https://graph.instagram.com/v27.0";

interface IgAccountNode {
  id: string;
  username?: string;
  name?: string;
  profile_picture_url?: string;
}

async function handleGET(req: NextRequest) {
  const settings = await getAllSettings();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(`${settings.appUrl}/login`);
  }

  const rawCode = req.nextUrl.searchParams.get("code");
  const code = rawCode ? rawCode.replace(/#_$/, "").trim() : null;
  const stateParam = req.nextUrl.searchParams.get("state") || "";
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

  const redirectUri = `${settings.appUrl}/api/oauth/instagram/callback`;
  const useUnifiedLogin =
    stateParam === "unified_login" ||
    (stateParam !== "instagram_login" && Boolean(settings.instagramConfigId));

  try {
    // =========================================================================
    // PATH A: Meta Instagram API with Unified Login (2026+ Business apps)
    // =========================================================================
    if (useUnifiedLogin) {
      if (!settings.metaAppId || !settings.metaAppSecret) {
        throw new Error(
          "Meta App ID & Meta App Secret are required in Admin Panel → Settings."
        );
      }

      const tokenParams = new URLSearchParams({
        client_id: settings.metaAppId,
        client_secret: settings.metaAppSecret,
        redirect_uri: redirectUri,
        code,
      });
      const tokenRes = await fetch(
        `${FB_GRAPH_BASE}/oauth/access_token?${tokenParams.toString()}`
      );
      const tokenData = (await tokenRes.json()) as {
        access_token?: string;
        expires_in?: number;
        error?: { message?: string };
      };
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(
          tokenData.error?.message ||
            "Failed to exchange Instagram Unified Login code"
        );
      }

      const accessToken = tokenData.access_token;
      // Business Integration System User tokens (SUAT) can be non-expiring (expires_in omitted)
      const expiresAt = tokenData.expires_in
        ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
        : null;

      // Optional: fetch client_business_id for token management metadata
      let clientBusinessId: string | null = null;
      try {
        const meRes = await fetch(
          `${FB_GRAPH_BASE}/me?fields=id,client_business_id&access_token=${encodeURIComponent(accessToken)}`
        );
        const meData = (await meRes.json()) as { client_business_id?: string };
        if (meRes.ok && meData.client_business_id) {
          clientBusinessId = String(meData.client_business_id);
        }
      } catch {
        // Non-fatal
      }

      const igMap = new Map<string, IgAccountNode>();
      const diagnosticNotes: string[] = [];

      // Step 1: Standard Unified Login discovery via /me/assigned_instagram_accounts
      let assignedRes = await fetch(
        `${FB_GRAPH_BASE}/me/assigned_instagram_accounts?fields=id,username,name,profile_picture_url&access_token=${encodeURIComponent(accessToken)}`
      );
      let assignedData = (await assignedRes.json()) as {
        data?: IgAccountNode[];
        error?: { message?: string };
      };

      // Fallback to minimal fields if Meta rejects optional fields on the edge
      if (!assignedRes.ok || assignedData.error) {
        assignedRes = await fetch(
          `${FB_GRAPH_BASE}/me/assigned_instagram_accounts?fields=id,username&access_token=${encodeURIComponent(accessToken)}`
        );
        assignedData = (await assignedRes.json()) as {
          data?: IgAccountNode[];
          error?: { message?: string };
        };
      }

      if (assignedRes.ok && Array.isArray(assignedData.data)) {
        for (const ig of assignedData.data) {
          if (ig.id) igMap.set(String(ig.id), ig);
        }
      } else if (assignedData.error?.message) {
        diagnosticNotes.push(
          `assigned_instagram_accounts: ${assignedData.error.message}`
        );
      }

      // Step 2: Inspect debug_token granular_scopes fallback
      let grantedScopes: string[] = [];
      const granularIgIds = new Set<string>();
      try {
        const appAccessToken = `${settings.metaAppId}|${settings.metaAppSecret}`;
        const debugRes = await fetch(
          `${FB_GRAPH_BASE}/debug_token?input_token=${encodeURIComponent(accessToken)}&access_token=${encodeURIComponent(appAccessToken)}`
        );
        const debugData = (await debugRes.json()) as {
          data?: {
            scopes?: string[];
            granular_scopes?: Array<{ scope: string; target_ids?: string[] }>;
          };
        };
        if (debugRes.ok && debugData.data) {
          grantedScopes = debugData.data.scopes || [];
          for (const gs of debugData.data.granular_scopes || []) {
            if (
              [
                "instagram_basic",
                "instagram_content_publish",
                "instagram_manage_comments",
                "instagram_manage_insights",
                "instagram_manage_messages",
              ].includes(gs.scope)
            ) {
              for (const tid of gs.target_ids || []) {
                granularIgIds.add(String(tid));
              }
            }
          }
        }
      } catch {
        // Non-fatal
      }

      for (const igId of granularIgIds) {
        if (igMap.has(igId)) continue;
        try {
          const igRes = await fetch(
            `${FB_GRAPH_BASE}/${encodeURIComponent(igId)}?fields=id,username,name,profile_picture_url&access_token=${encodeURIComponent(accessToken)}`
          );
          const igData = (await igRes.json()) as IgAccountNode & {
            error?: { message?: string };
          };
          if (igRes.ok && igData.id) {
            igMap.set(String(igData.id), igData);
          } else if (igData.error?.message) {
            diagnosticNotes.push(`IG ${igId}: ${igData.error.message}`);
          }
        } catch {
          // Ignore individual IG lookup errors
        }
      }

      // Enrich any account missing name/avatar
      for (const [igId, ig] of igMap.entries()) {
        if (ig.username && ig.profile_picture_url) continue;
        try {
          const detailRes = await fetch(
            `${FB_GRAPH_BASE}/${encodeURIComponent(igId)}?fields=id,username,name,profile_picture_url&access_token=${encodeURIComponent(accessToken)}`
          );
          const detailData = (await detailRes.json()) as IgAccountNode;
          if (detailRes.ok && detailData.id) {
            igMap.set(igId, { ...ig, ...detailData });
          }
        } catch {
          // Non-fatal
        }
      }

      const db = await ensureDb();
      const now = new Date().toISOString();
      let count = 0;
      let skippedByQuota = 0;
      let quotaLimitReason = "";

      for (const ig of igMap.values()) {
        const igQuota = await canConnectSocialAccount(user.id, "instagram", ig.id);
        if (!igQuota.allowed) {
          skippedByQuota++;
          quotaLimitReason = igQuota.reason || quotaLimitReason;
          continue;
        }
        const username = ig.username || ig.id;
        const fullname = ig.name || ig.username || "Instagram Account";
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
                  updated_at = excluded.updated_at,
                  reconnected_at = excluded.updated_at`,
          args: [
            crypto.randomUUID(),
            user.id,
            ig.id,
            username,
            fullname,
            ig.profile_picture_url || null,
            accessToken,
            expiresAt,
            JSON.stringify({
              authProvider: "unified_login",
              apiHost: "graph.facebook.com",
              clientBusinessId,
              configId: settings.instagramConfigId,
              grantedScopes,
            }),
            now,
            now,
          ],
        });
        count++;
      }

      if (count === 0 && skippedByQuota > 0) {
        return NextResponse.redirect(
          `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
            quotaLimitReason ||
              "Account limit reached on your current plan. Upgrade your plan or disconnect an existing account to connect more."
          )}`
        );
      }

      if (count === 0) {
        const scopeSummary =
          grantedScopes.length > 0 ? grantedScopes.join(", ") : "none";
        const parts = [
          `Meta Unified Login returned 0 Instagram accounts (granted scopes: ${scopeSummary}; selected IG IDs: ${granularIgIds.size}).`,
        ];
        if (diagnosticNotes.length > 0) {
          parts.push(diagnosticNotes.slice(0, 2).join(" | "));
        }
        parts.push(
          "Tip: Make sure your Instagram account is a Professional (Business/Creator) account, added as an Instagram Tester (in Dev mode), and selected during Unified Login."
        );
        return NextResponse.redirect(
          `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
            parts.join(" ")
          )}`
        );
      }

      if (skippedByQuota > 0) {
        return NextResponse.redirect(
          `${settings.appUrl}/app?tab=accounts&connected=instagram&count=${count}&error=${encodeURIComponent(
            `Connected ${count} Instagram account(s), but ${skippedByQuota} additional account(s) were skipped because your plan limit was reached. Upgrade your plan to connect more.`
          )}`
        );
      }

      return NextResponse.redirect(
        `${settings.appUrl}/app?tab=accounts&connected=instagram&count=${count}`
      );
    }

    // =========================================================================
    // PATH B: Legacy Direct Instagram Login (www.instagram.com/oauth/authorize)
    // =========================================================================
    if (!settings.instagramAppId || !settings.instagramAppSecret) {
      throw new Error(
        "Instagram App ID & Secret are not configured in Admin Panel → Settings."
      );
    }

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
    };

    const accessToken = longData.access_token || tokenData.access_token;
    const expiresAt = new Date(
      Date.now() + (longData.expires_in || 60 * 24 * 3600) * 1000
    ).toISOString();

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
          "Failed to fetch Instagram professional account profile."
      );
    }

    const igUserId = String(
      profileData.user_id || tokenData.user_id || profileData.id || ""
    );
    if (!igUserId) {
      throw new Error("Instagram did not return a valid professional account user_id.");
    }

    const quota = await canConnectSocialAccount(user.id, "instagram", igUserId);
    if (!quota.allowed) {
      return NextResponse.redirect(
        `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
          quota.reason || "Account limit reached. Please upgrade your plan."
        )}`
      );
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
              updated_at = excluded.updated_at,
              reconnected_at = excluded.updated_at`,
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
