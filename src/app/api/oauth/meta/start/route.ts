import { NextRequest, NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";

export async function GET(req: NextRequest) {
  const settings = await getAllSettings();
  if (!settings.metaAppId) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=admin&error=${encodeURIComponent(
        "Please configure Meta App ID & App Secret in Settings first."
      )}`
    );
  }

  const platformParam = req.nextUrl.searchParams.get("platform");
  const targetPlatform: "facebook" | "instagram" | "both" =
    platformParam === "facebook" || platformParam === "instagram"
      ? platformParam
      : "both";

  const scopes =
    targetPlatform === "facebook"
      ? [
          "pages_show_list",
          "pages_read_engagement",
          "pages_read_user_content",
          "pages_manage_posts",
          "pages_manage_engagement",
          "read_insights",
        ]
      : targetPlatform === "instagram"
      ? [
          "pages_show_list",
          "pages_read_engagement",
          "instagram_basic",
          "instagram_content_publish",
          "instagram_manage_comments",
          "instagram_manage_insights",
          "instagram_manage_messages",
        ]
      : [
          "pages_show_list",
          "pages_read_engagement",
          "pages_read_user_content",
          "pages_manage_posts",
          "pages_manage_engagement",
          "read_insights",
          "instagram_basic",
          "instagram_content_publish",
          "instagram_manage_comments",
          "instagram_manage_insights",
          "instagram_manage_messages",
        ];

  if (req.nextUrl.searchParams.get("business") === "1") {
    scopes.push("business_management");
  }

  const redirectUri = `${settings.appUrl}/api/oauth/meta/callback`;
  const params = new URLSearchParams({
    client_id: settings.metaAppId,
    redirect_uri: redirectUri,
    response_type: "code",
    auth_type: "rerequest",
    state: targetPlatform,
    scope: scopes.join(","),
  });

  return NextResponse.redirect(
    `https://www.facebook.com/v27.0/dialog/oauth?${params.toString()}`
  );
}
