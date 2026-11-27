import { connection, NextResponse } from "next/server";
import { authorize } from "@/lib/session";
import { getDb } from "@/lib/db";
import {
  MAX_SHOP_IMAGE_SIZE,
  prepareShopImages,
  removeStoredImageIfUnreferenced,
  removeStoredShopImages,
  savePreparedShopImages,
} from "@/lib/shops";

function presentImage(image) {
  return {
    ...image,
    imageUrl: image.imageFileName
      ? `/api/homepage-gallery/images/${encodeURIComponent(image.imageFileName)}`
      : image.imageUrl,
  };
}

function getText(formData, name) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function GET() {
  await connection();
  const { response } = await authorize("staff:manage");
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
    console.error("Unable to load homepage gallery manager", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดรายการภาพได้" }, { status: 500 });
  }
}

export async function POST(request) {
  const { response } = await authorize("staff:manage");
  if (response) return response;

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_SHOP_IMAGE_SIZE + 1024 * 1024) {
    return NextResponse.json({ message: "ขนาดคำขอเกินขีดจำกัด 6 MB" }, { status: 413 });
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ message: "ข้อมูลรูปภาพไม่ถูกต้อง" }, { status: 400 });
  }

  const altText = getText(formData, "altText");
  const imageEntries = formData.getAll("image");
  const imageFile = imageEntries[0] || null;
  if (
    !altText ||
    altText.length > 240 ||
    imageEntries.length !== 1 ||
    !imageFile ||
    typeof imageFile === "string" ||
    imageFile.size < 1 ||
    imageFile.size > MAX_SHOP_IMAGE_SIZE
  ) {
    return NextResponse.json(
      { message: "โปรดระบุข้อความอธิบายและเลือกรูปภาพ JPEG, PNG หรือ WebP ที่มีขนาดไม่เกิน 5 MB" },
      { status: 400 },
    );
  }

  let preparedImages;
  try {
    preparedImages = await prepareShopImages([imageFile]);
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 400 });
  }

  let dbConnection;
  let savedImages = [];
  try {
    dbConnection = await getDb().getConnection();
    await dbConnection.beginTransaction();
    savedImages = await savePreparedShopImages(preparedImages);

    const [orderRows] = await dbConnection.execute(
      "SELECT COALESCE(MAX(sort_order), 0) + 1 AS nextSortOrder FROM homepage_gallery_images",
    );
    const sortOrder = Number(orderRows[0].nextSortOrder) || 1;
    const image = savedImages[0];
    const [result] = await dbConnection.execute(
      `INSERT INTO homepage_gallery_images
        (alt_text, image_file_name, image_content_type, image_file_size, sort_order)
       VALUES (?, ?, ?, ?, ?)`,
      [altText, image.fileName, image.contentType, image.fileSize, sortOrder],
    );
    await dbConnection.commit();

    return NextResponse.json(
      { message: "เพิ่มภาพบนหน้าหลักแล้ว", id: result.insertId },
      { status: 201 },
    );
  } catch (error) {
    if (dbConnection) await dbConnection.rollback();
    if (savedImages.length) {
      try {
        await removeStoredShopImages(savedImages.map((image) => image.fileName));
      } catch (cleanupError) {
        console.error("Unable to clean up homepage gallery image after upload failure", cleanupError);
      }
    }
    console.error("Unable to upload homepage gallery image", error);
    return NextResponse.json({ message: "ไม่สามารถเพิ่มภาพบนหน้าหลักได้" }, { status: 500 });
  } finally {
    dbConnection?.release();
  }
}

export async function DELETE(request) {
  const { response } = await authorize("staff:manage");
  if (response) return response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "ข้อมูลการลบไม่ถูกต้อง" }, { status: 400 });
  }

  const id = Number(body?.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return NextResponse.json({ message: "ไม่พบรูปภาพที่ต้องการลบ" }, { status: 400 });
  }

  let dbConnection;
  let imageFileName = null;
  try {
    dbConnection = await getDb().getConnection();
    await dbConnection.beginTransaction();
    const [images] = await dbConnection.execute(
      `SELECT image_file_name AS imageFileName
       FROM homepage_gallery_images
       WHERE id = ?
       FOR UPDATE`,
      [id],
    );
    if (!images.length) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "ไม่พบรูปภาพนี้" }, { status: 404 });
    }

    imageFileName = images[0].imageFileName;
    await dbConnection.execute("DELETE FROM homepage_gallery_images WHERE id = ?", [id]);
    await dbConnection.commit();

    if (imageFileName) {
      try {
        await removeStoredImageIfUnreferenced(getDb(), imageFileName);
      } catch (cleanupError) {
        console.error("Unable to clean up deleted homepage gallery image", cleanupError);
      }
    }
    return NextResponse.json({ message: "ลบภาพออกจากหน้าหลักแล้ว" });
  } catch (error) {
    if (dbConnection) await dbConnection.rollback();
    console.error("Unable to delete homepage gallery image", error);
    return NextResponse.json({ message: "ไม่สามารถลบรูปภาพได้" }, { status: 500 });
  } finally {
    dbConnection?.release();
  }
}
