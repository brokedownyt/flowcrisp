import { createClient, type Client } from "@libsql/client";
import fs from "fs";
import path from "path";
import crypto from "crypto";

let client: Client | null = null;
let initialized = false;

export function getDb(): Client {
  if (!client) {
    const url = process.env.DATABASE_URL || "file:./data/postflow.db";
    if (url.startsWith("file:")) {
      const filePath = url.replace(/^file:/, "");
      const dir = path.dirname(
        path.resolve(/* turbopackIgnore: true */ process.cwd(), filePath)
      );
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    client = createClient({
      url,
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    });
  }
  return client;
}

export async function ensureDb(): Promise<Client> {
  const db = getDb();
  if (initialized) return db;

  await db.batch(
    [
      `CREATE TABLE IF NOT EXISTS api_keys (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        key_value TEXT UNIQUE NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        last_used_at TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS social_accounts (
        id TEXT PRIMARY KEY,
        platform TEXT NOT NULL,
        external_id TEXT NOT NULL,
        parent_account_id TEXT,
        username TEXT NOT NULL,
        fullname TEXT NOT NULL,
        avatar_url TEXT,
        access_token TEXT NOT NULL,
        refresh_token TEXT,
        token_expires_at TEXT,
        metadata TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(platform, external_id)
      )`,
      `CREATE TABLE IF NOT EXISTS media_assets (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        storage_path TEXT NOT NULL,
        public_url TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        platform TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'scheduled',
        text TEXT NOT NULL DEFAULT '',
        media_urls TEXT NOT NULL DEFAULT '[]',
        target_config TEXT NOT NULL DEFAULT '{}',
        scheduled_time TEXT,
        published_at TEXT,
        external_post_id TEXT,
        public_url TEXT,
        error_message TEXT,
        retry_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (account_id) REFERENCES social_accounts(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_posts_status_scheduled ON posts(status, scheduled_time)`,
      `CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC)`,
    ],
    "write"
  );

  // Seed a default API key on very first run so other projects can integrate immediately
  const existingKeys = await db.execute("SELECT COUNT(*) as count FROM api_keys");
  const count = Number(existingKeys.rows[0]?.count ?? 0);
  if (count === 0) {
    const defaultKey = `pf_live_${crypto.randomBytes(24).toString("hex")}`;
    await db.execute({
      sql: "INSERT INTO api_keys (id, name, key_value, is_active, created_at) VALUES (?, ?, ?, 1, ?)",
      args: [
        crypto.randomUUID(),
        "Default Project Key",
        defaultKey,
        new Date().toISOString(),
      ],
    });
  }

  initialized = true;
  return db;
}

export type Platform = "instagram" | "facebook" | "youtube";
export type PostStatus = "scheduled" | "publishing" | "published" | "failed";

export interface SocialAccountRow {
  id: string;
  platform: Platform;
  external_id: string;
  parent_account_id: string | null;
  username: string;
  fullname: string;
  avatar_url: string | null;
  access_token: string;
  refresh_token: string | null;
  token_expires_at: string | null;
  metadata: string;
  created_at: string;
  updated_at: string;
}

export interface PostRow {
  id: string;
  account_id: string;
  platform: Platform;
  status: PostStatus;
  text: string;
  media_urls: string;
  target_config: string;
  scheduled_time: string | null;
  published_at: string | null;
  external_post_id: string | null;
  public_url: string | null;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  updated_at: string;
}
