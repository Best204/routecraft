import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { authorize } from "@/lib/session";

const categories = ["general", "exam", "event"];

function parseId(id) {
  const parsed = Number(id);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function PATCH(request, context) {
  const { response } = await authorize("news:update");
  if (response) return response;

  const id = parseId((await context.params).id);
  if (!id) return NextResponse.json({ message: "Invalid news id" }, { status: 400 });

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
  if (!title || title.length > 255 || !content || content.length > 16000 || !categories.includes(body.category)) {
    return NextResponse.json({ message: "Provide a title, content, and valid category" }, { status: 400 });
  }

  try {
    const [result] = await getDb().execute(
      "UPDATE news SET title = ?, content = ?, category = ? WHERE id = ?",
      [title, content, body.category, id],
    );
    if (!result.affectedRows) {
      const [rows] = await getDb().execute("SELECT id FROM news WHERE id = ?", [id]);
      if (!rows.length) return NextResponse.json({ message: "News not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "News updated" });
  } catch (error) {
    console.error("Unable to update news", error);
    return NextResponse.json({ message: "Unable to update news" }, { status: 500 });
  }
}

export async function DELETE(_request, context) {
  const { response } = await authorize("news:delete");
  if (response) return response;

  const id = parseId((await context.params).id);
  if (!id) return NextResponse.json({ message: "Invalid news id" }, { status: 400 });

  try {
    const [result] = await getDb().execute("DELETE FROM news WHERE id = ?", [id]);
    if (!result.affectedRows) return NextResponse.json({ message: "News not found" }, { status: 404 });
    return NextResponse.json({ message: "News deleted" });
  } catch (error) {
    console.error("Unable to delete news", error);
    return NextResponse.json({ message: "Unable to delete news" }, { status: 500 });
  }
}
