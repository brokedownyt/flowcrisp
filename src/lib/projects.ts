import { ensureDb } from "@/lib/db";

import { PROJECT_COLORS, type SocialProjectItem } from "@/lib/projects.shared";

export { PROJECT_COLORS };
export type { SocialProjectItem };

export function slugifyProjectName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "project";
}

export function sanitizeProjectColor(color?: string | null): string {
  const clean = (color || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean;
  return PROJECT_COLORS[0];
}

export async function generateUniqueProjectSlug(
  userId: string,
  name: string,
  excludeProjectId?: string
): Promise<string> {
  const db = await ensureDb();
  const base = slugifyProjectName(name);
  let candidate = base;
  for (let i = 0; i < 20; i++) {
    const res = excludeProjectId
      ? await db.execute({
          sql: "SELECT id FROM social_projects WHERE user_id = ? AND slug = ? AND id != ? LIMIT 1",
          args: [userId, candidate, excludeProjectId],
        })
      : await db.execute({
          sql: "SELECT id FROM social_projects WHERE user_id = ? AND slug = ? LIMIT 1",
          args: [userId, candidate],
        });
    if (res.rows.length === 0) return candidate;
    candidate = `${base}-${i + 2}`;
  }
  return `${base}-${Date.now().toString(36).slice(-4)}`;
}

/**
 * Resolves a project identifier (either exact project id OR slug) for a user.
 */
export async function resolveUserProjectId(
  userId: string,
  projectRef: string | null | undefined
): Promise<string | null> {
  const clean = (projectRef || "").trim();
  if (!clean) return null;
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT id FROM social_projects WHERE user_id = ? AND (id = ? OR LOWER(slug) = LOWER(?)) LIMIT 1",
    args: [userId, clean, clean],
  });
  return res.rows.length > 0 ? String(res.rows[0].id) : null;
}

export const OAUTH_PROJECT_COOKIE = "fc_oauth_project_id";

/**
 * After an OAuth callback: auto-assign freshly connected accounts (still unassigned)
 * to the project the user had selected in the dashboard (cookie).
 */
export async function assignOAuthAccountsToProject(
  req: { cookies: { get(name: string): { value: string } | undefined } },
  sinceIso: string
): Promise<void> {
  const ref = req.cookies.get(OAUTH_PROJECT_COOKIE)?.value;
  if (!ref) return;
  const { getCurrentUser } = await import("@/lib/session");
  const user = await getCurrentUser();
  if (!user) return;
  const projectId = await resolveUserProjectId(user.id, ref);
  if (!projectId) return;
  const db = await ensureDb();
  await db.execute({
    sql: "UPDATE social_accounts SET project_id = ? WHERE user_id = ? AND project_id IS NULL AND updated_at >= ?",
    args: [projectId, user.id, sinceIso],
  });
}
