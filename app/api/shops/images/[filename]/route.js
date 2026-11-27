import { readFile } from "node:fs/promises";
import { connection, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import { getShopImagePath } from "@/lib/shops";
import { authorize } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(_request, context) {
  await connection();
  const { user, response } = await authorize("routecraft:plan");
  if (response) return response;

  const { filename } = await context.params;
  let imagePath;
  try {
    imagePath = getShopImagePath(filename);
  } catch {
    return NextResponse.json({ message: "ไม่พบรูปภาพนี้" }, { status: 404 });
  }

  try {
    const db = getDb();
    const [approvedImages] = await db.execute(
      `SELECT si.content_type AS contentType
       FROM shop_images si
       JOIN shops s ON s.id = si.shop_id
       WHERE si.file_name = ?
       LIMIT 1`,
      [filename],
    );
    let image = approvedImages[0] || null;

    if (!image) {
      const canReview = hasPermission(user.role, "shops:review");
      const [pendingImages] = await db.execute(
        `SELECT sai.content_type AS contentType
         FROM shop_application_images sai
         JOIN shop_applications a ON a.id = sai.application_id
         WHERE sai.file_name = ? AND a.status = 'pending'
           AND (a.owner_id = ? OR ? = 1)
         LIMIT 1`,
        [filename, user.id, canReview ? 1 : 0],
      );
      image = pendingImages[0] || null;
    }
    if (!image) {
      return NextResponse.json({ message: "ไม่พบรูปภาพนี้" }, { status: 404 });
    }

    const allowedContentTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedContentTypes.has(image.contentType)) {
      return NextResponse.json({ message: "ชนิดไฟล์รูปภาพไม่ถูกต้อง" }, { status: 500 });
    }

    const bytes = await readFile(imagePath);
    return new Response(bytes, {
      headers: {
        "Content-Type": image.contentType,
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error.code === "ENOENT") {
      return NextResponse.json({ message: "ไม่พบไฟล์รูปภาพบนเซิร์ฟเวอร์" }, { status: 404 });
    }
    console.error("Unable to load shop image", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดรูปภาพได้" }, { status: 500 });
  }
}
