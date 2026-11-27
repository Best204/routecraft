import { requireRoutecraftAdmin } from "@/lib/routecraft/auth";
import PlacesAdminManager from "../components/routecraft/PlacesAdminManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "จัดการสถานที่ · RouteCraft" };

export default async function PlacesAdminPage() {
  const user = await requireRoutecraftAdmin();
  return <PlacesAdminManager userRole={user.role} />;
}
