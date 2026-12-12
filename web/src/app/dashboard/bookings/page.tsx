import type { Metadata } from "next";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Bookings | Railway Ticket Express",
};

export default function DashboardBookingsPage() {
  return (
    <ModulePlaceholder
      title="Bookings"
      description="Search bookings by reference or status and review booking details. Status changes will be added for operators and admins."
    />
  );
}
