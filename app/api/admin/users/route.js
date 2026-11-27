import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { assignableRoles } from "@/lib/permissions";
import { authorize } from "@/lib/session";

export async function GET() {
  await connection();
  const { response } = await authorize("users:manage");
  if (response) return response;

  try {
    const [users] = await getDb().execute(
      "SELECT id, email, fullname, role, created_at FROM users ORDER BY id",
    );
    return NextResponse.json({ users });
  } catch (error) {
    console.error("Unable to load users", error);
    return NextResponse.json({ message: "Unable to load users" }, { status: 500 });
  }
}

export async function PATCH(request) {
  const authorization = await authorize("users:manage");
  if (authorization.response) return authorization.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }
  const id = Number(body.id);
  if (!Number.isSafeInteger(id) || id < 1 || !assignableRoles.includes(body.role)) {
    return NextResponse.json({ message: "Provide a valid user id and role" }, { status: 400 });
  }
  if (id === authorization.user.id && body.role !== "admin") {
    return NextResponse.json({ message: "You cannot remove your own admin role" }, { status: 400 });
  }

  const db = getDb();
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [targets] = await connection.execute("SELECT id, role FROM users WHERE id = ? FOR UPDATE", [id]);
    if (!targets.length) {
      await connection.rollback();
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }
    if (targets[0].role === "shop") {
      await connection.rollback();
      return NextResponse.json(
        { message: "Shop role is managed through shop application approvals" },
        { status: 409 },
      );
    }
    if (targets[0].role === "admin" && body.role !== "admin") {
      const [admins] = await connection.execute("SELECT COUNT(*) AS count FROM users WHERE role = 'admin'");
      if (admins[0].count <= 1) {
        await connection.rollback();
        return NextResponse.json({ message: "At least one admin account must remain" }, { status: 409 });
      }
    }
    await connection.execute("UPDATE users SET role = ? WHERE id = ?", [body.role, id]);
    await connection.commit();
    return NextResponse.json({ message: "User role updated" });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error("Unable to update user role", error);
    return NextResponse.json({ message: "Unable to update user role" }, { status: 500 });
  } finally {
    connection?.release();
  }
}
