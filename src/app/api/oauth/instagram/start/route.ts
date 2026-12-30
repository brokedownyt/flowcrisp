import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getAllSettings();
  const redirectUri = `${settings.appUrl}/api/oauth/instagram/callback`;

  // Primary (Meta 2026+): Instagram API with Unified Login (supports logging in with Instagram OR Facebook, no Facebook Page required)
  if (settings.instagramConfigId && settings.metaAppId) {
    const params = new URLSearchParams({
      client_id: settings.metaAppId,
      redirect_uri: redirectUri,
      response_type: "code",
      override_default_response_type: "true",
      config_id: settings.instagramConfigId,
      auth_type: "rerequest",
      prompt: "login",
      state: "unified_login",
    });

    return NextResponse.redirect(
      `https://www.facebook.com/v27.0/dialog/oauth?${params.toString()}`
    );
  }

  // Legacy fallback: Instagram API with Instagram Login (older Meta apps only)
  if (settings.instagramAppId && settings.instagramAppSecret) {
    const params = new URLSearchParams({
      enable_fb_login: "0",
      force_authentication: "1",
      client_id: settings.instagramAppId,
      redirect_uri: redirectUri,
      response_type: "code",
      state: "instagram_login",
      scope: [
        "instagram_business_basic",
        "instagram_business_content_publish",
        "instagram_business_manage_comments",
        "instagram_business_manage_insights",
        "instagram_business_manage_messages",
      ].join(","),
    });

    return NextResponse.redirect(
      `https://www.instagram.com/oauth/authorize?${params.toString()}`
    );
  }

  return NextResponse.redirect(
    `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
      "Please paste your Instagram Unified Login Config ID in Admin Panel → Settings (from Meta App Dashboard → Instagram → API setup with Unified login → Create new configuration)."
    )}`
  );
}
