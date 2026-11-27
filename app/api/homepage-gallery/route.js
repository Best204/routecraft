import { connection, NextResponse } from "next/server";
import { authorize } from "@/lib/session";
import { getDb } from "@/lib/db";

function presentImage(image) {
  return {
    ...image,
    imageUrl: image.imageFileName
      ? `/api/homepage-gallery/images/${encodeURIComponent(image.imageFileName)}`
      : image.imageUrl,
  };
}

export async function GET() {
  await connection();
  const { response } = await authorize("routecraft:plan");
  if (response) return response;

  try {
    const [images] = await getDb().execute(
      `SELECT id, alt_text AS altText, image_url AS imageUrl,
              image_file_name AS imageFileName,
              sort_order AS sortOrder
       FROM homepage_gallery_images
       ORDER BY sort_order, id`,
    );
    return NextResponse.json({ images: images.map(presentImage) });
  } catch (error) {
    console.error("Unable to load homepage gallery", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดภาพหน้าหลักได้" }, { status: 500 });
  }
}
