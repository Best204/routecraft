import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "../session";
import { hasPermission } from "../permissions";

export const requireRoutecraftUser = cache(async () => {
  const user = await getSessionUser();
  if (!user || !hasPermission(user.role, "routecraft:plan")) {
    redirect("/login");
  }
  return user;
});

export const requireRoutecraftAdmin = cache(async () => {
  const user = await requireRoutecraftUser();
  if (!hasPermission(user.role, "routecraft:places:manage")) {
    redirect("/");
  }
  return user;
});

export const requireShopReviewer = cache(async () => {
  const user = await getSessionUser();
  if (!user || !hasPermission(user.role, "shops:review")) {
    redirect("/");
  }
  return user;
});
