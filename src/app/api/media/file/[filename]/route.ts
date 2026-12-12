import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { ALLOWED_MEDIA_EXTS, getUploadsDir, mimeFromExt } from "@/lib/uploads";

function resolveSafeFile(rawFilename: string): {
  fullPath: string;
  mimeType: string;
  size: number;
} | null {
  const safeName = path.basename(rawFilename).replace(/[^a-zA-Z0-9._-]/g, "");
  const ext = path.extname(safeName).toLowerCase();
  if (!safeName || !ext || !ALLOWED_MEDIA_EXTS.has(ext)) {
    return null;
  }

  const persistentPath = path.join(getUploadsDir(), safeName);
  if (fs.existsSync(persistentPath)) {
    const stat = fs.statSync(persistentPath);
    if (stat.isFile()) {
      return { fullPath: persistentPath, mimeType: mimeFromExt(ext), size: stat.size };
    }
  }

  // Fallback for any legacy file still in public/uploads
  const legacyPath = path.join(process.cwd(), "public", "uploads", safeName);
  if (fs.existsSync(legacyPath)) {
    const stat = fs.statSync(legacyPath);
    if (stat.isFile()) {
      return { fullPath: legacyPath, mimeType: mimeFromExt(ext), size: stat.size };
    }
  }

  return null;
}

export async function HEAD(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const resolved = resolveSafeFile(filename);
  if (!resolved) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": resolved.mimeType,
      "Content-Length": String(resolved.size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=604800, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const resolved = resolveSafeFile(filename);
  if (!resolved) {
    return NextResponse.json({ error: "Media file not found" }, { status: 404 });
  }

  const rangeHeader = req.headers.get("range");
  if (rangeHeader) {
    const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2]
        ? Math.min(parseInt(match[2], 10), resolved.size - 1)
        : resolved.size - 1;

      if (
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        start < 0 ||
        start > end ||
        start >= resolved.size
      ) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${resolved.size}` },
        });
      }

      const chunkSize = end - start + 1;
      const nodeStream = fs.createReadStream(resolved.fullPath, { start, end });
      const webStream = Readable.toWeb(nodeStream) as ReadableStream;

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          "Content-Type": resolved.mimeType,
          "Content-Range": `bytes ${start}-${end}/${resolved.size}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunkSize),
          "Cache-Control": "public, max-age=604800, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  const nodeStream = fs.createReadStream(resolved.fullPath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream;

  return new NextResponse(webStream, {
    status: 200,
    headers: {
      "Content-Type": resolved.mimeType,
      "Content-Length": String(resolved.size),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=604800, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
