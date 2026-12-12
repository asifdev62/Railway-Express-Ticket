import type { Metadata } from "next";

import { RoleManager } from "./_components/role-manager";

export const metadata: Metadata = {
  title: "Users & Roles | Railway Ticket Express",
  description: "Manage passenger, operator, and admin access.",
};

export default function UsersPage() {
  return <RoleManager />;
}
