import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";
import { getAllSettings } from "@/lib/settings";

function extFromMime(mime: string): string {
  const map: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/webm": ".webm",
  };
  return map[mime.toLowerCase()] || ".bin";
}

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

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    let buffer: Buffer;
    let mimeType = "application/octet-stream";
    let ext = ".bin";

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
      const remoteRes = await fetch(inputUrl);
      if (!remoteRes.ok) {
        return NextResponse.json(
          { error: `Failed to fetch remote media URL (${remoteRes.status})` },
          { status: 400 }
        );
      }
      mimeType =
        remoteRes.headers.get("content-type")?.split(";")[0] ||
        "application/octet-stream";
      const parsedPath = new URL(inputUrl).pathname;
      const urlExt = path.extname(parsedPath);
      ext = urlExt || extFromMime(mimeType);
      buffer = Buffer.from(await remoteRes.arrayBuffer());
    }

    const id = crypto.randomUUID();
    const safeFile = `${id}${ext}`;
    const fullPath = path.join(uploadsDir, safeFile);
    fs.writeFileSync(fullPath, buffer);

    const settings = await getAllSettings();
    const publicUrl = `${settings.appUrl}/uploads/${safeFile}`;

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
