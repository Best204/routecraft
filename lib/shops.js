import { randomUUID } from "node:crypto";
import { BlobNotFoundError, del, get, put } from "@vercel/blob";

export const MAX_SHOP_IMAGES = 10;
export const MAX_SHOP_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_SHOP_UPLOAD_SIZE = MAX_SHOP_IMAGE_SIZE * MAX_SHOP_IMAGES + 1024 * 1024;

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

function getImageFormat(buffer, contentType) {
  const format = Object.entries(imageFormats).find(([, value]) => value.signature(buffer));
  if (!format || (contentType && contentType !== format[0])) {
    throw new Error("รองรับเฉพาะไฟล์ภาพ JPEG, PNG และ WebP ที่ถูกต้อง");
  }
  return format;
}

function isValidImageFileName(fileName) {
  return /^(?:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|shop-\d+-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.(jpg|png|webp)$/i.test(fileName);
}

function isOwnedShopImageFileName(fileName, ownerId) {
  return new RegExp(
    `^shop-${String(ownerId)}-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(jpg|png|webp)$`,
    "i",
  ).test(fileName);
}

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
    const format = getImageFormat(buffer, file.type);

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
    for (const image of images) {
      await put(image.fileName, image.buffer, {
        access: "private",
        contentType: image.contentType,
        addRandomSuffix: false,
        allowOverwrite: false,
      });
      saved.push(image);
    }
    return saved;
  } catch (error) {
    await removeStoredShopImages(saved.map((image) => image.fileName));
    throw error;
  }
}

export async function inspectUploadedShopImages(fileNames, ownerId) {
  const images = [];
  for (const fileName of fileNames) {
    if (!isOwnedShopImageFileName(fileName, ownerId)) {
      throw new Error("รายการรูปภาพที่อัปโหลดไม่ถูกต้อง");
    }

    const storedImage = await get(fileName, { access: "private", useCache: false });
    if (!storedImage || storedImage.statusCode !== 200) {
      throw new Error("ไม่พบไฟล์รูปภาพที่อัปโหลด");
    }

    const buffer = Buffer.from(await new Response(storedImage.stream).arrayBuffer());
    if (buffer.length < 1 || buffer.length > MAX_SHOP_IMAGE_SIZE) {
      throw new Error("รูปแต่ละภาพต้องมีขนาดไม่เกิน 5 MB");
    }
    const format = getImageFormat(buffer, storedImage.blob.contentType);
    images.push({
      fileName,
      contentType: format[0],
      fileSize: buffer.length,
    });
  }
  return images;
}

export async function getStoredShopImage(fileName) {
  if (!isValidImageFileName(fileName)) {
    throw new Error("Invalid shop image filename");
  }
  return get(fileName, { access: "private" });
}

export async function removeStoredShopImages(fileNames) {
  for (const fileName of fileNames) {
    if (!isValidImageFileName(fileName)) {
      throw new Error("Invalid shop image filename");
    }
    try {
      await del(fileName, { access: "private" });
    } catch (error) {
      if (!(error instanceof BlobNotFoundError)) throw error;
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
