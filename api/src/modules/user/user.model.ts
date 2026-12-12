import type { Document, ObjectId } from "mongodb";

export const userRoles = ["passenger", "operator", "admin"] as const;

export type UserRole = (typeof userRoles)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (userRoles as readonly string[]).includes(value);
}

/**
 * Better Auth owns the `user` collection, so this mirrors only the fields the
 * dashboard needs to read and write. `role` is server-owned and defaults to
 * `passenger` at sign-up.
 */
export interface UserDocument extends Document {
  _id: ObjectId;
  name?: string;
  email?: string;
  role?: string;
  emailVerified?: boolean;
  image?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  image: string | null;
  createdAt: string | null;
}

export interface UserPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UserListResult {
  data: UserDto[];
  pagination: UserPagination;
}
