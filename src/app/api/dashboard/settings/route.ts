import { NextRequest, NextResponse } from "next/server";
import { getAllSettings, saveSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getAllSettings();
  return NextResponse.json({ settings });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    appUrl?: string;
    cronSecret?: string;
    metaAppId?: string;
    metaAppSecret?: string;
    googleClientId?: string;
    googleClientSecret?: string;
  };

  const updated = await saveSettings({
    APP_URL: body.appUrl,
    CRON_SECRET: body.cronSecret,
    META_APP_ID: body.metaAppId,
    META_APP_SECRET: body.metaAppSecret,
    GOOGLE_CLIENT_ID: body.googleClientId,
    GOOGLE_CLIENT_SECRET: body.googleClientSecret,
  });

  return NextResponse.json({ ok: true, settings: updated });
}
