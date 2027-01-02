import { createClient, type Client } from "@libsql/client";
import fs from "fs";
import path from "path";

let client: Client | null = null;
let initialized = false;

function findExistingFlowcrispDb(
  dir: string,
  excludePath: string,
  depth = 0
): Array<{ filePath: string; size: number; mtimeMs: number }> {
  if (depth > 4) return [];
  const results: Array<{ filePath: string; size: number; mtimeMs: number }> = [];
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    if (
      entry.name === "node_modules" ||
      entry.name === ".next" ||
      entry.name === ".git"
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (full === excludePath) continue;
    if (entry.isFile() && entry.name === "flowcrisp.db") {
      try {
        const stat = fs.statSync(full);
        if (stat.size > 0) {
          results.push({ filePath: full, size: stat.size, mtimeMs: stat.mtimeMs });
        }
      } catch {
        // ignore
      }
    } else if (entry.isDirectory()) {
      results.push(...findExistingFlowcrispDb(full, excludePath, depth + 1));
    }
  }
  return results;
}

function resolveDatabaseUrl(): string {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim() !== "") {
    return process.env.DATABASE_URL.trim();
  }

  try {
    const cwd = fs.realpathSync(process.cwd());
    const domainMatch = cwd.match(/^(.*\/domains\/[^/]+)(?:\/|$)/);
    if (domainMatch) {
      const domainRoot = domainMatch[1];
      const persistentDir = path.join(domainRoot, "data");
      const persistentDb = path.join(persistentDir, "flowcrisp.db");

      if (!fs.existsSync(persistentDb)) {
        const candidates = findExistingFlowcrispDb(domainRoot, persistentDb);
        candidates.sort((a, b) => b.size - a.size || b.mtimeMs - a.mtimeMs);
        if (candidates.length > 0) {
          fs.mkdirSync(persistentDir, { recursive: true });
          fs.copyFileSync(candidates[0].filePath, persistentDb);
          console.log(
            `[FlowCrisp DB] Migrated ${candidates[0].filePath} (${candidates[0].size}B) -> ${persistentDb}`
          );
        }
      }

      return `file:${persistentDb}`;
    }
  } catch (err) {
    console.error("[FlowCrisp DB] resolveDatabaseUrl fallback:", err);
  }

  return "file:./data/flowcrisp.db";
}

