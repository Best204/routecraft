import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";

const categories = ["general", "exam", "event"];

export async function GET() {
  await connection();
  const { response } = await authorize("news:read");
  if (response) return response;

  try {
    const [news] = await getDb().execute(
      "SELECT id, title, content, category, image_url, created_at FROM news ORDER BY created_at DESC, id DESC",
    );
    return NextResponse.json({ news });
  } catch (error) {
    console.error("Unable to load news", error);
    return NextResponse.json({ message: "Unable to load news" }, { status: 500 });
  }
}

export async function POST(request) {
  const { response } = await authorize("news:create");
  if (response) return response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const category = body.category;
  if (!title || title.length > 255 || !content || content.length > 16000 || !categories.includes(category)) {
    return NextResponse.json({ message: "Provide a title, content, and valid category" }, { status: 400 });
  }

  try {
    const [result] = await getDb().execute(
      "INSERT INTO news (title, content, category) VALUES (?, ?, ?)",
      [title, content, category],
    );
    return NextResponse.json({ id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error("Unable to create news", error);
    return NextResponse.json({ message: "Unable to create news" }, { status: 500 });
  }
}
