import RoutecraftFooter from "../../components/routecraft/RoutecraftFooter";
import RoutecraftHeader from "../../components/routecraft/RoutecraftHeader";
import PlaceSearchAnalytics from "../../components/routecraft/PlaceSearchAnalytics";
import { requireRoutecraftAdmin } from "@/lib/routecraft/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "สถิติแผนและการค้นหา · RouteCraft" };

export default async function AdminAnalyticsPage() {
  await requireRoutecraftAdmin();

  return (
    <div className="rc-site rc-site-admin-users">
      <RoutecraftHeader />
      <PlaceSearchAnalytics />
      <RoutecraftFooter />
    </div>
  );
}
