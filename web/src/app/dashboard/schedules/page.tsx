import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Schedules | Railway Ticket Express",
};

export default async function SchedulesPage() {
  await requireRole(["admin", "operator"]);

  return (
    <ModulePlaceholder
      title="Schedules"
      description="Review published departures, assign trains and routes, and update schedule status."
    />
  );
}
