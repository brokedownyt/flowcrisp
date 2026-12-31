import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { assignOAuthAccountsToProject } from "@/lib/projects";
import { canConnectSocialAccount, getCurrentUser } from "@/lib/session";

const GRAPH_BASE = "https://graph.facebook.com/v27.0";
const PAGE_FIELDS =
  "id,name,access_token,picture{url},instagram_business_account{id,username,name,profile_picture_url},connected_instagram_account{id,username,name,profile_picture_url}";

interface MetaIgAccount {
  id: string;
  username?: string;
  name?: string;
  profile_picture_url?: string;
}

interface MetaPageItem {
  id: string;
  name?: string;
  access_token?: string;
  picture?: { data?: { url?: string } };
  instagram_business_account?: MetaIgAccount;
  connected_instagram_account?: MetaIgAccount;
  error?: { message?: string };
}

interface DebugTokenResponse {
  data?: {
    is_valid?: boolean;
    scopes?: string[];
    granular_scopes?: Array<{
      scope: string;
      target_ids?: string[];
    }>;
  };
  error?: { message?: string };
}

async function handleGET(req: NextRequest) {
  const settings = await getAllSettings();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(`${settings.appUrl}/login`);
  }

  const code = req.nextUrl.searchParams.get("code");
  const stateParam = req.nextUrl.searchParams.get("state");
  const targetPlatform: "facebook" | "instagram" | "both" =
    stateParam === "facebook" || stateParam === "instagram"
      ? stateParam
      : "both";
  const saveFacebook = targetPlatform === "facebook" || targetPlatform === "both";
  const saveInstagram = targetPlatform === "instagram" || targetPlatform === "both";

  const error =
    req.nextUrl.searchParams.get("error_description") ||
    req.nextUrl.searchParams.get("error");

  if (error || !code) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
        error || "Meta authorization cancelled."
      )}`
    );
  }

  try {
    const redirectUri = `${settings.appUrl}/api/oauth/meta/callback`;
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

    const pagesMap = new Map<string, MetaPageItem>();
    const diagnosticNotes: string[] = [];

    // Layer 1: Standard /me/accounts discovery
    const pagesRes = await fetch(
      `${GRAPH_BASE}/me/accounts?limit=100&fields=${encodeURIComponent(PAGE_FIELDS)}&access_token=${encodeURIComponent(userAccessToken)}`
    );
    const pagesData = (await pagesRes.json()) as {
      data?: MetaPageItem[];
      error?: { message?: string };
    };

    if (!pagesRes.ok || pagesData.error) {
      throw new Error(pagesData.error?.message || "Failed to fetch Facebook Pages");
    }

    for (const page of pagesData.data || []) {
      if (page.id && page.access_token) {
        pagesMap.set(page.id, page);
      }
    }

    // Layer 2: Inspect debug_token granular_scopes (handles Meta Business Suite pages hidden from /me/accounts)
    let grantedScopes: string[] = [];
    const granularPageIds = new Set<string>();
    const granularIgIds = new Set<string>();

    try {
      const appAccessToken = `${settings.metaAppId}|${settings.metaAppSecret}`;
      const debugRes = await fetch(
        `${GRAPH_BASE}/debug_token?input_token=${encodeURIComponent(userAccessToken)}&access_token=${encodeURIComponent(appAccessToken)}`
      );
      const debugData = (await debugRes.json()) as DebugTokenResponse;
      if (debugRes.ok && debugData.data) {
        grantedScopes = debugData.data.scopes || [];
        for (const gs of debugData.data.granular_scopes || []) {
          if (
            [
              "pages_show_list",
              "pages_read_engagement",
              "pages_manage_posts",
              "pages_read_user_content",
              "pages_manage_engagement",
              "read_insights",
            ].includes(gs.scope)
          ) {
            for (const tid of gs.target_ids || []) {
              granularPageIds.add(String(tid));
            }
          }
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
      // Non-fatal; continue with discovered pages
    }

    for (const pageId of granularPageIds) {
      if (pagesMap.has(pageId)) continue;
      try {
        const directRes = await fetch(
          `${GRAPH_BASE}/${encodeURIComponent(pageId)}?fields=${encodeURIComponent(PAGE_FIELDS)}&access_token=${encodeURIComponent(userAccessToken)}`
        );
        const directData = (await directRes.json()) as MetaPageItem;
        if (directRes.ok && directData.id && directData.access_token) {
          pagesMap.set(directData.id, directData);
        } else if (directData.error?.message) {
          diagnosticNotes.push(`Page ${pageId}: ${directData.error.message}`);
        } else if (directRes.ok && directData.id && !directData.access_token) {
          diagnosticNotes.push(`Page ${pageId} returned without Page access_token (check Full Control on Page)`);
        }
      } catch {
        // Ignore individual page fetch errors
      }
    }

    // Layer 3: Business Portfolio fallback when business_management is granted
    if (grantedScopes.includes("business_management")) {
      try {
        const bizFields = `id,name,owned_pages{${PAGE_FIELDS}},client_pages{${PAGE_FIELDS}}`;
        const bizRes = await fetch(
          `${GRAPH_BASE}/me/businesses?fields=${encodeURIComponent(bizFields)}&access_token=${encodeURIComponent(userAccessToken)}`
        );
        const bizData = (await bizRes.json()) as {
          data?: Array<{
            owned_pages?: { data?: MetaPageItem[] };
            client_pages?: { data?: MetaPageItem[] };
          }>;
        };
        if (bizRes.ok && Array.isArray(bizData.data)) {
          for (const biz of bizData.data) {
            const bizPages = [
              ...(biz.owned_pages?.data || []),
              ...(biz.client_pages?.data || []),
            ];
            for (const page of bizPages) {
              if (page.id && page.access_token && !pagesMap.has(page.id)) {
                pagesMap.set(page.id, page);
              }
            }
          }
        }
      } catch {
        // Non-fatal
      }
    }

    const db = await ensureDb();
    const now = new Date().toISOString();
    let count = 0;
    const savedIgIds = new Set<string>();

    let skippedByQuota = 0;
    let quotaLimitReason = "";

    for (const page of pagesMap.values()) {
      if (!page.access_token) continue;
      const pageName = page.name || `Facebook Page ${page.id}`;

      if (saveFacebook) {
        const fbQuota = await canConnectSocialAccount(user.id, "facebook", page.id);
        if (!fbQuota.allowed) {
          skippedByQuota++;
          quotaLimitReason = fbQuota.reason || quotaLimitReason;
        } else {
          await db.execute({
            sql: `INSERT INTO social_accounts (
                    id, user_id, platform, external_id, username, fullname, avatar_url,
                    access_token, token_expires_at, metadata, created_at, updated_at
                  ) VALUES (?, ?, 'facebook', ?, ?, ?, ?, ?, ?, '{}', ?, ?)
                  ON CONFLICT(user_id, platform, external_id) DO UPDATE SET
                    fullname = excluded.fullname,
                    avatar_url = excluded.avatar_url,
                    access_token = excluded.access_token,
                    token_expires_at = excluded.token_expires_at,
                    updated_at = excluded.updated_at,
                    reconnected_at = excluded.updated_at`,
            args: [
              crypto.randomUUID(),
              user.id,
              page.id,
              pageName.toLowerCase().replace(/\s+/g, "_"),
              pageName,
              page.picture?.data?.url || null,
              page.access_token,
              expiresAt,
              now,
              now,
            ],
          });
          count++;
        }
      }

      if (saveInstagram) {
        const ig = page.instagram_business_account || page.connected_instagram_account;
        if (ig?.id) {
          const igQuota = await canConnectSocialAccount(user.id, "instagram", ig.id);
          if (!igQuota.allowed) {
            skippedByQuota++;
            quotaLimitReason = igQuota.reason || quotaLimitReason;
          } else {
            await db.execute({
              sql: `INSERT INTO social_accounts (
                      id, user_id, platform, external_id, parent_account_id, username, fullname, avatar_url,
                      access_token, token_expires_at, metadata, created_at, updated_at
                    ) VALUES (?, ?, 'instagram', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(user_id, platform, external_id) DO UPDATE SET
                      username = excluded.username,
                      fullname = excluded.fullname,
                      avatar_url = excluded.avatar_url,
                      access_token = excluded.access_token,
                      token_expires_at = excluded.token_expires_at,
                      updated_at = excluded.updated_at,
                      reconnected_at = excluded.updated_at`,
              args: [
                crypto.randomUUID(),
                user.id,
                ig.id,
                page.id,
                ig.username || ig.id,
                ig.name || ig.username || "Instagram Account",
                ig.profile_picture_url || null,
                page.access_token,
                expiresAt,
                JSON.stringify({ linkedPageId: page.id, linkedPageName: pageName }),
                now,
                now,
              ],
            });
            savedIgIds.add(ig.id);
            count++;
          }
        }
      }
    }

    // Layer 4: If user selected IG accounts in granular_scopes that weren't returned on a Page object
    if (saveInstagram) {
      for (const igId of granularIgIds) {
        if (savedIgIds.has(igId)) continue;
        try {
          const igRes = await fetch(
            `${GRAPH_BASE}/${encodeURIComponent(igId)}?fields=id,username,name,profile_picture_url&access_token=${encodeURIComponent(userAccessToken)}`
          );
          const igData = (await igRes.json()) as MetaIgAccount & {
            error?: { message?: string };
          };
          if (igRes.ok && igData.id) {
            const igQuota = await canConnectSocialAccount(user.id, "instagram", igData.id);
            if (!igQuota.allowed) {
              skippedByQuota++;
              quotaLimitReason = igQuota.reason || quotaLimitReason;
              continue;
            }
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
                      updated_at = excluded.updated_at,
                      reconnected_at = excluded.updated_at`,
              args: [
                crypto.randomUUID(),
                user.id,
                igData.id,
                igData.username || igData.id,
                igData.name || igData.username || "Instagram Account",
                igData.profile_picture_url || null,
                userAccessToken,
                expiresAt,
                JSON.stringify({ discoveredVia: "granular_scopes" }),
                now,
                now,
              ],
            });
            savedIgIds.add(igData.id);
            count++;
          }
        } catch {
          // Ignore individual IG lookup errors
        }
      }
    }

    const connectedLabel =
      targetPlatform === "facebook"
        ? "facebook"
        : targetPlatform === "instagram"
        ? "instagram"
        : "meta";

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
      const detailParts: string[] = [];

      if (targetPlatform === "instagram" && pagesMap.size > 0) {
        const pageNames = Array.from(pagesMap.values())
          .map((p) => p.name || p.id)
          .slice(0, 3)
          .join(", ");
        detailParts.push(
          `Found Facebook Page(s) (${pageNames}), but no linked Instagram Business/Creator account was returned (granted scopes: ${scopeSummary}; selected IG IDs: ${granularIgIds.size}).`
        );
        detailParts.push(
          "Tip: Make sure your Instagram account is switched to Business/Creator and linked to your Facebook Page, then click 'Connect Instagram' again and select both your Instagram account and linked Page."
        );
      } else {
        const targetText =
          targetPlatform === "facebook"
            ? "Facebook Pages"
            : targetPlatform === "instagram"
            ? "Instagram Business/Creator accounts"
            : "Facebook Pages or Instagram accounts";
        detailParts.push(
          `Meta returned 0 ${targetText} (granted scopes: ${scopeSummary}; selected Page IDs: ${granularPageIds.size}, IG IDs: ${granularIgIds.size}).`
        );
        if (diagnosticNotes.length > 0) {
          detailParts.push(diagnosticNotes.slice(0, 2).join(" | "));
        }
        detailParts.push(
          targetPlatform === "instagram"
            ? "Tip: Click 'Connect Instagram' again, select your Instagram Business/Creator account AND its linked Facebook Page, and confirm you have Full Control on that Page."
            : "Tip: Click 'Connect Facebook' again, choose 'Opt in to all current and future Pages', and confirm you have Full Control on the Facebook Page."
        );
      }

      return NextResponse.redirect(
        `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
          detailParts.join(" ")
        )}`
      );
    }

    if (skippedByQuota > 0) {
      return NextResponse.redirect(
        `${settings.appUrl}/app?tab=accounts&connected=${connectedLabel}&count=${count}&error=${encodeURIComponent(
          `Connected ${count} account(s), but ${skippedByQuota} additional account(s) were skipped because your plan limit was reached. Upgrade your plan to connect more.`
        )}`
      );
    }

    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&connected=${connectedLabel}&count=${count}`
    );
  } catch (err) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
        err instanceof Error ? err.message : "Meta connect failed"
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
