import { NextRequest, NextResponse } from "next/server";
import { runDueScheduledPosts } from "@/lib/publishers";
import { getAllSettings } from "@/lib/settings";

async function handleCron(req: NextRequest) {
  const settings = await getAllSettings();

  // If CRON_SECRET is configured, allow either matching secret OR internal dashboard call
  if (settings.cronSecret) {
    const provided =
      req.nextUrl.searchParams.get("secret") ||
      req.headers.get("x-cron-secret") ||
      req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

    const isDashboardTrigger = req.headers.get("x-dashboard-trigger") === "1";

    if (!isDashboardTrigger && provided !== settings.cronSecret) {
      return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
    }
  }

  const summary = await runDueScheduledPosts();
  return NextResponse.json({
    ok: true,
    ranAt: new Date().toISOString(),
    ...summary,
  });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
