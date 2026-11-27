import RoutecraftFooter from "../components/routecraft/RoutecraftFooter";
import RoutecraftHeader from "../components/routecraft/RoutecraftHeader";
import ShopExperience from "../components/ShopExperience";
import { requireRoutecraftUser } from "@/lib/routecraft/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "ร้านค้า · RouteCraft" };

export default async function ShopsPage() {
  const user = await requireRoutecraftUser();
  return (
    <div className="rc-site">
      <RoutecraftHeader />
      <ShopExperience userRole={user.role} />
      <RoutecraftFooter />
    </div>
  );
}
