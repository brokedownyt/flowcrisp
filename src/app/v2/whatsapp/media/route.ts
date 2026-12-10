import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { requireUserOrApiKey } from "@/lib/auth";
import { userHasAppEntitlement } from "@/lib/session";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { getUserWaAccount, WA_GRAPH_BASE } from "@/lib/whatsapp";

const MAX_BYTES = 16 * 1024 * 1024; // 16 MB Meta Cloud API limit

function inferMediaType(mimeType: string, filename: string): "image" | "document" | "video" {
  const m = mimeType.toLowerCase();
  const ext = path.extname(filename).toLowerCase();
  if (m.startsWith("image/") || [".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
    return "image";
  }
  if (m.startsWith("video/") || [".mp4", ".3gp"].includes(ext)) {
    return "video";
  }
  return "document";
}

// POST /v2/whatsapp/media — Upload Image, PDF, or Video for WhatsApp Team Chat & Meta Cloud API
export async function POST(req: NextRequest) {
  const auth = await requireUserOrApiKey(req);
  if (!auth.ok) return auth.response;

  if (!(await userHasAppEntitlement(auth.userId, "whatsapp"))) {
    return NextResponse.json(
      {
        error:
          "WhatsApp Media Upload requires WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access.",
        upgradeUrl: "/app?tab=billing&apps=whatsapp",
      },
      { status: 403 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const accountId = String(formData.get("accountId") || "").trim();
    const uploadToMeta = String(formData.get("uploadToMeta") || "false") === "true";

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 16 MB WhatsApp Cloud API limit." },
        { status: 400 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const ext = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
    const id = crypto.randomUUID();
    const safeFile = `wa_${id}${ext}`;
    const fullPath = path.join(uploadsDir, safeFile);

    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(fullPath, buffer);

    const settings = await getAllSettings();
    const publicUrl = `${settings.appUrl}/uploads/${safeFile}`;
    const mimeType = file.type || "application/octet-stream";
    const mediaType = inferMediaType(mimeType, file.name);

    const db = await ensureDb();
    await db.execute({
      sql: `INSERT INTO media_assets (id, user_id, filename, mime_type, size_bytes, storage_path, public_url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        auth.userId,
        file.name,
        mimeType,
        buffer.byteLength,
        fullPath,
        publicUrl,
        new Date().toISOString(),
      ],
    });

    let metaMediaId: string | null = null;
    if (uploadToMeta && accountId) {
      const account = await getUserWaAccount(auth.userId, accountId);
      if (account && account.access_token && account.phone_number_id) {
        const metaForm = new FormData();
        metaForm.append("messaging_product", "whatsapp");
        metaForm.append("type", mimeType);
        metaForm.append(
          "file",
          new Blob([buffer], { type: mimeType }),
          file.name
        );
        const metaRes = await fetch(
          `${WA_GRAPH_BASE}/${account.phone_number_id}/media`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${account.access_token}`,
            },
            body: metaForm,
          }
        );
        const metaData = (await metaRes.json()) as { id?: string };
        if (metaRes.ok && metaData.id) {
          metaMediaId = metaData.id;
        }
      }
    }

    return NextResponse.json({
      ok: true,
      id,
      publicUrl,
      filename: file.name,
      mimeType,
      mediaType,
      sizeBytes: buffer.byteLength,
      metaMediaId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Media upload failed" },
      { status: 500 }
    );
  }
}
