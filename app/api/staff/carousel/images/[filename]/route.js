import { readFile } from "node:fs/promises";
import { connection, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getShopImagePath } from "@/lib/shops";
import { authorize } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(_request, context) {
  await connection();
  const { response } = await authorize("routecraft:plan");
  if (response) return response;

  const { filename } = await context.params;
  let imagePath;
  try {
    imagePath = getShopImagePath(filename);
  } catch {
    return NextResponse.json({ message: "ไม่พบรูปภาพนี้" }, { status: 404 });
  }

  try {
    const [images] = await getDb().execute(
      `SELECT image_content_type AS contentType
       FROM destination_carousel_slides
       WHERE image_file_name = ?
       LIMIT 1`,
      [filename],
    );
    const image = images[0];
    if (!image || !["image/jpeg", "image/png", "image/webp"].includes(image.contentType)) {
      return NextResponse.json({ message: "ไม่พบรูปภาพนี้" }, { status: 404 });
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
    console.error("Unable to load Staff Carousel image", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดรูปภาพ Carousel ได้" }, { status: 500 });
  }
}
