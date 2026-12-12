import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { requireUserOrApiKey } from "@/lib/auth";

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB
const ALLOWED_MEDIA_EXTS = new Set([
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

// PUT /api/media/upload/:fileId (authenticated presigned-style binary upload)
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const { fileId } = await context.params;
    const safeName = path.basename(fileId).replace(/[^a-zA-Z0-9._-]/g, "");
    const ext = path.extname(safeName).toLowerCase();
    if (!safeName || !ext || !ALLOWED_MEDIA_EXTS.has(ext)) {
      return NextResponse.json(
        {
          error:
            "Invalid fileId or unsupported file extension. Allowed: JPG, PNG, WEBP, GIF, MP4, MOV, M4V, WEBM, PDF.",
        },
        { status: 415 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const fullPath = path.join(uploadsDir, safeName);
    if (fs.existsSync(fullPath)) {
      return NextResponse.json(
        { error: "File already exists. Request a fresh upload URL." },
        { status: 409 }
      );
    }

    const arrayBuf = await req.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    if (buffer.byteLength <= 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 100 MB." },
        { status: 413 }
      );
    }
    fs.writeFileSync(fullPath, buffer);

    const settings = await getAllSettings();
    const publicUrl = `${settings.appUrl}/uploads/${safeName}`;
    const mimeType =
      req.headers.get("content-type") || "application/octet-stream";

    const db = await ensureDb();
    await db.execute({
      sql: `INSERT INTO media_assets (id, filename, mime_type, size_bytes, storage_path, public_url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        crypto.randomUUID(),
        safeName,
        mimeType,
        buffer.byteLength,
        fullPath,
        publicUrl,
        new Date().toISOString(),
      ],
    });

    return NextResponse.json({ ok: true, publicUrl, sizeBytes: buffer.byteLength });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
