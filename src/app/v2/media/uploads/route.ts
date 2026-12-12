import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import path from "path";
import { requireApiKey } from "@/lib/auth";
import { getAllSettings } from "@/lib/settings";
import { ALLOWED_MEDIA_EXTS, getPublicUploadUrl } from "@/lib/uploads";

// Presigned upload flow:
// Step 1: POST /v2/media/uploads { "filename": "reel.mp4" } -> { presignedUrl, publicUrl }
// Step 2: PUT <presignedUrl> with binary body
export async function POST(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => ({}))) as { filename?: string };
  const rawName = body.filename || "upload.mp4";
  const ext = path.extname(rawName).toLowerCase().replace(/[^a-z0-9.]/g, "");
  if (!ext || !ALLOWED_MEDIA_EXTS.has(ext)) {
    return NextResponse.json(
      {
        error:
          "Unsupported file extension. Allowed: JPG, PNG, WEBP, GIF, MP4, MOV, M4V, WEBM, PDF.",
      },
      { status: 415 }
    );
  }
  const fileId = `${crypto.randomUUID()}${ext}`;

  const settings = await getAllSettings();
  const presignedUrl = `${settings.appUrl}/api/media/upload/${fileId}`;
  const publicUrl = getPublicUploadUrl(settings.appUrl, fileId);

  return NextResponse.json({
    presignedUrl,
    publicUrl,
    fileId,
  });
}
