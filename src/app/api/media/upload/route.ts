import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { requireUserOrApiKey } from "@/lib/auth";
import {
  ALLOWED_MEDIA_EXTS,
  MAX_UPLOAD_BYTES,
  getPublicUploadUrl,
  getUploadsDir,
  getUserUploadLimits,
} from "@/lib/uploads";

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
        { error: "File size must be between 1 byte and 5 GB." },
        { status: 413 }
      );
    }

    const limits = await getUserUploadLimits(auth.userId);
    if (file.size > limits.maxFileBytes) {
      const mb = Math.round(limits.maxFileBytes / (1024 * 1024));
      return NextResponse.json(
        {
          error: `File exceeds your tier limit (${mb} MB max per file during Public Beta).`,
        },
        { status: 413 }
      );
    }
    if (limits.currentStorageBytes + file.size > limits.maxActiveStorageBytes) {
      const gb = (limits.maxActiveStorageBytes / (1024 * 1024 * 1024)).toFixed(1);
      return NextResponse.json(
        {
          error: `Active storage limit reached (${gb} GB max during Public Beta). Published videos auto-clear after 24h.`,
        },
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

    const uploadsDir = getUploadsDir();
    const id = crypto.randomUUID();
    const safeFile = `${id}${rawExt}`;
    const fullPath = path.join(uploadsDir, safeFile);

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.byteLength > limits.maxFileBytes) {
      return NextResponse.json(
        { error: "File exceeds maximum allowed size for your tier." },
        { status: 413 }
      );
    }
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
