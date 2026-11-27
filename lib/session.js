import { cookies } from "next/headers";
import { getDb } from "./db";
import { verifyToken } from "./auth";
import { hasPermission } from "./permissions";

export async function getSessionUser() {
  const cookieStore = await cookies();
  const tokenUser = await verifyToken(cookieStore.get("token")?.value);
  if (!tokenUser) return null;

  const [users] = await getDb().execute(
    "SELECT id, email, fullname, role FROM users WHERE id = ? LIMIT 1",
    [tokenUser.id],
  );
  return users[0] ?? null;
}

export async function authorize(permission) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return {
        user: null,
        response: Response.json({ message: "Unauthorized" }, { status: 401 }),
      };
    }

    if (!hasPermission(user.role, permission)) {
      return {
        user: null,
        response: Response.json({ message: "Forbidden" }, { status: 403 }),
      };
    }

    return {
      user,
      response: null,
    };
  } catch (error) {
    console.error("Authorization check failed", error);
    return {
      user: null,
      response: Response.json({ message: "Unable to verify permissions" }, { status: 500 }),
    };
  }
}
