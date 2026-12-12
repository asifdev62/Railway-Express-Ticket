import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Stations | Railway Ticket Express",
};

export default async function StationsPage() {
  await requireRole(["admin"]);

  return (
    <ModulePlaceholder
      title="Stations"
      description="Create and edit station codes, cities, timezones, and active status. This screen will connect to the admin catalog API."
    />
  );
}
