const rolePermissions = {
  member: ["news:read", "routecraft:plan", "routecraft:save", "shops:apply"],
  staff: ["news:read", "news:create", "news:update", "routecraft:plan", "routecraft:save", "staff:manage", "reviews:moderate"],
  shop: ["news:read", "routecraft:plan", "routecraft:save", "shops:apply", "shops:manage"],
  admin: [
    "news:read",
    "news:create",
    "news:update",
    "news:delete",
    "users:manage",
    "routecraft:plan",
    "routecraft:save",
    "routecraft:places:manage",
    "reviews:moderate",
    "analytics:read",
    "shops:review",
  ],
};

export const roles = ["member", "staff", "admin", "shop"];
export const assignableRoles = ["member", "staff", "admin"];

export function hasPermission(role, permission) {
  return rolePermissions[role]?.includes(permission) ?? false;
}
