import { connection } from "next/server";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";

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

  const query = typeof body.query === "string"
    ? body.query.trim().replace(/\s+/g, " ").toLocaleLowerCase()
    : "";
  const context = body.context;
  const resultCount = body.resultCount;
  if (
    query.length < 2 ||
    query.length > 100 ||
    !["start", "destination"].includes(context) ||
    !Number.isInteger(resultCount) ||
    resultCount < 0 ||
    resultCount > 10000
  ) {
    return NextResponse.json({ message: "ข้อมูลการค้นหาไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    await getDb().execute(
      "INSERT INTO place_search_events (query, context, result_count) VALUES (?, ?, ?)",
      [query, context, resultCount],
    );
    return NextResponse.json({ recorded: true }, { status: 201 });
  } catch (error) {
    console.error("Unable to record place search analytics", error);
    return NextResponse.json({ message: "บันทึกสถิติการค้นหาไม่สำเร็จ" }, { status: 500 });
  }
}

export async function GET(request) {
  await connection();
  const authorization = await authorize("analytics:read");
  if (authorization.response) return authorization.response;

  const requestedDays = new URL(request.url).searchParams.get("days") || "7";
  if (!["7", "30"].includes(requestedDays)) {
    return NextResponse.json({ message: "เลือกช่วงเวลาได้ 7 หรือ 30 วัน" }, { status: 400 });
  }
  const days = Number(requestedDays);

  try {
    const db = getDb();
    const period = `NOW() - INTERVAL ${days} DAY`;
    const [summaryRows] = await db.execute(
      `SELECT COUNT(DISTINCT plan_id) AS totalPlans,
              COUNT(*) AS totalSelections
       FROM place_plan_selections
       WHERE created_at >= ${period}`,
    );
    const [noResultSummaryRows] = await db.execute(
      `SELECT COALESCE(SUM(result_count = 0), 0) AS noResultSearches
       FROM place_search_events
       WHERE created_at >= ${period}`,
    );
    const [popularPlaces] = await db.execute(
      `SELECT place_id AS id, place_name AS name, category,
              COUNT(*) AS selectionCount, COUNT(DISTINCT plan_id) AS planCount
       FROM place_plan_selections
       WHERE created_at >= ${period}
       GROUP BY place_id, place_name, category
       ORDER BY selectionCount DESC, planCount DESC, place_name
       LIMIT 10`,
    );
    const [noResults] = await db.execute(
      `SELECT query, COUNT(*) AS noResultCount
       FROM place_search_events
       WHERE created_at >= ${period} AND result_count = 0
       GROUP BY query
       ORDER BY noResultCount DESC, query
       LIMIT 10`,
    );

    return NextResponse.json({
      days,
      totalPlans: Number(summaryRows[0].totalPlans),
      totalSelections: Number(summaryRows[0].totalSelections),
      noResultSearches: Number(noResultSummaryRows[0].noResultSearches),
      popularPlaces: popularPlaces.map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        selectionCount: Number(row.selectionCount),
        planCount: Number(row.planCount),
      })),
      noResults: noResults.map((row) => ({
        query: row.query,
        noResultCount: Number(row.noResultCount),
      })),
    });
  } catch (error) {
    console.error("Unable to load place search analytics", error);
    return NextResponse.json({ message: "โหลดสถิติการค้นหาไม่สำเร็จ" }, { status: 500 });
  }
}
