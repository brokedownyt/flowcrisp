import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";
import { getAllSettings } from "@/lib/settings";
import {
  ALLOWED_MEDIA_EXTS,
  extFromMime,
  getPublicUploadUrl,
  getUploadsDir,
  getUserUploadLimits,
  isBlockedInternalUrl,
} from "@/lib/uploads";

export async function POST(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as { url?: string; filename?: string };
    const inputUrl = body.url?.trim();
    if (!inputUrl) {
      return NextResponse.json(
        { error: "Missing 'url' field (provide a public URL or base64 data URI)" },
        { status: 400 }
      );
    }

    const limits = await getUserUploadLimits(auth.userId);
    const maxFileLabel = limits.isFreeTier ? "500 MB (Free Beta)" : "5 GB";
    const maxStorageLabel = limits.isFreeTier ? "2 GB (Free Beta)" : "50 GB";

    const uploadsDir = getUploadsDir();
    let buffer: Buffer;
    let mimeType = "application/octet-stream";
    let ext = "";

    if (inputUrl.startsWith("data:")) {
      const match = inputUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json(
          { error: "Invalid base64 data URI format" },
          { status: 400 }
        );
      }
      mimeType = match[1];
      ext = extFromMime(mimeType);
      buffer = Buffer.from(match[2], "base64");
    } else {
      if (isBlockedInternalUrl(inputUrl)) {
        return NextResponse.json(
          { error: "Invalid or blocked media URL." },
          { status: 400 }
        );
      }
      const remoteRes = await fetch(inputUrl);
      if (!remoteRes.ok) {
        return NextResponse.json(
          { error: `Failed to fetch remote media URL (${remoteRes.status})` },
          { status: 400 }
        );
      }
      const contentLength = Number(remoteRes.headers.get("content-length") || 0);
      if (contentLength > 0 && contentLength > limits.maxFileBytes) {
        return NextResponse.json(
          { error: `Remote file exceeds the ${maxFileLabel} per-file upload limit.` },
          { status: 413 }
        );
      }
      if (
        contentLength > 0 &&
        limits.currentStorageBytes + contentLength > limits.maxActiveStorageBytes
      ) {
        return NextResponse.json(
          {
            error: `Active media storage limit reached (${maxStorageLabel}). Published media is auto-cleaned after 24h, or delete unused files first.`,
          },
          { status: 413 }
        );
      }
      mimeType =
        remoteRes.headers.get("content-type")?.split(";")[0] ||
        "application/octet-stream";
      const parsedPath = new URL(inputUrl).pathname;
      const urlExt = path.extname(parsedPath).toLowerCase();
      ext = ALLOWED_MEDIA_EXTS.has(urlExt) ? urlExt : extFromMime(mimeType);
      buffer = Buffer.from(await remoteRes.arrayBuffer());
    }

    if (!ext || !ALLOWED_MEDIA_EXTS.has(ext)) {
      return NextResponse.json(
        {
          error:
            "Unsupported media type. Allowed formats: JPG, PNG, WEBP, GIF, MP4, MOV, M4V, WEBM, PDF.",
        },
        { status: 415 }
      );
    }

    if (buffer.byteLength <= 0 || buffer.byteLength > limits.maxFileBytes) {
      return NextResponse.json(
        { error: `Media file size must be between 1 byte and ${maxFileLabel}.` },
        { status: 413 }
      );
    }

    if (limits.currentStorageBytes + buffer.byteLength > limits.maxActiveStorageBytes) {
      return NextResponse.json(
        {
          error: `Active media storage limit reached (${maxStorageLabel}). Published media is auto-cleaned after 24h, or delete unused files first.`,
        },
        { status: 413 }
      );
    }

    const id = crypto.randomUUID();
    const safeFile = `${id}${ext}`;
    const fullPath = path.join(uploadsDir, safeFile);
    fs.writeFileSync(fullPath, buffer);

    const settings = await getAllSettings();
    const publicUrl = getPublicUploadUrl(settings.appUrl, safeFile);

    const db = await ensureDb();
    await db.execute({
      sql: `INSERT INTO media_assets (id, user_id, filename, mime_type, size_bytes, storage_path, public_url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        auth.userId,
        body.filename || safeFile,
        mimeType,
        buffer.byteLength,
        fullPath,
        publicUrl,
        new Date().toISOString(),
      ],
    });

    return NextResponse.json({ id, url: publicUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Media upload failed" },
      { status: 500 }
    );
  }
}
