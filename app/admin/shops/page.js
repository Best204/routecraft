import RoutecraftFooter from "../../components/routecraft/RoutecraftFooter";
import RoutecraftHeader from "../../components/routecraft/RoutecraftHeader";
import AdminShopReviews from "../../components/AdminShopReviews";
import { requireShopReviewer } from "@/lib/routecraft/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "คำขอร้านค้า · RouteCraft" };

export default async function AdminShopsPage() {
  await requireShopReviewer();
  return (
    <div className="rc-site rc-site-admin-users">
      <RoutecraftHeader />
      <AdminShopReviews />
      <RoutecraftFooter />
    </div>
  );
}
