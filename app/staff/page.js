import { redirect } from "next/navigation";
import RoutecraftFooter from "../components/routecraft/RoutecraftFooter";
import RoutecraftHeader from "../components/routecraft/RoutecraftHeader";
import StaffCarouselManager from "../components/StaffCarouselManager";
import HomepageGalleryManager from "../components/HomepageGalleryManager";
import { hasPermission } from "@/lib/permissions";
import { requireRoutecraftUser } from "@/lib/routecraft/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "จัดการสื่อหน้าแรก · RouteCraft" };

export default async function StaffPage() {
  const user = await requireRoutecraftUser();
  if (!hasPermission(user.role, "staff:manage")) redirect("/");

  return (
    <div className="rc-site">
      <RoutecraftHeader />
      <main className="rc-page rc-staff-page">
        <div className="rc-page-heading">
          <div className="rc-eyebrow">STAFF CONTENT</div>
          <h1>จัดการสื่อหน้าแรก</h1>
          <p>จัดการภาพ Carousel และอินโฟกราฟิกที่แสดงบนหน้าแรก</p>
        </div>
        <StaffCarouselManager />
        <HomepageGalleryManager />
      </main>
      <RoutecraftFooter />
    </div>
  );
}
