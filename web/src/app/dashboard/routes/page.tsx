import type { Metadata } from "next";

import { requireRole } from "@/lib/dashboard-access";

import { ModulePlaceholder } from "../_components/module-placeholder";

export const metadata: Metadata = {
  title: "Routes | Railway Ticket Express",
};

export default async function RoutesPage() {
  await requireRole(["admin"]);

  return (
    <ModulePlaceholder
      title="Routes"
      description="Build routes from ordered stops with travel offsets so journey search can price and schedule segments."
    />
  );
}
