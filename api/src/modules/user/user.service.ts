import { ObjectId } from "mongodb";

import { db } from "@/config/db";

import {
  isUserRole,
  type UserDocument,
  type UserDto,
  type UserListResult,
  type UserRole,
} from "./user.model";

const users = db.collection<UserDocument>("user");

const MAX_PAGE_SIZE = 100;

export interface ListUsersOptions {
  page: number;
  limit: number;
  query?: string;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toUserDto(document: UserDocument): UserDto {
  return {
    id: document._id.toHexString(),
    name: document.name?.trim() || "Unnamed user",
    email: document.email ?? "",
    role: isUserRole(document.role) ? document.role : "passenger",
    emailVerified: document.emailVerified === true,
    image: document.image ?? null,
    createdAt: document.createdAt?.toISOString() ?? null,
  };
}

export async function listUsers({ page, limit, query }: ListUsersOptions): Promise<UserListResult> {
  const safeLimit = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);
  const safePage = Math.max(page, 1);
  const search = query?.trim();

  const filter = search
    ? {
        $or: [
          { name: { $regex: escapeRegExp(search), $options: "i" } },
          { email: { $regex: escapeRegExp(search), $options: "i" } },
        ],
      }
    : {};

  const [total, documents] = await Promise.all([
    users.countDocuments(filter),
    users
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .toArray(),
  ]);

  return {
    data: documents.map(toUserDto),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(Math.ceil(total / safeLimit), 1),
    },
  };
}

export async function updateUserRole(id: string, role: UserRole): Promise<UserDto | null> {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const updated = await users.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { role, updatedAt: new Date() } },
    { returnDocument: "after" },
  );

  return updated ? toUserDto(updated) : null;
}
