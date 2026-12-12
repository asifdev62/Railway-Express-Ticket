import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Bookings | Railway Ticket Express",
};

export default async function DashboardBookingsPage() {
  await requireRole(["admin", "operator"]);

  return (
    <ModulePlaceholder
      title="Bookings"
      description="Search bookings by reference or status and review booking details. Status changes will be added for admins."
    />
  );
}
