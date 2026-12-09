import { NextResponse } from "next/server";
import { checkUserUsageLimits, getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const usage = await checkUserUsageLimits(user.id);
  return NextResponse.json({ user, usage });
}
