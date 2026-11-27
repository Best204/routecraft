import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export async function proxy(request) {
  try {
    const user = await verifyToken(request.cookies.get("token")?.value);
    if (!user) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    if (
      request.nextUrl.pathname.startsWith("/admin") &&
      !hasPermission(user.role, "users:manage")
    ) {
      return NextResponse.redirect(new URL("/news?forbidden=1", request.url));
    }

    if (
      request.nextUrl.pathname.startsWith("/places-admin") &&
      !hasPermission(user.role, "routecraft:places:manage")
    ) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    return NextResponse.next();
  } catch (error) {
    console.error("Unable to verify request session", error);
    return NextResponse.redirect(new URL("/login?error=session", request.url));
  }
}

export const config = {
  matcher: [
    "/",
    "/about/:path*",
    "/create-trip/:path*",
    "/dashboard/:path*",
    "/news/:path*",
    "/admin/:path*",
    "/places-admin/:path*",
    "/planner/:path*",
  ],
};
