import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import {
  createSupportRequest,
  listPublicCommunityRequests,
  listUserSupportRequests,
  updateSupportRequestAdmin,
  upvoteSupportRequest,
} from "@/lib/support";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().min(2, "Please enter your name").max(80),
  email: z.string().email("Please enter a valid email address").max(120),
  type: z.enum(["support", "feature_request", "new_tool"]),
  appScope: z.enum(["suite", "social", "whatsapp", "carousel", "new_app"]).default("suite"),
  subject: z.string().min(4, "Subject should be at least 4 characters").max(140),
  description: z.string().min(10, "Please share at least 10 characters of detail").max(2500),
  priority: z.enum(["normal", "high"]).optional().default("normal"),
});

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upvote"),
    id: z.string().min(4),
  }),
  z.object({
    action: z.literal("admin_update"),
    id: z.string().min(4),
    status: z.enum(["open", "in_review", "planned", "resolved"]),
    adminNote: z.string().max(1000).optional().default(""),
  }),
]);

export async function GET() {
  try {
    const user = await getCurrentUser();
    const community = await listPublicCommunityRequests(40);
    const myRequests = user
      ? await listUserSupportRequests(user.id, user.role === "admin", 60)
      : [];

    return NextResponse.json({
      community,
      myRequests,
      isAdmin: user?.role === "admin",
    });
  } catch (err) {
    console.error("[GET /api/support] error:", err);
    return NextResponse.json(
      { error: "Failed to load support & feature requests" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid submission" },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const item = await createSupportRequest({
      userId: user?.id || "",
      name: parsed.data.name,
      email: parsed.data.email,
      type: parsed.data.type,
      appScope: parsed.data.appScope,
      subject: parsed.data.subject,
      description: parsed.data.description,
      priority: parsed.data.priority,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/support] error:", err);
    return NextResponse.json(
      { error: "Failed to submit request" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    if (parsed.data.action === "upvote") {
      const upvotes = await upvoteSupportRequest(parsed.data.id);
      if (upvotes === null) {
        return NextResponse.json({ error: "Request not found" }, { status: 404 });
      }
      return NextResponse.json({ id: parsed.data.id, upvotes });
    }

    const user = await getCurrentUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const ok = await updateSupportRequestAdmin(
      parsed.data.id,
      parsed.data.status,
      parsed.data.adminNote
    );
    if (!ok) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/support] error:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
