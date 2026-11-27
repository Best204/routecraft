import { connection, NextResponse } from "next/server";
import { authorize } from "@/lib/session";
import { getDb } from "@/lib/db";
import { carouselImageUrl } from "@/lib/staff-carousel";

export async function GET() {
  await connection();
  const { response } = await authorize("routecraft:plan");
  if (response) return response;

  try {
    const [slides] = await getDb().execute(
      `SELECT id, location, title, description,
              button_label AS buttonLabel, image_url AS imageUrl,
              image_file_name AS imageFileName, sort_order AS sortOrder
       FROM destination_carousel_slides
       ORDER BY sort_order, id`,
    );
    return NextResponse.json({
      slides: slides.map((slide) => ({
        ...slide,
        imageUrl: carouselImageUrl(slide),
      })),
    });
  } catch (error) {
    console.error("Unable to load destination carousel", error);
    return NextResponse.json({ message: "ไม่สามารถโหลด Carousel สถานที่ท่องเที่ยวได้" }, { status: 500 });
  }
}
