import { connection, NextResponse } from "next/server";
import { authorize } from "@/lib/session";
import { getDb } from "@/lib/db";
import { carouselImageUrl } from "@/lib/staff-carousel";
import {
  MAX_SHOP_IMAGE_SIZE,
  prepareShopImages,
  removeStoredImageIfUnreferenced,
  removeStoredShopImages,
  savePreparedShopImages,
} from "@/lib/shops";

function getText(formData, name) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function parseOptionalId(value) {
  if (!value) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : Number.NaN;
}

function presentSlide(slide) {
  return { ...slide, imageUrl: carouselImageUrl(slide) };
}

export async function GET() {
  await connection();
  const { response } = await authorize("staff:manage");
  if (response) return response;

  try {
    const [slides] = await getDb().execute(
      `SELECT id, location, title, description,
              button_label AS buttonLabel, image_url AS imageUrl,
              image_file_name AS imageFileName, sort_order AS sortOrder
       FROM destination_carousel_slides
       ORDER BY sort_order, id`,
    );
    return NextResponse.json({ slides: slides.map(presentSlide) });
  } catch (error) {
    console.error("Unable to load destination carousel management", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดรายการ Carousel ได้" }, { status: 500 });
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
    return NextResponse.json({ message: "ข้อมูล Carousel ไม่ถูกต้อง" }, { status: 400 });
  }

  const id = parseOptionalId(getText(formData, "id"));
  const location = getText(formData, "location");
  const title = getText(formData, "title");
  const description = getText(formData, "description");
  const buttonLabel = getText(formData, "buttonLabel");
  const imageEntries = formData.getAll("image");
  const imageEntry = imageEntries[0] || null;
  const hasInvalidImageEntry = imageEntries.length > 1 || (typeof imageEntry === "string" && imageEntry !== "");
  const imageFile = imageEntry && typeof imageEntry !== "string" && imageEntry.size > 0
    ? imageEntry
    : null;

  if (
    Number.isNaN(id) ||
    location.length > 120 ||
    !title ||
    title.length > 180 ||
    description.length > 1000 ||
    !buttonLabel ||
    buttonLabel.length > 60 ||
    hasInvalidImageEntry ||
    (imageFile && imageFile.size > MAX_SHOP_IMAGE_SIZE)
  ) {
    return NextResponse.json(
      { message: "โปรดตรวจสอบตำแหน่ง หัวข้อ ข้อความ ปุ่ม และรูปภาพ (ไม่เกิน 5 MB)" },
      { status: 400 },
    );
  }

  let preparedImages = [];
  if (imageFile) {
    try {
      preparedImages = await prepareShopImages([imageFile]);
    } catch (error) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
  }

  let dbConnection;
  let savedImages = [];
  let previousFileName = null;
  let savedFileName = null;
  let imageUrl = null;
  let imageContentType = null;
  let imageFileSize = null;
  let slideId = id;

  try {
    dbConnection = await getDb().getConnection();
    await dbConnection.beginTransaction();

    let existing = null;
    if (id) {
      const [slides] = await dbConnection.execute(
        `SELECT id, image_url AS imageUrl, image_file_name AS imageFileName,
                image_content_type AS imageContentType, image_file_size AS imageFileSize
         FROM destination_carousel_slides
         WHERE id = ?
         FOR UPDATE`,
        [id],
      );
      existing = slides[0] || null;
      if (!existing) {
        await dbConnection.rollback();
        return NextResponse.json({ message: "ไม่พบสไลด์นี้" }, { status: 404 });
      }
    } else if (!imageFile) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "สไลด์ใหม่ต้องมีรูปพื้นหลัง" }, { status: 400 });
    }

    if (preparedImages.length) {
      savedImages = await savePreparedShopImages(preparedImages);
    }

    const uploadedImage = savedImages[0] || null;
    previousFileName = existing?.imageFileName || null;
    savedFileName = uploadedImage?.fileName || existing?.imageFileName || null;
    imageUrl = uploadedImage ? null : existing?.imageUrl || null;
    imageContentType = uploadedImage?.contentType || existing?.imageContentType || null;
    imageFileSize = uploadedImage?.fileSize || existing?.imageFileSize || null;

    if (existing) {
      await dbConnection.execute(
        `UPDATE destination_carousel_slides
         SET location = ?, title = ?, description = ?, button_label = ?,
             image_url = ?, image_file_name = ?, image_content_type = ?, image_file_size = ?
         WHERE id = ?`,
        [
          location,
          title,
          description,
          buttonLabel,
          imageUrl,
          savedFileName,
          imageContentType,
          imageFileSize,
          id,
        ],
      );
    } else {
      const [orderRows] = await dbConnection.execute(
        "SELECT COALESCE(MAX(sort_order), 0) + 1 AS nextSortOrder FROM destination_carousel_slides",
      );
      const sortOrder = Number(orderRows[0].nextSortOrder) || 1;
      const [result] = await dbConnection.execute(
        `INSERT INTO destination_carousel_slides
          (location, title, description, button_label, image_file_name,
           image_content_type, image_file_size, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          location,
          title,
          description,
          buttonLabel,
          savedFileName,
          imageContentType,
          imageFileSize,
          sortOrder,
        ],
      );
      slideId = result.insertId;
    }

    await dbConnection.commit();
    if (previousFileName && previousFileName !== savedFileName) {
      try {
        await removeStoredImageIfUnreferenced(getDb(), previousFileName);
      } catch (cleanupError) {
        console.error("Unable to clean up replaced Carousel image", cleanupError);
      }
    }

    return NextResponse.json(
      { message: existing ? "บันทึกการแก้ไขสไลด์แล้ว" : "เพิ่มสไลด์แล้ว", id: slideId },
      { status: existing ? 200 : 201 },
    );
  } catch (error) {
    if (dbConnection) await dbConnection.rollback();
    if (savedImages.length) {
      try {
        await removeStoredShopImages(savedImages.map((image) => image.fileName));
      } catch (cleanupError) {
        console.error("Unable to clean up Carousel image after save failure", cleanupError);
      }
    }
    console.error("Unable to save destination carousel slide", error);
    return NextResponse.json({ message: "ไม่สามารถบันทึกสไลด์ Carousel ได้" }, { status: 500 });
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
    return NextResponse.json({ message: "ไม่พบสไลด์ที่ต้องการลบ" }, { status: 400 });
  }

  let dbConnection;
  let imageFileName = null;
  try {
    dbConnection = await getDb().getConnection();
    await dbConnection.beginTransaction();
    const [slides] = await dbConnection.execute(
      `SELECT image_file_name AS imageFileName
       FROM destination_carousel_slides
       WHERE id = ?
       FOR UPDATE`,
      [id],
    );
    if (!slides.length) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "ไม่พบสไลด์นี้" }, { status: 404 });
    }
    imageFileName = slides[0].imageFileName;
    await dbConnection.execute("DELETE FROM destination_carousel_slides WHERE id = ?", [id]);
    await dbConnection.commit();

    if (imageFileName) {
      try {
        await removeStoredImageIfUnreferenced(getDb(), imageFileName);
      } catch (cleanupError) {
        console.error("Unable to clean up deleted Carousel image", cleanupError);
      }
    }
    return NextResponse.json({ message: "ลบสไลด์แล้ว" });
  } catch (error) {
    if (dbConnection) await dbConnection.rollback();
    console.error("Unable to delete destination carousel slide", error);
    return NextResponse.json({ message: "ไม่สามารถลบสไลด์ได้" }, { status: 500 });
  } finally {
    dbConnection?.release();
  }
}
