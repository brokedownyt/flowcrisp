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

// POST /api/media/upload (authenticated multipart form upload from Dashboard UI / API)
export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 100 MB." },
        { status: 413 }
      );
    }

    const rawExt = path.extname(file.name).toLowerCase().replace(/[^a-z0-9.]/g, "");
    if (!rawExt || !ALLOWED_MEDIA_EXTS.has(rawExt)) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Allowed formats: JPG, PNG, WEBP, GIF, MP4, MOV, M4V, WEBM, PDF.",
        },
        { status: 415 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const id = crypto.randomUUID();
    const safeFile = `${id}${rawExt}`;
    const fullPath = path.join(uploadsDir, safeFile);

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds maximum allowed size of 100 MB." },
        { status: 413 }
      );
    }
    fs.writeFileSync(fullPath, buffer);

    const settings = await getAllSettings();
    const publicUrl = `${settings.appUrl}/uploads/${safeFile}`;

    const db = await ensureDb();
    await db.execute({
      sql: `INSERT INTO media_assets (id, filename, mime_type, size_bytes, storage_path, public_url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        file.name,
        file.type || "application/octet-stream",
        buffer.byteLength,
        fullPath,
        publicUrl,
        new Date().toISOString(),
      ],
    });

    return NextResponse.json({ id, url: publicUrl, filename: file.name });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
