import { connection, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";
import { shopImageUrl } from "@/lib/shops";

export async function GET() {
  await connection();
  const { response } = await authorize("routecraft:plan");
  if (response) return response;

  try {
    const [shops] = await getDb().execute(
      `SELECT id, name, description, address, phone, opening_hours AS openingHours,
              website, latitude AS lat, longitude AS lng
       FROM shops
       ORDER BY name, id`,
    );
    if (!shops.length) return NextResponse.json({ shops: [] });

    const [images] = await getDb().execute(
      `SELECT id, shop_id AS shopId, file_name AS fileName
       FROM shop_images
       WHERE shop_id IN (${shops.map(() => "?").join(",")})
       ORDER BY sort_order, id`,
      shops.map((shop) => shop.id),
    );
    const imagesByShop = new Map(shops.map((shop) => [shop.id, []]));
    for (const image of images) {
      imagesByShop.get(image.shopId)?.push({
        id: image.id,
        url: shopImageUrl(image.fileName),
      });
    }

    return NextResponse.json({
      shops: shops.map((shop) => ({
        ...shop,
        lat: Number(shop.lat),
        lng: Number(shop.lng),
        images: imagesByShop.get(shop.id) || [],
      })),
    });
  } catch (error) {
    console.error("Unable to load approved shops", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดข้อมูลร้านค้าได้" }, { status: 500 });
  }
}
