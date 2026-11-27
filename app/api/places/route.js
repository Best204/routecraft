import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";

const categories = [
  "สถานที่ท่องเที่ยว",
  "วัดและวัฒนธรรม",
  "ร้านอาหาร",
  "คาเฟ่",
  "ธรรมชาติ",
  "ตลาด",
  "ช้อปปิ้ง",
];

function toPlace(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    type: row.type,
    lat: Number(row.lat),
    lng: Number(row.lng),
    description: row.description,
    visitMinutes: Number(row.visitMinutes),
    address: row.address,
    isBuiltin: Boolean(row.isBuiltin),
    reviewAverage: Number(row.reviewAverage || 0),
    reviewCount: Number(row.reviewCount || 0),
  };
}

export async function GET() {
  await connection();
  const { response } = await authorize("routecraft:plan");
  if (response) return response;

  try {
    const [rows] = await getDb().execute(
      `SELECT p.id, p.name, p.category, p.place_type AS type,
              p.latitude AS lat, p.longitude AS lng, p.description,
              p.visit_minutes AS visitMinutes, p.address, p.is_builtin AS isBuiltin,
              COALESCE(review_stats.reviewAverage, 0) AS reviewAverage,
              COALESCE(review_stats.reviewCount, 0) AS reviewCount
       FROM places p
       LEFT JOIN (
         SELECT place_id, AVG(rating) AS reviewAverage, COUNT(*) AS reviewCount
         FROM place_reviews
         WHERE status = 'visible'
         GROUP BY place_id
       ) review_stats ON review_stats.place_id = p.id
       ORDER BY p.is_builtin DESC, p.name, p.id`,
    );
    return NextResponse.json({ places: rows.map(toPlace) });
  } catch (error) {
    console.error("Unable to load places", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดข้อมูลสถานที่ได้" }, { status: 500 });
  }
}

export async function POST(request) {
  const authorization = await authorize("routecraft:places:manage");
  if (authorization.response) return authorization.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "ข้อมูลคำขอไม่ถูกต้อง" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "ข้อมูลคำขอไม่ถูกต้อง" }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category = body.category;
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  const visitMinutes = Number(body.visitMinutes);
  const id = body.id === undefined ? `custom-${randomUUID()}` : body.id;

  if (
    typeof id !== "string" ||
    !/^custom-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ||
    !name ||
    name.length > 255 ||
    !categories.includes(category) ||
    description.length > 2000 ||
    address.length > 255 ||
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lng) ||
    lng < -180 ||
    lng > 180 ||
    !Number.isInteger(visitMinutes) ||
    visitMinutes < 15 ||
    visitMinutes > 480
  ) {
    return NextResponse.json({ message: "โปรดกรอกข้อมูลสถานที่และพิกัดให้ถูกต้อง" }, { status: 400 });
  }

  const type = category === "ร้านอาหาร" ? "restaurant" : category === "คาเฟ่" ? "cafe" : "attraction";

  try {
    const db = getDb();
    await db.execute(
      `INSERT INTO places
        (id, name, category, place_type, latitude, longitude, description, visit_minutes, address, is_builtin, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
       ON DUPLICATE KEY UPDATE id = VALUES(id)`,
      [
        id,
        name,
        category,
        type,
        lat,
        lng,
        description,
        visitMinutes,
        address,
        authorization.user.id,
      ],
    );
    const [rows] = await db.execute(
      `SELECT id, name, category, place_type AS type, latitude AS lat, longitude AS lng,
              description, visit_minutes AS visitMinutes, address, is_builtin AS isBuiltin
       FROM places WHERE id = ?`,
      [id],
    );
    return NextResponse.json({ place: toPlace(rows[0]) }, { status: 201 });
  } catch (error) {
    console.error("Unable to create place", error);
    return NextResponse.json({ message: "บันทึกสถานที่ลงฐานข้อมูลไม่สำเร็จ" }, { status: 500 });
  }
}
