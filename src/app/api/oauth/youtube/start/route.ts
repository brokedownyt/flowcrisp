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
    // Only scopes approved in Google Auth Platform > Data Access. Adding an
    // unapproved one shows users the "unverified app" screen and uses up the 100-user cap.
    scope: [
      "https://www.googleapis.com/auth/youtube.upload",
      "https://www.googleapis.com/auth/youtube.readonly",
    ].join(" "),
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
