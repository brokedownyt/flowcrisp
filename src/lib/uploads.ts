import fs from "fs";
import path from "path";

export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB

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
