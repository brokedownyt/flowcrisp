import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";

// POST /api/media/upload (multipart form upload from the Dashboard UI)
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const ext = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
    const id = crypto.randomUUID();
    const safeFile = `${id}${ext}`;
    const fullPath = path.join(uploadsDir, safeFile);

    const buffer = Buffer.from(await file.arrayBuffer());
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
