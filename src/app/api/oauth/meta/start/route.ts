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

  const scopes = [
    "pages_show_list",
    "pages_read_engagement",
    "pages_manage_posts",
    "instagram_basic",
    "instagram_content_publish",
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
    scope: scopes.join(","),
  });

  return NextResponse.redirect(
    `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`
  );
}
