import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getAllSettings();
  if (!settings.googleClientId) {
    return NextResponse.redirect(
      `${settings.appUrl}/?tab=settings&error=${encodeURIComponent(
        "Please configure Google Client ID & Secret in Settings first."
      )}`
    );
  }

  const redirectUri = `${settings.appUrl}/api/oauth/youtube/callback`;
  const params = new URLSearchParams({
    client_id: settings.googleClientId,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube.readonly",
      "https://www.googleapis.com/auth/youtube.force-ssl",
      "https://www.googleapis.com/auth/yt-analytics.readonly",
    ].join(" "),
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
