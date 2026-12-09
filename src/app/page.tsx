import { Suspense } from "react";
import DashboardClient from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
          Loading PostFlow Hub...
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
