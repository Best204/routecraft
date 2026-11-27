import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { setAuthCookie, signToken } from "@/lib/auth";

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

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ message: "Email and password are required" }, { status: 400 });
  }

  try {
    const [users] = await getDb().execute(
      "SELECT id, email, password, fullname, role FROM users WHERE email = ? LIMIT 1",
      [email],
    );
    const user = users[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json({ message: "Email or password is incorrect" }, { status: 401 });
    }

    const token = await signToken(user);
    const response = NextResponse.json({
      message: "Login successful",
      user: { id: user.id, email: user.email, fullname: user.fullname, role: user.role },
    });
    return setAuthCookie(response, token);
  } catch (error) {
    console.error("Login failed", error);
    return NextResponse.json({ message: "Unable to log in right now" }, { status: 500 });
  }
}
