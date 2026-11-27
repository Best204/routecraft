import { randomUUID } from "node:crypto";
import { issueSignedToken, presignUrl } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";
import {
  MAX_SHOP_IMAGE_SIZE,
  removeStoredImageIfUnreferenced,
} from "@/lib/shops";

const imageExtensions = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function isOwnedUpload(fileName, ownerId) {
  return new RegExp(
    `^shop-${String(ownerId)}-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(jpg|png|webp)$`,
    "i",
  ).test(fileName);
}

export async function POST(request) {
  const { user, response } = await authorize("shops:apply");
  if (response) return response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "ข้อมูลอัปโหลดไม่ถูกต้อง" }, { status: 400 });
  }

  const contentType = body?.contentType;
  const fileSize = Number(body?.fileSize);
  const extension = imageExtensions[contentType];
  if (
    !extension ||
    !Number.isSafeInteger(fileSize) ||
    fileSize < 1 ||
    fileSize > MAX_SHOP_IMAGE_SIZE
  ) {
    return NextResponse.json(
      { message: "รองรับเฉพาะภาพ JPEG, PNG หรือ WebP ขนาดไม่เกิน 5 MB" },
      { status: 400 },
    );
  }

  const fileName = `shop-${user.id}-${randomUUID()}.${extension}`;
  const validUntil = Date.now() + 5 * 60 * 1000;
  try {
    const token = await issueSignedToken({
      pathname: fileName,
      operations: ["put"],
      allowedContentTypes: [contentType],
      maximumSizeInBytes: MAX_SHOP_IMAGE_SIZE,
      validUntil,
    });
    const { presignedUrl } = await presignUrl(token, {
      operation: "put",
      pathname: fileName,
      access: "private",
      allowedContentTypes: [contentType],
      maximumSizeInBytes: MAX_SHOP_IMAGE_SIZE,
      addRandomSuffix: false,
      allowOverwrite: false,
      validUntil,
    });
    return NextResponse.json({ fileName, uploadUrl: presignedUrl, contentType });
  } catch (error) {
    console.error("Unable to create shop image upload URL", error);
    return NextResponse.json({ message: "ไม่สามารถเตรียมการอัปโหลดรูปได้" }, { status: 500 });
  }
}

export async function DELETE(request) {
  const { user, response } = await authorize("shops:apply");
  if (response) return response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "ข้อมูลลบรูปไม่ถูกต้อง" }, { status: 400 });
  }

  const fileNames = body?.fileNames;
  if (
    !Array.isArray(fileNames) ||
    fileNames.length > 10 ||
    fileNames.some((fileName) => typeof fileName !== "string" || !isOwnedUpload(fileName, user.id)) ||
    new Set(fileNames).size !== fileNames.length
  ) {
    return NextResponse.json({ message: "รายการรูปภาพไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const db = getDb();
    for (const fileName of fileNames) {
      await removeStoredImageIfUnreferenced(db, fileName);
    }
    return NextResponse.json({ message: "ลบไฟล์ที่ไม่ได้บันทึกแล้ว" });
  } catch (error) {
    console.error("Unable to clean up uploaded shop images", error);
    return NextResponse.json({ message: "ไม่สามารถลบไฟล์ชั่วคราวได้" }, { status: 500 });
  }
}
