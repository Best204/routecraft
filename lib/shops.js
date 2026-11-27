import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_SHOP_IMAGES = 10;
export const MAX_SHOP_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_SHOP_UPLOAD_SIZE = MAX_SHOP_IMAGE_SIZE * MAX_SHOP_IMAGES + 1024 * 1024;

const imageDirectory = path.resolve(process.cwd(), "data", "shop-images");
const imageFormats = {
  "image/jpeg": { extension: "jpg", signature: (buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff },
  "image/png": { extension: "png", signature: (buffer) => buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/webp": {
    extension: "webp",
    signature: (buffer) =>
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP",
  },
};

export async function prepareShopImages(files) {
  const prepared = [];
  for (const file of files) {
    if (!file || typeof file.arrayBuffer !== "function" || file.size < 1) {
      throw new Error("ไฟล์รูปภาพไม่ถูกต้อง");
    }
    if (file.size > MAX_SHOP_IMAGE_SIZE) {
      throw new Error("รูปแต่ละภาพต้องมีขนาดไม่เกิน 5 MB");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length > MAX_SHOP_IMAGE_SIZE) {
      throw new Error("รูปแต่ละภาพต้องมีขนาดไม่เกิน 5 MB");
    }
    const format = Object.entries(imageFormats).find(([, value]) => value.signature(buffer));
    if (!format || (file.type && file.type !== format[0])) {
      throw new Error("รองรับเฉพาะไฟล์ภาพ JPEG, PNG และ WebP ที่ถูกต้อง");
    }

    prepared.push({
      buffer,
      contentType: format[0],
      fileSize: buffer.length,
      fileName: `${randomUUID()}.${format[1].extension}`,
    });
  }
  return prepared;
}

export async function savePreparedShopImages(images) {
  const saved = [];
  try {
    await mkdir(imageDirectory, { recursive: true });
    for (const image of images) {
      await writeFile(path.join(imageDirectory, image.fileName), image.buffer, { flag: "wx" });
      saved.push(image);
    }
    return saved;
  } catch (error) {
    await removeStoredShopImages(saved.map((image) => image.fileName));
    throw error;
  }
}

export function getShopImagePath(fileName) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(fileName)) {
    throw new Error("Invalid shop image filename");
  }
  return path.join(imageDirectory, fileName);
}

export async function removeStoredShopImages(fileNames) {
  for (const fileName of fileNames) {
    try {
      await unlink(getShopImagePath(fileName));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}

export async function removeStoredImageIfUnreferenced(db, fileName) {
  const [rows] = await db.execute(
    `SELECT
       (SELECT COUNT(*) FROM shop_images WHERE file_name = ?) +
       (SELECT COUNT(*) FROM shop_application_images WHERE file_name = ?) +
       (SELECT COUNT(*) FROM destination_carousel_slides WHERE image_file_name = ?) +
       (SELECT COUNT(*) FROM homepage_gallery_images WHERE image_file_name = ?) AS referenceCount`,
    [fileName, fileName, fileName, fileName],
  );
  if (Number(rows[0].referenceCount) === 0) {
    await removeStoredShopImages([fileName]);
  }
}

export function shopImageUrl(fileName) {
  return `/api/shops/images/${encodeURIComponent(fileName)}`;
}