export function getDb(): Client {
  if (!client) {
    const url = resolveDatabaseUrl();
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

async function safeAddColumn(db: Client, table: string, columnDef: string) {
  try {
    await db.execute(`ALTER TABLE ${table} ADD COLUMN ${columnDef}`);
  } catch {
    // Column already exists
  }
}

export async function ensureDb(): Promise<Client> {
  const db = getDb();
  if (initialized) return db;

  await db.batch(
    [
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        plan TEXT NOT NULL DEFAULT 'free',
        plan_expires_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        provider TEXT NOT NULL,
        external_order_id TEXT NOT NULL,
        external_payment_id TEXT,
        plan TEXT NOT NULL,
        amount INTEGER NOT NULL,
        currency TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'created',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS api_keys (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        key_value TEXT UNIQUE NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        last_used_at TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS social_accounts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL DEFAULT '',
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
        UNIQUE(user_id, platform, external_id)
      )`,
      `CREATE TABLE IF NOT EXISTS media_assets (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL DEFAULT '',
        filename TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        storage_path TEXT NOT NULL,
        public_url TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL DEFAULT '',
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
      `CREATE TABLE IF NOT EXISTS user_entitlements (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        app_id TEXT NOT NULL,
        plan_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        expires_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, app_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS carousel_projects (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        topic TEXT NOT NULL DEFAULT '',
        theme_id TEXT NOT NULL DEFAULT 'midnight_indigo',
        aspect_ratio TEXT NOT NULL DEFAULT '4:5',
        brand_kit TEXT NOT NULL DEFAULT '{}',
        slides_json TEXT NOT NULL DEFAULT '[]',
        caption TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS youtube_research_cache (
        cache_key TEXT PRIMARY KEY,
        mode TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS youtube_research_usage (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        day_key TEXT NOT NULL,
        mode TEXT NOT NULL,
        cached INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS youtube_research_history (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        mode TEXT NOT NULL,
        query TEXT NOT NULL,
        summary_label TEXT NOT NULL DEFAULT '',
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS wa_accounts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        display_name TEXT NOT NULL DEFAULT '',
        phone_number TEXT NOT NULL DEFAULT '',
        phone_number_id TEXT UNIQUE NOT NULL,
        waba_id TEXT NOT NULL DEFAULT '',
        access_token TEXT NOT NULL,
        coexistence INTEGER NOT NULL DEFAULT 1,
        forward_webhook_url TEXT NOT NULL DEFAULT '',
        forward_webhook_secret TEXT NOT NULL DEFAULT '',
        autoreply_enabled INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS wa_contacts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        wa_account_id TEXT NOT NULL,
        phone TEXT NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        opt_out INTEGER NOT NULL DEFAULT 0,
        last_inbound_at TEXT,
        tags TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        UNIQUE(wa_account_id, phone),
        FOREIGN KEY (wa_account_id) REFERENCES wa_accounts(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS wa_messages (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        wa_account_id TEXT NOT NULL,
        meta_msg_id TEXT,
        direction TEXT NOT NULL,
        phone TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'text',
        template_name TEXT,
        body TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'queued',
        error TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (wa_account_id) REFERENCES wa_accounts(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS wa_rules (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        wa_account_id TEXT NOT NULL,
        keyword TEXT NOT NULL,
        reply_text TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        FOREIGN KEY (wa_account_id) REFERENCES wa_accounts(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS wa_campaigns (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        wa_account_id TEXT NOT NULL,
        name TEXT NOT NULL,
        template_name TEXT NOT NULL,
        template_language TEXT NOT NULL DEFAULT 'en_US',
        body_params_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'scheduled',
        scheduled_at TEXT,
        total_recipients INTEGER NOT NULL DEFAULT 0,
        sent_count INTEGER NOT NULL DEFAULT 0,
        failed_count INTEGER NOT NULL DEFAULT 0,
        skipped_opt_out_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (wa_account_id) REFERENCES wa_accounts(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS wa_campaign_recipients (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        wa_account_id TEXT NOT NULL,
        phone TEXT NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        params_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'pending',
        meta_msg_id TEXT,
        error TEXT,
        sent_at TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (campaign_id) REFERENCES wa_campaigns(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS support_requests (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        type TEXT NOT NULL DEFAULT 'support',
        app_scope TEXT NOT NULL DEFAULT 'suite',
        subject TEXT NOT NULL,
        description TEXT NOT NULL,
        priority TEXT NOT NULL DEFAULT 'normal',
        status TEXT NOT NULL DEFAULT 'open',
        upvotes INTEGER NOT NULL DEFAULT 1,
        admin_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS social_projects (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        slug TEXT NOT NULL,
        color TEXT NOT NULL DEFAULT '#6366f1',
        description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, slug)
      )`,
      `CREATE INDEX IF NOT EXISTS idx_posts_status_scheduled ON posts(status, scheduled_time)`,
      `CREATE INDEX IF NOT EXISTS idx_posts_user_created ON posts(user_id, created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_accounts_user ON social_accounts(user_id)`,
      `CREATE INDEX IF NOT EXISTS idx_social_projects_user ON social_projects(user_id, created_at ASC)`,
      `CREATE INDEX IF NOT EXISTS idx_keys_user ON api_keys(user_id)`,
      `CREATE INDEX IF NOT EXISTS idx_entitlements_user ON user_entitlements(user_id)`,
      `CREATE INDEX IF NOT EXISTS idx_carousel_projects_user ON carousel_projects(user_id, updated_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_yt_research_usage_user_day ON youtube_research_usage(user_id, day_key)`,
      `CREATE INDEX IF NOT EXISTS idx_yt_research_history_user ON youtube_research_history(user_id, updated_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_wa_accounts_user ON wa_accounts(user_id)`,
      `CREATE INDEX IF NOT EXISTS idx_wa_contacts_account_phone ON wa_contacts(wa_account_id, phone)`,
      `CREATE INDEX IF NOT EXISTS idx_wa_messages_account_created ON wa_messages(wa_account_id, created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_wa_messages_meta_id ON wa_messages(meta_msg_id)`,
      `CREATE INDEX IF NOT EXISTS idx_wa_rules_account ON wa_rules(wa_account_id)`,
      `CREATE INDEX IF NOT EXISTS idx_wa_campaigns_user ON wa_campaigns(user_id, created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_wa_campaigns_status_sched ON wa_campaigns(status, scheduled_at)`,
      `CREATE INDEX IF NOT EXISTS idx_wa_campaign_recipients_camp_status ON wa_campaign_recipients(campaign_id, status)`,
      `CREATE INDEX IF NOT EXISTS idx_support_requests_type_created ON support_requests(type, created_at DESC)`,
      `CREATE INDEX IF NOT EXISTS idx_support_requests_user ON support_requests(user_id, created_at DESC)`,
      `CREATE TABLE IF NOT EXISTS password_reset_tokens (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS monthly_post_usage (
        user_id TEXT NOT NULL,
        month_key TEXT NOT NULL,
        posts_created INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (user_id, month_key)
      )`,
      `CREATE TABLE IF NOT EXISTS wa_flows (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        wa_account_id TEXT NOT NULL,
        name TEXT NOT NULL,
        trigger_type TEXT NOT NULL DEFAULT 'keyword',
        trigger_keywords TEXT NOT NULL DEFAULT '',
        nodes_json TEXT NOT NULL DEFAULT '[]',
        edges_json TEXT NOT NULL DEFAULT '[]',
        is_active INTEGER NOT NULL DEFAULT 1,
        runs_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (wa_account_id) REFERENCES wa_accounts(id) ON DELETE CASCADE
      )`,
      `CREATE TABLE IF NOT EXISTS wa_flow_sessions (
        id TEXT PRIMARY KEY,
        flow_id TEXT NOT NULL,
        wa_account_id TEXT NOT NULL,
        phone TEXT NOT NULL,
        current_node_id TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(wa_account_id, phone),
        FOREIGN KEY (flow_id) REFERENCES wa_flows(id) ON DELETE CASCADE
      )`,
      `CREATE INDEX IF NOT EXISTS idx_wa_flows_acct ON wa_flows(wa_account_id, is_active)`,
      `CREATE TABLE IF NOT EXISTS board_cards (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        external_key TEXT,
        title TEXT NOT NULL,
        stage TEXT NOT NULL DEFAULT 'idea',
        stage_note TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        format TEXT NOT NULL DEFAULT '',
        link_url TEXT NOT NULL DEFAULT '',
        due_at TEXT,
        published_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(user_id, project_id, external_key)
      )`,
      `CREATE INDEX IF NOT EXISTS idx_board_cards_user ON board_cards(user_id, project_id, stage)`,
      `CREATE TABLE IF NOT EXISTS board_requests (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        card_id TEXT,
        kind TEXT NOT NULL DEFAULT 'approval',
        title TEXT NOT NULL,
        detail TEXT NOT NULL DEFAULT '',
        link_url TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'open',
        response_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        responded_at TEXT
      )`,
      `CREATE INDEX IF NOT EXISTS idx_board_requests_user ON board_requests(user_id, status, created_at DESC)`,
      `CREATE TABLE IF NOT EXISTS board_activity (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        card_id TEXT,
        actor TEXT NOT NULL DEFAULT 'user',
        text TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_board_activity_project ON board_activity(user_id, project_id, created_at DESC)`,
      `CREATE TABLE IF NOT EXISTS account_metrics_daily (
        account_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        day_key TEXT NOT NULL,
        followers INTEGER,
        total_views INTEGER,
        created_at TEXT NOT NULL,
        PRIMARY KEY (account_id, day_key)
      )`,
      `CREATE INDEX IF NOT EXISTS idx_account_metrics_user_day ON account_metrics_daily(user_id, day_key)`,
      `CREATE TABLE IF NOT EXISTS account_post_views (
        account_id TEXT NOT NULL,
        post_id TEXT NOT NULL,
        views INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (account_id, post_id)
      )`,
    ],
    "write"
  );

  // Concurrency hardening: WAL mode + 5s busy timeout prevents SQLITE_BUSY under multi-user traffic
  try {
    await db.execute("PRAGMA journal_mode = WAL");
    await db.execute("PRAGMA busy_timeout = 5000");
  } catch {
    // Non-fatal on remote libSQL URLs
  }

  // Backwards-compatible migrations if upgrading an earlier single-tenant DB
  await safeAddColumn(db, "users", "is_suspended INTEGER NOT NULL DEFAULT 0");
  await safeAddColumn(db, "users", "signup_ip TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "api_keys", "user_id TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "social_accounts", "user_id TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "social_accounts", "project_id TEXT");
  // Set only when an existing account is connected again (updated_at also moves on token refresh and project changes)
  await safeAddColumn(db, "social_accounts", "reconnected_at TEXT");
  // Newest public post on the platform, and the last time the daily metrics job tried / succeeded
  await safeAddColumn(db, "social_accounts", "last_upload_at TEXT");
  await safeAddColumn(db, "social_accounts", "metrics_checked_at TEXT");
  await safeAddColumn(db, "social_accounts", "metrics_ok_at TEXT");
  // Set when the user allowed FlowCrisp to keep a daily history of their YouTube counts
  await safeAddColumn(db, "users", "youtube_history_at TEXT");
  // JSON list of the YouTube accounts the user confirmed as their own, so that the dashboard may add them up
  await safeAddColumn(db, "users", "youtube_own_channels TEXT");
  // Content board: posting goal, pause, reminder snooze, instructions for AI agents
  await safeAddColumn(db, "social_projects", "posting_goal TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "social_projects", "is_paused INTEGER NOT NULL DEFAULT 0");
  await safeAddColumn(db, "social_projects", "snooze_until TEXT");
  await safeAddColumn(db, "social_projects", "ai_instructions TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "social_projects", "last_work_at TEXT");
  await safeAddColumn(db, "posts", "card_id TEXT");
  await safeAddColumn(db, "media_assets", "user_id TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "posts", "user_id TEXT NOT NULL DEFAULT ''");
  try {
    await db.execute(
      "CREATE INDEX IF NOT EXISTS idx_social_accounts_project ON social_accounts(user_id, project_id)"
    );
  } catch {
    // ignore
  }

  // WhatsApp Phase 2B: AI Smart Chatbot + Human Handoff columns
  await safeAddColumn(db, "wa_accounts", "ai_bot_enabled INTEGER NOT NULL DEFAULT 0");
  await safeAddColumn(db, "wa_accounts", "ai_bot_provider TEXT NOT NULL DEFAULT 'openai'");
  await safeAddColumn(db, "wa_accounts", "ai_bot_model TEXT NOT NULL DEFAULT 'gpt-4o-mini'");
  await safeAddColumn(db, "wa_accounts", "ai_bot_api_key TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "wa_accounts", "ai_bot_system_prompt TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(
    db,
    "wa_accounts",
    "ai_bot_handoff_keywords TEXT NOT NULL DEFAULT 'agent,human,support,manager,call me,talk to human'"
  );
  await safeAddColumn(
    db,
    "wa_accounts",
    "ai_bot_handoff_message TEXT NOT NULL DEFAULT 'Got it! I have notified a human specialist from our team — they will reply shortly.'"
  );
  await safeAddColumn(db, "wa_contacts", "ai_paused INTEGER NOT NULL DEFAULT 0");

  // WhatsApp Studio v2.0: Meta v27.0 live health cache + CRM notes/attributes
  await safeAddColumn(db, "wa_accounts", "quality_rating TEXT NOT NULL DEFAULT 'UNKNOWN'");
  await safeAddColumn(db, "wa_accounts", "messaging_limit TEXT NOT NULL DEFAULT 'TIER_250'");
  await safeAddColumn(db, "wa_accounts", "health_checked_at TEXT");
  await safeAddColumn(db, "wa_contacts", "notes TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "wa_contacts", "attributes_json TEXT NOT NULL DEFAULT '{}'");
  await safeAddColumn(db, "board_requests", "answer_in TEXT NOT NULL DEFAULT ''");
  await safeAddColumn(db, "board_requests", "answer_url TEXT NOT NULL DEFAULT ''");

  initialized = true;
  return db;
}

export type Platform = "instagram" | "facebook" | "youtube";
export type PostStatus = "scheduled" | "publishing" | "published" | "failed";

import type { PlanId } from "./plans";

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  plan: PlanId;
  plan_expires_at: string | null;
  is_suspended?: number;
  entitled_apps?: string[];
  has_all_access?: boolean;
  created_at: string;
}

export interface SocialProjectRow {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  color: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface SocialAccountRow {
  id: string;
  user_id: string;
  project_id?: string | null;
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
  user_id: string;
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
