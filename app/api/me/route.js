import { connection, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";

export async function GET() {
  await connection();
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Unable to read session", error);
    return NextResponse.json({ message: "Unable to load session" }, { status: 500 });
  }
}
