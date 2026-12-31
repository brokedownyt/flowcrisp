import { NextRequest, NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/session";

// Approved in Google Auth Platform > Data Access. Everyone gets these.
const VERIFIED_SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
];

// Comment replies and 28-day analytics. Not approved by Google yet: requesting
// them shows the "unverified app" screen and uses up the 100-user lifetime cap,
// so only admins and the unlisted ?scopes=full link ask for them. Move them to
// VERIFIED_SCOPES once Google approves.
const PENDING_SCOPES = [
  "https://www.googleapis.com/auth/youtube.force-ssl",
  "https://www.googleapis.com/auth/yt-analytics.readonly",
];

export async function GET(req: NextRequest) {
  const settings = await getAllSettings();
  if (!settings.googleClientId) {
    return NextResponse.redirect(
      `${settings.appUrl}/?tab=settings&error=${encodeURIComponent(
        "Please configure Google Client ID & Secret in Settings first."
      )}`
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(`${settings.appUrl}/login`);
  }
  const wantsFull =
    user.role === "admin" || req.nextUrl.searchParams.get("scopes") === "full";
  const scopes = wantsFull
    ? [...VERIFIED_SCOPES, ...PENDING_SCOPES]
    : VERIFIED_SCOPES;

  const redirectUri = `${settings.appUrl}/api/oauth/youtube/callback`;
  const params = new URLSearchParams({
    client_id: settings.googleClientId,
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: scopes.join(" "),
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}
