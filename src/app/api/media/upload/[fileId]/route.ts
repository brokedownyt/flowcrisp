import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";

// PUT /api/media/upload/:fileId (presigned-style binary upload)
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const safeName = path.basename(fileId).replace(/[^a-zA-Z0-9._-]/g, "");
    if (!safeName) {
      return NextResponse.json({ error: "Invalid fileId" }, { status: 400 });
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const arrayBuf = await req.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const fullPath = path.join(uploadsDir, safeName);
    fs.writeFileSync(fullPath, buffer);

    const settings = await getAllSettings();
    const publicUrl = `${settings.appUrl}/uploads/${safeName}`;
    const mimeType =
      req.headers.get("content-type") || "application/octet-stream";

    const db = await ensureDb();
    await db.execute({
      sql: `INSERT OR REPLACE INTO media_assets (id, filename, mime_type, size_bytes, storage_path, public_url, created_at)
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
