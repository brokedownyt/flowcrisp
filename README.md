# FlowCrisp — AI-Native SaaS Platform & Social Automation Hub

**FlowCrisp** (`https://flowcrisp.com`) is a multi-app AI & automation SaaS platform designed for both humans and AI agents. Starting with **FlowCrisp Social** (auto-posting and scheduling for **Instagram, Facebook, and YouTube**), users can operate from the web dashboard or directly from **Claude, ChatGPT, Cursor, Antigravity, and n8n** via MCP, OpenAPI 3.1, and a **drop-in Blotato `/v2/*` compatible REST API**.

---

## Features
- **AI-Native Control:**
  - **Streamable HTTP MCP Server (`/api/mcp`):** Control FlowCrisp directly from Claude, Cursor, Antigravity, and Windsurf.
  - **OpenAPI 3.1 (`/api/openapi.json`):** 1-click import for ChatGPT Custom GPT Actions.
  - **`/llms.txt`:** Machine-readable integration guide for AI agents.
- **Drop-In Blotato `/v2/*` REST API:**
  - `GET /v2/users/me/accounts` — List connected social accounts
  - `GET /v2/users/me/accounts/:accountId/subaccounts` — List Facebook Pages / subaccounts
  - `POST /v2/media` — Upload media via URL or Base64
  - `POST /v2/media/uploads` — Presigned-style direct binary upload
  - `POST /v2/posts` — Publish immediately or schedule for later
  - `GET /v2/posts` & `GET /v2/posts/:postSubmissionId` — Track status & live links
  - `DELETE /v2/posts/:postSubmissionId` — Delete / cancel post
  - Auth header: `blotato-api-key`, `x-api-key`, or `Authorization: Bearer <key>`
- **Real Official Publishers (Zero paid middleware):**
  - **Instagram (Meta Graph API v21.0):** Single Image, Reel/Video, Story, and Carousel (2–10 items) with async container polling.
  - **Facebook Pages (Meta Graph API v21.0):** Text, Single Photo, Multi-Photo, and Video posts.
  - **YouTube (Data API v3):** Resumable video/Shorts upload with automatic Google OAuth token refresh.
- **Flexible Database:** Uses `@libsql/client` (local SQLite `file:./data/flowcrisp.db` by default on VPS/Docker/local, or Turso cloud `libsql://...` on Vercel).
- **Dual Billing:** Supports **Razorpay** (INR / UPI / Cards) and **Stripe** (USD International).

---

## 1. Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000`. The first registered user automatically becomes `admin`.

---

## 2. Deployment Options for `flowcrisp.com`

### Option A: Vercel + Turso (Zero-Maintenance Serverless)
1. Import the `brokedownyt/flowcrisp` GitHub repo in **Vercel**.
2. Create a database on **Turso** (`turso.tech`) and set `DATABASE_URL` + `DATABASE_AUTH_TOKEN`, `APP_URL=https://flowcrisp.com`, `AUTH_SECRET`, and `CRON_SECRET` in Vercel Environment Variables.
3. In **Hostinger DNS**, point `flowcrisp.com` (`A` / `CNAME`) to Vercel as shown in Vercel Domains.
4. Configure a 1-minute cron (Vercel Cron or `cron-job.org`) to hit:
   ```
   https://flowcrisp.com/api/cron/publish?secret=YOUR_CRON_SECRET
   ```

### Option B: VPS / Coolify (Docker)
1. Deploy using the included `Dockerfile` or `docker-compose.yml`:
   ```bash
   docker compose up -d --build
   ```
2. Point `flowcrisp.com` A record in **Hostinger DNS** to your VPS IP and enable HTTPS (Coolify / Caddy / Nginx).
3. Add a 1-minute crontab (`* * * * *`):
   ```bash
   curl -s "https://flowcrisp.com/api/cron/publish?secret=YOUR_CRON_SECRET" > /dev/null 2>&1
   ```

---

## 3. Connect Instagram, Facebook & YouTube (Official APIs)

### Meta (Instagram + Facebook)
1. Go to [developers.facebook.com](https://developers.facebook.com/) → Create App → **Business** type.
2. Add **Facebook Login for Business** and **Instagram Graph API** products.
3. Add Redirect URI: `https://flowcrisp.com/api/oauth/meta/callback`
4. Paste **App ID** and **App Secret** in FlowCrisp → **Admin Panel → Settings**, then click **Connect Instagram & Facebook**.
   - *Note:* Your Instagram account must be a **Business or Creator** account linked to a Facebook Page.

### YouTube (Google Cloud)
1. Go to [console.cloud.google.com](https://console.cloud.google.com/) → Enable **YouTube Data API v3**.
2. Create **OAuth 2.0 Client ID** (Web Application).
3. Add Authorized Redirect URI: `https://flowcrisp.com/api/oauth/youtube/callback`
4. Paste **Client ID** and **Client Secret** in FlowCrisp → **Admin Panel → Settings**, then click **Connect YouTube**.

---

## 4. Migrating Projects from Blotato
In any project, script, or n8n HTTP Request node:
- Replace `https://backend.blotato.com/v2` → `https://flowcrisp.com/v2`
- Replace `blotato-api-key` value → your FlowCrisp key (`fc_live_...`) from **Connect Your AI (MCP)**
- Replace `accountId` → your FlowCrisp account ID from **Social Accounts** (or `GET /v2/users/me/accounts`)
