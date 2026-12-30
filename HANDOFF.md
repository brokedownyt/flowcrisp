# FlowCrisp + Claude Status Handoff (Antigravity → Claude)

**Date:** 30 Dec 2026  
**Repos Updated & Live:**
- `brokedownyt/claude-status` (`main` @ `b83499f`) — live on `https://claude.bonzerindia.com` (Cloudflare Workers)
- `brokedownyt/flowcrisp` (`main` @ `2fd7704`) — live on `https://flowcrisp.com` (Hostinger Node.js via TUS + Builds API)

---

## 1. Completed & Live Work

### A. `brokedownyt/claude-status` (`claude.bonzerindia.com`)
- **Upload hua cards upgraded** ([`public/overview/home.js`](public/overview/home.js), [`public/overview/overview.css`](public/overview/overview.css)):
  - English time-ago (`Just now`, `2 hours ago`, `3 days ago`) placed next to the channel name.
  - Per-platform clickable view pills in exact owner-approved format: **`YT 1K [eye]` · `Insta 30 [eye]` · `FB 400 [eye]`** using a clean monochrome SVG eye icon (placed after the count).
- **Zero-credit live views** ([`src/worker.js`](src/worker.js), [`scripts/build_overview_stats.py`](scripts/build_overview_stats.py)):
  - `/api/live` fetches YouTube public RSS + `https://flowcrisp.com/v2/metrics/recent?limit=15` in parallel (3-min Cloudflare cache, 0 credits).
  - Owner added `FLOWCRISP_API_KEY` secret in Cloudflare Worker — **YouTube + Facebook live views are working right now**.

### B. `brokedownyt/flowcrisp` (`flowcrisp.com`)
- **Free Live Meta Graph API Views & Endpoints:**
  - [`src/lib/comments.ts`](src/lib/comments.ts):
    - Instagram: `/{media-id}/insights?metric=views` (with `period=lifetime` & `plays` fallbacks).
    - Facebook: `/{page-id}/video_reels` + `/{page-id}/videos` (+ `video_insights` fallback), fixing the old `/posts` `(#10) pages_read_user_content` error. All 6 FB pages return live views.
    - Added `listUserSocialMetrics`, `replyToComment` (IG/FB/YT), `listInstagramConversations`, `sendInstagramDirectMessage`.
  - [`src/app/v2/metrics/recent/route.ts`](src/app/v2/metrics/recent/route.ts): Read-only `/v2/metrics/recent` endpoint (0 post credits).
- **Dashboard Upgrades:**
  - **Social Dashboard v2** ([`src/components/SocialDashboardPanel.tsx`](src/components/SocialDashboardPanel.tsx)): Hero KPIs, 1-Click Action Center (inline Approve/Now/Retry), Top Performers viral strip with thumbnails, Cross-Platform Reach & 14-day activity charts, Projects Health Scorecard (desktop table + mobile cards + 7-day posting streaks), and Thumbnail Uploaded/Gap/Scheduled feed.
  - **Analytics & Explorer** ([`src/app/api/dashboard/analytics/route.ts`](src/app/api/dashboard/analytics/route.ts), [`src/components/DashboardClient.tsx`](src/components/DashboardClient.tsx)): Added live IG & FB Reels/Videos analytics + best-effort 28-day YouTube Analytics (`watchHours28d`, `avgViewDurationSec`, `estimatedRevenue28d`).
  - **Comments & Replies** ([`src/components/CommentsReader.tsx`](src/components/CommentsReader.tsx), [`src/app/api/dashboard/comments/route.ts`](src/app/api/dashboard/comments/route.ts)): Live view count badges + inline Reply box on every comment.
  - **Instagram DM Inbox** ([`src/components/IgMessagesPanel.tsx`](src/components/IgMessagesPanel.tsx), [`src/app/api/dashboard/ig-messages/route.ts`](src/app/api/dashboard/ig-messages/route.ts)): Full IG DM reader & reply tab.
  - **Social Accounts Redesign** ([`src/components/DashboardClient.tsx`](src/components/DashboardClient.tsx)): Real profile photos (`avatarUrl`) + corner `YT`/`IG`/`FB` badges, 1-click `Reconnect` button, collapsible `Projects` manager, platform filter + search, compact copy-ID chip.
  - **Navigation & Mobile Back Fix:** Clicking Social opens `social-dashboard` directly; `selectTab` now uses `history.pushState` + `popstate` listener so mobile Back navigates between dashboard tabs instead of exiting `/app`.
- **MCP-First Registry** ([`src/lib/mcp/registry.ts`](src/lib/mcp/registry.ts)): Registered `flowcrisp_recent_social_metrics`, `flowcrisp_social_dashboard_summary`, `flowcrisp_reply_to_comment`, `flowcrisp_list_ig_messages`, and `flowcrisp_send_ig_message`.
- **OAuth Scopes Updated:**
  - `meta/start` + `instagram/start` + callbacks: added `read_insights`, `pages_read_user_content`, `pages_manage_engagement`, `instagram_manage_insights`, `instagram_manage_messages`, plus `auth_type=rerequest` on Instagram Unified Login.
  - `youtube/start`: added `youtube.force-ssl` and `yt-analytics.readonly`.

---

## 2. Open Items for Claude (Pick Up Here)

1. **YouTube OAuth Verification Check (Owner's last question):**
   - Owner asked *"YouTube ka review reject ho gya hai kya?"* — check if they received a Google verification rejection email OR if they saw the *"Google hasn't verified this app"* screen because `youtube.force-ssl` and `yt-analytics.readonly` were added to `src/app/api/oauth/youtube/start/route.ts`.
   - If Google hasn't verified those 2 new scopes yet, revert `youtube/start/route.ts` to only the verified scopes (`youtube.upload`, `youtube.readonly`) and redeploy to Hostinger.
2. **BrokeDown 6 Instagram Accounts Live Views (Proven Root Cause):**
   - Verified live: `$FLOWCRISP_API_KEY` (`instagram flowcrisp`, Meta App Admin FB ID) gets `instagram_manage_insights` + `instagram_manage_messages` and returns **200 OK live IG views** (also triggered Meta's 1st successful test API call so the 24h Advanced Access timer is now running).
   - `$FLOWCRISP_BROKEDOWN_API_KEY` (6 IG accounts) uses a different Facebook ID not yet added under **Meta App Dashboard → App Roles → Roles** — so Meta drops Standard Access scopes (`instagram_manage_insights`, `instagram_manage_messages`).
   - Once owner adds the BrokeDown Facebook ID as Developer/Tester in Meta App Roles (or once Advanced Access is approved in ~24h) and clicks **Reconnect** in FlowCrisp Social Accounts, all 6 IG accounts will immediately stream live views.
3. **Cleanup (optional):**
   - Once IG views are confirmed on all 6 BrokeDown accounts, remove the temporary `configId` / `grantedScopes` / `insightsError` diagnostic fields from `src/lib/comments.ts` if desired.
4. **Hostinger Deploy Note:**
   - `flowcrisp.com` deploys via Hostinger API (`username: u574008382`, `domain: flowcrisp.com`) using 2-step TUS upload (`POST /api/hosting/v1/files/upload-urls` → TUS `POST`/`PATCH` `app.zip?override=true`) + `POST /api/hosting/v1/accounts/u574008382/websites/flowcrisp.com/nodejs/builds` (do not use Python `urllib` default UA on `developers.hostinger.com` — use `curl` to avoid Cloudflare WAF 403).
