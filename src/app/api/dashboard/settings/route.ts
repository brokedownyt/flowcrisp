import { NextRequest, NextResponse } from "next/server";
import { getAllSettings, saveSettings } from "@/lib/settings";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await getAllSettings();
  // Non-admins only receive public appUrl, WhatsApp Embedded Signup public IDs & payment flags
  if (user.role !== "admin") {
    return NextResponse.json({
      settings: {
        appUrl: settings.appUrl,
        metaAppId: settings.metaAppId,
        whatsappConfigId: settings.whatsappConfigId,
        razorpayEnabled: Boolean(
          settings.razorpayKeyId && settings.razorpayKeySecret
        ),
        stripeEnabled: Boolean(settings.stripeSecretKey),
      },
    });
  }

  return NextResponse.json({ settings });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Only platform admins can update global settings." },
      { status: 403 }
    );
  }

  const body = (await req.json()) as {
    appUrl?: string;
    cronSecret?: string;
    metaAppId?: string;
    metaAppSecret?: string;
    instagramConfigId?: string;
    instagramAppId?: string;
    instagramAppSecret?: string;
    whatsappConfigId?: string;
    whatsappWebhookVerifyToken?: string;
    googleClientId?: string;
    googleClientSecret?: string;
    razorpayKeyId?: string;
    razorpayKeySecret?: string;
    razorpayWebhookSecret?: string;
    stripeSecretKey?: string;
    stripeWebhookSecret?: string;
    openaiApiKey?: string;
    geminiApiKey?: string;
  };

  const updated = await saveSettings({
    APP_URL: body.appUrl,
    CRON_SECRET: body.cronSecret,
    META_APP_ID: body.metaAppId,
    META_APP_SECRET: body.metaAppSecret,
    INSTAGRAM_CONFIG_ID: body.instagramConfigId,
    INSTAGRAM_APP_ID: body.instagramAppId,
    INSTAGRAM_APP_SECRET: body.instagramAppSecret,
    WHATSAPP_CONFIG_ID: body.whatsappConfigId,
    WHATSAPP_WEBHOOK_VERIFY_TOKEN: body.whatsappWebhookVerifyToken,
    GOOGLE_CLIENT_ID: body.googleClientId,
    GOOGLE_CLIENT_SECRET: body.googleClientSecret,
    RAZORPAY_KEY_ID: body.razorpayKeyId,
    RAZORPAY_KEY_SECRET: body.razorpayKeySecret,
    RAZORPAY_WEBHOOK_SECRET: body.razorpayWebhookSecret,
    STRIPE_SECRET_KEY: body.stripeSecretKey,
    STRIPE_WEBHOOK_SECRET: body.stripeWebhookSecret,
    OPENAI_API_KEY: body.openaiApiKey,
    GEMINI_API_KEY: body.geminiApiKey,
  });

  return NextResponse.json({ ok: true, settings: updated });
}
