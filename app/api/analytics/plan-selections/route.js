import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const shopIdPattern = /^shop-([1-9]\d*)$/;

export async function POST(request) {
  const authorization = await authorize("routecraft:plan");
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

  const planId = body.planId;
  const placeIds = body.placeIds;
  if (
    typeof planId !== "string" ||
    !uuidPattern.test(planId) ||
    !Array.isArray(placeIds) ||
    placeIds.length < 1 ||
    placeIds.length > 500 ||
    placeIds.some((id) => typeof id !== "string" || id.length < 1 || id.length > 64) ||
    new Set(placeIds).size !== placeIds.length
  ) {
    return NextResponse.json({ message: "ข้อมูลแผนการเดินทางไม่ถูกต้อง" }, { status: 400 });
  }

  const requestedShops = placeIds
    .map((id) => ({ id, match: id.match(shopIdPattern) }))
    .filter(({ match }) => match)
    .map(({ id, match }) => ({ id, shopId: Number(match[1]) }));
  if (requestedShops.some(({ shopId }) => !Number.isSafeInteger(shopId))) {
    return NextResponse.json({ message: "รหัสร้านค้าไม่ถูกต้อง" }, { status: 400 });
  }
  const requestedShopKeys = new Set(requestedShops.map(({ id }) => id));
  const requestedPlaces = placeIds.filter((id) => !requestedShopKeys.has(id));

  try {
    const db = getDb();
    const selectedPlaces = new Map();
    if (requestedPlaces.length > 0) {
      const placeholders = requestedPlaces.map(() => "?").join(", ");
      const [rows] = await db.execute(
        `SELECT id, name, category FROM places WHERE id IN (${placeholders})`,
        requestedPlaces,
      );
      for (const row of rows) {
        selectedPlaces.set(row.id, {
          id: row.id,
          name: row.name,
          category: row.category,
        });
      }
    }

    if (requestedShops.length > 0) {
      const shopIds = requestedShops.map(({ shopId }) => shopId);
      const placeholders = shopIds.map(() => "?").join(", ");
      const [rows] = await db.execute(
        `SELECT id, name FROM shops WHERE id IN (${placeholders})`,
        shopIds,
      );
      for (const row of rows) {
        selectedPlaces.set(`shop-${row.id}`, {
          id: `shop-${row.id}`,
          name: row.name,
          category: "ร้านค้า",
        });
      }
    }

    if (selectedPlaces.size !== placeIds.length) {
      return NextResponse.json({ message: "ไม่พบสถานที่บางรายการในแผนนี้" }, { status: 404 });
    }

    const selections = placeIds.map((id) => selectedPlaces.get(id));
    const values = selections.map(() => "(?, ?, ?, ?)").join(", ");
    const parameters = selections.flatMap((place) => [
      planId,
      place.id,
      place.name,
      place.category,
    ]);
    await db.execute(
      `INSERT INTO place_plan_selections (plan_id, place_id, place_name, category)
       VALUES ${values}`,
      parameters,
    );

    return NextResponse.json({ recorded: selections.length }, { status: 201 });
  } catch (error) {
    console.error("Unable to record plan place selections", error);
    return NextResponse.json({ message: "บันทึกข้อมูลแผนการเดินทางไม่สำเร็จ" }, { status: 500 });
  }
}
