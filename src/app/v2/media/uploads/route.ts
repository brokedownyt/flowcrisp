import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import path from "path";
import { requireApiKey } from "@/lib/auth";
import { getAllSettings } from "@/lib/settings";

// Blotato-compatible presigned upload flow:
// Step 1: POST /v2/media/uploads { "filename": "reel.mp4" } -> { presignedUrl, publicUrl }
// Step 2: PUT <presignedUrl> with binary body
export async function POST(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => ({}))) as { filename?: string };
  const rawName = body.filename || "upload.bin";
  const ext = path.extname(rawName).replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
  const fileId = `${crypto.randomUUID()}${ext}`;

  const settings = await getAllSettings();
  const presignedUrl = `${settings.appUrl}/api/media/upload/${fileId}`;
  const publicUrl = `${settings.appUrl}/uploads/${fileId}`;

  return NextResponse.json({
    presignedUrl,
    publicUrl,
    fileId,
  });
}
