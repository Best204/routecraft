import Link from "next/link";
import { notFound } from "next/navigation";
import RoutecraftHeader from "../../../components/routecraft/RoutecraftHeader";
import RoutecraftFooter from "../../../components/routecraft/RoutecraftFooter";
import { PlaceReviewsPanel } from "../../../components/routecraft/PlaceReviews";
import { getDb } from "@/lib/db";
import { requireRoutecraftUser } from "@/lib/routecraft/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "รีวิวสถานที่ · RouteCraft" };

export default async function PlaceReviewsPage({ params }) {
  const user = await requireRoutecraftUser();
  const { id } = await params;
  if (typeof id !== "string" || !id || id.length > 64) notFound();

  const [rows] = await getDb().execute(
    `SELECT id, name, category, place_type AS type
     FROM places
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  const place = rows[0];
  if (!place) notFound();

  return (
    <div className="rc-site">
      <RoutecraftHeader />
      <main className="rc-page rc-review-page">
        <div className="rc-review-page-intro">
          <Link href="/planner" className="rc-review-back-link">
            ← กลับไปยังแผนการเดินทาง
          </Link>
        </div>
        <PlaceReviewsPanel place={place} userRole={user.role} />
      </main>
      <RoutecraftFooter />
    </div>
  );
}
