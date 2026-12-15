import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";
import { resolveUserProjectId } from "@/lib/projects";

export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const platform = req.nextUrl.searchParams.get("platform")?.toLowerCase() || null;
  if (platform === "youtube") {
    return NextResponse.json(
      {
        error:
          "YouTube accounts and actions are strictly limited to the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from external REST API and MCP access.",
      },
      { status: 403 }
    );
  }

  const projectRef = req.nextUrl.searchParams.get("project")?.trim() || null;
  const clauses: string[] = ["a.user_id = ?", "a.platform != 'youtube'"];
  const args: (string | number)[] = [auth.userId];

  if (platform) {
    clauses.push("a.platform = ?");
    args.push(platform);
  }

  if (projectRef) {
    const projectId = await resolveUserProjectId(auth.userId, projectRef);
    if (!projectId) {
      return NextResponse.json(
        { error: `Project '${projectRef}' not found.` },
        { status: 404 }
      );
    }
    clauses.push("a.project_id = ?");
    args.push(projectId);
  }

  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT a.id, a.platform, a.external_id, a.parent_account_id, a.username, a.fullname, a.avatar_url, a.created_at,
                 a.project_id, p.name AS project_name
          FROM social_accounts a
          LEFT JOIN social_projects p ON p.id = a.project_id
          WHERE ${clauses.join(" AND ")}
          ORDER BY a.created_at DESC`,
    args,
  });

  const items = res.rows.map((r) => {
    const plat = String(r.platform);
    return {
      id: String(r.id),
      platform: plat,
      externalId: String(r.external_id),
      parentAccountId: r.parent_account_id ? String(r.parent_account_id) : null,
      username: String(r.username),
      fullname: String(r.fullname),
      avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
      projectId: r.project_id ? String(r.project_id) : null,
      projectName: r.project_name ? String(r.project_name) : null,
      createdAt: String(r.created_at),
    };
  });

  return NextResponse.json({ items });
}
