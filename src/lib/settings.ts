import { ensureDb } from "./db";

export interface AppSettings {
  appUrl: string;
  cronSecret: string;
  metaAppId: string;
  metaAppSecret: string;
  instagramConfigId: string;
  instagramAppId: string;
  instagramAppSecret: string;
  whatsappConfigId: string;
  whatsappWebhookVerifyToken: string;
  googleClientId: string;
  googleClientSecret: string;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  razorpayWebhookSecret: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  openaiApiKey: string;
  geminiApiKey: string;
}

const SETTING_KEYS = [
  "APP_URL",
  "CRON_SECRET",
  "META_APP_ID",
  "META_APP_SECRET",
  "INSTAGRAM_CONFIG_ID",
  "INSTAGRAM_APP_ID",
  "INSTAGRAM_APP_SECRET",
  "WHATSAPP_CONFIG_ID",
  "WHATSAPP_WEBHOOK_VERIFY_TOKEN",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "OPENAI_API_KEY",
  "GEMINI_API_KEY",
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

export async function getAllSettings(): Promise<AppSettings> {
  const db = await ensureDb();
  const res = await db.execute("SELECT key, value FROM app_settings");
  const map = new Map<string, string>();
  for (const row of res.rows) {
    map.set(String(row.key), String(row.value));
  }

  const pick = (key: SettingKey, fallback = "") => {
    const dbVal = map.get(key);
    if (dbVal && dbVal.trim() !== "") return dbVal.trim();
    const envVal = process.env[key];
    if (envVal && envVal.trim() !== "") return envVal.trim();
    return fallback;
  };

  return {
    appUrl: pick("APP_URL", "https://flowcrisp.com").replace(/\/+$/, ""),
    cronSecret: pick("CRON_SECRET", ""),
    metaAppId: pick("META_APP_ID", ""),
    metaAppSecret: pick("META_APP_SECRET", ""),
    instagramConfigId: pick("INSTAGRAM_CONFIG_ID", ""),
    instagramAppId: pick("INSTAGRAM_APP_ID", ""),
    instagramAppSecret: pick("INSTAGRAM_APP_SECRET", ""),
    whatsappConfigId: pick("WHATSAPP_CONFIG_ID", ""),
    whatsappWebhookVerifyToken: pick("WHATSAPP_WEBHOOK_VERIFY_TOKEN", ""),
    googleClientId: pick("GOOGLE_CLIENT_ID", ""),
    googleClientSecret: pick("GOOGLE_CLIENT_SECRET", ""),
    razorpayKeyId: pick("RAZORPAY_KEY_ID", ""),
    razorpayKeySecret: pick("RAZORPAY_KEY_SECRET", ""),
    razorpayWebhookSecret: pick("RAZORPAY_WEBHOOK_SECRET", ""),
    stripeSecretKey: pick("STRIPE_SECRET_KEY", ""),
    stripeWebhookSecret: pick("STRIPE_WEBHOOK_SECRET", ""),
    openaiApiKey: pick("OPENAI_API_KEY", ""),
    geminiApiKey: pick("GEMINI_API_KEY", ""),
  };
}

export async function saveSettings(
  updates: Partial<Record<SettingKey, string>>
): Promise<AppSettings> {
  const db = await ensureDb();
  const now = new Date().toISOString();

  for (const key of SETTING_KEYS) {
    if (updates[key] !== undefined) {
      await db.execute({
        sql: `INSERT INTO app_settings (key, value, updated_at)
              VALUES (?, ?, ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        args: [key, String(updates[key] ?? "").trim(), now],
      });
    }
  }

  return getAllSettings();
}
