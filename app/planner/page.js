export const dynamic = "force-dynamic";

import RoutecraftHeader from "../components/routecraft/RoutecraftHeader";
import RoutecraftFooter from "../components/routecraft/RoutecraftFooter";
import TripPlanner from "../components/routecraft/TripPlanner";
import { requireRoutecraftUser } from "@/lib/routecraft/auth";

export const metadata = { title: "แผนการเดินทาง · RouteCraft" };

export default async function PlannerPage() {
  const user = await requireRoutecraftUser();
  return (
    <div className="rc-site">
      <RoutecraftHeader />
      <TripPlanner userId={user.id} userRole={user.role} />
      <RoutecraftFooter />
    </div>
  );
}
