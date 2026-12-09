import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getAllSettings();
  if (!settings.instagramAppId || !settings.instagramAppSecret) {
    return NextResponse.redirect(
      `${settings.appUrl}/app?tab=accounts&error=${encodeURIComponent(
        "Direct Instagram Login requires Instagram App ID & Instagram App Secret in Admin Panel → Settings (from Meta App Dashboard → Instagram → API setup with Instagram login → Business login settings)."
      )}`
    );
  }

  const redirectUri = `${settings.appUrl}/api/oauth/instagram/callback`;
  const params = new URLSearchParams({
    enable_fb_login: "0",
    force_authentication: "1",
    client_id: settings.instagramAppId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: [
      "instagram_business_basic",
      "instagram_business_content_publish",
    ].join(","),
  });

  return NextResponse.redirect(
    `https://www.instagram.com/oauth/authorize?${params.toString()}`
  );
}
