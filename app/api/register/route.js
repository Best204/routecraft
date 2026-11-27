import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const fullname = typeof body.fullname === "string" ? body.fullname.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (fullname.length < 2 || fullname.length > 255) {
    return NextResponse.json({ message: "Name must be between 2 and 255 characters" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return NextResponse.json({ message: "Enter a valid email address" }, { status: 400 });
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return NextResponse.json({ message: "Password must be between 8 and 72 characters" }, { status: 400 });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    await getDb().execute(
      "INSERT INTO users (email, password, fullname) VALUES (?, ?, ?)",
      [email, passwordHash, fullname],
    );
    return NextResponse.json({ message: "Registration successful" }, { status: 201 });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return NextResponse.json({ message: "An account with this email already exists" }, { status: 409 });
    }
    console.error("Registration failed", error);
    return NextResponse.json({ message: "Unable to register right now" }, { status: 500 });
  }
}
