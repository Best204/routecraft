import { connection, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getStoredShopImage } from "@/lib/shops";
import { authorize } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(_request, context) {
  await connection();
  const { response } = await authorize("routecraft:plan");
  if (response) return response;

  const { filename } = await context.params;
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

    const storedImage = await getStoredShopImage(filename);
    if (!storedImage || storedImage.blob.contentType !== image.contentType) {
      return NextResponse.json({ message: "ไม่พบรูปภาพนี้" }, { status: 404 });
    }

    return new Response(storedImage.stream, {
      headers: {
        "Content-Type": image.contentType,
        "Content-Length": String(storedImage.blob.size),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Unable to load Staff Carousel image", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดรูปภาพ Carousel ได้" }, { status: 500 });
  }
}
