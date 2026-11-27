import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";

export async function DELETE(_request, context) {
  const authorization = await authorize("routecraft:places:manage");
  if (authorization.response) return authorization.response;

  const { id } = await context.params;
  if (typeof id !== "string" || !id || id.length > 64) {
    return NextResponse.json({ message: "รหัสสถานที่ไม่ถูกต้อง" }, { status: 400 });
  }

  let dbConnection;
  try {
    dbConnection = await getDb().getConnection();
    await dbConnection.beginTransaction();
    const [rows] = await dbConnection.execute(
      "SELECT is_builtin AS isBuiltin FROM places WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!rows.length) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "ไม่พบสถานที่นี้" }, { status: 404 });
    }
    if (Boolean(rows[0].isBuiltin)) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "ไม่สามารถลบสถานที่ตั้งต้นของระบบได้" }, { status: 409 });
    }

    await dbConnection.execute("DELETE FROM place_reviews WHERE place_id = ?", [id]);
    await dbConnection.execute("DELETE FROM places WHERE id = ? AND is_builtin = 0", [id]);
    await dbConnection.commit();
    return NextResponse.json({ message: "ลบสถานที่เรียบร้อยแล้ว" });
  } catch (error) {
    if (dbConnection) await dbConnection.rollback();
    console.error("Unable to delete place", error);
    return NextResponse.json({ message: "ลบสถานที่จากฐานข้อมูลไม่สำเร็จ" }, { status: 500 });
  } finally {
    dbConnection?.release();
  }
}
