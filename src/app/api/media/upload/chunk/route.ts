import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { requireUserOrApiKey } from "@/lib/auth";
import {
  ALLOWED_MEDIA_EXTS,
  MAX_CHUNK_BYTES,
  MAX_UPLOAD_BYTES,
  getPublicUploadUrl,
  getUploadsDir,
  getUserUploadLimits,
  mimeFromExt,
} from "@/lib/uploads";

export const dynamic = "force-dynamic";

function getChunksDir(): string {
  const dir = path.join(getUploadsDir(), ".chunks");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

/**
 * POST /api/media/upload/chunk
 * Streams large media files (up to 5 GB for Admin/Pro, 500 MB for Free Beta) in small chunks
 * directly to disk without exceeding proxy body-size limits or Node.js RAM.
 */
export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const uploadId = (req.headers.get("x-upload-id") || "").trim();
    const rawFilename = decodeURIComponent(req.headers.get("x-filename") || "upload.mp4");
    const contentTypeHeader = (req.headers.get("x-content-type") || "").trim();
    const chunkIndex = Number(req.headers.get("x-chunk-index"));
    const totalChunks = Number(req.headers.get("x-total-chunks"));
    const totalSize = Number(req.headers.get("x-total-size"));
    const chunkOffset = Number(req.headers.get("x-chunk-offset"));

    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(uploadId)) {
      return NextResponse.json({ error: "Invalid x-upload-id header" }, { status: 400 });
    }
    if (
      !Number.isInteger(chunkIndex) ||
      !Number.isInteger(totalChunks) ||
      totalChunks < 1 ||
      chunkIndex < 0 ||
      chunkIndex >= totalChunks
    ) {
      return NextResponse.json({ error: "Invalid chunk index or total chunks" }, { status: 400 });
    }
    if (!Number.isFinite(totalSize) || totalSize <= 0 || totalSize > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File size must be between 1 byte and 5 GB." },
        { status: 413 }
      );
    }
    if (chunkIndex === 0) {
      const limits = await getUserUploadLimits(auth.userId);
      if (totalSize > limits.maxFileBytes) {
        const mb = Math.round(limits.maxFileBytes / (1024 * 1024));
        return NextResponse.json(
          {
            error: `File exceeds your tier limit (${mb} MB max per file during Public Beta). Compress the video or upgrade for 5 GB uploads.`,
          },
          { status: 413 }
        );
      }
      if (limits.currentStorageBytes + totalSize > limits.maxActiveStorageBytes) {
        const gb = (limits.maxActiveStorageBytes / (1024 * 1024 * 1024)).toFixed(1);
        return NextResponse.json(
          {
            error: `Active storage limit reached (${gb} GB max during Public Beta). Published videos auto-clear after 24h to free up space.`,
          },
          { status: 413 }
        );
      }
    }
    if (!Number.isFinite(chunkOffset) || chunkOffset < 0 || chunkOffset >= MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Invalid chunk offset" }, { status: 400 });
    }

    const rawExt = path.extname(rawFilename).toLowerCase().replace(/[^a-z0-9.]/g, "");
    if (!rawExt || !ALLOWED_MEDIA_EXTS.has(rawExt)) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Allowed formats: JPG, PNG, WEBP, GIF, MP4, MOV, M4V, WEBM, PDF.",
        },
        { status: 415 }
      );
    }

    const chunkBuf = Buffer.from(await req.arrayBuffer());
    if (chunkBuf.byteLength <= 0 || chunkBuf.byteLength > MAX_CHUNK_BYTES) {
      return NextResponse.json(
        { error: "Chunk size must be between 1 byte and 20 MB." },
        { status: 413 }
      );
    }
    if (chunkOffset + chunkBuf.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Upload exceeds maximum allowed size of 5 GB." },
        { status: 413 }
      );
    }

    const safeUserPrefix = auth.userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || "user";
    const partPath = path.join(getChunksDir(), `${safeUserPrefix}_${uploadId}.part`);

    if (chunkIndex === 0) {
      // Create or truncate on first chunk
      fs.writeFileSync(partPath, chunkBuf);
    } else {
      if (!fs.existsSync(partPath)) {
        return NextResponse.json(
          { error: "Upload session not found. Please restart upload from chunk 0." },
          { status: 409 }
        );
      }
      const fd = fs.openSync(partPath, "r+");
      try {
        fs.writeSync(fd, chunkBuf, 0, chunkBuf.byteLength, chunkOffset);
      } finally {
        fs.closeSync(fd);
      }
    }

    const isFinalChunk = chunkIndex === totalChunks - 1;
    if (!isFinalChunk) {
      return NextResponse.json({
        done: false,
        uploadId,
        chunkIndex,
        receivedBytes: chunkOffset + chunkBuf.byteLength,
      });
    }

    // Finalize: move .part into persistent uploads folder
    const stat = fs.statSync(partPath);
    if (stat.size <= 0 || stat.size > MAX_UPLOAD_BYTES) {
      try {
        fs.unlinkSync(partPath);
      } catch {
        // ignore
      }
      return NextResponse.json(
        { error: "Finalized file size invalid or exceeds 5 GB." },
        { status: 413 }
      );
    }

    const fileId = crypto.randomUUID();
    const safeFile = `${fileId}${rawExt}`;
    const finalPath = path.join(getUploadsDir(), safeFile);
    fs.renameSync(partPath, finalPath);

    const settings = await getAllSettings();
    const publicUrl = getPublicUploadUrl(settings.appUrl, safeFile);
    const mimeType = contentTypeHeader || mimeFromExt(rawExt);

    const db = await ensureDb();
    await db.execute({
      sql: `INSERT INTO media_assets (id, filename, mime_type, size_bytes, storage_path, public_url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        fileId,
        rawFilename,
        mimeType,
        stat.size,
        finalPath,
        publicUrl,
        new Date().toISOString(),
      ],
    });

    return NextResponse.json({
      done: true,
      id: fileId,
      url: publicUrl,
      filename: rawFilename,
      sizeBytes: stat.size,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Chunk upload failed" },
      { status: 500 }
    );
  }
}
