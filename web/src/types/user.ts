export const userRoles = ["passenger", "operator", "admin"] as const;

export type UserRole = (typeof userRoles)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (userRoles as readonly string[]).includes(value);
}

export const userRoleLabels: Record<UserRole, string> = {
  passenger: "Passenger",
  operator: "Operator",
  admin: "Admin",
};

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  image: string | null;
  createdAt: string | null;
}

export interface UserListResponse {
  data: AdminUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
