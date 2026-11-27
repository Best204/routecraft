import { connection, NextResponse } from "next/server";
import { authorize } from "@/lib/session";
import { getDb } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";

async function getPlaceId(context) {
  const { id } = await context.params;
  return typeof id === "string" && id.length > 0 && id.length <= 64 ? id : null;
}

function invalidPlaceResponse() {
  return NextResponse.json({ message: "รหัสสถานที่ไม่ถูกต้อง" }, { status: 400 });
}

async function placeExists(db, placeId) {
  const [places] = await db.execute("SELECT id FROM places WHERE id = ? LIMIT 1", [placeId]);
  return places.length > 0;
}

export async function GET(_request, context) {
  await connection();
  const { user, response } = await authorize("routecraft:plan");
  if (response) return response;

  const placeId = await getPlaceId(context);
  if (!placeId) return invalidPlaceResponse();

  try {
    const db = getDb();
    if (!(await placeExists(db, placeId))) {
      return NextResponse.json({ message: "ไม่พบสถานที่นี้" }, { status: 404 });
    }

    const canModerate = hasPermission(user.role, "reviews:moderate");
    const [summaryRows] = await db.execute(
      `SELECT AVG(rating) AS averageRating, COUNT(*) AS reviewCount
       FROM place_reviews
       WHERE place_id = ? AND status = 'visible'`,
      [placeId],
    );
    const [reviews] = await db.execute(
      `SELECT r.id, r.user_id AS userId, u.fullname AS userName,
              r.rating, r.comment, r.status, r.created_at AS createdAt
       FROM place_reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.place_id = ?
         AND (r.status = 'visible' OR r.user_id = ? OR ? = 1)
       ORDER BY r.created_at DESC, r.id DESC
       LIMIT 50`,
      [placeId, user.id, canModerate ? 1 : 0],
    );
    const [myReviews] = await db.execute(
      `SELECT id, rating, comment, status, created_at AS createdAt
       FROM place_reviews
       WHERE place_id = ? AND user_id = ?
       LIMIT 1`,
      [placeId, user.id],
    );
    const summary = {
      average: Number(summaryRows[0]?.averageRating || 0),
      count: Number(summaryRows[0]?.reviewCount || 0),
    };

    return NextResponse.json({
      summary,
      reviews: reviews.map(({ userId, ...review }) => ({
        ...review,
        id: String(review.id),
        isMine: Number(userId) === Number(user.id),
      })),
      myReview: myReviews[0] ? { ...myReviews[0], id: String(myReviews[0].id) } : null,
    });
  } catch (error) {
    console.error("Unable to load place reviews", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดรีวิวสถานที่ได้" }, { status: 500 });
  }
}

export async function POST(request, context) {
  const { user, response } = await authorize("routecraft:plan");
  if (response) return response;

  const placeId = await getPlaceId(context);
  if (!placeId) return invalidPlaceResponse();

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "ข้อมูลรีวิวไม่ถูกต้อง" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "ข้อมูลรีวิวไม่ถูกต้อง" }, { status: 400 });
  }

  const rating = body.rating;
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 1000) {
    return NextResponse.json(
      { message: "คะแนนต้องอยู่ระหว่าง 1–5 ดาว และข้อความไม่เกิน 1,000 ตัวอักษร" },
      { status: 400 },
    );
  }

  try {
    const db = getDb();
    if (!(await placeExists(db, placeId))) {
      return NextResponse.json({ message: "ไม่พบสถานที่นี้" }, { status: 404 });
    }

    await db.execute(
      `INSERT INTO place_reviews (place_id, user_id, rating, comment, status)
       VALUES (?, ?, ?, ?, 'visible')
       ON DUPLICATE KEY UPDATE
         rating = VALUES(rating),
         comment = VALUES(comment),
         updated_at = CURRENT_TIMESTAMP`,
      [placeId, user.id, rating, comment],
    );
    return NextResponse.json({ message: "บันทึกรีวิวแล้ว" });
  } catch (error) {
    console.error("Unable to save place review", error);
    return NextResponse.json({ message: "ไม่สามารถบันทึกรีวิวได้" }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const { user, response } = await authorize("routecraft:plan");
  if (response) return response;

  const placeId = await getPlaceId(context);
  if (!placeId) return invalidPlaceResponse();

  try {
    const [result] = await getDb().execute(
      "DELETE FROM place_reviews WHERE place_id = ? AND user_id = ?",
      [placeId, user.id],
    );
    if (!result.affectedRows) {
      return NextResponse.json({ message: "ไม่พบรีวิวของคุณสำหรับสถานที่นี้" }, { status: 404 });
    }
    return NextResponse.json({ message: "ลบรีวิวแล้ว" });
  } catch (error) {
    console.error("Unable to delete place review", error);
    return NextResponse.json({ message: "ไม่สามารถลบรีวิวได้" }, { status: 500 });
  }
}

export async function PATCH(request, context) {
  const { response } = await authorize("reviews:moderate");
  if (response) return response;

  const placeId = await getPlaceId(context);
  if (!placeId) return invalidPlaceResponse();

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "ข้อมูลการกลั่นกรองไม่ถูกต้อง" }, { status: 400 });
  }
  const reviewId = Number(body?.reviewId);
  const status = body?.status;
  if (!Number.isSafeInteger(reviewId) || reviewId < 1 || !["visible", "hidden"].includes(status)) {
    return NextResponse.json({ message: "ระบุรีวิวหรือสถานะไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const [result] = await getDb().execute(
      `UPDATE place_reviews
       SET status = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND place_id = ?`,
      [status, reviewId, placeId],
    );
    if (!result.affectedRows) {
      return NextResponse.json({ message: "ไม่พบรีวิวนี้" }, { status: 404 });
    }
    return NextResponse.json({
      message: status === "hidden" ? "ซ่อนรีวิวแล้ว" : "แสดงรีวิวแล้ว",
    });
  } catch (error) {
    console.error("Unable to moderate place review", error);
    return NextResponse.json({ message: "ไม่สามารถเปลี่ยนสถานะรีวิวได้" }, { status: 500 });
  }
}
