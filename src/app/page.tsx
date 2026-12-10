import { getCurrentUser } from "@/lib/session";
import { PLAN_ORDER, PLANS } from "@/lib/plans";
import { HomeLandingClient } from "@/components/marketing/HomeLandingClient";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const user = await getCurrentUser();
  const plans = PLAN_ORDER.map((id) => PLANS[id]);

  return <HomeLandingClient isLoggedIn={Boolean(user)} plans={plans} />;
}
