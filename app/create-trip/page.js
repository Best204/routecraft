export const dynamic = "force-dynamic";

import RoutecraftHeader from "../components/routecraft/RoutecraftHeader";
import RoutecraftFooter from "../components/routecraft/RoutecraftFooter";
import CreateTripForm from "../components/routecraft/CreateTripForm";
import { requireRoutecraftUser } from "@/lib/routecraft/auth";

export const metadata = { title: "สร้างแผนทริป · RouteCraft" };

export default async function CreateTripPage() {
  const user = await requireRoutecraftUser();

  return <div className="rc-site"><RoutecraftHeader /><CreateTripForm userId={user.id} /><RoutecraftFooter /></div>;
}
