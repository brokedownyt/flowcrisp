# PostFlow Hub — Self-Hosted Social Auto-Poster & Blotato-Compatible API

A lightweight, **\$0/month self-hosted** auto-posting and scheduling hub for **Instagram, Facebook, and YouTube**, featuring a **drop-in Blotato `/v2/*` compatible REST API** so all your other projects, scripts, and n8n workflows can switch from Blotato simply by changing the base URL and API key.

---

## Features
- **Drop-In Blotato `/v2/*` API:**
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
- **Zero-Config Database:** Uses `@libsql/client` (local SQLite `file:./data/postflow.db` by default on cPanel/VPS/local, or Turso cloud `libsql://...` on Vercel).
- **Modern Dashboard UI:** Manage accounts, upload media, compose & schedule multi-platform posts, retry failed posts, manage API keys, and configure OAuth credentials right from the browser.

---

## 1. Local Development
```bash
npm install
cp .env.example .env.local
npm run dev
```
Open `http://localhost:3000`. A default API key is automatically generated on first boot (see **API Keys & Docs** tab).

---

## 2. Hosting on BonzerIndia (cPanel)
### Check first:
Log into your BonzerIndia cPanel and look under **Software** for **"Setup Node.js App"** (Node 18/20/22).

#### Option A: BonzerIndia cPanel HAS "Setup Node.js App"
1. Build the app locally first (shared hosting usually has limited RAM for `next build`):
   ```bash
   npm install
   npm run build
   ```
2. Upload the project folder (including `.next`, `public`, `src`, `server.js`, `package.json`, `next.config.ts` — exclude `node_modules`) to your cPanel directory (e.g. `~/postflow-hub`).
3. In cPanel → **Setup Node.js App** → **Create Application**:
   - **Node.js version:** 20.x or 22.x
   - **Application mode:** Production
   - **Application root:** `postflow-hub`
   - **Application URL:** `post.yourdomain.com` (recommended subdomain)
   - **Application startup file:** `server.js`
4. Click **Run NPM Install** inside the Node.js App panel, set your Environment Variables (`APP_URL`, `CRON_SECRET`), and click **Start App**.
5. In cPanel → **Cron Jobs**, add a 1-minute cron (`* * * * *`):
   ```bash
   curl -s "https://post.yourdomain.com/api/cron/publish?secret=YOUR_CRON_SECRET" > /dev/null 2>&1
   ```

#### Option B: BonzerIndia is PHP-only Shared Hosting (No Node.js App)
You can still use your BonzerIndia domain for free!
1. Deploy this GitHub repo to **Vercel (Free Hobby Plan)**.
2. Create a free database on **Turso** (`turso.tech`) and set `DATABASE_URL` + `DATABASE_AUTH_TOKEN` in Vercel.
3. In BonzerIndia DNS (Zone Editor), point a CNAME subdomain `post.yourdomain.com` → `cname.vercel-dns.com`.
4. Use free **cron-job.org** to hit `https://post.yourdomain.com/api/cron/publish?secret=YOUR_CRON_SECRET` every 1–5 minutes.

---

## 3. Connect Instagram, Facebook & YouTube (Free Official APIs)

### Meta (Instagram + Facebook)
1. Go to [developers.facebook.com](https://developers.facebook.com/) → Create App → **Business** type.
2. Add **Facebook Login for Business** and **Instagram Graph API** products.
3. Add Redirect URI: `https://post.yourdomain.com/api/oauth/meta/callback`
4. Paste **App ID** and **App Secret** in PostFlow Hub → **Settings**, then click **Connect Instagram & Facebook**.
   - *Note:* Your Instagram account must be a **Business or Creator** account linked to a Facebook Page.

### YouTube (Google Cloud)
1. Go to [console.cloud.google.com](https://console.cloud.google.com/) → Enable **YouTube Data API v3**.
2. Create **OAuth 2.0 Client ID** (Web Application).
3. Add Authorized Redirect URI: `https://post.yourdomain.com/api/oauth/youtube/callback`
4. Paste **Client ID** and **Client Secret** in PostFlow Hub → **Settings**, then click **Connect YouTube**.

---

## 4. Migrating All Other Projects from Blotato
In any of your projects, scripts, or n8n HTTP Request nodes:
- Replace `https://backend.blotato.com/v2` → `https://post.yourdomain.com/v2`
- Replace `blotato-api-key` value → your PostFlow Hub key from **API Keys & Docs**
- Replace `accountId` → your PostFlow Hub account ID from **Social Accounts** (or `GET /v2/users/me/accounts`)
