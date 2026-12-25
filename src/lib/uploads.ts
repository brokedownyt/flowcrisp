import fs from "fs";
import path from "path";
import { ensureDb } from "./db";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB (Admin / Agency / Pro)
export const FREE_BETA_MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB per file for Free Beta users
export const FREE_BETA_MAX_STORAGE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB active storage for Free Beta users
export const PRO_MAX_STORAGE_BYTES = 50 * 1024 * 1024 * 1024; // 50 GB for Admin / Paid
export const MAX_CHUNK_BYTES = 20 * 1024 * 1024; // 20 MB per chunk request

export async function getUserUploadLimits(userId: string): Promise<{
  maxFileBytes: number;
  maxActiveStorageBytes: number;
  currentStorageBytes: number;
  isFreeTier: boolean;
}> {
  const db = await ensureDb();
  const [userRes, storageRes] = await Promise.all([
    db.execute({
      sql: "SELECT role, plan FROM users WHERE id = ? LIMIT 1",
      args: [userId],
    }),
    db.execute({
      sql: "SELECT COALESCE(SUM(size_bytes), 0) AS total FROM media_assets WHERE user_id = ?",
      args: [userId],
    }),
  ]);
  const role = String(userRes.rows[0]?.role || "user");
  const plan = String(userRes.rows[0]?.plan || "free");
  const isFreeTier = role !== "admin" && plan === "free";

  return {
    maxFileBytes: isFreeTier ? FREE_BETA_MAX_UPLOAD_BYTES : MAX_UPLOAD_BYTES,
    maxActiveStorageBytes: isFreeTier
      ? FREE_BETA_MAX_STORAGE_BYTES
      : PRO_MAX_STORAGE_BYTES,
    currentStorageBytes: Number(storageRes.rows[0]?.total || 0),
    isFreeTier,
  };
}

export const ALLOWED_MEDIA_EXTS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".mp4",
  ".mov",
  ".m4v",
  ".webm",
  ".pdf",
]);

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
};

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/quicktime": ".mov",
  "video/x-m4v": ".m4v",
  "video/webm": ".webm",
  "application/pdf": ".pdf",
};

export function mimeFromExt(ext: string): string {
  return EXT_TO_MIME[ext.toLowerCase()] || "application/octet-stream";
}

export function extFromMime(mime: string): string {
  return MIME_TO_EXT[mime.toLowerCase().split(";")[0].trim()] || "";
}

/**
 * Resolves a persistent uploads directory that survives Hostinger/CI rebuilds.
 * Priority:
 *   1. Explicit UPLOADS_DIR env var
 *   2. Sibling `uploads/` folder next to persistent SQLite file in DATABASE_URL (file:/.../data/flowcrisp.db -> /.../data/uploads)
 *   3. Local fallback `<cwd>/data/uploads`
 */
export function getUploadsDir(): string {
  if (process.env.UPLOADS_DIR && process.env.UPLOADS_DIR.trim()) {
    const dir = path.resolve(process.env.UPLOADS_DIR.trim());
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  const dbUrl = (process.env.DATABASE_URL || "").trim();
  if (dbUrl.startsWith("file:")) {
    const dbFilePath = dbUrl.slice("file:".length);
    if (dbFilePath && dbFilePath !== ":memory:") {
      const baseDir = path.dirname(path.resolve(dbFilePath));
      const persistentDir = path.join(baseDir, "uploads");
      if (!fs.existsSync(persistentDir)) {
        fs.mkdirSync(persistentDir, { recursive: true });
      }
      return persistentDir;
    }
  }

  const fallbackDir = path.join(process.cwd(), "data", "uploads");
  if (!fs.existsSync(fallbackDir)) {
    fs.mkdirSync(fallbackDir, { recursive: true });
  }
  return fallbackDir;
}

export function getPublicUploadUrl(appUrl: string, safeFilename: string): string {
  const cleanBase = appUrl.replace(/\/+$/, "");
  return `${cleanBase}/api/media/file/${encodeURIComponent(safeFilename)}`;
}

/**
 * Resolves a FlowCrisp-hosted media URL (/api/media/file/<name> or legacy /uploads/<name>)
 * directly to its on-disk file path so publishers can stream multi-GB files without HTTP loopback or RAM buffering.
 */
export function resolveLocalUploadPath(
  mediaUrl: string
): { filePath: string; contentType: string; sizeBytes: number } | null {
  try {
    const parsed = new URL(mediaUrl);
    if (parsed.pathname.startsWith("/api/media/file/")) {
      const rawName = decodeURIComponent(
        parsed.pathname.slice("/api/media/file/".length)
      );
      const safeName = path.basename(rawName);
      const localPath = path.join(getUploadsDir(), safeName);
      if (fs.existsSync(localPath)) {
        const stat = fs.statSync(localPath);
        if (stat.isFile()) {
          return {
            filePath: localPath,
            contentType: mimeFromExt(path.extname(safeName)),
            sizeBytes: stat.size,
          };
        }
      }
    }
    if (parsed.pathname.startsWith("/uploads/")) {
      const safeName = path.basename(decodeURIComponent(parsed.pathname));
      const localPath = path.join(process.cwd(), "public", "uploads", safeName);
      if (fs.existsSync(localPath)) {
        const stat = fs.statSync(localPath);
        if (stat.isFile()) {
          return {
            filePath: localPath,
            contentType: mimeFromExt(path.extname(safeName)),
            sizeBytes: stat.size,
          };
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function isBlockedInternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (!["http:", "https:"].includes(parsed.protocol)) return true;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}
