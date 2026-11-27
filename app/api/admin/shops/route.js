import { connection, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";
import { removeStoredShopImages, shopImageUrl } from "@/lib/shops";

export async function GET() {
  await connection();
  const { response } = await authorize("shops:review");
  if (response) return response;

  try {
    const db = getDb();
    const [applications] = await db.execute(
      `SELECT a.id, a.owner_id AS ownerId, a.name, a.description, a.address, a.phone,
              a.opening_hours AS openingHours, a.website, a.latitude, a.longitude,
              a.submitted_at AS submittedAt, u.fullname AS ownerName, u.email AS ownerEmail
       FROM shop_applications a
       JOIN users u ON u.id = a.owner_id
       WHERE a.status = 'pending'
       ORDER BY a.submitted_at, a.id`,
    );
    if (!applications.length) return NextResponse.json({ applications: [] });

    const [images] = await db.execute(
      `SELECT id, application_id AS applicationId, file_name AS fileName
       FROM shop_application_images
       WHERE application_id IN (${applications.map(() => "?").join(",")})
       ORDER BY sort_order, id`,
      applications.map((application) => application.id),
    );
    const imagesByApplication = new Map(applications.map((application) => [application.id, []]));
    for (const image of images) {
      imagesByApplication.get(image.applicationId)?.push({
        id: image.id,
        url: shopImageUrl(image.fileName),
      });
    }

    return NextResponse.json({
      applications: applications.map((application) => ({
        ...application,
        latitude: Number(application.latitude),
        longitude: Number(application.longitude),
        images: imagesByApplication.get(application.id) || [],
      })),
    });
  } catch (error) {
    console.error("Unable to load pending shop applications", error);
    return NextResponse.json({ message: "ไม่สามารถโหลดคำขอร้านค้าได้" }, { status: 500 });
  }
}

async function removeUnreferencedImages(db, fileNames) {
  const unused = [];
  for (const fileName of new Set(fileNames)) {
    const [rows] = await db.execute(
      `SELECT
        (SELECT COUNT(*) FROM shop_images WHERE file_name = ?) +
        (SELECT COUNT(*) FROM shop_application_images WHERE file_name = ?) AS referenceCount`,
      [fileName, fileName],
    );
    if (Number(rows[0].referenceCount) === 0) unused.push(fileName);
  }
  await removeStoredShopImages(unused);
}

export async function PATCH(request) {
  const { user, response } = await authorize("shops:review");
  if (response) return response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "ข้อมูลคำขอไม่ถูกต้อง" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "ข้อมูลคำขอไม่ถูกต้อง" }, { status: 400 });
  }

  const applicationId = Number(body.applicationId);
  const decision = body.decision;
  const rejectionReason = typeof body.rejectionReason === "string" ? body.rejectionReason.trim() : "";
  if (
    !Number.isSafeInteger(applicationId) ||
    applicationId < 1 ||
    !["approve", "reject"].includes(decision) ||
    rejectionReason.length > 1000
  ) {
    return NextResponse.json({ message: "ข้อมูลการพิจารณาไม่ถูกต้อง" }, { status: 400 });
  }

  const db = getDb();
  let dbConnection;
  let filesToCleanup = [];
  try {
    dbConnection = await db.getConnection();
    await dbConnection.beginTransaction();
    const [applications] = await dbConnection.execute(
      `SELECT *
       FROM shop_applications
       WHERE id = ?
       FOR UPDATE`,
      [applicationId],
    );
    const application = applications[0];
    if (!application) {
      await dbConnection.rollback();
      return NextResponse.json({ message: "ไม่พบคำขอร้านค้านี้" }, { status: 404 });
    }
    if (application.status !== "pending") {
      await dbConnection.rollback();
      return NextResponse.json({ message: "คำขอนี้ได้รับการพิจารณาแล้ว" }, { status: 409 });
    }

    const [images] = await dbConnection.execute(
      `SELECT file_name AS fileName, content_type AS contentType, file_size AS fileSize
       FROM shop_application_images
       WHERE application_id = ?
       ORDER BY sort_order, id`,
      [applicationId],
    );

    if (decision === "approve") {
      const [users] = await dbConnection.execute(
        "SELECT id, role FROM users WHERE id = ? FOR UPDATE",
        [application.owner_id],
      );
      if (!users.length || !["member", "shop"].includes(users[0].role)) {
        await dbConnection.rollback();
        return NextResponse.json(
          { message: "สถานะบัญชีเปลี่ยนไป ไม่สามารถอนุมัติคำขอนี้ได้" },
          { status: 409 },
        );
      }

      const values = [
        application.name,
        application.description,
        application.address,
        application.phone,
        application.opening_hours,
        application.website,
        application.latitude,
        application.longitude,
      ];
      const [shops] = await dbConnection.execute(
        "SELECT id FROM shops WHERE owner_id = ? LIMIT 1 FOR UPDATE",
        [application.owner_id],
      );
      let shopId;
      if (shops.length) {
        shopId = shops[0].id;
        const [oldImages] = await dbConnection.execute(
          "SELECT file_name AS fileName FROM shop_images WHERE shop_id = ?",
          [shopId],
        );
        filesToCleanup.push(...oldImages.map((image) => image.fileName));
        await dbConnection.execute(
          `UPDATE shops
           SET name = ?, description = ?, address = ?, phone = ?, opening_hours = ?,
               website = ?, latitude = ?, longitude = ?
           WHERE id = ?`,
          [...values, shopId],
        );
        await dbConnection.execute("DELETE FROM shop_images WHERE shop_id = ?", [shopId]);
      } else {
        const [result] = await dbConnection.execute(
          `INSERT INTO shops
            (owner_id, name, description, address, phone, opening_hours, website, latitude, longitude)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [application.owner_id, ...values],
        );
        shopId = result.insertId;
      }

      for (const [sortOrder, image] of images.entries()) {
        await dbConnection.execute(
          `INSERT INTO shop_images (shop_id, file_name, content_type, file_size, sort_order)
           VALUES (?, ?, ?, ?, ?)`,
          [shopId, image.fileName, image.contentType, image.fileSize, sortOrder],
        );
      }
      await dbConnection.execute(
        "DELETE FROM shop_application_images WHERE application_id = ?",
        [applicationId],
      );
      await dbConnection.execute(
        "UPDATE users SET role = 'shop' WHERE id = ?",
        [application.owner_id],
      );
      await dbConnection.execute(
        `UPDATE shop_applications
         SET status = 'approved', reviewed_at = CURRENT_TIMESTAMP, reviewed_by = ?,
             rejection_reason = NULL
         WHERE id = ?`,
        [user.id, applicationId],
      );
    } else {
      filesToCleanup.push(...images.map((image) => image.fileName));
      await dbConnection.execute(
        `UPDATE shop_applications
         SET status = 'rejected', reviewed_at = CURRENT_TIMESTAMP, reviewed_by = ?,
             rejection_reason = ?
         WHERE id = ?`,
        [user.id, rejectionReason || null, applicationId],
      );
      await dbConnection.execute(
        "DELETE FROM shop_application_images WHERE application_id = ?",
        [applicationId],
      );
    }

    await dbConnection.commit();
    try {
      await removeUnreferencedImages(db, filesToCleanup);
    } catch (cleanupError) {
      console.error("Unable to clean up outdated shop images", cleanupError);
    }
    return NextResponse.json({
      message: decision === "approve" ? "อนุมัติข้อมูลร้านค้าแล้ว" : "ปฏิเสธคำขอร้านค้าแล้ว",
    });
  } catch (error) {
    if (dbConnection) await dbConnection.rollback();
    console.error("Unable to review shop application", error);
    return NextResponse.json({ message: "ไม่สามารถบันทึกผลการพิจารณาได้" }, { status: 500 });
  } finally {
    dbConnection?.release();
  }
}
