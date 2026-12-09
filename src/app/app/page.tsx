import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import DashboardClient from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function AppDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
          Loading FlowCrisp Workspace...
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
