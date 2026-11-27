import { connection, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";
import {
  MAX_SHOP_IMAGES,
  MAX_SHOP_IMAGE_SIZE,
  MAX_SHOP_UPLOAD_SIZE,
  inspectUploadedShopImages,
  prepareShopImages,
  removeStoredShopImages,
  savePreparedShopImages,
  shopImageUrl,
} from "@/lib/shops";

function getText(formData, name) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function parseProfile(formData) {
  const latitude = getText(formData, "latitude");
  const longitude = getText(formData, "longitude");
  const profile = {
    name: getText(formData, "name"),
    description: getText(formData, "description"),
    address: getText(formData, "address"),
    phone: getText(formData, "phone"),
    openingHours: getText(formData, "openingHours"),
    website: getText(formData, "website"),
    latitude: Number(latitude),
    longitude: Number(longitude),
  };

  const websiteIsValid = !profile.website || (() => {
    try {
      const url = new URL(profile.website);
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  })();

  if (
    !profile.name ||
    profile.name.length > 255 ||
    profile.description.length > 2000 ||
    profile.address.length > 255 ||
    profile.phone.length > 50 ||
    profile.openingHours.length > 255 ||
    profile.website.length > 500 ||
    !websiteIsValid ||
    !latitude ||
    !longitude ||
    !Number.isFinite(profile.latitude) ||
    profile.latitude < -90 ||
    profile.latitude > 90 ||
    !Number.isFinite(profile.longitude) ||
    profile.longitude < -180 ||
    profile.longitude > 180
  ) {
    return null;
  }

  return profile;
}

function parseRetainedImageIds(value) {
  let ids;
  try {
    ids = JSON.parse(value || "[]");
  } catch {
    return null;
  }
  if (
    !Array.isArray(ids) ||
    ids.some((id) => !Number.isSafeInteger(id) || id < 1) ||
    new Set(ids).size !== ids.length
  ) {
    return null;
  }
  return ids;
}

function parseUploadedImageNames(value) {
  let fileNames;
  try {
    fileNames = JSON.parse(value || "[]");
  } catch {
    return null;
  }
  if (
    !Array.isArray(fileNames) ||
    fileNames.some((fileName) => typeof fileName !== "string" || !fileName) ||
    new Set(fileNames).size !== fileNames.length
  ) {
    return null;
  }
  return fileNames;
}

function presentImages(images) {
  return images.map((image) => ({
    id: image.id,
    url: shopImageUrl(image.fileName),
  }));
}

export async function GET() {
  await connection();
  const { user, response } = await authorize("shops:apply");
  if (response) return response;

  try {
    const db = getDb();
    const [shops] = await db.execute(
      `SELECT id, name, description, address, phone, opening_hours AS openingHours,
              website, latitude, longitude, created_at AS createdAt
       FROM shops
       WHERE owner_id = ?
       LIMIT 1`,
      [user.id],
    );
    let shop = shops[0] || null;

    if (shop) {
      const [images] = await db.execute(
        `SELECT id, file_name AS fileName
         FROM shop_images
         WHERE shop_id = ?
         ORDER BY sort_order, id`,
        [shop.id],
      );
      shop = {
        ...shop,
        latitude: Number(shop.latitude),
        longitude: Number(shop.longitude),
        images: presentImages(images),
      };
    }

    const [applications] = await db.execute(
      `SELECT id, name, description, address, phone, opening_hours AS openingHours,
              website, latitude, longitude, status, rejection_reason AS rejectionReason,
              submitted_at AS submittedAt
       FROM shop_applications
       WHERE owner_id = ?
       ORDER BY id DESC
       LIMIT 1`,
      [user.id],
    );
    let application = applications[0] || null;
    if (application) {
      application = {
        ...application,
        latitude: Number(application.latitude),
        longitude: Number(application.longitude),
        images: [],
      };
      if (application.status === "pending") {
        const [images] = await db.execute(
          `SELECT id, file_name AS fileName
           FROM shop_application_images
           WHERE application_id = ?
           ORDER BY sort_order, id`,
          [application.id],
        );
        application.images = presentImages(images);
      }
    }

    return NextResponse.json({ shop, application });
  } catch (error) {
    console.error("Unable to load the current user's shop", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดข้อมูลร้านของคุณได้" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, response } = await authorize("shops:apply");
  if (response) return response;

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_SHOP_UPLOAD_SIZE) {
    return NextResponse.json({ message: "ขนาดไฟล์รวมเกินขีดจำกัดที่อนุญาต" }, { status: 413 });
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ message: "ข้อมูลคำขอไม่ถูกต้อง" }, { status: 400 });
  }

  const profile = parseProfile(formData);
  const retainedImageIds = parseRetainedImageIds(getText(formData, "retainedImageIds"));
  const uploadedImageNames = parseUploadedImageNames(getText(formData, "uploadedImageNames"));
  const uploadEntries = formData.getAll("images");
  if (
    !profile ||
    !retainedImageIds ||
    !uploadedImageNames ||
    uploadEntries.some((entry) => typeof entry === "string") ||
    uploadEntries.length + uploadedImageNames.length + retainedImageIds.length > MAX_SHOP_IMAGES ||
    uploadEntries.some((file) => file.size > MAX_SHOP_IMAGE_SIZE)
  ) {
    return NextResponse.json(
      { message: "โปรดตรวจสอบข้อมูลร้าน พิกัด และจำนวนรูป (สูงสุด 10 ภาพ)" },
      { status: 400 },
    );
  }

  let preparedImages;
  let uploadedImages;
  try {
    preparedImages = await prepareShopImages(uploadEntries);
    uploadedImages = await inspectUploadedShopImages(uploadedImageNames, user.id);
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 400 });
  }

  let dbConnection;
  let savedImages = [];
  try {
    dbConnection = await getDb().getConnection();
    await dbConnection.beginTransaction();

    const [users] = await dbConnection.execute(
      "SELECT id, role FROM users WHERE id = ? FOR UPDATE",
      [user.id],
    );
    if (!users.length || !["member", "shop"].includes(users[0].role)) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "บัญชีนี้ไม่สามารถส่งคำขอร้านค้าได้" }, { status: 403 });
    }

    const [pendingApplications] = await dbConnection.execute(
      `SELECT id
       FROM shop_applications
       WHERE owner_id = ? AND status = 'pending'
       LIMIT 1
       FOR UPDATE`,
      [user.id],
    );
    if (pendingApplications.length) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "มีคำขอร้านค้าที่กำลังรออนุมัติอยู่แล้ว" }, { status: 409 });
    }

    const [shops] = await dbConnection.execute(
      "SELECT id FROM shops WHERE owner_id = ? LIMIT 1 FOR UPDATE",
      [user.id],
    );
    const shop = shops[0] || null;
    if (users[0].role === "shop" && !shop) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "ไม่พบข้อมูลร้านที่เชื่อมกับบัญชีนี้" }, { status: 409 });
    }
    if (retainedImageIds.length && !shop) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "ไม่พบรูปเดิมที่ต้องการเก็บไว้" }, { status: 400 });
    }

    let retainedImages = [];
    if (retainedImageIds.length) {
      const [currentImages] = await dbConnection.execute(
        `SELECT id, file_name AS fileName, content_type AS contentType, file_size AS fileSize
         FROM shop_images
         WHERE shop_id = ?
         ORDER BY sort_order, id`,
        [shop.id],
      );
      const currentImagesById = new Map(currentImages.map((image) => [image.id, image]));
      retainedImages = retainedImageIds.map((id) => currentImagesById.get(id));
      if (retainedImages.some((image) => !image)) {
        await dbConnection.rollback();
        return NextResponse.json({ message: "รายการรูปเดิมไม่ถูกต้อง" }, { status: 400 });
      }
    }

    const [result] = await dbConnection.execute(
      `INSERT INTO shop_applications
        (owner_id, name, description, address, phone, opening_hours, website, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        profile.name,
        profile.description,
        profile.address,
        profile.phone,
        profile.openingHours,
        profile.website,
        profile.latitude,
        profile.longitude,
      ],
    );
    const applicationId = result.insertId;
    savedImages = await savePreparedShopImages(preparedImages);
    const applicationImages = [
      ...retainedImages,
      ...uploadedImages,
      ...savedImages.map((image) => ({
        fileName: image.fileName,
        contentType: image.contentType,
        fileSize: image.fileSize,
      })),
    ];
    for (const [sortOrder, image] of applicationImages.entries()) {
      await dbConnection.execute(
        `INSERT INTO shop_application_images
          (application_id, file_name, content_type, file_size, sort_order)
         VALUES (?, ?, ?, ?, ?)`,
        [applicationId, image.fileName, image.contentType, image.fileSize, sortOrder],
      );
    }

    await dbConnection.commit();
    return NextResponse.json(
      { message: "ส่งข้อมูลร้านค้าให้ผู้ดูแลตรวจสอบแล้ว", applicationId },
      { status: 201 },
    );
  } catch (error) {
    if (dbConnection) await dbConnection.rollback();
    if (savedImages.length) {
      try {
        await removeStoredShopImages(savedImages.map((image) => image.fileName));
      } catch (cleanupError) {
        console.error("Unable to clean up uploaded shop images after submission failure", cleanupError);
      }
    }
    console.error("Unable to submit shop application", error);
    return NextResponse.json({ message: "ไม่สามารถส่งข้อมูลร้านค้าได้" }, { status: 500 });
  } finally {
    dbConnection?.release();
  }
}
