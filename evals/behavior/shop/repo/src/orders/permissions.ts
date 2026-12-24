type Role = "ADMIN" | "SUPPORT" | "CUSTOMER";

const ORDER_PERMISSIONS: Record<Role, string[]> = {
  ADMIN: ["read", "update", "cancel", "refund"],
  SUPPORT: ["read", "update"],
  CUSTOMER: ["read"],
};

export const canAccessOrder = (role: Role, action: string) => ORDER_PERMISSIONS[role].includes(action);
