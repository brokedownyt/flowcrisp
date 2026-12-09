<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## FlowCrisp Standing Engineering Rules (MUST FOLLOW)

1. **MCP-First Multi-App Architecture (Mandatory for EVERY App):**
   - Every FlowCrisp app (FlowCrisp Social, AI Carousel & Visual Studio, and ALL future apps) MUST be 100% controllable via the unified MCP server at `/api/mcp`.
   - Whenever you build a new app or major feature, register its MCP tools in `src/lib/mcp/registry.ts` (`MCP_TOOL_REGISTRY`) with `app: "<app_id>"` so `/api/mcp`, `flowcrisp_list_apps`, and `/llms.txt` automatically expose them to Claude, ChatGPT, Cursor, Antigravity, and n8n.
   - Keep `initialize`, `ping`, and `tools/list` 100% public (zero auth required to install/discover); enforce API key auth (`requireApiKey`) on `tools/call`.
2. **100% Independent Global Brand:** Never reference any legacy or unrelated brand/country in UI, copy, metadata, or API responses.

