import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import {
  DEFAULT_BRAND_KIT,
  type CarouselAspect,
  type CarouselBrandKit,
  type CarouselProject,
  type CarouselSlide,
  type CarouselThemeId,
} from "@/lib/carousel";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT id, title, topic, theme_id, aspect_ratio, brand_kit, slides_json, caption, created_at, updated_at
          FROM carousel_projects
          WHERE user_id = ?
          ORDER BY updated_at DESC
          LIMIT 50`,
    args: [user.id],
  });

  const projects: CarouselProject[] = res.rows.map((r) => {
    let brandKit: CarouselBrandKit = DEFAULT_BRAND_KIT;
    let slides: CarouselSlide[] = [];
    try {
      brandKit = { ...DEFAULT_BRAND_KIT, ...JSON.parse(String(r.brand_kit || "{}")) };
    } catch {
      brandKit = DEFAULT_BRAND_KIT;
    }
    try {
      slides = JSON.parse(String(r.slides_json || "[]"));
    } catch {
      slides = [];
    }
    return {
      id: String(r.id),
      title: String(r.title),
      topic: String(r.topic || ""),
      themeId: String(r.theme_id || "midnight_indigo") as CarouselThemeId,
      aspectRatio: String(r.aspect_ratio || "4:5") as CarouselAspect,
      brandKit,
      slides,
      caption: String(r.caption || ""),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });

  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<CarouselProject>;
    const title = (body.title || "Untitled Carousel").trim().slice(0, 140);
    const topic = (body.topic || title).trim().slice(0, 300);
    const themeId = (body.themeId || "midnight_indigo").trim();
    const aspectRatio = (body.aspectRatio || "4:5").trim();
    const brandKit = body.brandKit || DEFAULT_BRAND_KIT;
    const slides = Array.isArray(body.slides) ? body.slides.slice(0, 15) : [];
    const caption = (body.caption || "").slice(0, 2200);

    if (slides.length === 0) {
      return NextResponse.json(
        { error: "Carousel must have at least 1 slide." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const now = new Date().toISOString();

    if (body.id && body.id.trim()) {
      const existing = await db.execute({
        sql: `SELECT id FROM carousel_projects WHERE id = ? AND user_id = ?`,
        args: [body.id.trim(), user.id],
      });
      if (existing.rows.length > 0) {
        await db.execute({
          sql: `UPDATE carousel_projects
                SET title = ?, topic = ?, theme_id = ?, aspect_ratio = ?, brand_kit = ?, slides_json = ?, caption = ?, updated_at = ?
                WHERE id = ? AND user_id = ?`,
          args: [
            title,
            topic,
            themeId,
            aspectRatio,
            JSON.stringify(brandKit),
            JSON.stringify(slides),
            caption,
            now,
            body.id.trim(),
            user.id,
          ],
        });
        return NextResponse.json({
          id: body.id.trim(),
          title,
          updatedAt: now,
          saved: true,
        });
      }
    }

    const id = `car_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
    await db.execute({
      sql: `INSERT INTO carousel_projects (id, user_id, title, topic, theme_id, aspect_ratio, brand_kit, slides_json, caption, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        user.id,
        title,
        topic,
        themeId,
        aspectRatio,
        JSON.stringify(brandKit),
        JSON.stringify(slides),
        caption,
        now,
        now,
      ],
    });

    return NextResponse.json({
      id,
      title,
      createdAt: now,
      updatedAt: now,
      saved: true,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save carousel" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing project id" }, { status: 400 });
  }

  const db = await ensureDb();
  await db.execute({
    sql: `DELETE FROM carousel_projects WHERE id = ? AND user_id = ?`,
    args: [id, user.id],
  });

  return NextResponse.json({ deleted: true, id });
}
