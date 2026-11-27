import RoutecraftFooter from "../../components/routecraft/RoutecraftFooter";
import RoutecraftHeader from "../../components/routecraft/RoutecraftHeader";
import AdminUsers from "../../components/AdminUsers";
import { requireRoutecraftAdmin } from "@/lib/routecraft/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "จัดการบัญชีผู้ใช้ · RouteCraft" };

export default async function AdminUsersPage() {
  await requireRoutecraftAdmin();

  return (
    <div className="rc-site rc-site-admin-users">
      <RoutecraftHeader />
      <AdminUsers />
      <RoutecraftFooter />
    </div>
  );
}
