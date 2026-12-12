import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { RoleManager } from "./_components/role-manager";

export const metadata: Metadata = {
  title: "Users & Roles | Railway Ticket Express",
  description: "Manage passenger, operator, and admin access.",
};

export default async function UsersPage() {
  await requireRole(["admin"]);

  return <RoleManager />;
}
